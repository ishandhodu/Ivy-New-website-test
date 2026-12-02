import { beforeEach, describe, expect, it } from "vitest";

import type { DeskDb } from "./db/client";
import { addNote, createTask, fillTemplate, updateLead, updateTask } from "./mutations";
import { getLead, listContacts, listLeads, listTemplates, pipelineBoard, search, todaySummary } from "./queries";
import { deviceFrom, saveLead } from "./save-lead";
import { createTestDb } from "./test-db";

const form = (over: Partial<Parameters<typeof saveLead>[1]> = {}) => ({
  ref: `NOC-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
  name: "Alex Morgan",
  email: "Alex@Example.com",
  projectType: "website",
  message: "We need a new site for our bakery.",
  source: "google",
  ...over,
});

describe("Ivy Desk data layer (ADR-0050)", () => {
  let db: DeskDb;
  beforeEach(async () => {
    db = await createTestDb();
  });

  it("seeds four reply templates", async () => {
    expect(await listTemplates(db)).toHaveLength(4);
  });

  it("stores a lead once per key and reuses the contact by e-mail", async () => {
    const a = await saveLead(db, form({ key: "k-12345678" }));
    const again = await saveLead(db, form({ key: "k-12345678" }));
    expect(again).toMatchObject({ duplicate: true, leadId: a.leadId, ref: a.ref });

    const b = await saveLead(db, form({ email: "alex@example.com", company: "Crumbs" }));
    expect(b.contactId).toBe(a.contactId);
    expect(await listLeads(db)).toHaveLength(2);

    const detail = await getLead(db, a.leadId);
    expect(detail?.contact.email).toBe("alex@example.com");
    expect(detail?.contact.company).toBe("Crumbs");
    expect(detail?.lead.source).toBe("google");
    expect(detail?.timeline[0].kind).toBe("created");
    expect(detail?.related).toHaveLength(1);
  });

  it("moves stages, logs the timeline and marks the lead handled", async () => {
    const { leadId } = await saveLead(db, form());
    await updateLead(db, leadId, { stage: "proposal", value: 8000 });
    await addNote(db, leadId, "Sent the proposal PDF");
    const detail = await getLead(db, leadId);
    expect(detail?.lead.stage).toBe("proposal");
    expect(detail?.lead.handledAt).toBeInstanceOf(Date);
    expect(detail?.timeline.map((t) => t.kind)).toEqual(expect.arrayContaining(["stage", "note", "edit", "created"]));
    const board = await pipelineBoard(db);
    expect(board.proposal.map((l) => l.id)).toEqual([leadId]);
  });

  it("summarises today: unread, pipeline value, overdue tasks", async () => {
    const { leadId } = await saveLead(db, form());
    await updateLead(db, leadId, { stage: "discovery", value: 10000 });
    const taskId = await createTask(db, { title: "Send recap", leadId, dueAt: new Date(Date.now() - 3600_000) });
    const today = await todaySummary(db);
    expect(today.unread).toBe(1);
    expect(today.openValue).toBe(10000);
    expect(today.weightedValue).toBe(4000);
    expect(today.overdueTasks.map((t) => t.id)).toEqual([taskId]);
    expect(today.medianResponseHours).not.toBeNull();

    await updateTask(db, taskId, { done: true });
    expect((await todaySummary(db)).overdueTasks).toHaveLength(0);
    expect((await getLead(db, leadId))?.timeline.some((t) => t.kind === "task")).toBe(true);
  });

  it("counts each contact's leads and won value", async () => {
    const a = await saveLead(db, form());
    await saveLead(db, form());
    await saveLead(db, form({ email: "other@example.com", name: "Other" }));
    await updateLead(db, a.leadId, { stage: "won", value: 5000 });
    const rows = await listContacts(db);
    const alex = rows.find((c) => c.email === "alex@example.com");
    expect(alex).toMatchObject({ leadCount: 2, wonValue: 5000 });
    expect(rows.find((c) => c.email === "other@example.com")).toMatchObject({ leadCount: 1, wonValue: 0 });
  });

  it("finds leads and contacts for ⌘K", async () => {
    await saveLead(db, form({ name: "Jordan Lee", email: "jordan@acme.io", company: "Acme" }));
    const hits = await search(db, "acme");
    expect(hits.map((h) => h.kind).sort()).toEqual(["contact", "lead"]);
  });

  it("fills templates and reads devices", () => {
    expect(fillTemplate("Hi {first}, re {project} — {name}", { name: "Alex Morgan", project: "Website" })).toBe(
      "Hi Alex, re Website — Alex Morgan",
    );
    expect(deviceFrom("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)")).toBe("iPhone");
  });
});
