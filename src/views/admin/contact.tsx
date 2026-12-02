import Link from "next/link";
import { notFound } from "next/navigation";

import { ContactProfileForm } from "@/components/admin/contact-profile-form";
import { Icon } from "@/components/admin/icons";
import { LeadRow } from "@/components/admin/lead-row";
import { LINK } from "@/components/admin/styles";
import { Timeline } from "@/components/admin/timeline";
import { adminPaths } from "@/lib/admin/paths";
import { getDeskDb } from "@/lib/desk/db/client";
import { formatDay } from "@/lib/desk/format";
import { getContact } from "@/lib/desk/queries";

import { Empty, NotConnected, Panel } from "./parts";

/** `/admin/contacts/[id]`: one person — profile, every lead, full history (ADR-0050). */
export const ContactView = async ({ id }: { id: string }) => {
  const db = getDeskDb();
  if (!db) return <NotConnected />;
  const data = await getContact(db, id);
  if (!data) notFound();
  const { contact, leads, timeline } = data;
  const now = new Date();

  return (
    <article className="flex flex-col gap-[1rem]">
      <header className="flex flex-col gap-[0.9rem]">
        <Link href={adminPaths.contacts()} className="flex w-fit items-center gap-[0.4rem] text-[0.8125rem] text-desk-subtle hover:text-desk-ink">
          <Icon name="back" className="size-[0.95rem]" /> Contacts
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-[1rem]">
          <div className="flex flex-col gap-[0.35rem]">
            <h1 className="text-[1.75rem] font-medium leading-[1.1] tracking-[-0.01em] lg:text-[2.1rem]">{contact.name}</h1>
            <p className="text-[0.875rem] text-desk-muted">
              {contact.company ?? "No company"} · first in touch {formatDay(contact.createdAt, now)}
            </p>
            {contact.tags.length ? (
              <ul className="flex flex-wrap gap-[0.35rem]">
                {contact.tags.map((t) => (
                  <li key={t} className="rounded-full border border-desk-line bg-desk-raised px-[0.55rem] py-[0.1rem] text-[0.75rem] text-desk-muted">
                    {t}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <a href={`mailto:${contact.email}`} className={`text-[0.875rem] ${LINK}`}>
            {contact.email}
          </a>
        </div>
      </header>
      <div className="grid gap-[1rem] xl:grid-cols-[1fr_22rem]">
        <div className="flex min-w-0 flex-col gap-[1rem]">
          <Panel title={`Leads (${leads.length})`}>
            {leads.length ? (
              <ul className="-mx-[0.5rem] flex flex-col">
                {leads.map((l) => (
                  <LeadRow key={l.id} lead={l} now={now} />
                ))}
              </ul>
            ) : (
              <Empty>No leads.</Empty>
            )}
          </Panel>
          <Panel title="History">{timeline.length ? <Timeline items={timeline} now={now} /> : <Empty>Nothing yet.</Empty>}</Panel>
        </div>
        <aside aria-label="Profile">
          <Panel title="Profile">
            <ContactProfileForm
              contact={{
                id: contact.id,
                name: contact.name,
                company: contact.company,
                phone: contact.phone,
                website: contact.website,
                tags: contact.tags,
                notes: contact.notes,
              }}
            />
          </Panel>
        </aside>
      </div>
    </article>
  );
};
