import { eq } from "drizzle-orm";

import { assertAdmin } from "@/lib/admin/auth";
import { ApiError, handle } from "@/lib/api";
import { requireDeskDb } from "@/lib/desk/db/client";
import { replyTemplates } from "@/lib/desk/db/schema";
import { templatePatchSchema } from "@/lib/desk/mutations";

type Ctx = { params: Promise<{ id: string }> };

/** Edit or reorder a ready reply (ADR-0050). */
export const PATCH = handle<Ctx>(async (req, { params }) => {
  assertAdmin(req);
  const { id } = await params;
  const patch = templatePatchSchema.parse(await req.json());
  const rows = await requireDeskDb()
    .update(replyTemplates)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(replyTemplates.id, id))
    .returning({ id: replyTemplates.id });
  if (!rows.length) throw new ApiError(404, "not_found", "That template no longer exists.");
  return { ok: true };
});

export const DELETE = handle<Ctx>(async (req, { params }) => {
  assertAdmin(req);
  const { id } = await params;
  await requireDeskDb().delete(replyTemplates).where(eq(replyTemplates.id, id));
  return { ok: true };
});
