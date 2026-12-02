import { ApiError, handle } from "@/lib/api";
import { isCronAuthorised } from "@/lib/cron-auth";
import { getDeskDb } from "@/lib/desk/db/client";
import { runReminders } from "@/lib/desk/reminders";

/**
 * Ivy Desk's reminders (ADR-0050), called by Vercel Cron every 15 minutes
 * (`vercel.json`) with `Authorization: Bearer <CRON_SECRET>`; 401 otherwise.
 *
 * `?dryRun=1` plans without recording or sending anything, and only then is
 * `?now=<ISO instant>` honoured: "what would 08:30 send?" without pushing to
 * anyone's phone or using up a real reminder.
 */
export const GET = handle(async (req) => {
  if (!isCronAuthorised(req.headers.get("authorization"))) {
    throw new ApiError(401, "unauthorized", "Not authorised.");
  }
  const db = getDeskDb();
  if (!db) throw new ApiError(503, "no_database", "The database is not connected.");

  const params = req.nextUrl.searchParams;
  const dryRun = params.get("dryRun") === "1";
  const fakeNow = dryRun ? params.get("now") : null;
  const now = fakeNow ? new Date(fakeNow) : new Date();
  if (Number.isNaN(now.getTime())) throw new ApiError(400, "invalid_now", "`now` is not an instant.");

  return runReminders(db, now, { dryRun });
});
