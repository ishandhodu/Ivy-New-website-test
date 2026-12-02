import { describe, expect, it } from "vitest";

import { parseInsightRange, summariseInsights, type InsightLead } from "./insights";

const now = new Date("2026-12-02T15:00:00Z");
const ago = (days: number, hours = 0) => new Date(now.getTime() - days * 86_400_000 - hours * 3_600_000);
const lead = (over: Partial<InsightLead>): InsightLead => ({
  createdAt: ago(1),
  handledAt: null,
  stage: "new",
  value: null,
  source: "google",
  projectType: "website",
  ...over,
});

describe("insights summary (ADR-0050)", () => {
  it("parses the range, defaulting to 30", () => {
    expect(parseInsightRange("90")).toBe(90);
    expect(parseInsightRange(["365"])).toBe(365);
    expect(parseInsightRange("7")).toBe(30);
    expect(parseInsightRange(undefined)).toBe(30);
  });

  it("buckets, shares, funnel, money and response time", () => {
    const rows = [
      lead({ createdAt: ago(1), handledAt: ago(1, -2), stage: "proposal", value: 10000 }),
      lead({ createdAt: ago(3), handledAt: ago(1), stage: "won", value: 6000, source: "referral" }),
      lead({ createdAt: ago(20), stage: "lost", projectType: "automation" }),
      lead({ createdAt: ago(25), stage: "new", source: null }),
    ];
    const s = summariseInsights(rows, 30, now);
    expect(s.total).toBe(4);
    expect(s.series).toHaveLength(5);
    expect(s.series.reduce((n, b) => n + b.count, 0)).toBe(4);
    expect(s.series[4].count).toBe(2);
    expect(s.sources[0]).toMatchObject({ key: "google", count: 2 });
    expect(s.sources.map((x) => x.label)).toContain("Not given");
    expect(s.projects[0]).toMatchObject({ key: "website", count: 3 });
    expect(Object.fromEntries(s.funnel.map((f) => [f.stage, f.count]))).toEqual({
      new: 3,
      contacted: 2,
      discovery: 2,
      proposal: 2,
      won: 1,
      lost: 1,
    });
    expect(s.wonValue).toBe(6000);
    expect(s.openValue).toBe(10000);
    expect(s.forecast).toBe(6000);
    expect(s.medianResponseHours).toBe(48);
    expect(s.answeredInADay).toBe(0.25);
  });

  it("is empty-safe and monthly on a year", () => {
    const s = summariseInsights([], 365, now);
    expect(s.series).toHaveLength(12);
    expect(s.medianResponseHours).toBeNull();
    expect(s.answeredInADay).toBeNull();
  });
});
