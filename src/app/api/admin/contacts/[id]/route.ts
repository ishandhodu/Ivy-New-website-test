import { assertAdmin } from "@/lib/admin/auth";
import { ApiError, handle } from "@/lib/api";
import { requireDeskDb } from "@/lib/desk/db/client";
import { contactPatchSchema, updateContact } from "@/lib/desk/mutations";

/** Edit a contact's profile (ADR-0050). The e-mail is the match key and stays fixed. */
export const PATCH = handle<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  assertAdmin(req);
  const { id } = await params;
  const patch = contactPatchSchema.parse(await req.json());
  if (!(await updateContact(requireDeskDb(), id, patch))) {
    throw new ApiError(404, "not_found", "That contact no longer exists.");
  }
  return { ok: true };
});
