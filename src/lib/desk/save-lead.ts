/**
 * Stores one inquiry from the site (ADR-0050): find or create the contact by
 * e-mail, add the lead, and log it on the timeline. Server-only.
 *
 * Neon's HTTP driver has no interactive transactions, so the writes run in an
 * order that is safe to retry: the lead's unique `key` makes a resend a no-op.
 */
import { eq, sql } from "drizzle-orm";

import type { DeskDb } from "./db/client";
import { activities, contacts, leads, type LeadOrigin } from "./db/schema";

export interface NewLead {
  ref: string;
  /** Per-send idempotency key; a retry with the same key is stored once. */
  key?: string;
  name: string;
  email: string;
  company?: string | null;
  phone?: string | null;
  title?: string | null;
  projectType?: string | null;
  message?: string | null;
  source?: string | null;
  origin?: LeadOrigin | null;
  device?: string | null;
  stage?: string;
  value?: number | null;
}

export interface SavedLead {
  leadId: string;
  contactId: string;
  ref: string;
  /** True when the key had been stored before: nothing new was written. */
  duplicate: boolean;
}

/** "iPhone", "Android", "Mac", "Windows" or "Other", from a user-agent. */
export const deviceFrom = (ua: string | null): string => {
  if (!ua) return "Other";
  if (/iPhone|iPad/i.test(ua)) return "iPhone";
  if (/Android/i.test(ua)) return "Android";
  if (/Macintosh/i.test(ua)) return "Mac";
  if (/Windows/i.test(ua)) return "Windows";
  return "Other";
};

export async function saveLead(db: DeskDb, input: NewLead): Promise<SavedLead> {
  if (input.key) {
    const [existing] = await db
      .select({ id: leads.id, contactId: leads.contactId, ref: leads.ref })
      .from(leads)
      .where(eq(leads.key, input.key));
    if (existing) {
      return { leadId: existing.id, contactId: existing.contactId, ref: existing.ref, duplicate: true };
    }
  }

  const email = input.email.trim().toLowerCase();
  const now = new Date();
  // Upsert: a returning contact keeps their record; blanks are filled, nothing overwritten.
  const [contact] = await db
    .insert(contacts)
    .values({
      name: input.name.trim(),
      email,
      company: input.company ?? null,
      phone: input.phone ?? null,
      lastActivityAt: now,
    })
    .onConflictDoUpdate({
      target: contacts.email,
      set: {
        lastActivityAt: now,
        company: sql`coalesce(${contacts.company}, excluded.company)`,
        phone: sql`coalesce(${contacts.phone}, excluded.phone)`,
      },
    })
    .returning({ id: contacts.id });

  const [lead] = await db
    .insert(leads)
    .values({
      ref: input.ref,
      key: input.key ?? null,
      contactId: contact.id,
      title: input.title ?? null,
      projectType: input.projectType ?? null,
      message: input.message ?? null,
      source: input.source || null,
      origin: input.origin ?? null,
      device: input.device ?? null,
      stage: input.stage ?? "new",
      value: input.value ?? null,
      // New leads go to the top of their column.
      position: -Math.floor(now.getTime() / 1000),
    })
    .returning({ id: leads.id });

  await db.insert(activities).values({
    contactId: contact.id,
    leadId: lead.id,
    kind: "created",
    body: input.source === "manual" ? "Lead added by hand" : "Inquiry from the contact form",
  });

  return { leadId: lead.id, contactId: contact.id, ref: input.ref, duplicate: false };
}
