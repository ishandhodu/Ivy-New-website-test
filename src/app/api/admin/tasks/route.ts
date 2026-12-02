import { assertAdmin } from "@/lib/admin/auth";
import { handle } from "@/lib/api";
import { requireDeskDb } from "@/lib/desk/db/client";
import { createTask, taskInputSchema } from "@/lib/desk/mutations";

/** A new follow-up, with or without a lead and a due time (ADR-0050). */
export const POST = handle(async (req) => {
  assertAdmin(req);
  const input = taskInputSchema.parse(await req.json());
  return { id: await createTask(requireDeskDb(), input) };
});
