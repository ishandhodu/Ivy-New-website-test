import { after } from "next/server";
import { z } from "zod";

import { LEAD_SOURCE_VALUES, MESSAGE_MAX, MESSAGE_MIN, PROJECT_TYPE_VALUES } from "@/data/content/contact";
import { getServerEnv } from "@/env";
import { ApiError, handle } from "@/lib/api";
import { isBotRequest } from "@/lib/botid/server";
import { alertNewLead } from "@/lib/desk/alerts";
import { getDeskDb } from "@/lib/desk/db/client";
import { makeRef } from "@/lib/desk/ref";
import { deviceFrom, saveLead } from "@/lib/desk/save-lead";

/**
 * Contact form → Ivy Desk (ADR-0050).
 *
 * 1. Vercel BotID (Basic, free) and the honeypot (`company`): a bot gets a
 *    receipt and nothing is stored.
 * 2. Validate (zod), then store the lead in Neon — the permanent record.
 * 3. After answering, alert the founders: push to every device, an e-mail,
 *    and the Discord channel if it is still configured.
 *
 * With no database the lead still reaches the alert channels, so the form
 * keeps working before Neon is provisioned; with nothing configured at all it
 * fails in production rather than drop a lead silently.
 */

const contactSchema = z.object({
  projectType: z.enum(PROJECT_TYPE_VALUES),
  name: z.string().trim().min(1).max(120),
  email: z.email().max(180),
  message: z.string().trim().min(MESSAGE_MIN).max(MESSAGE_MAX),
  /** Optional lead source; an empty select arrives as "". */
  source: z.union([z.enum(LEAD_SOURCE_VALUES), z.literal("")]).optional(),
  /** Per-send idempotency key, so a retried request is stored once. */
  key: z.string().min(8).max(64).optional(),
  /** Where they were, for the desk's source insights. */
  page: z.string().max(500).optional(),
  referrer: z.string().max(500).optional(),
  /** Honeypot — hidden from people, filled in by naive bots. */
  company: z.string().max(200).optional(),
});

const hasAlertChannel = () => {
  const env = getServerEnv();
  return Boolean(env.DISCORD_WEBHOOK_URL || (env.RESEND_API_KEY && env.DESK_ALERT_EMAILS));
};

/** `utm_*` tags from the page the form was sent from. */
const utmFrom = (page: string | undefined): Record<string, string> | undefined => {
  if (!page) return undefined;
  try {
    const tags = [...new URL(page, "https://ivy-dev.com").searchParams].filter(([k]) => k.startsWith("utm_"));
    return tags.length ? Object.fromEntries(tags) : undefined;
  } catch {
    return undefined;
  }
};

export const POST = handle(async (req) => {
  if (await isBotRequest("/api/contact")) return { ref: makeRef() };

  const input = contactSchema.parse(await req.json());

  // Bots fill every field; people never see this one.
  if (input.company) return { ref: makeRef() };

  const db = getDeskDb();
  if (!db && !hasAlertChannel()) {
    if (process.env.NODE_ENV === "production") {
      throw new ApiError(503, "not_configured", "The contact form is not configured yet.");
    }
    console.log("[api/contact] (no destination configured):", input.name, input.projectType);
    return { ref: makeRef() };
  }

  let ref = makeRef();
  let leadId = "";
  if (db) {
    const saved = await saveLead(db, {
      ref,
      key: input.key,
      name: input.name,
      email: input.email,
      projectType: input.projectType,
      message: input.message,
      source: input.source || null,
      origin: { page: input.page, referrer: input.referrer || undefined, utm: utmFrom(input.page) },
      device: deviceFrom(req.headers.get("user-agent")),
    });
    if (saved.duplicate) return { ref: saved.ref };
    ref = saved.ref;
    leadId = saved.leadId;
  }

  after(() =>
    alertNewLead(db, {
      leadId,
      ref,
      name: input.name,
      email: input.email,
      projectType: input.projectType,
      source: input.source,
      message: input.message,
    }),
  );
  return { ref };
});
