import { eq } from "drizzle-orm";

import { assertAdmin } from "@/lib/admin/auth";
import { handle } from "@/lib/api";
import { requireDeskDb } from "@/lib/desk/db/client";
import { passkeys } from "@/lib/desk/db/schema";

/** Forget one passkey (a lost phone, a replaced laptop). */
export const DELETE = handle<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  assertAdmin(req);
  const { id } = await params;
  await requireDeskDb().delete(passkeys).where(eq(passkeys.id, id));
  return { removed: id };
});
