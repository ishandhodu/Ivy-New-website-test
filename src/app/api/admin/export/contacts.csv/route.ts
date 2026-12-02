import { desc } from "drizzle-orm";

import { assertAdmin } from "@/lib/admin/auth";
import { handle } from "@/lib/api";
import { toCsv } from "@/lib/desk/csv";
import { requireDeskDb } from "@/lib/desk/db/client";
import { contacts } from "@/lib/desk/db/schema";

/** Every contact as a spreadsheet (ADR-0050). */
export const GET = handle(async (req) => {
  assertAdmin(req);
  const rows = await requireDeskDb().select().from(contacts).orderBy(desc(contacts.lastActivityAt));
  const csv = toCsv(
    ["name", "email", "company", "phone", "website", "tags", "notes", "created_at", "last_activity_at"],
    rows.map((c) => [c.name, c.email, c.company, c.phone, c.website, c.tags.join("; "), c.notes, c.createdAt, c.lastActivityAt]),
  );
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="ivy-desk-contacts-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
});
