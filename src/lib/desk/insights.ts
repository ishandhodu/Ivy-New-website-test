/**
 * `/admin/insights` (ADR-0050): what the leads say over 30, 90 or 365 days.
 * One query reads the range's leads; everything else is a pure summary of
 * those rows, so it's tested without a database and cheap at agency scale.
 * Server-only; callers have already checked the session.
 */
import { gte } from "drizzle-orm";

import { PROJECT_TYPES } from "@/data/content/contact";
import { sourceLabel } from "@/lib/desk/alerts";

import type { DeskDb } from "./db/client";
import { leads } from "./db/schema";
import { OPEN_STAGES, STAGES, STAGE_WEIGHT, isStage, type Stage } from "./stages";

export const INSIGHT_RANGES = [30, 90, 365] as const;
export type InsightRange = (typeof INSIGHT_RANGES)[number];

export const parseInsightRange = (value: string | string[] | undefined): InsightRange => {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return (INSIGHT_RANGES as readonly number[]).includes(n) ? (n as InsightRange) : 30;
};

/** The fields the summary reads. */
export interface InsightLead {
  createdAt: Date;
  handledAt: Date | null;
  stage: string;
  value: number | null;
  source: string | null;
  projectType: string | null;
}

export interface Share {
  key: string;
  label: string;
  count: number;
}

export interface Insights {
  range: InsightRange;
  total: number;
  /** One bucket per week (or per month on the 365-day range), oldest first. */
  series: { label: string; count: number }[];
  sources: Share[];
  projects: Share[];
  /** How many reached at least each stage (lost counts only towards itself). */
  funnel: { stage: Stage; label: string; count: number }[];
  wonCount: number;
  wonValue: number;
  openValue: number;
  forecast: number;
  medianResponseHours: number | null;
  /** Share of leads answered within 24 h. */
  answeredInADay: number | null;
}

const DAY = 86_400_000;
const ORDER: Stage[] = ["new", "contacted", "discovery", "proposal", "won"];

const shares = (rows: InsightLead[], pick: (r: InsightLead) => string, label: (k: string) => string): Share[] => {
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(pick(r), (counts.get(pick(r)) ?? 0) + 1);
  return [...counts.entries()].map(([key, count]) => ({ key, label: label(key), count })).sort((a, b) => b.count - a.count);
};

/** Pure: the whole insights page from the range's leads. */
export function summariseInsights(rows: InsightLead[], range: InsightRange, now = new Date()): Insights {
  const monthly = range === 365;
  const bucketCount = monthly ? 12 : Math.ceil(range / 7);
  const series = Array.from({ length: bucketCount }, (_, i) => {
    const back = bucketCount - 1 - i;
    if (monthly) {
      const d = new Date(now.getFullYear(), now.getMonth() - back, 1);
      return { start: d.getTime(), label: d.toLocaleDateString("en-US", { month: "short" }), count: 0 };
    }
    const start = now.getTime() - (back + 1) * 7 * DAY;
    return { start, label: new Date(start + DAY).toLocaleDateString("en-US", { month: "short", day: "numeric" }), count: 0 };
  });
  for (const r of rows) {
    const t = r.createdAt.getTime();
    for (let i = series.length - 1; i >= 0; i -= 1) {
      if (t >= series[i].start) {
        series[i].count += 1;
        break;
      }
    }
  }

  const stageOf = (r: InsightLead): Stage => (isStage(r.stage) ? r.stage : "new");
  const funnel = STAGES.map((s) => ({
    stage: s.value,
    label: s.label,
    count:
      s.value === "lost"
        ? rows.filter((r) => stageOf(r) === "lost").length
        : rows.filter((r) => {
            const st = stageOf(r);
            return st !== "lost" && ORDER.indexOf(st) >= ORDER.indexOf(s.value);
          }).length,
  }));

  const won = rows.filter((r) => stageOf(r) === "won");
  const open = rows.filter((r) => OPEN_STAGES.includes(stageOf(r)));
  const hours = rows
    .filter((r) => r.handledAt)
    .map((r) => ((r.handledAt as Date).getTime() - r.createdAt.getTime()) / 3_600_000)
    .sort((a, b) => a - b);

  return {
    range,
    total: rows.length,
    series: series.map(({ label, count }) => ({ label, count })),
    sources: shares(
      rows,
      (r) => r.source || "unknown",
      (k) => (k === "unknown" ? "Not given" : sourceLabel(k)),
    ),
    projects: shares(rows, (r) => r.projectType || "unknown", (k) => PROJECT_TYPES.find((t) => t.value === k)?.label ?? "Other"),
    funnel,
    wonCount: won.length,
    wonValue: won.reduce((s, r) => s + (r.value ?? 0), 0),
    openValue: open.reduce((s, r) => s + (r.value ?? 0), 0),
    forecast: Math.round(open.reduce((s, r) => s + (r.value ?? 0) * STAGE_WEIGHT[stageOf(r)], 0)),
    medianResponseHours: hours.length ? hours[Math.floor(hours.length / 2)] : null,
    answeredInADay: rows.length ? rows.filter((r) => r.handledAt && r.handledAt.getTime() - r.createdAt.getTime() <= DAY).length / rows.length : null,
  };
}

/** One query, then the pure summary. */
export async function getInsights(db: DeskDb, range: InsightRange, now = new Date()): Promise<Insights> {
  const since = new Date(now.getTime() - range * DAY);
  const rows = await db
    .select({
      createdAt: leads.createdAt,
      handledAt: leads.handledAt,
      stage: leads.stage,
      value: leads.value,
      source: leads.source,
      projectType: leads.projectType,
    })
    .from(leads)
    .where(gte(leads.createdAt, since));
  return summariseInsights(rows, range, now);
}
