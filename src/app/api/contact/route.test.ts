import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { DeskDb } from "@/lib/desk/db/client";
import { contacts, leads } from "@/lib/desk/db/schema";
import { createTestDb } from "@/lib/desk/test-db";

const db = vi.hoisted(() => ({ current: null as DeskDb | null }));
vi.mock("@/lib/desk/db/client", () => ({ getDeskDb: () => db.current }));

// Alerts run in `after()`: here it runs the task at once, and the alert itself is a spy.
const alertNewLead = vi.hoisted(() => vi.fn());
vi.mock("@/lib/desk/alerts", () => ({ alertNewLead }));
const after = vi.hoisted(() => vi.fn((task: () => unknown) => void task()));
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after,
}));

const isBotRequest = vi.hoisted(() => vi.fn(async () => false));
vi.mock("@/lib/botid/server", () => ({ isBotRequest }));

const { POST } = await import("./route");

const body = {
  projectType: "website",
  name: "Alex Morgan",
  email: "alex@example.com",
  message: "We need a new website for the bakery.",
  source: "linkedin",
  key: "0f8c2a3e-1b2c-4d5e-8f90-123456789abc",
  page: "/contact?utm_source=newsletter&utm_medium=email",
  referrer: "https://www.linkedin.com/",
  company: "",
};

const post = (payload: unknown) =>
  POST(
    new NextRequest("http://localhost/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": "Mozilla/5.0 (iPhone)" },
      body: JSON.stringify(payload),
    }),
    { params: Promise.resolve({}) },
  );

const refOf = async (res: Response) => ((await res.json()) as { data: { ref: string } }).data.ref;

describe("POST /api/contact (ADR-0050)", () => {
  beforeEach(async () => {
    db.current = await createTestDb();
  });
  afterEach(() => {
    db.current = null;
    alertNewLead.mockReset();
    after.mockClear();
    isBotRequest.mockResolvedValue(false);
  });

  it("stores the lead with its source, UTM tags and device, then alerts", async () => {
    const res = await post(body);
    expect(res.status).toBe(200);
    const ref = await refOf(res);
    expect(ref).toMatch(/^NOC-[A-Z2-9]{6}$/);

    const [lead] = await db.current!.select().from(leads);
    expect(lead).toMatchObject({ ref, source: "linkedin", device: "iPhone", stage: "new", projectType: "website" });
    expect(lead.origin).toEqual({
      page: body.page,
      referrer: body.referrer,
      utm: { utm_source: "newsletter", utm_medium: "email" },
    });
    expect(alertNewLead).toHaveBeenCalledTimes(1);
    expect(alertNewLead.mock.calls[0][1]).toMatchObject({ leadId: lead.id, ref, name: "Alex Morgan" });
  });

  it("stores a retried send once and answers with the same reference", async () => {
    const first = await refOf(await post(body));
    const again = await refOf(await post(body));
    expect(again).toBe(first);
    expect(await db.current!.select().from(leads)).toHaveLength(1);
    expect(alertNewLead).toHaveBeenCalledTimes(1);
  });

  it("drops a filled honeypot or a BotID bot without storing or alerting", async () => {
    expect((await post({ ...body, company: "Spam Inc" })).status).toBe(200);
    isBotRequest.mockResolvedValue(true);
    expect((await post(body)).status).toBe(200);
    expect(await db.current!.select().from(contacts)).toHaveLength(0);
    expect(alertNewLead).not.toHaveBeenCalled();
  });

  it("refuses what the form itself would refuse", async () => {
    expect((await post({ ...body, message: "short" })).status).toBe(400);
  });
});
