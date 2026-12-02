import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { DeskDb } from "@/lib/desk/db/client";
import { createTestDb } from "@/lib/desk/test-db";

const testDb = vi.hoisted(() => ({ current: null as DeskDb | null }));
vi.mock("@/lib/desk/db/client", () => ({ getDeskDb: () => testDb.current }));

const SECRET = "s".repeat(48);
const ctx = { params: Promise.resolve({}) };
const call = async (authorization?: string, query = "") => {
  const { GET } = await import("./route");
  const headers = authorization ? { authorization } : undefined;
  return GET(new NextRequest(`https://ivy-dev.example/api/cron/reminders${query}`, { headers }), ctx);
};

describe("GET /api/cron/reminders (ADR-0050)", () => {
  beforeEach(async () => {
    vi.resetModules();
    vi.stubEnv("CRON_SECRET", SECRET);
    testDb.current = await createTestDb();
  });
  afterEach(() => vi.unstubAllEnvs());

  it("answers 401 without the secret, with a wrong one, or when none is set", async () => {
    expect((await call()).status).toBe(401);
    expect((await call(`Bearer ${SECRET}x`)).status).toBe(401);
    expect((await call(SECRET)).status).toBe(401);

    vi.resetModules();
    vi.stubEnv("CRON_SECRET", "");
    expect((await call("Bearer ")).status).toBe(401);
  });

  it("runs with Vercel's bearer header and honours a fake now only on a dry run", async () => {
    const res = await call(`Bearer ${SECRET}`, "?dryRun=1&now=2026-12-02T08:30:00-05:00");
    expect(res.status).toBe(200);
    const { data } = (await res.json()) as { data: { dryRun: boolean; at: string; sent: number } };
    expect(data).toMatchObject({ dryRun: true, at: "2026-12-02T13:30:00.000Z", sent: 0 });

    const live = (await (await call(`Bearer ${SECRET}`, "?now=2020-01-01T00:00:00Z")).json()) as {
      data: { dryRun: boolean; at: string };
    };
    expect(live.data.dryRun).toBe(false);
    expect(live.data.at).not.toBe("2020-01-01T00:00:00.000Z");
  });
});
