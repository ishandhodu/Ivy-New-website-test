/**
 * Ivy Desk's tables (ADR-0050): who got in touch, the deal each inquiry
 * became, everything that happened to it, and the desk's own plumbing
 * (sign-in, alerts, reminders).
 *
 * After changing this file: `yarn db:generate` writes the migration into
 * `drizzle/`; commit it with the change. Migrations stay additive — one
 * database may serve production and preview.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/** One person or company, however many times they get in touch. Matched by e-mail. */
export const contacts = pgTable("contacts", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  /** Lower-cased. Unique: the match key for repeat inquiries and inbound mail. */
  email: text("email").notNull().unique(),
  company: text("company"),
  phone: text("phone"),
  website: text("website"),
  tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
  notes: text("notes"),
  createdAt: createdAt(),
  lastActivityAt: timestamp("last_activity_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Where a visitor came from: the page, referrer and UTM tags, when known. */
export interface LeadOrigin {
  page?: string;
  referrer?: string;
  utm?: Record<string, string>;
}

/**
 * One inquiry and the deal it became. A contact-form send creates one; a
 * founder can also add one by hand (`origin = manual`).
 */
export const leads = pgTable(
  "leads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** The `NOC-XXXXXX` reference the visitor saw. */
    ref: text("ref").notNull().unique(),
    /** Made per send, so a retried request is stored once. */
    key: text("key").unique(),
    contactId: uuid("contact_id")
      .notNull()
      .references(() => contacts.id, { onDelete: "cascade" }),
    title: text("title"),
    projectType: text("project_type"),
    message: text("message"),
    /** "How did you hear about us?" (`LEAD_SOURCES`), or `manual`. */
    source: text("source"),
    origin: jsonb("origin").$type<LeadOrigin>(),
    device: text("device"),
    stage: text("stage").notNull().default("new"),
    /** Internal estimate in whole dollars. Never shown on the public site. */
    value: integer("value"),
    lostReason: text("lost_reason"),
    /** Order inside its kanban column, lowest first. */
    position: integer("position").notNull().default(0),
    nextStepAt: timestamp("next_step_at", { withTimezone: true }),
    nextStep: text("next_step"),
    /** First reply / acknowledgement: stops the "unanswered" reminder. */
    handledAt: timestamp("handled_at", { withTimezone: true }),
    /** When a founder last opened it — unread = `seenAt` is null. */
    seenAt: timestamp("seen_at", { withTimezone: true }),
    stageChangedAt: timestamp("stage_changed_at", { withTimezone: true }).notNull().defaultNow(),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("leads_created_at_idx").on(t.createdAt),
    index("leads_contact_idx").on(t.contactId),
    index("leads_stage_idx").on(t.stage, t.position),
    index("leads_next_step_idx").on(t.nextStepAt),
  ],
);

export const ACTIVITY_KINDS = [
  "created",
  "note",
  "stage",
  "email_out",
  "email_in",
  "task",
  "edit",
] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

/** The timeline: every note, stage move, e-mail and finished task. */
export const activities = pgTable(
  "activities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    contactId: uuid("contact_id")
      .notNull()
      .references(() => contacts.id, { onDelete: "cascade" }),
    leadId: uuid("lead_id").references(() => leads.id, { onDelete: "set null" }),
    kind: text("kind").$type<ActivityKind>().notNull(),
    body: text("body").notNull(),
    /** Optional structured detail, e.g. `{ from, to }` for a stage move. */
    meta: jsonb("meta").$type<Record<string, string>>(),
    createdAt: createdAt(),
  },
  (t) => [index("activities_lead_idx").on(t.leadId, t.createdAt)],
);

/** Every e-mail sent from or received into the desk, threaded per lead. */
export const emails = pgTable(
  "emails",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    leadId: uuid("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    direction: text("direction").$type<"in" | "out">().notNull(),
    /** RFC 5322 Message-ID, for `In-Reply-To` threading. Unique: a webhook retry is stored once. */
    messageId: text("message_id").unique(),
    inReplyTo: text("in_reply_to"),
    fromAddress: text("from_address").notNull(),
    toAddress: text("to_address").notNull(),
    subject: text("subject").notNull(),
    text: text("text").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("emails_lead_idx").on(t.leadId, t.createdAt)],
);

/** Follow-ups: optionally tied to a lead, optionally due. */
export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    leadId: uuid("lead_id").references(() => leads.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    dueAt: timestamp("due_at", { withTimezone: true }),
    doneAt: timestamp("done_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("tasks_due_idx").on(t.doneAt, t.dueAt)],
);

/** Ready replies, with `{name}`, `{first}` and `{project}` filled per lead. */
export const replyTemplates = pgTable("reply_templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  position: integer("position").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Sign-in attempts, for the lockout (`lib/admin/throttle.ts`). */
export const adminLoginAttempts = pgTable(
  "admin_login_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ip: text("ip").notNull(),
    ok: boolean("ok").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("admin_login_attempts_created_idx").on(t.createdAt)],
);

/** Registered passkeys (Face ID / Touch ID / security keys) for the shared sign-in. */
export const passkeys = pgTable("passkeys", {
  /** The credential id, base64url. */
  id: text("id").primaryKey(),
  publicKey: text("public_key").notNull(),
  counter: integer("counter").notNull().default(0),
  transports: text("transports").array().notNull().default(sql`'{}'::text[]`),
  /** "Viraj's iPhone" — chosen when registering. */
  label: text("label").notNull(),
  createdAt: createdAt(),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
});

/** Devices that turned alerts on. */
export const pushSubscriptions = pgTable("push_subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  label: text("label"),
  createdAt: createdAt(),
});

/**
 * Every reminder already sent, so none goes twice: the cron inserts the row
 * first and sends only when the insert went in. `day` is the Boston day.
 */
export const deskNotifications = pgTable(
  "desk_notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: text("kind").notNull(),
    ref: text("ref").notNull(),
    day: date("day", { mode: "string" }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [unique("desk_notifications_kind_ref_day_key").on(t.kind, t.ref, t.day)],
);

export type Contact = typeof contacts.$inferSelect;
export type Lead = typeof leads.$inferSelect;
export type Activity = typeof activities.$inferSelect;
export type Email = typeof emails.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type ReplyTemplate = typeof replyTemplates.$inferSelect;
export type Passkey = typeof passkeys.$inferSelect;
