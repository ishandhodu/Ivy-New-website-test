import Link from "next/link";

import { BTN_GHOST } from "@/components/admin/styles";
import { adminPaths } from "@/lib/admin/paths";
import { getDeskDb } from "@/lib/desk/db/client";
import { DESK_TIME_ZONE } from "@/lib/desk/format";
import { calendarItems, type CalendarItem } from "@/lib/desk/queries";

import { Empty, NotConnected, PageHeader, Panel } from "./parts";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const pad = (n: number) => String(n).padStart(2, "0");
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: DESK_TIME_ZONE });
const timeOf = (d: Date) => d.toLocaleTimeString("en-US", { timeZone: DESK_TIME_ZONE, hour: "numeric", minute: "2-digit" });

/** `YYYY-MM` → year and 0-based month; falls back to this month in Boston. */
export const parseMonth = (value: string | undefined, now = new Date()): { year: number; month: number } => {
  const m = value?.match(/^(\d{4})-(\d{2})$/);
  if (m && Number(m[2]) >= 1 && Number(m[2]) <= 12) return { year: Number(m[1]), month: Number(m[2]) - 1 };
  const [y, mo] = dayKey(now).split("-").map(Number);
  return { year: y, month: mo - 1 };
};

const Item = ({ item }: { item: CalendarItem }) => {
  const label = (
    <span className={`block truncate rounded-[0.3rem] px-[0.35rem] py-[0.1rem] text-[0.6875rem] ${item.done ? "text-desk-subtle line-through" : item.kind === "task" ? "bg-desk-ocean-soft text-desk-ink" : "bg-desk-ivy-soft text-desk-ink"}`}>
      {timeOf(item.at)} {item.title}
    </span>
  );
  return item.leadId ? (
    <Link href={adminPaths.lead(item.leadId)} className="block hover:brightness-125">
      {label}
    </Link>
  ) : (
    label
  );
};

/** `/admin/calendar?month=YYYY-MM`: next steps and task due dates (ADR-0050). */
export const CalendarView = async ({ month: param }: { month?: string }) => {
  const db = getDeskDb();
  if (!db) return <NotConnected />;
  const now = new Date();
  const { year, month } = parseMonth(param, now);
  // A generous UTC window around the month; items are bucketed by Boston day below.
  const items = await calendarItems(db, new Date(Date.UTC(year, month, 1) - 86_400_000), new Date(Date.UTC(year, month + 1, 1) + 86_400_000));
  const byDay = new Map<string, CalendarItem[]>();
  for (const it of items) byDay.set(dayKey(it.at), [...(byDay.get(dayKey(it.at)) ?? []), it]);

  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const lead = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const key = (d: number) => `${year}-${pad(month + 1)}-${pad(d)}`;
  const today = dayKey(now);
  const prev = month === 0 ? `${year - 1}-12` : `${year}-${pad(month)}`;
  const next = month === 11 ? `${year + 1}-01` : `${year}-${pad(month + 2)}`;
  const title = new Date(Date.UTC(year, month, 15)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const agenda = cells.filter((d): d is number => d !== null && (byDay.get(key(d))?.length ?? 0) > 0);

  return (
    <>
      <PageHeader
        title={title}
        lede="Next steps and task due dates"
        actions={
          <>
            <Link href={adminPaths.calendar(prev)} className={BTN_GHOST} aria-label="Previous month">←</Link>
            <Link href={adminPaths.calendar()} className={BTN_GHOST}>Today</Link>
            <Link href={adminPaths.calendar(next)} className={BTN_GHOST} aria-label="Next month">→</Link>
          </>
        }
      />
      <Panel className="hidden md:flex">
        <div role="grid" aria-label={title} className="grid grid-cols-7 overflow-hidden rounded-desk-sm border border-desk-line">
          {WEEKDAYS.map((w) => (
            <div key={w} role="columnheader" className="border-b border-desk-line px-[0.5rem] py-[0.4rem] text-[0.6875rem] uppercase tracking-[0.14em] text-desk-subtle">
              {w}
            </div>
          ))}
          {cells.map((d, i) => (
            <div key={i} role="gridcell" className={`flex min-h-[6.5rem] flex-col gap-[0.2rem] border-desk-line p-[0.35rem] ${i % 7 ? "border-l" : ""} ${i >= 7 ? "border-t" : ""} ${d ? "" : "bg-desk-raised"}`}>
              {d ? (
                <>
                  <span className={`grid size-[1.5rem] place-items-center rounded-full text-[0.75rem] tabular-nums ${key(d) === today ? "bg-desk-ivy text-desk-on-accent" : "text-desk-muted"}`}>{d}</span>
                  {(byDay.get(key(d)) ?? []).slice(0, 4).map((it) => (
                    <Item key={it.id} item={it} />
                  ))}
                  {(byDay.get(key(d))?.length ?? 0) > 4 ? <span className="text-[0.6875rem] text-desk-subtle">+{(byDay.get(key(d))?.length ?? 0) - 4} more</span> : null}
                </>
              ) : null}
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Agenda" className="md:hidden">
        {agenda.length ? (
          <ol className="flex flex-col gap-[0.9rem]">
            {agenda.map((d) => (
              <li key={d} className="flex flex-col gap-[0.35rem]">
                <h3 className="text-[0.75rem] uppercase tracking-[0.14em] text-desk-subtle">{new Date(Date.UTC(year, month, d)).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}</h3>
                {(byDay.get(key(d)) ?? []).map((it) => (
                  <Item key={it.id} item={it} />
                ))}
              </li>
            ))}
          </ol>
        ) : (
          <Empty>Nothing scheduled this month.</Empty>
        )}
      </Panel>
    </>
  );
};
