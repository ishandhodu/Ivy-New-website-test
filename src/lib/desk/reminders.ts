/**
 * Ivy Desk's reminders (ADR-0050; the pattern is Goldiam's House Desk), run
 * by Vercel Cron every 15 minutes (`/api/cron/reminders`). Five kinds, pushed
 * to every saved device; the ones that matter most also go by e-mail:
 *
 * - **unanswered** — a lead still New, unanswered, two hours after it landed.
 *   Once per lead (push + e-mail).
 * - **task_due** — an open task due within 15 minutes or overdue. Once per task.
 * - **next_step** — a lead's next-step time has come. Once per lead per day.
 * - **cold** — a proposal untouched for 7+ days. Once per lead per week
 *   (push + e-mail).
 * - **digest** — the morning summary from 08:30 Boston: new leads, unread,
 *   overdue and today's tasks, cold deals. Once a day, only when there is
 *   something to say (e-mail + one push).
 *
 * Never twice: each reminder's row goes into `desk_notifications` first, and
 * only an insert that went in sends. Planning is pure, so the tests pin every
 * rule without a clock. Server-only.
 */
import { and, eq, gte, inArray, isNotNull, isNull, lt, lte } from "drizzle-orm";

import { adminPaths } from "@/lib/admin/paths";
import { siteConfig } from "@/lib/site";

import { projectLabel } from "./alerts";
import type { DeskDb } from "./db/client";
import { contacts, deskNotifications, leads, tasks } from "./db/schema";
import { mailFounders } from "./mail";
import { pushAll, type PushPayload } from "./push";

export type ReminderKind = "unanswered" | "task_due" | "next_step" | "cold" | "digest";

/** One reminder the desk means to send, and the key that keeps it to once. */
export interface Reminder {
  kind: ReminderKind;
  ref: string;
  /** The Boston day it is keyed to (`YYYY-MM-DD`). */
  day: string;
  payload: PushPayload;
  /** Also e-mailed to the founders. */
  email?: { subject: string; text: string };
}

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export const UNANSWERED_AFTER_MS = 2 * HOUR_MS;
/** Older than this, a New lead is history (or an import), not a nudge. */
export const UNANSWERED_LOOKBACK_MS = 72 * HOUR_MS;
/** A task due within this is reminded now — the cron's own interval. */
export const TASK_LEAD_MS = 15 * MINUTE_MS;
/** Overdue tasks older than this are left to the Today page. */
export const TASK_LOOKBACK_MS = 7 * DAY_MS;
export const COLD_AFTER_MS = 7 * DAY_MS;
/** The digest goes from 08:30 to noon Boston; dedupe keeps it to the first run. */
export const DIGEST_FROM = "08:30";
export const DIGEST_UNTIL = "12:00";

/* ── Boston wall time ───────────────────────────────────────────────── */

const bostonParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** `YYYY-MM-DD HH:MM` in Boston. */
export const bostonWallTime = (instant: Date): string => {
  const p = Object.fromEntries(bostonParts.formatToParts(instant).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
};

export const bostonDay = (instant: Date): string => bostonWallTime(instant).slice(0, 10);

/** The Monday (`YYYY-MM-DD`) of the Boston week holding `instant`. */
export const bostonWeekStart = (instant: Date): string => {
  const day = new Date(`${bostonDay(instant)}T12:00:00Z`);
  const back = (day.getUTCDay() + 6) % 7;
  return new Date(day.getTime() - back * DAY_MS).toISOString().slice(0, 10);
};

export const isDigestTime = (now: Date): boolean => {
  const clock = bostonWallTime(now).slice(11);
  return clock >= DIGEST_FROM && clock < DIGEST_UNTIL;
};

/* ── Pure planning ──────────────────────────────────────────────────── */

const firstName = (name: string): string => name.trim().split(/\s+/)[0] || name;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const deskLink = (path: string) => `${siteConfig.url}${path}`;

export interface LeadReminderRow {
  id: string;
  name: string;
  projectType: string | null;
  createdAt: Date;
  nextStep: string | null;
  nextStepAt: Date | null;
  stageChangedAt: Date;
  value: number | null;
}

export interface TaskReminderRow {
  id: string;
  title: string;
  dueAt: Date;
  leadId: string | null;
}

export interface DigestFacts {
  newLeads: { id: string; name: string; projectType: string | null }[];
  unread: number;
  overdue: number;
  dueToday: number;
  cold: number;
}

export interface ReminderInput {
  unanswered: LeadReminderRow[];
  dueTasks: TaskReminderRow[];
  nextSteps: LeadReminderRow[];
  cold: LeadReminderRow[];
  digest: DigestFacts | null;
}

export const unansweredReminder = (row: LeadReminderRow, now: Date): Reminder => {
  const hours = Math.max(1, Math.floor((now.getTime() - row.createdAt.getTime()) / HOUR_MS));
  const title = `${firstName(row.name)} has waited ${hours} h`;
  return {
    kind: "unanswered",
    ref: row.id,
    // Keyed to the lead's own day: once per lead, ever.
    day: bostonDay(row.createdAt),
    payload: { title, body: `${projectLabel(row.projectType)} — still New. Tap to answer.`, url: adminPaths.lead(row.id), tag: `unanswered-${row.id}` },
    email: {
      subject: `${title} — ${projectLabel(row.projectType)}`,
      text: `${row.name}'s inquiry is still unanswered.\n\nAnswer it: ${deskLink(adminPaths.lead(row.id))}`,
    },
  };
};

export const taskReminder = (row: TaskReminderRow, now: Date): Reminder => {
  const minutes = Math.round((row.dueAt.getTime() - now.getTime()) / MINUTE_MS);
  return {
    kind: "task_due",
    ref: row.id,
    day: bostonDay(row.dueAt),
    payload: {
      title: minutes > 0 ? `Due in ${minutes} min: ${row.title}` : `Overdue: ${row.title}`,
      body: "Tap to open it.",
      url: row.leadId ? adminPaths.lead(row.leadId) : adminPaths.tasks(),
      tag: `task-${row.id}`,
    },
  };
};

export const nextStepReminder = (row: LeadReminderRow, now: Date): Reminder => ({
  kind: "next_step",
  ref: row.id,
  day: bostonDay(now),
  payload: {
    title: `Next step · ${row.name}`,
    body: row.nextStep ?? "A follow-up is due today.",
    url: adminPaths.lead(row.id),
    tag: `next-${row.id}`,
  },
});

export const coldReminder = (row: LeadReminderRow, now: Date): Reminder => {
  const days = Math.floor((now.getTime() - row.stageChangedAt.getTime()) / DAY_MS);
  const value = row.value ? ` ($${row.value.toLocaleString("en-US")})` : "";
  const title = `${row.name}'s proposal is going cold`;
  return {
    kind: "cold",
    ref: row.id,
    day: bostonWeekStart(now),
    payload: { title, body: `No movement for ${days} days${value}. A nudge?`, url: adminPaths.lead(row.id), tag: `cold-${row.id}` },
    email: {
      subject: `${title}${value}`,
      text: `The proposal to ${row.name} has sat for ${days} days.\n\nOpen it: ${deskLink(adminPaths.lead(row.id))}`,
    },
  };
};

export const digestReminder = (facts: DigestFacts, now: Date): Reminder | null => {
  const { newLeads, unread, overdue, dueToday, cold } = facts;
  if (!newLeads.length && !unread && !overdue && !dueToday && !cold) return null;
  const lines = [
    `${plural(newLeads.length, "new lead")} in the last 24 h`,
    `${unread} unread`,
    `${plural(overdue, "overdue task")}, ${dueToday} due today`,
    `${plural(cold, "proposal")} going cold`,
  ];
  return {
    kind: "digest",
    ref: "digest",
    day: bostonDay(now),
    payload: { title: "Good morning ✦ Ivy Desk", body: lines.slice(0, 3).join(" · "), url: adminPaths.home(), tag: "digest" },
    email: {
      subject: `Ivy Desk · ${plural(newLeads.length, "new lead")}, ${plural(overdue + dueToday, "task")} today`,
      text: [
        ...lines.map((l) => `• ${l}`),
        "",
        ...newLeads.map((l) => `${l.name} — ${projectLabel(l.projectType)}: ${deskLink(adminPaths.lead(l.id))}`),
        "",
        `Open Ivy Desk: ${deskLink(adminPaths.home())}`,
      ].join("\n"),
    },
  };
};

/** Everything due at `now`, before dedupe. */
export const planReminders = (input: ReminderInput, now: Date): Reminder[] => {
  const digest = input.digest ? digestReminder(input.digest, now) : null;
  return [
    ...input.unanswered.map((r) => unansweredReminder(r, now)),
    ...input.dueTasks.map((t) => taskReminder(t, now)),
    ...input.nextSteps.map((r) => nextStepReminder(r, now)),
    ...input.cold.map((r) => coldReminder(r, now)),
    ...(digest ? [digest] : []),
  ];
};

/* ── Reading the database ───────────────────────────────────────────── */

const leadReminderFields = {
  id: leads.id,
  name: contacts.name,
  projectType: leads.projectType,
  createdAt: leads.createdAt,
  nextStep: leads.nextStep,
  nextStepAt: leads.nextStepAt,
  stageChangedAt: leads.stageChangedAt,
  value: leads.value,
};

export async function gatherReminderInput(db: DeskDb, now: Date): Promise<ReminderInput> {
  const ago = (ms: number) => new Date(now.getTime() - ms);
  const leadsWith = () => db.select(leadReminderFields).from(leads).innerJoin(contacts, eq(leads.contactId, contacts.id));

  const [unanswered, dueRows, nextSteps, cold] = await Promise.all([
    leadsWith().where(
      and(
        eq(leads.stage, "new"),
        isNull(leads.handledAt),
        lte(leads.createdAt, ago(UNANSWERED_AFTER_MS)),
        gte(leads.createdAt, ago(UNANSWERED_LOOKBACK_MS)),
      ),
    ),
    db
      .select({ id: tasks.id, title: tasks.title, dueAt: tasks.dueAt, leadId: tasks.leadId })
      .from(tasks)
      .where(
        and(
          isNull(tasks.doneAt),
          isNotNull(tasks.dueAt),
          lte(tasks.dueAt, new Date(now.getTime() + TASK_LEAD_MS)),
          gte(tasks.dueAt, ago(TASK_LOOKBACK_MS)),
        ),
      ),
    leadsWith().where(
      and(
        inArray(leads.stage, ["new", "contacted", "discovery", "proposal"]),
        lte(leads.nextStepAt, now),
        gte(leads.nextStepAt, ago(DAY_MS)),
      ),
    ),
    leadsWith().where(and(eq(leads.stage, "proposal"), lt(leads.stageChangedAt, ago(COLD_AFTER_MS)))),
  ]);

  let digest: DigestFacts | null = null;
  if (isDigestTime(now)) {
    const endOfDay = new Date(now.getTime() + DAY_MS);
    const [newLeads, unread, openTasks] = await Promise.all([
      db
        .select({ id: leads.id, name: contacts.name, projectType: leads.projectType })
        .from(leads)
        .innerJoin(contacts, eq(leads.contactId, contacts.id))
        .where(gte(leads.createdAt, ago(DAY_MS))),
      db.select({ id: leads.id }).from(leads).where(isNull(leads.seenAt)),
      db.select({ dueAt: tasks.dueAt }).from(tasks).where(and(isNull(tasks.doneAt), isNotNull(tasks.dueAt))),
    ]);
    const today = bostonDay(now);
    digest = {
      newLeads,
      unread: unread.length,
      overdue: openTasks.filter((t) => t.dueAt && t.dueAt < now).length,
      dueToday: openTasks.filter((t) => t.dueAt && t.dueAt >= now && t.dueAt < endOfDay && bostonDay(t.dueAt) === today).length,
      cold: cold.length,
    };
  }

  return {
    unanswered,
    dueTasks: dueRows.flatMap((t) => (t.dueAt ? [{ ...t, dueAt: t.dueAt }] : [])),
    nextSteps,
    cold,
    digest,
  };
}

/* ── Sending ────────────────────────────────────────────────────────── */

export interface ReminderRun {
  at: string;
  dryRun: boolean;
  planned: { kind: ReminderKind; ref: string; title: string }[];
  sent: number;
}

/** Reminders already recorded, so a dry run shows only what would really go. */
async function alreadySent(db: DeskDb, plan: Reminder[]): Promise<Set<string>> {
  if (!plan.length) return new Set();
  const rows = await db
    .select({ kind: deskNotifications.kind, ref: deskNotifications.ref, day: deskNotifications.day })
    .from(deskNotifications)
    .where(inArray(deskNotifications.ref, [...new Set(plan.map((r) => r.ref))]));
  return new Set(rows.map((r) => `${r.kind}|${r.ref}|${r.day}`));
}

export async function runReminders(db: DeskDb, now: Date, { dryRun = false } = {}): Promise<ReminderRun> {
  const plan = planReminders(await gatherReminderInput(db, now), now);
  const done = await alreadySent(db, plan);
  const fresh = plan.filter((r) => !done.has(`${r.kind}|${r.ref}|${r.day}`));
  const run: ReminderRun = {
    at: now.toISOString(),
    dryRun,
    planned: fresh.map((r) => ({ kind: r.kind, ref: r.ref, title: r.payload.title })),
    sent: 0,
  };
  if (dryRun) return run;

  for (const reminder of fresh) {
    // Claim it first: a parallel run that loses the insert sends nothing.
    const claimed = await db
      .insert(deskNotifications)
      .values({ kind: reminder.kind, ref: reminder.ref, day: reminder.day })
      .onConflictDoNothing()
      .returning({ id: deskNotifications.id });
    if (!claimed.length) continue;
    await Promise.allSettled([
      pushAll(db, reminder.payload),
      reminder.email ? mailFounders(reminder.email.subject, reminder.email.text) : Promise.resolve(null),
    ]);
    run.sent += 1;
  }
  return run;
}
