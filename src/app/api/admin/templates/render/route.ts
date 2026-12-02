import { eq } from "drizzle-orm";
import { z } from "zod";

import { assertAdmin } from "@/lib/admin/auth";
import { ApiError, handle } from "@/lib/api";
import { projectLabel } from "@/lib/desk/alerts";
import { requireDeskDb } from "@/lib/desk/db/client";
import { contacts, leads, replyTemplates } from "@/lib/desk/db/schema";
import { fillTemplate } from "@/lib/desk/mutations";

const querySchema = z.object({ id: z.uuid(), leadId: z.uuid() });

/** A ready reply filled in for one lead — the composer's starting text (ADR-0050). */
export const GET = handle(async (req) => {
  assertAdmin(req);
  const { id, leadId } = querySchema.parse(Object.fromEntries(req.nextUrl.searchParams));
  const db = requireDeskDb();
  const [[template], [lead]] = await Promise.all([
    db.select().from(replyTemplates).where(eq(replyTemplates.id, id)),
    db
      .select({ name: contacts.name, projectType: leads.projectType })
      .from(leads)
      .innerJoin(contacts, eq(leads.contactId, contacts.id))
      .where(eq(leads.id, leadId)),
  ]);
  if (!template || !lead) throw new ApiError(404, "not_found", "That template or lead no longer exists.");
  const vars = { name: lead.name, project: projectLabel(lead.projectType).toLowerCase() };
  return { subject: fillTemplate(template.subject, vars), body: fillTemplate(template.body, vars) };
});
