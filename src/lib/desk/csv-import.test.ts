import { describe, expect, it } from "vitest";

import { parseCsv, planImport } from "./csv-import";

describe("CSV import (ADR-0050)", () => {
  it("reads quotes, doubled quotes, commas and line breaks inside cells, CRLF and a BOM", () => {
    const text = '﻿name,message\r\n"Morgan, Alex","Said ""hi""\r\nthen left"\r\nSam,plain\r\n\r\n';
    expect(parseCsv(text)).toEqual([
      ["name", "message"],
      ["Morgan, Alex", 'Said "hi"\r\nthen left'],
      ["Sam", "plain"],
    ]);
  });

  it("maps headers case-insensitively and reports bad rows by spreadsheet row", () => {
    const plan = planImport(
      [
        "Name,Email,Project Type,Value,Stage,Created_At,Notes",
        "Alex,alex@example.com,Website,\"$8,000\",Proposal,2026-01-15,ignored",
        "Bad,not-an-email,,,,,",
        "Sam,sam@example.com,unknown-type,,,,",
        "Kim,kim@example.com,,,maybe,,",
      ].join("\n"),
    );
    expect(plan.rows).toHaveLength(2);
    expect(plan.rows[0]).toMatchObject({
      row: 2,
      data: { name: "Alex", email: "alex@example.com", project_type: "website", value: 8000, stage: "proposal" },
    });
    expect(plan.rows[0].data.created_at).toBeInstanceOf(Date);
    expect(plan.rows[1].data.project_type).toBeUndefined();
    expect(plan.skipped).toEqual([
      { row: 3, reason: "bad email" },
      { row: 5, reason: "unknown stage" },
    ]);
  });

  it("refuses a file without name and email columns", () => {
    expect(planImport("company\nAcme").skipped[0].reason).toMatch(/name and email/);
  });
});
