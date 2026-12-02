import { assertAdmin } from "@/lib/admin/auth";
import { ApiError, handle } from "@/lib/api";
import { requireDeskDb } from "@/lib/desk/db/client";
import { deleteTask, taskPatchSchema, updateTask } from "@/lib/desk/mutations";

type Ctx = { params: Promise<{ id: string }> };

/** Rename, reschedule, tick off or reopen a task (ADR-0050). */
export const PATCH = handle<Ctx>(async (req, { params }) => {
  assertAdmin(req);
  const { id } = await params;
  const patch = taskPatchSchema.parse(await req.json());
  if (!(await updateTask(requireDeskDb(), id, patch))) {
    throw new ApiError(404, "not_found", "That task no longer exists.");
  }
  return { ok: true };
});

export const DELETE = handle<Ctx>(async (req, { params }) => {
  assertAdmin(req);
  const { id } = await params;
  await deleteTask(requireDeskDb(), id);
  return { ok: true };
});
