/**
 * Ivy Desk's reads (ADR-0050): what every `/admin` page shows. Server-only —
 * Server Components call these directly after `requireAdmin()`.
 */
import { and, asc, count, desc, eq, getTableColumns, gte, ilike, inArray, isNotNull, isNull, lte, or, sql } from "drizzle-orm";

import { PROJECT_TYPES } from "@/data/content/contact";

import type { DeskDb } from "./db/client";
import {
  activities,
  contacts,
  emails,
  leads,
  passkeys,
  pushSubscriptions,
  replyTemplates,
  tasks,
  type Activity,
  type Contact,
  type Email,
  type Lead,
  type Task,
} from "./db/schema";
import { OPEN_STAGES, STAGE_WEIGHT, isStage, type Stage } from "./stages";

/** A lead with the person behind it — what lists and cards show. */
export interface LeadRow {
  id: string;
  ref: string;
  title: string | null;
  projectType: string | null;
  message: string | null;
  source: string | null;
  stage: Stage;
  value: number | null;
  position: number;
  nextStep: string | null;
  nextStepAt: Date | null;
  handledAt: Date | null;
  seenAt: Date | null;
  stageChangedAt: Date;
  createdAt: Date;
  contactId: string;
  contactName: string;
  contactEmail: string;
  company: string | null;
  openTasks: number;
}

const leadRowFields = {
  id: leads.id,
  ref: leads.ref,
  title: leads.title,
  projectType: leads.projectType,
  message: leads.message,
  source: leads.source,
  stage: leads.stage,
  value: leads.value,
  position: leads.position,
  nextStep: leads.nextStep,
  nextStepAt: leads.nextStepAt,
  handledAt: leads.handledAt,
  seenAt: leads.seenAt,
  stageChangedAt: leads.stageChangedAt,
  createdAt: leads.createdAt,
  contactId: contacts.id,
  contactName: contacts.name,
  contactEmail: contacts.email,
  company: contacts.company,
  openTasks: sql<number>`(select count(*)::int from "tasks" t where t.lead_id = "leads"."id" and t.done_at is null)`,
};

const toRow = (r: Omit<LeadRow, "stage"> & { stage: string }): LeadRow => ({
  ...r,
  stage: isStage(r.stage) ? r.stage : "new",
});

export interface LeadFilters {
  q?: string;
  stage?: Stage;
  projectType?: string;
  source?: string;
  unread?: boolean;
  limit?: number;
}

/** The inbox: newest first, filtered. */
export async function listLeads(db: DeskDb, f: LeadFilters = {}): Promise<LeadRow[]> {
  const where = [];
  if (f.stage) where.push(eq(leads.stage, f.stage));
  if (f.projectType) where.push(eq(leads.projectType, f.projectType));
  if (f.source) where.push(eq(leads.source, f.source));
  if (f.unread) where.push(isNull(leads.seenAt));
  if (f.q?.trim()) {
    const like = `%${f.q.trim()}%`;
    where.push(
      or(
        ilike(contacts.name, like),
        ilike(contacts.email, like),
        ilike(contacts.company, like),
        ilike(leads.message, like),
        ilike(leads.title, like),
        ilike(leads.ref, like),
      ),
    );
  }
  const rows = await db
    .select(leadRowFields)
    .from(leads)
    .innerJoin(contacts, eq(leads.contactId, contacts.id))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(leads.createdAt))
    .limit(f.limit ?? 200);
  return rows.map(toRow);
}

/** The kanban: every lead, grouped by stage in column order. Lost/won only from the last 90 days. */
export async function pipelineBoard(db: DeskDb, now = new Date()): Promise<Record<Stage, LeadRow[]>> {
  const since = new Date(now.getTime() - 90 * 86_400_000);
  const rows = await db
    .select(leadRowFields)
    .from(leads)
    .innerJoin(contacts, eq(leads.contactId, contacts.id))
    .where(or(inArray(leads.stage, [...OPEN_STAGES]), gte(leads.stageChangedAt, since)))
    .orderBy(asc(leads.position), desc(leads.createdAt));
  const board: Record<Stage, LeadRow[]> = { new: [], contacted: [], discovery: [], proposal: [], won: [], lost: [] };
  for (const r of rows.map(toRow)) board[r.stage].push(r);
  return board;
}

export interface LeadDetail {
  lead: Lead & { stage: Stage };
  contact: Contact;
  timeline: Activity[];
  emails: Email[];
  tasks: Task[];
  /** The contact's other leads, newest first. */
  related: { id: string; ref: string; stage: Stage; createdAt: Date; projectType: string | null }[];
}

export async function getLead(db: DeskDb, id: string): Promise<LeadDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [row] = await db
    .select({ lead: leads, contact: contacts })
    .from(leads)
    .innerJoin(contacts, eq(leads.contactId, contacts.id))
    .where(eq(leads.id, id));
  if (!row) return null;
  const [timeline, thread, todo, related] = await Promise.all([
    db.select().from(activities).where(eq(activities.leadId, id)).orderBy(desc(activities.createdAt)).limit(200),
    db.select().from(emails).where(eq(emails.leadId, id)).orderBy(asc(emails.createdAt)),
    db.select().from(tasks).where(eq(tasks.leadId, id)).orderBy(sql`${tasks.doneAt} is not null`, asc(tasks.dueAt)),
    db
      .select({ id: leads.id, ref: leads.ref, stage: leads.stage, createdAt: leads.createdAt, projectType: leads.projectType })
      .from(leads)
      .where(and(eq(leads.contactId, row.contact.id), sql`${leads.id} <> ${id}`))
      .orderBy(desc(leads.createdAt)),
  ]);
  return {
    lead: { ...row.lead, stage: isStage(row.lead.stage) ? row.lead.stage : "new" },
    contact: row.contact,
    timeline,
    emails: thread,
    tasks: todo,
    related: related.map((r) => ({ ...r, stage: isStage(r.stage) ? r.stage : "new" })),
  };
}

export interface ContactRow extends Contact {
  leadCount: number;
  wonValue: number;
}

export async function listContacts(db: DeskDb, q?: string): Promise<ContactRow[]> {
  const like = q?.trim() ? `%${q.trim()}%` : null;
  return db
    .select({
      ...getTableColumns(contacts),
      // Spelled out: with one table in FROM, drizzle drops the table names, and
      // an unqualified "id" inside the subquery would mean the lead's own id.
      leadCount: sql<number>`(select count(*)::int from "leads" l where l.contact_id = "contacts"."id")`,
      wonValue: sql<number>`(select coalesce(sum(l.value), 0)::int from "leads" l where l.contact_id = "contacts"."id" and l.stage = 'won')`,
    })
    .from(contacts)
    .where(like ? or(ilike(contacts.name, like), ilike(contacts.email, like), ilike(contacts.company, like)) : undefined)
    .orderBy(desc(contacts.lastActivityAt))
    .limit(300);
}

export async function getContact(
  db: DeskDb,
  id: string,
): Promise<{ contact: Contact; leads: LeadRow[]; timeline: Activity[] } | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [contact] = await db.select().from(contacts).where(eq(contacts.id, id));
  if (!contact) return null;
  const [rows, timeline] = await Promise.all([
    db
      .select(leadRowFields)
      .from(leads)
      .innerJoin(contacts, eq(leads.contactId, contacts.id))
      .where(eq(leads.contactId, id))
      .orderBy(desc(leads.createdAt)),
    db.select().from(activities).where(eq(activities.contactId, id)).orderBy(desc(activities.createdAt)).limit(200),
  ]);
  return { contact, leads: rows.map(toRow), timeline };
}

export interface TaskRow extends Task {
  leadRef: string | null;
  contactName: string | null;
}

/** Every task with its lead, open first by due date, then the last 50 done. */
export async function listTasks(db: DeskDb): Promise<{ open: TaskRow[]; done: TaskRow[] }> {
  const base = () =>
    db
      .select({
        ...getTableColumns(tasks),
        leadRef: leads.ref,
        contactName: contacts.name,
      })
      .from(tasks)
      .leftJoin(leads, eq(tasks.leadId, leads.id))
      .leftJoin(contacts, eq(leads.contactId, contacts.id));
  const [open, done] = await Promise.all([
    base().where(isNull(tasks.doneAt)).orderBy(sql`${tasks.dueAt} is null`, asc(tasks.dueAt), desc(tasks.createdAt)),
    base().where(isNotNull(tasks.doneAt)).orderBy(desc(tasks.doneAt)).limit(50),
  ]);
  return { open, done };
}

export interface CalendarItem {
  kind: "next_step" | "task";
  id: string;
  leadId: string | null;
  title: string;
  at: Date;
  done: boolean;
}

/** Next steps and task due dates inside `[from, to)`. */
export async function calendarItems(db: DeskDb, from: Date, to: Date): Promise<CalendarItem[]> {
  const [steps, due] = await Promise.all([
    db
      .select({ id: leads.id, at: leads.nextStepAt, step: leads.nextStep, name: contacts.name, stage: leads.stage })
      .from(leads)
      .innerJoin(contacts, eq(leads.contactId, contacts.id))
      .where(and(gte(leads.nextStepAt, from), lte(leads.nextStepAt, to))),
    db
      .select({ id: tasks.id, leadId: tasks.leadId, at: tasks.dueAt, title: tasks.title, doneAt: tasks.doneAt })
      .from(tasks)
      .where(and(gte(tasks.dueAt, from), lte(tasks.dueAt, to))),
  ]);
  return [
    ...steps.flatMap((s) =>
      s.at
        ? [{ kind: "next_step" as const, id: `step-${s.id}`, leadId: s.id, title: `${s.name}: ${s.step ?? "Next step"}`, at: s.at, done: s.stage === "won" || s.stage === "lost" }]
        : [],
    ),
    ...due.flatMap((t) =>
      t.at ? [{ kind: "task" as const, id: t.id, leadId: t.leadId, title: t.title, at: t.at, done: Boolean(t.doneAt) }] : [],
    ),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());
}

export interface TodaySummary {
  newThisWeek: number;
  unread: number;
  openValue: number;
  weightedValue: number;
  winRate: number | null;
  /** Median hours from a lead landing to its first reply, last 90 days. */
  medianResponseHours: number | null;
  overdueTasks: TaskRow[];
  dueToday: TaskRow[];
  latest: LeadRow[];
  goingCold: LeadRow[];
}

/** The Today page in one call. */
export async function todaySummary(db: DeskDb, now = new Date()): Promise<TodaySummary> {
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000);
  const ninetyAgo = new Date(now.getTime() - 90 * 86_400_000);
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);

  const [[week], [unread], open, closed, responses, taskList, latest, board] = await Promise.all([
    db.select({ n: count() }).from(leads).where(gte(leads.createdAt, weekAgo)),
    db.select({ n: count() }).from(leads).where(isNull(leads.seenAt)),
    db.select({ stage: leads.stage, value: leads.value }).from(leads).where(inArray(leads.stage, [...OPEN_STAGES])),
    db.select({ stage: leads.stage }).from(leads).where(and(inArray(leads.stage, ["won", "lost"]), gte(leads.stageChangedAt, ninetyAgo))),
    db
      .select({ hours: sql<number>`extract(epoch from (${leads.handledAt} - ${leads.createdAt})) / 3600` })
      .from(leads)
      .where(and(isNotNull(leads.handledAt), gte(leads.createdAt, ninetyAgo))),
    listTasks(db),
    listLeads(db, { limit: 6 }),
    pipelineBoard(db, now),
  ]);

  const openValue = open.reduce((s, l) => s + (l.value ?? 0), 0);
  const weightedValue = Math.round(
    open.reduce((s, l) => s + (l.value ?? 0) * (isStage(l.stage) ? STAGE_WEIGHT[l.stage] : 0), 0),
  );
  const won = closed.filter((c) => c.stage === "won").length;
  const hours = responses.map((r) => Number(r.hours)).sort((a, b) => a - b);
  const coldCutoff = now.getTime() - 7 * 86_400_000;

  return {
    newThisWeek: week.n,
    unread: unread.n,
    openValue,
    weightedValue,
    winRate: closed.length ? won / closed.length : null,
    medianResponseHours: hours.length ? hours[Math.floor(hours.length / 2)] : null,
    overdueTasks: taskList.open.filter((t) => t.dueAt && t.dueAt < now),
    dueToday: taskList.open.filter((t) => t.dueAt && t.dueAt >= now && t.dueAt <= endOfDay),
    latest,
    goingCold: board.proposal.filter((l) => l.stageChangedAt.getTime() < coldCutoff),
  };
}

export interface SearchHit {
  kind: "lead" | "contact";
  id: string;
  title: string;
  subtitle: string;
}

/** ⌘K: leads and contacts matching `q`, a few of each. */
export async function search(db: DeskDb, q: string): Promise<SearchHit[]> {
  const term = q.trim();
  if (!term) return [];
  const [leadHits, contactHits] = await Promise.all([
    listLeads(db, { q: term, limit: 6 }),
    listContacts(db, term),
  ]);
  return [
    ...leadHits.map((l) => ({
      kind: "lead" as const,
      id: l.id,
      title: l.title ?? `${l.contactName} — ${PROJECT_TYPES.find((t) => t.value === l.projectType)?.label ?? "Lead"}`,
      subtitle: `${l.ref} · ${l.stage}`,
    })),
    ...contactHits.slice(0, 6).map((c) => ({
      kind: "contact" as const,
      id: c.id,
      title: c.name,
      subtitle: [c.company, c.email].filter(Boolean).join(" · "),
    })),
  ];
}

export const listTemplates = (db: DeskDb) =>
  db.select().from(replyTemplates).orderBy(asc(replyTemplates.position), asc(replyTemplates.createdAt));

export const listPasskeys = (db: DeskDb) =>
  db
    .select({ id: passkeys.id, label: passkeys.label, createdAt: passkeys.createdAt, lastUsedAt: passkeys.lastUsedAt })
    .from(passkeys)
    .orderBy(desc(passkeys.createdAt));

export const listDevices = (db: DeskDb) =>
  db
    .select({ endpoint: pushSubscriptions.endpoint, label: pushSubscriptions.label, createdAt: pushSubscriptions.createdAt })
    .from(pushSubscriptions)
    .orderBy(desc(pushSubscriptions.createdAt));

/** Unread count for the nav badge and the tab title. */
export async function unreadCount(db: DeskDb): Promise<number> {
  const [row] = await db.select({ n: count() }).from(leads).where(isNull(leads.seenAt));
  return row.n;
}
