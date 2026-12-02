import { desc, eq } from "drizzle-orm";

import { assertAdmin } from "@/lib/admin/auth";
import { handle } from "@/lib/api";
import { toCsv } from "@/lib/desk/csv";
import { requireDeskDb } from "@/lib/desk/db/client";
import { contacts, leads } from "@/lib/desk/db/schema";

/** Every lead as a spreadsheet (ADR-0050). The same columns the import reads, plus the desk's own. */
export const GET = handle(async (req) => {
  assertAdmin(req);
  const rows = await requireDeskDb()
    .select({ lead: leads, contact: contacts })
    .from(leads)
    .innerJoin(contacts, eq(leads.contactId, contacts.id))
    .orderBy(desc(leads.createdAt));
  const csv = toCsv(
    ["ref", "name", "email", "company", "phone", "project_type", "message", "value", "stage", "source", "next_step", "next_step_at", "created_at", "closed_at"],
    rows.map(({ lead, contact }) => [
      lead.ref,
      contact.name,
      contact.email,
      contact.company,
      contact.phone,
      lead.projectType,
      lead.message,
      lead.value,
      lead.stage,
      lead.source,
      lead.nextStep,
      lead.nextStepAt,
      lead.createdAt,
      lead.closedAt,
    ]),
  );
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="ivy-desk-leads-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
});
