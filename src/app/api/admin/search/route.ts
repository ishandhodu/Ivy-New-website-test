import { assertAdmin } from "@/lib/admin/auth";
import { handle } from "@/lib/api";
import { requireDeskDb } from "@/lib/desk/db/client";
import { search } from "@/lib/desk/queries";

/** ⌘K: leads and contacts matching `?q=` (ADR-0050). */
export const GET = handle(async (req) => {
  assertAdmin(req);
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 100);
  return search(requireDeskDb(), q);
});
