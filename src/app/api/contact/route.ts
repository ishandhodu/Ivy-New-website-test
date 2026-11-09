import { z } from "zod";

import { LEAD_SOURCES, LEAD_SOURCE_VALUES, MESSAGE_MAX, MESSAGE_MIN, PROJECT_TYPES, PROJECT_TYPE_VALUES } from "@/data/content/contact";
import { getServerEnv } from "@/env";
import { ApiError, handle } from "@/lib/api";

/**
 * Contact form → Discord (+ Supabase, optional).
 *
 * 1. Validate (zod). A filled honeypot (`company`) is a bot: answer as if it
 *    worked and drop it.
 * 2. Deliver to every configured destination in parallel: the Discord webhook
 *    (the inbox — the embed carries the full message) and, if configured,
 *    Supabase `ivdevs_contact_inquiries` over REST (RLS: anon may INSERT only).
 * 3. The request succeeds if at least one destination took the message; it
 *    fails only when every configured one failed (ADR-0044).
 *
 * Secrets stay here — `route.ts` is never bundled to the browser.
 */

const contactSchema = z.object({
  projectType: z.enum(PROJECT_TYPE_VALUES),
  name: z.string().trim().min(1).max(120),
  email: z.email().max(180),
  message: z.string().trim().min(MESSAGE_MIN).max(MESSAGE_MAX),
  /** Optional lead source; an empty select arrives as "". */
  source: z.union([z.enum(LEAD_SOURCE_VALUES), z.literal("")]).optional(),
  /** Honeypot — hidden from people, filled in by naive bots. */
  company: z.string().max(200).optional(),
});

type ContactInput = z.infer<typeof contactSchema>;

/** Human-friendly reference shown on the success screen, e.g. `NOC-7F3K9Q`. */
const makeRef = () => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `NOC-${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("")}`;
};

/** `skipped` = destination not configured; `ok` / `failed` = attempted. */
type Delivery = "skipped" | "ok" | "failed";

const insertInquiry = async (input: ContactInput, ref: string): Promise<Delivery> => {
  const { SUPABASE_URL, SUPABASE_ANON_KEY } = getServerEnv();
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return "skipped";
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/ivdevs_contact_inquiries`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        apikey: SUPABASE_ANON_KEY,
        authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        prefer: "return=minimal",
      },
      body: JSON.stringify({
        name: input.name,
        email: input.email,
        project_type: input.projectType,
        message: input.message,
        display_ref: ref,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) return "ok";
    console.error("[api/contact] supabase insert failed:", res.status, await res.text().catch(() => ""));
  } catch (error) {
    // Network-level failure (DNS, TLS, timeout).
    console.error("[api/contact] supabase unreachable:", error);
  }
  return "failed";
};

const notifyDiscord = async (input: ContactInput, ref: string): Promise<Delivery> => {
  const { DISCORD_WEBHOOK_URL } = getServerEnv();
  if (!DISCORD_WEBHOOK_URL) return "skipped";
  const label = PROJECT_TYPES.find((t) => t.value === input.projectType)?.label ?? input.projectType;
  try {
    const res = await fetch(DISCORD_WEBHOOK_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: "Ivy Devs — Inbox",
        allowed_mentions: { parse: [] },
        embeds: [
          {
            title: "New contact inquiry",
            color: 0x9a73f0,
            description: input.message.slice(0, 1800),
            fields: [
              { name: "Name", value: input.name.slice(0, 120), inline: true },
              { name: "Email", value: input.email, inline: true },
              { name: "Project type", value: label, inline: true },
              { name: "Heard about us", value: LEAD_SOURCES.find((s) => s.value === input.source)?.label ?? "—", inline: true },
              { name: "Ref", value: ref, inline: true },
            ],
            footer: { text: "ivy-dev.com · contact form" },
            timestamp: new Date().toISOString(),
          },
        ],
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) return "ok";
    console.error("[api/contact] discord webhook failed:", res.status, await res.text().catch(() => ""));
  } catch (error) {
    console.error("[api/contact] discord webhook error:", error);
  }
  return "failed";
};

export const POST = handle(async (req) => {
  const input = contactSchema.parse(await req.json());
  const ref = makeRef();

  // Bots fill every field; people never see this one.
  if (input.company) return { ref };

  const results = await Promise.all([notifyDiscord(input, ref), insertInquiry(input, ref)]);

  if (results.includes("ok")) return { ref };
  if (results.includes("failed")) {
    throw new ApiError(502, "upstream_error", "We couldn't save your message.");
  }
  // Nothing configured.
  if (process.env.NODE_ENV === "production") {
    throw new ApiError(503, "not_configured", "The contact form is not configured yet.");
  }
  // Local dev without secrets: log instead, so the form is still testable.
  console.log("[api/contact] (no destination configured) submission:", { ...input, ref });
  return { ref };
});
