import { eq } from "drizzle-orm";

import { assertAdmin } from "@/lib/admin/auth";
import { ApiError, handle } from "@/lib/api";
import { requireDeskDb } from "@/lib/desk/db/client";
import { leads } from "@/lib/desk/db/schema";
import { leadPatchSchema, updateLead } from "@/lib/desk/mutations";

type Ctx = { params: Promise<{ id: string }> };

/** Change a lead: stage, kanban position, value, next step, read/answered (ADR-0050). */
export const PATCH = handle<Ctx>(async (req, { params }) => {
  assertAdmin(req);
  const { id } = await params;
  const patch = leadPatchSchema.parse(await req.json());
  if (!(await updateLead(requireDeskDb(), id, patch))) {
    throw new ApiError(404, "not_found", "That lead no longer exists.");
  }
  return { ok: true };
});

/** Delete a lead with its e-mails and tasks; the contact stays. */
export const DELETE = handle<Ctx>(async (req, { params }) => {
  assertAdmin(req);
  const { id } = await params;
  await requireDeskDb().delete(leads).where(eq(leads.id, id));
  return { ok: true };
});
