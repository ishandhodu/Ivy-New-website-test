import Link from "next/link";

import { InboxRefresh } from "@/components/admin/inbox-refresh";
import { LeadRow } from "@/components/admin/lead-row";
import { BTN_GHOST, BTN_PRIMARY, FIELD, LABEL, LINK } from "@/components/admin/styles";
import { LEAD_SOURCES, PROJECT_TYPES } from "@/data/content/contact";
import { adminPaths } from "@/lib/admin/paths";
import { getDeskDb } from "@/lib/desk/db/client";
import { listLeads } from "@/lib/desk/queries";
import { STAGES, isStage } from "@/lib/desk/stages";

import { Empty, NotConnected, PageHeader, Panel } from "./parts";

export type InboxParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

const Select = ({ name, label, value, options }: { name: string; label: string; value?: string; options: readonly { value: string; label: string }[] }) => (
  <label className="flex min-w-[9rem] flex-1 flex-col gap-[0.3rem]">
    <span className={LABEL}>{label}</span>
    <select name={name} defaultValue={value ?? ""} className={FIELD}>
      <option value="">All</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  </label>
);

/**
 * `/admin/inbox`: every lead, newest first (ADR-0050). Filters are a plain GET
 * form — shareable URLs, works before the page's script loads — and the list
 * re-reads itself every 30 s.
 */
export const InboxView = async ({ params }: { params: InboxParams }) => {
  const db = getDeskDb();
  if (!db) return <NotConnected />;
  const q = one(params.q);
  const stageParam = one(params.stage);
  const stage = stageParam && isStage(stageParam) ? stageParam : undefined;
  const projectType = one(params.type);
  const source = one(params.source);
  const unread = one(params.unread) === "1";
  const filtered = Boolean(q || stage || projectType || source || unread);
  const leads = await listLeads(db, { q, stage, projectType, source, unread });
  const now = new Date();

  return (
    <>
      <InboxRefresh />
      <PageHeader title="Inbox" lede={`${leads.length} ${leads.length === 1 ? "lead" : "leads"}${filtered ? " match" : ""} · refreshes every 30 s`} />
      <Panel>
        <form role="search" action={adminPaths.inbox()} method="get" className="flex flex-wrap items-end gap-[0.75rem]">
          <label className="flex min-w-[14rem] flex-[2] flex-col gap-[0.3rem]">
            <span className={LABEL}>Search</span>
            <input type="search" name="q" defaultValue={q} placeholder="Name, email, company, message, ref…" className={FIELD} />
          </label>
          <Select name="stage" label="Stage" value={stage} options={STAGES} />
          <Select name="type" label="Project" value={projectType} options={PROJECT_TYPES} />
          <Select name="source" label="Source" value={source} options={[...LEAD_SOURCES, { value: "manual", label: "Added by hand" }]} />
          <label className="flex items-center gap-[0.5rem] pb-[0.6rem] text-[0.8125rem] text-desk-muted">
            <input type="checkbox" name="unread" value="1" defaultChecked={unread} className="size-[1rem] accent-desk-ivy" />
            Unread only
          </label>
          <div className="flex gap-[0.5rem]">
            <button type="submit" className={BTN_PRIMARY}>
              Apply
            </button>
            {filtered ? (
              <Link href={adminPaths.inbox()} className={BTN_GHOST}>
                Clear
              </Link>
            ) : null}
          </div>
        </form>
        {leads.length ? (
          <ul className="-mx-[0.5rem] flex flex-col divide-y divide-desk-line">
            {leads.map((l) => (
              <LeadRow key={l.id} lead={l} now={now} />
            ))}
          </ul>
        ) : filtered ? (
          <Empty>
            Nothing matches.{" "}
            <Link href={adminPaths.inbox()} className={LINK}>
              Clear the filters
            </Link>
          </Empty>
        ) : (
          <Empty>No leads yet. Every contact-form message lands here — and on your phone, once alerts are on.</Empty>
        )}
      </Panel>
    </>
  );
};
