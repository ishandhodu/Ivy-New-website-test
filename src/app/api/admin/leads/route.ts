import { assertAdmin } from "@/lib/admin/auth";
import { handle } from "@/lib/api";
import { requireDeskDb } from "@/lib/desk/db/client";
import { manualLeadSchema, markSeen, updateLead } from "@/lib/desk/mutations";
import { makeRef } from "@/lib/desk/ref";
import { saveLead } from "@/lib/desk/save-lead";

/** Add a lead by hand (ADR-0050): a call, a referral, a DM. No alerts — a founder is already looking. */
export const POST = handle(async (req) => {
  assertAdmin(req);
  const db = requireDeskDb();
  const input = manualLeadSchema.parse(await req.json());
  const { leadId } = await saveLead(db, {
    ref: makeRef(),
    name: input.name,
    email: input.email,
    company: input.company,
    title: input.title,
    projectType: input.projectType,
    message: input.message,
    source: "manual",
  });
  if (input.stage || input.value !== undefined) {
    await updateLead(db, leadId, { stage: input.stage, value: input.value });
  }
  await markSeen(db, leadId);
  return { id: leadId };
});
