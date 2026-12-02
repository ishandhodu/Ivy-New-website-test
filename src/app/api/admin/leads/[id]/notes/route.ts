import { z } from "zod";

import { assertAdmin } from "@/lib/admin/auth";
import { ApiError, handle } from "@/lib/api";
import { requireDeskDb } from "@/lib/desk/db/client";
import { addNote } from "@/lib/desk/mutations";

const noteSchema = z.object({ body: z.string().trim().min(1).max(5000) });

/** A note on the lead's timeline (ADR-0050). */
export const POST = handle<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  assertAdmin(req);
  const { id } = await params;
  const { body } = noteSchema.parse(await req.json());
  if (!(await addNote(requireDeskDb(), id, body))) {
    throw new ApiError(404, "not_found", "That lead no longer exists.");
  }
  return { ok: true };
});
