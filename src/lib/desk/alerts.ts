/**
 * Everything that tells the founders about a new lead (ADR-0050): push to
 * every device, an e-mail to their inboxes, and — if still configured — the
 * old Discord channel. Runs in `after()`, once the visitor has their answer;
 * never throws.
 */
import { LEAD_SOURCES, PROJECT_TYPES } from "@/data/content/contact";
import { getServerEnv } from "@/env";
import { adminPaths } from "@/lib/admin/paths";
import { siteConfig } from "@/lib/site";

import type { DeskDb } from "./db/client";
import { mailFounders } from "./mail";
import { pushAll, type PushPayload } from "./push";

export interface LeadAlert {
  leadId: string;
  ref: string;
  name: string;
  email: string;
  projectType?: string | null;
  source?: string | null;
  message?: string | null;
}

export const projectLabel = (value?: string | null): string =>
  PROJECT_TYPES.find((t) => t.value === value)?.label ?? value ?? "Project";

const DESK_SOURCES: Record<string, string> = { manual: "Added by hand", import: "CSV import", email: "E-mail" };

export const sourceLabel = (value?: string | null): string =>
  (value ? DESK_SOURCES[value] : undefined) ?? LEAD_SOURCES.find((s) => s.value === value)?.label ?? "—";

export const leadPush = (lead: LeadAlert): PushPayload => ({
  title: `New lead · ${lead.name}`,
  body: `${projectLabel(lead.projectType)} — ${(lead.message ?? "").slice(0, 120)}`,
  url: lead.leadId ? adminPaths.lead(lead.leadId) : adminPaths.inbox(),
  tag: `lead-${lead.leadId}`,
});

const deskUrl = (path: string) => `${siteConfig.url}${path}`;

const leadEmail = (lead: LeadAlert): { subject: string; text: string } => ({
  subject: `New lead: ${lead.name} — ${projectLabel(lead.projectType)} (${lead.ref})`,
  text: [
    `${lead.name} <${lead.email}>`,
    `Project: ${projectLabel(lead.projectType)}`,
    `Heard about us: ${sourceLabel(lead.source)}`,
    "",
    lead.message ?? "",
    "",
    `Open in Ivy Desk: ${deskUrl(lead.leadId ? adminPaths.lead(lead.leadId) : adminPaths.inbox())}`,
  ].join("\n"),
});

async function notifyDiscord(lead: LeadAlert): Promise<void> {
  const { DISCORD_WEBHOOK_URL } = getServerEnv();
  if (!DISCORD_WEBHOOK_URL) return;
  try {
    const res = await fetch(DISCORD_WEBHOOK_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: "Ivy Desk",
        allowed_mentions: { parse: [] },
        embeds: [
          {
            title: `New lead · ${lead.name.slice(0, 120)}`,
            url: deskUrl(lead.leadId ? adminPaths.lead(lead.leadId) : adminPaths.inbox()),
            color: 0x5fd6a4,
            description: (lead.message ?? "").slice(0, 1800),
            fields: [
              { name: "Email", value: lead.email, inline: true },
              { name: "Project type", value: projectLabel(lead.projectType), inline: true },
              { name: "Heard about us", value: sourceLabel(lead.source), inline: true },
              { name: "Ref", value: lead.ref, inline: true },
            ],
            timestamp: new Date().toISOString(),
          },
        ],
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("[alerts] discord webhook failed:", res.status);
  } catch (error) {
    console.error("[alerts] discord webhook error:", error instanceof Error ? error.message : error);
  }
}

/** Fans one new lead out to every channel in parallel. Never throws. */
export async function alertNewLead(db: DeskDb | null, lead: LeadAlert): Promise<void> {
  const mail = leadEmail(lead);
  await Promise.allSettled([
    db ? pushAll(db, leadPush(lead)) : Promise.resolve(null),
    mailFounders(mail.subject, mail.text),
    notifyDiscord(lead),
  ]);
}
