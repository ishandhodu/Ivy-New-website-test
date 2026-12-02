/**
 * Ivy Desk's writes (ADR-0050). Every change that matters lands on the
 * timeline, so a lead's history reads top to bottom. Server-only — called by
 * the `/api/admin/*` routes after `assertAdmin()`.
 */
import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";

import { PROJECT_TYPE_VALUES } from "@/data/content/contact";

import type { DeskDb } from "./db/client";
import { activities, contacts, leads, tasks, type ActivityKind } from "./db/schema";
import { STAGE_VALUES, stageLabel, type Stage } from "./stages";

const touch = (db: DeskDb, contactId: string, at = new Date()) =>
  db.update(contacts).set({ lastActivityAt: at }).where(eq(contacts.id, contactId));

export async function logActivity(
  db: DeskDb,
  a: { contactId: string; leadId?: string | null; kind: ActivityKind; body: string; meta?: Record<string, string> },
): Promise<void> {
  await db.insert(activities).values({ ...a, leadId: a.leadId ?? null });
  await touch(db, a.contactId);
}

const leadOwner = async (db: DeskDb, leadId: string) => {
  const [row] = await db
    .select({ contactId: leads.contactId, stage: leads.stage, handledAt: leads.handledAt })
    .from(leads)
    .where(eq(leads.id, leadId));
  return row ?? null;
};

/** What the lead page and the kanban may change. Every field optional. */
export const leadPatchSchema = z.object({
  stage: z.enum(STAGE_VALUES).optional(),
  /** New order inside the (possibly new) column. */
  position: z.number().int().optional(),
  title: z.string().trim().max(160).nullable().optional(),
  projectType: z.enum(PROJECT_TYPE_VALUES).nullable().optional(),
  value: z.number().int().min(0).max(10_000_000).nullable().optional(),
  lostReason: z.string().trim().max(300).nullable().optional(),
  nextStep: z.string().trim().max(200).nullable().optional(),
  nextStepAt: z.coerce.date().nullable().optional(),
  /** Mark answered / unanswered by hand (stops the "unanswered" reminder). */
  handled: z.boolean().optional(),
  /** Mark read / unread. */
  seen: z.boolean().optional(),
});
export type LeadPatch = z.infer<typeof leadPatchSchema>;

export async function updateLead(db: DeskDb, leadId: string, patch: LeadPatch): Promise<boolean> {
  const owner = await leadOwner(db, leadId);
  if (!owner) return false;
  const now = new Date();
  const set: Partial<typeof leads.$inferInsert> = { updatedAt: now };
  const notes: string[] = [];

  if (patch.stage && patch.stage !== owner.stage) {
    set.stage = patch.stage;
    set.stageChangedAt = now;
    set.closedAt = patch.stage === "won" || patch.stage === "lost" ? now : null;
    // Moving past "new" means someone dealt with it.
    if (patch.stage !== "new" && !owner.handledAt) set.handledAt = now;
    await logActivity(db, {
      contactId: owner.contactId,
      leadId,
      kind: "stage",
      body: `${stageLabel(owner.stage)} → ${stageLabel(patch.stage)}`,
      meta: { from: owner.stage, to: patch.stage },
    });
  }
  if (patch.position !== undefined) set.position = patch.position;
  if (patch.title !== undefined) set.title = patch.title;
  if (patch.projectType !== undefined) set.projectType = patch.projectType;
  if (patch.value !== undefined) {
    set.value = patch.value;
    notes.push(patch.value === null ? "value cleared" : `value set to $${patch.value.toLocaleString("en-US")}`);
  }
  if (patch.lostReason !== undefined) set.lostReason = patch.lostReason;
  if (patch.nextStep !== undefined) set.nextStep = patch.nextStep;
  if (patch.nextStepAt !== undefined) {
    set.nextStepAt = patch.nextStepAt;
    if (patch.nextStepAt) notes.push(`next step ${patch.nextStepAt.toISOString().slice(0, 10)}`);
  }
  if (patch.handled !== undefined) set.handledAt = patch.handled ? (owner.handledAt ?? now) : null;
  if (patch.seen !== undefined) set.seenAt = patch.seen ? now : null;

  await db.update(leads).set(set).where(eq(leads.id, leadId));
  if (notes.length) {
    await logActivity(db, { contactId: owner.contactId, leadId, kind: "edit", body: notes.join(" · ") });
  }
  return true;
}

/** Opening a lead marks it read (only the first time). */
export async function markSeen(db: DeskDb, leadId: string): Promise<void> {
  await db.update(leads).set({ seenAt: new Date() }).where(and(eq(leads.id, leadId), isNull(leads.seenAt)));
}

export async function addNote(db: DeskDb, leadId: string, body: string): Promise<boolean> {
  const owner = await leadOwner(db, leadId);
  if (!owner) return false;
  await logActivity(db, { contactId: owner.contactId, leadId, kind: "note", body });
  return true;
}

export const contactPatchSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  company: z.string().trim().max(160).nullable().optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  website: z.string().trim().max(300).nullable().optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
});

export async function updateContact(
  db: DeskDb,
  id: string,
  patch: z.infer<typeof contactPatchSchema>,
): Promise<boolean> {
  const rows = await db.update(contacts).set(patch).where(eq(contacts.id, id)).returning({ id: contacts.id });
  return rows.length > 0;
}

export const taskInputSchema = z.object({
  title: z.string().trim().min(1).max(200),
  leadId: z.uuid().nullable().optional(),
  dueAt: z.coerce.date().nullable().optional(),
});

export async function createTask(db: DeskDb, input: z.infer<typeof taskInputSchema>): Promise<string> {
  const [row] = await db
    .insert(tasks)
    .values({ title: input.title, leadId: input.leadId ?? null, dueAt: input.dueAt ?? null })
    .returning({ id: tasks.id });
  return row.id;
}

export const taskPatchSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  dueAt: z.coerce.date().nullable().optional(),
  done: z.boolean().optional(),
});

export async function updateTask(db: DeskDb, id: string, patch: z.infer<typeof taskPatchSchema>): Promise<boolean> {
  const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
  if (!task) return false;
  const set: Partial<typeof tasks.$inferInsert> = {};
  if (patch.title !== undefined) set.title = patch.title;
  if (patch.dueAt !== undefined) set.dueAt = patch.dueAt;
  if (patch.done !== undefined) set.doneAt = patch.done ? (task.doneAt ?? new Date()) : null;
  await db.update(tasks).set(set).where(eq(tasks.id, id));
  if (patch.done && !task.doneAt && task.leadId) {
    const owner = await leadOwner(db, task.leadId);
    if (owner) await logActivity(db, { contactId: owner.contactId, leadId: task.leadId, kind: "task", body: `Done: ${task.title}` });
  }
  return true;
}

export async function deleteTask(db: DeskDb, id: string): Promise<void> {
  await db.delete(tasks).where(eq(tasks.id, id));
}

/** Manual lead: same path as the form, minus BotID and alerts. */
export const manualLeadSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.email().max(180),
  company: z.string().trim().max(160).optional(),
  title: z.string().trim().max(160).optional(),
  projectType: z.enum(PROJECT_TYPE_VALUES).optional(),
  message: z.string().trim().max(5000).optional(),
  value: z.number().int().min(0).max(10_000_000).optional(),
  stage: z.enum(STAGE_VALUES).optional(),
});

/** Fill `{name}`, `{first}` and `{project}` in a reply template. */
export const fillTemplate = (text: string, vars: { name: string; project: string }): string =>
  text
    .replaceAll("{name}", vars.name)
    .replaceAll("{first}", vars.name.split(/\s+/)[0] ?? vars.name)
    .replaceAll("{project}", vars.project);

/** Number of leads per stage — cheap, for nav counts. */
export async function stageCounts(db: DeskDb): Promise<Record<Stage, number>> {
  const rows = await db.select({ stage: leads.stage, n: sql<number>`count(*)::int` }).from(leads).groupBy(leads.stage);
  const out: Record<Stage, number> = { new: 0, contacted: 0, discovery: 0, proposal: 0, won: 0, lost: 0 };
  for (const r of rows) if (r.stage in out) out[r.stage as Stage] = r.n;
  return out;
}

/** A ready reply as the settings page edits it. */
export const templateSchema = z.object({
  title: z.string().trim().min(1).max(80),
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(10_000),
});

export const templatePatchSchema = templateSchema.partial().extend({
  position: z.number().int().min(0).max(1000).optional(),
});
