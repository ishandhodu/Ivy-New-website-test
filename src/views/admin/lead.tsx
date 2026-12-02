import Link from "next/link";
import { notFound } from "next/navigation";

import { DeleteLeadButton } from "@/components/admin/delete-lead-button";
import { EmailComposer } from "@/components/admin/email-composer";
import { EmailThread } from "@/components/admin/email-thread";
import { Icon } from "@/components/admin/icons";
import { LeadControls } from "@/components/admin/lead-controls";
import { NoteForm } from "@/components/admin/note-form";
import { Rise } from "@/components/admin/motion";
import { StagePill } from "@/components/admin/stage-pill";
import { StageStepper } from "@/components/admin/stage-stepper";
import { LABEL, LINK, RAISED } from "@/components/admin/styles";
import { TaskAddForm } from "@/components/admin/task-add-form";
import { TaskList } from "@/components/admin/task-list";
import { Timeline } from "@/components/admin/timeline";
import { adminPaths } from "@/lib/admin/paths";
import { projectLabel, sourceLabel } from "@/lib/desk/alerts";
import { getDeskDb } from "@/lib/desk/db/client";
import { formatDateTime, formatDay, initials, relativeTime } from "@/lib/desk/format";
import { markSeen } from "@/lib/desk/mutations";
import { getLead, listTemplates } from "@/lib/desk/queries";

import { Empty, NotConnected, Panel } from "./parts";
import { toTaskItem } from "./serialize";

const Fact = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-[0.2rem]">
    <dt className={LABEL}>{label}</dt>
    <dd className="text-[0.875rem] text-desk-ink">{children}</dd>
  </div>
);

/** `/admin/leads/[id]`: one deal, everything about it (ADR-0050). Opening it marks it read. */
export const LeadView = async ({ id }: { id: string }) => {
  const db = getDeskDb();
  if (!db) return <NotConnected />;
  const [detail, templates] = await Promise.all([getLead(db, id), listTemplates(db)]);
  if (!detail) notFound();
  const { lead, contact, timeline, emails, tasks, related } = detail;
  if (!lead.seenAt) await markSeen(db, lead.id);
  const now = new Date();
  const project = projectLabel(lead.projectType);

  return (
    <article className="flex flex-col gap-[1rem]">
      <Rise>
        <header className="flex flex-col gap-[1rem]">
          <Link href={adminPaths.inbox()} className={`flex w-fit items-center gap-[0.4rem] text-[0.8125rem] text-desk-subtle hover:text-desk-ink`}>
            <Icon name="back" className="size-[0.95rem]" /> Inbox
          </Link>
          <div className="flex flex-wrap items-center justify-between gap-[1rem]">
            <div className="flex min-w-0 items-center gap-[1rem]">
              <span aria-hidden className="grid size-[3.5rem] shrink-0 place-items-center rounded-full bg-[image:var(--desk-ring)] p-[0.15rem] shadow-desk-glow lg:size-[4rem]">
                <span className="grid size-full place-items-center rounded-full bg-desk-panel-solid text-[1.05rem] font-medium tracking-[0.02em] text-desk-ink">
                  {initials(contact.name)}
                </span>
              </span>
              <div className="flex min-w-0 flex-col gap-[0.3rem]">
                <p className="flex flex-wrap items-center gap-[0.6rem] text-[0.75rem] text-desk-subtle">
                  <span className="tabular-nums">{lead.ref}</span>
                  <time dateTime={lead.createdAt.toISOString()} title={formatDateTime(lead.createdAt)}>
                    {relativeTime(lead.createdAt, now)}
                  </time>
                </p>
                <h1 className="truncate text-[1.75rem] font-medium leading-[1.1] tracking-[-0.015em] lg:text-[2.25rem]">
                  <Link href={adminPaths.contact(contact.id)} className="hover:underline">
                    {contact.name}
                  </Link>
                  {contact.company ? <span className="text-desk-subtle"> · {contact.company}</span> : null}
                </h1>
                <p className="truncate text-[0.9375rem] text-desk-muted">{lead.title ?? project}</p>
              </div>
            </div>
            <a href={`mailto:${contact.email}`} className={`max-w-full truncate text-[0.875rem] ${LINK}`}>
              {contact.email}
            </a>
          </div>
          <StageStepper key={lead.stage} leadId={lead.id} stage={lead.stage} />
        </header>
      </Rise>

      <div className="grid gap-[1rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-[1rem]">
          <Panel order={1} hero title="What they asked for">
            {lead.message ? (
              <blockquote className={`${RAISED} whitespace-pre-wrap break-words p-[1rem] text-[0.9375rem] leading-[1.6] text-desk-ink`}>{lead.message}</blockquote>
            ) : (
              <Empty>No message — added by hand.</Empty>
            )}
            <dl className="grid grid-cols-2 gap-[0.9rem] sm:grid-cols-4">
              <Fact label="Project">{project}</Fact>
              <Fact label="Heard via">{sourceLabel(lead.source)}</Fact>
              <Fact label="Device">{lead.device ?? "—"}</Fact>
              <Fact label="Page">{lead.origin?.page ?? "—"}</Fact>
            </dl>
          </Panel>

          <Panel order={2} title="Email" label={`${emails.length} in thread`}>
            {emails.length ? <EmailThread emails={emails} /> : null}
            <EmailComposer
              leadId={lead.id}
              to={contact.email}
              defaultSubject={emails.length ? `Re: ${emails[emails.length - 1].subject.replace(/^Re:\s*/i, "")}` : `Re: your ${project.toLowerCase()} project`}
              templates={templates.map((t) => ({ id: t.id, title: t.title }))}
            />
          </Panel>

          <Panel order={3} title="Timeline">
            <NoteForm leadId={lead.id} />
            <Timeline items={timeline} now={now} />
          </Panel>
        </div>

        <aside aria-label="Deal" className="flex min-w-0 flex-col gap-[1rem]">
          <Panel order={2} title="Deal">
            <LeadControls
              lead={{
                id: lead.id,
                stage: lead.stage,
                value: lead.value,
                nextStep: lead.nextStep,
                nextStepAt: lead.nextStepAt?.toISOString() ?? null,
                handled: Boolean(lead.handledAt),
                lostReason: lead.lostReason,
              }}
            />
          </Panel>
          <Panel order={3} title="Tasks">
            {tasks.length ? <TaskList tasks={tasks.map(toTaskItem)} showLead={false} /> : null}
            <TaskAddForm leadId={lead.id} />
          </Panel>
          {related.length ? (
            <Panel title={`More from ${contact.name.split(" ")[0]}`}>
              <ul className="flex flex-col gap-[0.4rem]">
                {related.map((r) => (
                  <li key={r.id}>
                    <Link href={adminPaths.lead(r.id)} className={`flex items-center justify-between gap-[0.5rem] ${RAISED} px-[0.75rem] py-[0.55rem] text-[0.8125rem] hover:bg-desk-raised-hover`}>
                      <span className="truncate">{projectLabel(r.projectType)}</span>
                      <span className="flex items-center gap-[0.5rem] text-desk-subtle">
                        <StagePill stage={r.stage} />
                        {formatDay(r.createdAt, now)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
          <div className="flex justify-end">
            <DeleteLeadButton leadId={lead.id} label={`${contact.name}'s lead (${lead.ref})`} />
          </div>
        </aside>
      </div>
    </article>
  );
};
