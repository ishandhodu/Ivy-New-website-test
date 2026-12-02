import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import type { DeskDb } from "./db/client";
import { leads } from "./db/schema";
import { createTask, updateLead } from "./mutations";
import {
  bostonDay,
  bostonWeekStart,
  digestReminder,
  gatherReminderInput,
  isDigestTime,
  planReminders,
  runReminders,
} from "./reminders";
import { saveLead } from "./save-lead";
import { createTestDb } from "./test-db";

/** Tuesday 2 Dec 2026, 10:00 Boston (EST, UTC−5). */
const NOW = new Date("2026-12-02T15:00:00Z");
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

let n = 0;
const lead = async (db: DeskDb, over: { createdAt?: Date } = {}) => {
  n += 1;
  const saved = await saveLead(db, {
    ref: `NOC-T${n}`,
    name: `Client ${n}`,
    email: `client${n}@example.com`,
    projectType: "website",
    message: "Hello there, a new site please.",
  });
  if (over.createdAt) await db.update(leads).set({ createdAt: over.createdAt }).where(eq(leads.id, saved.leadId));
  return saved.leadId;
};

/** What is planned, as `kind:ref`; the digest (10:00 is inside its window) only when asked. */
const kinds = async (db: DeskDb, now = NOW, withDigest = false) =>
  planReminders(await gatherReminderInput(db, now), now)
    .filter((r) => withDigest || r.kind !== "digest")
    .map((r) => `${r.kind}:${r.ref}`);

describe("reminders (ADR-0050)", () => {
  let db: DeskDb;
  beforeEach(async () => {
    db = await createTestDb();
  });

  it("knows Boston's day, week and digest window", () => {
    expect(bostonDay(new Date("2026-12-03T03:00:00Z"))).toBe("2026-12-02");
    expect(bostonWeekStart(NOW)).toBe("2026-11-30");
    expect(isDigestTime(new Date("2026-12-02T13:29:00Z"))).toBe(false); // 08:29
    expect(isDigestTime(new Date("2026-12-02T13:30:00Z"))).toBe(true); // 08:30
    expect(isDigestTime(new Date("2026-12-02T17:00:00Z"))).toBe(false); // 12:00
  });

  it("nudges a New lead after 2 h, not before, not once answered, not when ancient", async () => {
    const waiting = await lead(db, { createdAt: new Date(NOW.getTime() - 3 * HOUR) });
    await lead(db, { createdAt: new Date(NOW.getTime() - HOUR) });
    await lead(db, { createdAt: new Date(NOW.getTime() - 5 * DAY) });
    const answered = await lead(db, { createdAt: new Date(NOW.getTime() - 3 * HOUR) });
    await updateLead(db, answered, { handled: true });
    expect(await kinds(db)).toEqual([`unanswered:${waiting}`]);
  });

  it("reminds tasks due soon or overdue, and next steps that have come", async () => {
    const id = await lead(db, { createdAt: new Date(NOW.getTime() - 10 * DAY) });
    await updateLead(db, id, { handled: true, nextStep: "Send scope", nextStepAt: new Date(NOW.getTime() - HOUR) });
    const soon = await createTask(db, { title: "Call", dueAt: new Date(NOW.getTime() + 10 * 60_000) });
    await createTask(db, { title: "Later", dueAt: new Date(NOW.getTime() + 2 * HOUR) });
    const late = await createTask(db, { title: "Late", dueAt: new Date(NOW.getTime() - HOUR) });
    expect((await kinds(db)).sort()).toEqual([`next_step:${id}`, `task_due:${late}`, `task_due:${soon}`].sort());
  });

  it("flags proposals untouched for a week", async () => {
    const id = await lead(db, { createdAt: new Date(NOW.getTime() - 20 * DAY) });
    await updateLead(db, id, { stage: "proposal", value: 9000 });
    await db.update(leads).set({ stageChangedAt: new Date(NOW.getTime() - 8 * DAY) }).where(eq(leads.id, id));
    const plan = planReminders(await gatherReminderInput(db, NOW), NOW);
    const cold = plan.find((r) => r.kind === "cold");
    expect(cold?.payload.body).toContain("$9,000");
    expect(cold?.day).toBe("2026-11-30");
    expect(cold?.email).toBeDefined();
  });

  it("writes a digest only in the morning window and only with news", async () => {
    const morning = new Date("2026-12-02T13:45:00Z");
    expect(await kinds(db, morning, true)).toEqual([]);
    expect(digestReminder({ newLeads: [], unread: 0, overdue: 0, dueToday: 0, cold: 0 }, morning)).toBeNull();
    await lead(db, { createdAt: new Date(morning.getTime() - HOUR) });
    expect(await kinds(db, morning, true)).toContain("digest:digest");
    expect(await kinds(db, NOW, true)).toContain("digest:digest");
    expect(await kinds(db, new Date("2026-12-02T20:00:00Z"), true)).not.toContain("digest:digest");
  });

  it("sends each reminder once; a dry run sends and records nothing", async () => {
    await lead(db, { createdAt: new Date(NOW.getTime() - 3 * HOUR) });
    const dry = await runReminders(db, NOW, { dryRun: true });
    expect(dry).toMatchObject({ dryRun: true, sent: 0 });
    expect(dry.planned.length).toBeGreaterThan(0);

    const first = await runReminders(db, NOW);
    expect(first.sent).toBe(dry.planned.length);
    const second = await runReminders(db, new Date(NOW.getTime() + 15 * 60_000));
    expect(second.sent).toBe(0);
    expect(second.planned).toEqual([]);
  });
});
