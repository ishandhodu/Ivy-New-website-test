import { eq } from "drizzle-orm";
import { z } from "zod";

import { assertAdmin } from "@/lib/admin/auth";
import { ApiError, handle } from "@/lib/api";
import { requireDeskDb } from "@/lib/desk/db/client";
import { contacts, emails, leads } from "@/lib/desk/db/schema";
import { getMailConfig, replyAddressFor, sendMail } from "@/lib/desk/mail";
import { logActivity, updateLead } from "@/lib/desk/mutations";

const emailSchema = z.object({
  subject: z.string().trim().min(1).max(200),
  text: z.string().trim().min(1).max(20_000),
});

/**
 * Send an e-mail to the lead's contact from the desk (ADR-0050). The reply
 * address carries the lead id, so their answer threads back here through
 * `/api/webhooks/resend`. Sending counts as answering: a New lead moves to
 * Contacted.
 */
export const POST = handle<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  assertAdmin(req);
  const { id } = await params;
  const { subject, text } = emailSchema.parse(await req.json());
  const config = getMailConfig();
  if (!config) {
    throw new ApiError(503, "mail_off", "Email isn't connected yet — add RESEND_API_KEY and DESK_FROM_EMAIL.");
  }
  const db = requireDeskDb();
  const [row] = await db
    .select({ contactId: contacts.id, to: contacts.email, stage: leads.stage, handledAt: leads.handledAt })
    .from(leads)
    .innerJoin(contacts, eq(leads.contactId, contacts.id))
    .where(eq(leads.id, id));
  if (!row) throw new ApiError(404, "not_found", "That lead no longer exists.");

  const sentId = await sendMail({
    to: row.to,
    subject,
    text,
    replyTo: config.replyDomain ? replyAddressFor(id, config.replyDomain) : undefined,
  });
  if (!sentId) throw new ApiError(502, "mail_failed", "Resend didn't accept the e-mail. Try again in a moment.");

  const [stored] = await db
    .insert(emails)
    .values({ leadId: id, direction: "out", messageId: sentId, fromAddress: config.from, toAddress: row.to, subject, text })
    .returning({ id: emails.id });
  await logActivity(db, { contactId: row.contactId, leadId: id, kind: "email_out", body: subject });
  if (row.stage === "new") await updateLead(db, id, { stage: "contacted" });
  else if (!row.handledAt) await updateLead(db, id, { handled: true });
  return { id: stored.id };
});
