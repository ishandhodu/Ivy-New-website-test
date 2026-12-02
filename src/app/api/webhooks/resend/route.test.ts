import { createHmac } from "node:crypto";

import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { DeskDb } from "@/lib/desk/db/client";
import { activities, emails, leads } from "@/lib/desk/db/schema";
import { saveLead } from "@/lib/desk/save-lead";
import { createTestDb } from "@/lib/desk/test-db";

const testDb = vi.hoisted(() => ({ current: null as DeskDb | null }));
vi.mock("@/lib/desk/db/client", () => ({ getDeskDb: () => testDb.current }));
const pushAll = vi.hoisted(() => vi.fn());
vi.mock("@/lib/desk/push", () => ({ pushAll }));

// Svix-style secret: `whsec_` + base64 key.
const KEY = Buffer.from("ivy-desk-test-signing-key-32bytes!");
const SECRET = `whsec_${KEY.toString("base64")}`;

const signed = (payload: string, id = "msg_1", ts = Math.floor(Date.now() / 1000).toString()) => ({
  "svix-id": id,
  "svix-timestamp": ts,
  "svix-signature": `v1,${createHmac("sha256", KEY).update(`${id}.${ts}.${payload}`).digest("base64")}`,
});

const received = (leadId: string) => ({
  object: "email" as const,
  id: "em_1",
  to: [`lead+${leadId}@reply.ivy-dev.com`],
  from: "Alex Morgan <alex@example.com>",
  created_at: new Date().toISOString(),
  subject: "Re: your website project",
  bcc: null,
  cc: null,
  reply_to: null,
  received_for: [],
  html: null,
  text: "Yes — Thursday works!\n\nOn Tue, Dec 2, 2026 Ivy Devs wrote:\n> Would Thursday work?",
  headers: {},
  message_id: "<abc@mail.example.com>",
  attachments: [],
});

const post = async (payload: string, headers: Record<string, string>) => {
  const { POST } = await import("./route");
  return POST(
    new NextRequest("https://ivy-dev.example/api/webhooks/resend", { method: "POST", headers, body: payload }),
    { params: Promise.resolve({}) },
  );
};

describe("POST /api/webhooks/resend (ADR-0050)", () => {
  let leadId: string;
  beforeEach(async () => {
    vi.resetModules();
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("RESEND_WEBHOOK_SECRET", SECRET);
    testDb.current = await createTestDb();
    leadId = (await saveLead(testDb.current, { ref: "NOC-WEBHK1", name: "Alex Morgan", email: "alex@example.com" })).leadId;
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    pushAll.mockReset();
  });

  const event = JSON.stringify({ type: "email.received", created_at: "", data: { email_id: "em_1", message_id: "<abc@mail.example.com>" } });

  it("refuses an unsigned or forged delivery", async () => {
    expect((await post(event, {})).status).toBe(401);
    expect((await post(event, { ...signed(event), "svix-signature": "v1,AAAA" })).status).toBe(401);
  });

  it("threads a reply onto its lead once, marks it unread and pings the founders", async () => {
    // Resend's SDK reads the received e-mail over fetch: answer it here.
    const realFetch = globalThis.fetch;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) =>
        String(input).includes("/emails/receiving/em_1")
          ? new Response(JSON.stringify(received(leadId)), { headers: { "content-type": "application/json" } })
          : realFetch(input, init),
      ),
    );

    const res = await post(event, signed(event));
    expect(res.status).toBe(200);
    expect(await post(event, signed(event, "msg_2"))).toHaveProperty("status", 200);

    const db = testDb.current!;
    const thread = await db.select().from(emails);
    expect(thread).toHaveLength(1);
    expect(thread[0]).toMatchObject({ leadId, direction: "in", text: "Yes — Thursday works!", fromAddress: "alex@example.com" });
    expect((await db.select().from(activities)).some((a) => a.kind === "email_in")).toBe(true);
    expect((await db.select().from(leads))[0].seenAt).toBeNull();
    expect(pushAll).toHaveBeenCalledTimes(1);
  });

  it("ignores other event types", async () => {
    const other = JSON.stringify({ type: "email.delivered", created_at: "", data: {} });
    const res = await post(other, signed(other));
    expect(await res.json()).toEqual({ data: { ignored: "email.delivered" } });
  });
});
