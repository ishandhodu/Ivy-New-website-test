import { beforeEach, describe, expect, it } from "vitest";

import type { DeskDb } from "./db/client";
import { saveLead } from "./save-lead";
import { createTestDb } from "./test-db";
import { htmlToText, matchInbound, senderName, stripQuoted } from "./threading";

describe("inbound threading (ADR-0050)", () => {
  let db: DeskDb;
  let older: string;
  let newer: string;
  beforeEach(async () => {
    db = await createTestDb();
    const base = { name: "Alex Morgan", email: "alex@example.com", message: "Hello, a new site please." };
    older = (await saveLead(db, { ...base, ref: "NOC-AAAAA1" })).leadId;
    newer = (await saveLead(db, { ...base, ref: "NOC-AAAAA2" })).leadId;
  });

  it("matches the lead named in the plus-address first", async () => {
    const match = await matchInbound(db, {
      to: [`Ivy Devs <lead+${older.toUpperCase()}@reply.ivy-dev.com>`],
      from: "someone-else@other.com",
    });
    expect(match).toMatchObject({ kind: "lead", leadId: older, via: "address" });
  });

  it("falls back to the sender's newest lead", async () => {
    const match = await matchInbound(db, { to: ["hello@ivy-dev.com"], from: '"Alex" <ALEX@example.com>' });
    expect(match).toMatchObject({ kind: "lead", leadId: newer, via: "sender", name: "Alex Morgan" });
  });

  it("reports a stranger with a usable name", async () => {
    const match = await matchInbound(db, { to: ["hello@ivy-dev.com"], from: "Jordan Lee <jordan@acme.io>" });
    expect(match).toEqual({ kind: "unknown", email: "jordan@acme.io", name: "Jordan Lee" });
    expect(senderName("sam@x.io")).toBe("sam");
  });

  it("keeps only the new part of a reply", () => {
    expect(stripQuoted("Sounds great!\r\n\r\nOn Tue, Dec 2, 2026 at 10:00 AM Ivy Devs <hi@ivy-dev.com> wrote:\r\n> old")).toBe(
      "Sounds great!",
    );
    expect(stripQuoted("Yes please\n> quoted line")).toBe("Yes please");
    expect(stripQuoted("> only quoted")).toBe("> only quoted");
    expect(htmlToText("<p>Hi &amp; thanks</p><div>Line<br>two</div><style>p{}</style>")).toBe("Hi & thanks\nLine\ntwo");
  });
});
