import Link from "next/link";

import { adminPaths } from "@/lib/admin/paths";
import { projectLabel } from "@/lib/desk/alerts";
import { formatMoney, initials, relativeTime } from "@/lib/desk/format";
import type { LeadRow as Lead } from "@/lib/desk/queries";

import { HoverLift } from "./motion";
import { StagePill } from "./stage-pill";
import { FOCUS } from "./styles";

/** One lead in a list: unread dot, who, what, stage, value, when. */
export const LeadRow = ({ lead, now }: { lead: Lead; now: Date }) => {
  const unread = !lead.seenAt;
  return (
    <li className="min-w-0">
      <HoverLift className="rounded-desk-sm" glowClassName="rounded-desk-sm bg-desk-raised-hover shadow-desk">
      <Link
        href={adminPaths.lead(lead.id)}
        className={`relative flex min-w-0 items-center gap-[0.85rem] rounded-desk-sm px-[0.75rem] py-[0.7rem] ${FOCUS}`}
      >
        {unread ? (
          <span aria-hidden className="absolute top-[0.7rem] bottom-[0.7rem] left-0 w-[0.18rem] rounded-full bg-[image:var(--desk-unread-bar)] shadow-desk-glow" />
        ) : null}
        <span
          className={`relative grid size-[2.25rem] shrink-0 place-items-center rounded-full text-[0.75rem] font-medium ${
            unread ? "bg-[image:var(--desk-ring)] p-[0.1rem] text-desk-ink" : "border border-desk-line bg-desk-raised text-desk-muted"
          }`}
        >
          {unread ? <span className="grid size-full place-items-center rounded-full bg-desk-panel-solid">{initials(lead.contactName)}</span> : initials(lead.contactName)}
          {unread ? <span className="sr-only">Unread</span> : null}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex items-baseline gap-[0.5rem]">
            <span className={`truncate text-[0.9rem] ${unread ? "font-medium text-desk-ink" : "text-desk-ink"}`}>
              {lead.contactName}
            </span>
            {lead.company ? <span className="truncate text-[0.75rem] text-desk-subtle">{lead.company}</span> : null}
          </span>
          <span className="truncate text-[0.8125rem] text-desk-muted">
            {lead.title ?? projectLabel(lead.projectType)}
            {lead.message ? <span className="text-desk-subtle"> — {lead.message}</span> : null}
          </span>
        </span>
        <span className="hidden shrink-0 sm:inline">
          <StagePill stage={lead.stage} />
        </span>
        {lead.value ? (
          <span className="hidden w-[5.5rem] shrink-0 text-right text-[0.8125rem] text-desk-muted tabular-nums md:inline">
            {formatMoney(lead.value)}
          </span>
        ) : (
          <span aria-hidden className="hidden w-[5.5rem] md:inline" />
        )}
        <time dateTime={lead.createdAt.toISOString()} className="w-[4.5rem] shrink-0 text-right text-[0.75rem] text-desk-subtle tabular-nums">
          {relativeTime(lead.createdAt, now)}
        </time>
      </Link>
      </HoverLift>
    </li>
  );
};
