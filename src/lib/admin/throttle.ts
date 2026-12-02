/**
 * Slows password guessing on `/admin/login` (ADR-0050, ported from Goldiam House Desk). Counted in Postgres,
 * not memory: serverless instances don't share memory, so an in-memory count
 * would reset on every cold start.
 *
 * - One address: 8 failures in 15 minutes locks it out for the rest of the window.
 * - Everyone: 40 failures in 15 minutes locks the form for all (a spread-out attack).
 */
import { and, count, eq, gt, lt } from "drizzle-orm";

import type { DeskDb } from "@/lib/desk/db/client";
import { adminLoginAttempts } from "@/lib/desk/db/schema";

export const WINDOW_MS = 15 * 60 * 1000;
export const MAX_FAILURES_PER_IP = 8;
export const MAX_FAILURES_TOTAL = 40;

export async function isLockedOut(
  db: DeskDb,
  ip: string,
  now = new Date(),
): Promise<boolean> {
  const since = new Date(now.getTime() - WINDOW_MS);
  const failed = and(eq(adminLoginAttempts.ok, false), gt(adminLoginAttempts.createdAt, since));
  const [[mine], [all]] = await Promise.all([
    db
      .select({ n: count() })
      .from(adminLoginAttempts)
      .where(and(failed, eq(adminLoginAttempts.ip, ip))),
    db.select({ n: count() }).from(adminLoginAttempts).where(failed),
  ]);
  return mine.n >= MAX_FAILURES_PER_IP || all.n >= MAX_FAILURES_TOTAL;
}

export async function recordAttempt(
  db: DeskDb,
  ip: string,
  ok: boolean,
  now = new Date(),
): Promise<void> {
  await db.insert(adminLoginAttempts).values({ ip, ok, createdAt: now });
  // Keep the table small: a day of history is plenty.
  await db
    .delete(adminLoginAttempts)
    .where(lt(adminLoginAttempts.createdAt, new Date(now.getTime() - 24 * 60 * 60 * 1000)));
}
