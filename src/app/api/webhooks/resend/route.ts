import { eq } from "drizzle-orm";
import type { WebhookEventPayload } from "resend";

import { getServerEnv } from "@/env";
import { adminPaths } from "@/lib/admin/paths";
import { ApiError, handle } from "@/lib/api";
import { getDeskDb } from "@/lib/desk/db/client";
import { emails, leads } from "@/lib/desk/db/schema";
import { bareAddress, getResend } from "@/lib/desk/mail";
import { logActivity } from "@/lib/desk/mutations";
import { pushAll } from "@/lib/desk/push";
import { makeRef } from "@/lib/desk/ref";
import { saveLead } from "@/lib/desk/save-lead";
import { htmlToText, matchInbound, stripQuoted } from "@/lib/desk/threading";

/**
 * Resend's webhook (ADR-0050): a client's e-mail to the reply domain lands on
 * its lead's thread. The signature (Svix headers) is checked against
 * `RESEND_WEBHOOK_SECRET`; anything unsigned gets 401. A repeated delivery is
 * a no-op — the Message-ID is unique.
 */
export const POST = handle(async (req) => {
  const resend = getResend();
  const secret = getServerEnv().RESEND_WEBHOOK_SECRET;
  const db = getDeskDb();
  if (!resend || !secret || !db) {
    throw new ApiError(503, "not_configured", "Inbound e-mail is not set up.");
  }

  const raw = await req.text();
  let event: WebhookEventPayload;
  try {
    event = resend.webhooks.verify({
      payload: raw,
      headers: {
        id: req.headers.get("svix-id") ?? "",
        timestamp: req.headers.get("svix-timestamp") ?? "",
        signature: req.headers.get("svix-signature") ?? "",
      },
      webhookSecret: secret,
    });
  } catch {
    throw new ApiError(401, "bad_signature", "Signature check failed.");
  }
  if (event.type !== "email.received") return { ignored: event.type };

  const { data: mail, error } = await resend.emails.receiving.get(event.data.email_id);
  if (error || !mail) {
    // Let Resend retry: the e-mail exists, we just couldn't read it yet.
    throw new ApiError(502, "fetch_failed", "Couldn't fetch the received e-mail.");
  }

  const messageId = mail.message_id || event.data.message_id;
  const [seen] = await db.select({ id: emails.id }).from(emails).where(eq(emails.messageId, messageId));
  if (seen) return { ok: true };

  const headers = mail.headers ?? {};
  const inReplyTo = headers["in-reply-to"] ?? headers["In-Reply-To"] ?? null;
  const match = await matchInbound(db, {
    to: [...mail.to, ...(mail.received_for ?? [])],
    from: mail.from,
    inReplyTo,
  });
  const text = stripQuoted(mail.text ?? htmlToText(mail.html ?? "")).slice(0, 20_000);
  const subject = (mail.subject || "(no subject)").slice(0, 200);

  let target: { leadId: string; contactId: string; name: string };
  if (match.kind === "lead") {
    target = match;
  } else {
    const saved = await saveLead(db, {
      ref: makeRef(),
      name: match.name,
      email: match.email,
      title: subject,
      message: text.slice(0, 5000),
      source: "email",
    });
    target = { leadId: saved.leadId, contactId: saved.contactId, name: match.name };
  }

  const inserted = await db
    .insert(emails)
    .values({
      leadId: target.leadId,
      direction: "in",
      messageId,
      inReplyTo,
      fromAddress: bareAddress(mail.from),
      toAddress: mail.to.join(", "),
      subject,
      text,
    })
    .onConflictDoNothing({ target: emails.messageId })
    .returning({ id: emails.id });
  if (!inserted.length) return { ok: true };

  await logActivity(db, { contactId: target.contactId, leadId: target.leadId, kind: "email_in", body: subject });
  await db.update(leads).set({ seenAt: null, updatedAt: new Date() }).where(eq(leads.id, target.leadId));
  await pushAll(db, {
    title: `Reply from ${target.name}`,
    body: `${subject} — ${text.slice(0, 100)}`,
    url: adminPaths.lead(target.leadId),
    tag: `email-${target.leadId}`,
  });
  return { ok: true };
});
