/**
 * Inbound e-mail → the right lead (ADR-0050). Server-only.
 *
 * Replies from the desk go out with `Reply-To: lead+<leadId>@<reply domain>`,
 * so a client's answer names its lead in the address. Failing that (they
 * wrote to a fresh address, or forwarded), the sender's address is matched
 * to a contact and their newest lead takes it. Mail from a stranger becomes
 * a new lead.
 */
import { desc, eq } from "drizzle-orm";

import type { DeskDb } from "./db/client";
import { contacts, leads } from "./db/schema";
import { bareAddress } from "./mail";

const PLUS_ADDRESS = /lead\+([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})@/i;

export interface InboundEnvelope {
  /** Every recipient address Resend reports (`to` plus `received_for`). */
  to: string[];
  from: string;
  inReplyTo?: string | null;
}

export type InboundMatch =
  | { kind: "lead"; leadId: string; contactId: string; name: string; via: "address" | "sender" }
  | { kind: "unknown"; email: string; name: string };

/** "Alex Morgan" from `"Alex Morgan" <alex@x.com>`, else the address's local part. */
export const senderName = (from: string): string => {
  const named = from.match(/^\s*"?([^"<]+?)"?\s*</)?.[1]?.trim();
  return named || bareAddress(from).split("@")[0];
};

export async function matchInbound(db: DeskDb, mail: InboundEnvelope): Promise<InboundMatch> {
  for (const address of mail.to) {
    const id = address.match(PLUS_ADDRESS)?.[1]?.toLowerCase();
    if (!id) continue;
    const [row] = await db
      .select({ leadId: leads.id, contactId: contacts.id, name: contacts.name })
      .from(leads)
      .innerJoin(contacts, eq(leads.contactId, contacts.id))
      .where(eq(leads.id, id));
    if (row) return { kind: "lead", ...row, via: "address" };
  }

  const email = bareAddress(mail.from);
  const [row] = await db
    .select({ leadId: leads.id, contactId: contacts.id, name: contacts.name })
    .from(contacts)
    .innerJoin(leads, eq(leads.contactId, contacts.id))
    .where(eq(contacts.email, email))
    .orderBy(desc(leads.createdAt))
    .limit(1);
  if (row) return { kind: "lead", ...row, via: "sender" };
  return { kind: "unknown", email, name: senderName(mail.from) };
}

/** Plain text from an HTML-only e-mail: tags out, entities and spacing tidied. */
export const htmlToText = (html: string): string =>
  html
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

/**
 * The new part of a reply: everything before the quoted thread ("On … wrote:"
 * or the first `>` line). Falls back to the whole text if that leaves nothing.
 */
export const stripQuoted = (text: string): string => {
  const normalised = text.replace(/\r\n/g, "\n");
  const cut = normalised.search(/^On .+wrote:\s*$|^>/m);
  const fresh = (cut >= 0 ? normalised.slice(0, cut) : normalised).trim();
  return fresh || normalised.trim();
};
