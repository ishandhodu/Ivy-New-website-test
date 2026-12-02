import Link from "next/link";

import { BTN_PRIMARY, FIELD, FOCUS, LABEL } from "@/components/admin/styles";
import { adminPaths } from "@/lib/admin/paths";
import { getDeskDb } from "@/lib/desk/db/client";
import { formatMoney, initials, relativeTime } from "@/lib/desk/format";
import { listContacts } from "@/lib/desk/queries";

import { Empty, NotConnected, PageHeader, Panel } from "./parts";

/** `/admin/contacts`: everyone who ever got in touch, most recent first (ADR-0050). */
export const ContactsView = async ({ q }: { q?: string }) => {
  const db = getDeskDb();
  if (!db) return <NotConnected />;
  const rows = await listContacts(db, q);
  const now = new Date();

  return (
    <>
      <PageHeader title="Contacts" lede={`${rows.length} ${rows.length === 1 ? "person" : "people"}${q ? ` matching “${q}”` : ""}`} />
      <Panel>
        <form role="search" action={adminPaths.contacts()} method="get" className="flex items-end gap-[0.6rem]">
          <label className="flex flex-1 flex-col gap-[0.3rem]">
            <span className={LABEL}>Search</span>
            <input type="search" name="q" defaultValue={q} placeholder="Name, email or company" className={FIELD} />
          </label>
          <button type="submit" className={BTN_PRIMARY}>
            Search
          </button>
        </form>
        {rows.length ? (
          <ul className="-mx-[0.5rem] grid gap-[0.25rem] md:grid-cols-2">
            {rows.map((c) => (
              <li key={c.id}>
                <Link
                  href={adminPaths.contact(c.id)}
                  className={`flex items-center gap-[0.8rem] rounded-desk-sm px-[0.75rem] py-[0.65rem] hover:bg-desk-raised-hover ${FOCUS}`}
                >
                  <span className="grid size-[2.25rem] shrink-0 place-items-center rounded-full border border-desk-line bg-desk-raised text-[0.75rem] font-medium text-desk-muted">
                    {initials(c.name)}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[0.9rem] text-desk-ink">
                      {c.name}
                      {c.company ? <span className="text-desk-subtle"> · {c.company}</span> : null}
                    </span>
                    <span className="truncate text-[0.75rem] text-desk-subtle">{c.email}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end text-[0.75rem] text-desk-subtle tabular-nums">
                    <span>
                      {c.leadCount} {c.leadCount === 1 ? "lead" : "leads"}
                      {c.wonValue ? <span className="text-desk-ivy"> · {formatMoney(c.wonValue)} won</span> : null}
                    </span>
                    <span>{relativeTime(c.lastActivityAt, now)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>{q ? "No one matches that search." : "No contacts yet — they appear with their first inquiry."}</Empty>
        )}
      </Panel>
    </>
  );
};
