/**
 * CSV import (ADR-0050): past leads from a spreadsheet or another CRM.
 * A small RFC 4180 reader — quoted cells, doubled quotes, commas and line
 * breaks inside quotes, CRLF or LF, a leading byte-order mark — and a row
 * checker. Header names are matched case-insensitively; unknown columns are
 * ignored.
 */
import { z } from "zod";

import { PROJECT_TYPE_VALUES } from "@/data/content/contact";

import { STAGE_VALUES } from "./stages";

/** Every row as an array of cells. Blank lines are dropped. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^﻿/, "");

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export const IMPORT_COLUMNS = [
  "name",
  "email",
  "company",
  "phone",
  "project_type",
  "message",
  "value",
  "stage",
  "created_at",
  "source",
] as const;

const blankToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const rowSchema = z.object({
  name: z.string().trim().min(1, "missing name").max(120),
  email: z.email("bad email").max(180),
  company: z.preprocess(blankToUndefined, z.string().trim().max(160).optional()),
  phone: z.preprocess(blankToUndefined, z.string().trim().max(40).optional()),
  project_type: z.preprocess(
    (v) => (typeof v === "string" ? blankToUndefined(v.trim().toLowerCase()) : v),
    z.enum(PROJECT_TYPE_VALUES).optional().catch(undefined),
  ),
  message: z.preprocess(blankToUndefined, z.string().trim().max(5000).optional()),
  value: z.preprocess(
    (v) => (typeof v === "string" ? blankToUndefined(v.replace(/[$,\s]/g, "")) : v),
    z.coerce.number().int("value must be whole dollars").min(0).max(10_000_000).optional(),
  ),
  stage: z.preprocess(
    (v) => (typeof v === "string" ? blankToUndefined(v.trim().toLowerCase()) : v),
    z.enum(STAGE_VALUES, "unknown stage").optional(),
  ),
  created_at: z.preprocess(blankToUndefined, z.coerce.date("bad created_at").optional()),
  source: z.preprocess(blankToUndefined, z.string().trim().max(40).optional()),
});
export type ImportRow = z.infer<typeof rowSchema>;

export interface ImportPlan {
  rows: { row: number; data: ImportRow }[];
  skipped: { row: number; reason: string }[];
}

/** Rows are numbered as a spreadsheet shows them: the header is row 1. */
export function planImport(text: string): ImportPlan {
  const [header, ...body] = parseCsv(text);
  if (!header) return { rows: [], skipped: [{ row: 1, reason: "empty file" }] };
  const keys = header.map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  if (!keys.includes("name") || !keys.includes("email")) {
    return { rows: [], skipped: [{ row: 1, reason: "header needs name and email columns" }] };
  }
  const plan: ImportPlan = { rows: [], skipped: [] };
  body.forEach((cells, i) => {
    const record = Object.fromEntries(
      keys.flatMap((k, j) => ((IMPORT_COLUMNS as readonly string[]).includes(k) ? [[k, cells[j] ?? ""]] : [])),
    );
    const parsed = rowSchema.safeParse(record);
    if (parsed.success) plan.rows.push({ row: i + 2, data: parsed.data });
    else plan.skipped.push({ row: i + 2, reason: parsed.error.issues[0]?.message ?? "invalid row" });
  });
  return plan;
}
