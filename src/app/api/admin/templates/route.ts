import { sql } from "drizzle-orm";
import { assertAdmin } from "@/lib/admin/auth";
import { handle } from "@/lib/api";
import { requireDeskDb } from "@/lib/desk/db/client";
import { replyTemplates } from "@/lib/desk/db/schema";
import { templateSchema } from "@/lib/desk/mutations";

/** A new ready reply, added at the end of the list (ADR-0050). */
export const POST = handle(async (req) => {
  assertAdmin(req);
  const input = templateSchema.parse(await req.json());
  const db = requireDeskDb();
  const [row] = await db
    .insert(replyTemplates)
    .values({
      ...input,
      position: sql`(select coalesce(max(${replyTemplates.position}), -1) + 1 from ${replyTemplates})`,
    })
    .returning({ id: replyTemplates.id });
  return { id: row.id };
});
