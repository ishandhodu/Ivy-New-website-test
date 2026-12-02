import { eq } from "drizzle-orm";
import { z } from "zod";

import { assertAdmin } from "@/lib/admin/auth";
import { handle } from "@/lib/api";
import { planImport } from "@/lib/desk/csv-import";
import { requireDeskDb } from "@/lib/desk/db/client";
import { leads } from "@/lib/desk/db/schema";
import { markSeen, updateLead } from "@/lib/desk/mutations";
import { makeRef } from "@/lib/desk/ref";
import { saveLead } from "@/lib/desk/save-lead";

const importSchema = z.object({ csv: z.string().min(1).max(2_000_000) });

/**
 * Import past leads from a CSV (ADR-0050). Each valid row becomes a contact
 * (matched by e-mail) and a lead, marked read; bad rows are reported, not
 * fatal. No alerts are sent.
 */
export const POST = handle(async (req) => {
  assertAdmin(req);
  const { csv } = importSchema.parse(await req.json());
  const db = requireDeskDb();
  const plan = planImport(csv);

  let imported = 0;
  for (const { data } of plan.rows) {
    const { leadId } = await saveLead(db, {
      ref: makeRef(),
      name: data.name,
      email: data.email,
      company: data.company,
      phone: data.phone,
      projectType: data.project_type,
      message: data.message,
      source: data.source ?? "import",
      value: data.value,
    });
    // Past leads are history, not unanswered inquiries: no reminders for them.
    await updateLead(db, leadId, { stage: data.stage, handled: true });
    if (data.created_at) {
      await db
        .update(leads)
        .set({ createdAt: data.created_at, stageChangedAt: data.created_at })
        .where(eq(leads.id, leadId));
    }
    await markSeen(db, leadId);
    imported += 1;
  }
  return { imported, skipped: plan.skipped };
});
