import type { Activity } from "@/lib/desk/db/schema";
import { formatDateTime, relativeTime } from "@/lib/desk/format";

import { Icon, type IconName } from "./icons";

const KIND: Record<string, { icon: IconName; label: string }> = {
  created: { icon: "flame", label: "Landed" },
  note: { icon: "tasks", label: "Note" },
  stage: { icon: "pipeline", label: "Stage" },
  email_out: { icon: "mail", label: "Email sent" },
  email_in: { icon: "mail", label: "Reply received" },
  task: { icon: "check", label: "Task" },
  edit: { icon: "settings", label: "Updated" },
};

/** Everything that happened, newest first, on a hairline rail. */
export const Timeline = ({ items, now }: { items: Activity[]; now: Date }) => (
  <ol className="relative flex flex-col gap-[0.9rem] before:absolute before:top-[0.5rem] before:bottom-[0.5rem] before:left-[0.85rem] before:w-[0.125rem] before:rounded-full before:bg-[image:var(--desk-rail)] before:opacity-70">
    {items.map((a) => {
      const kind = KIND[a.kind] ?? KIND.edit;
      return (
        <li key={a.id} className="relative flex gap-[0.8rem]">
          <span
            className={`relative z-10 grid size-[1.75rem] shrink-0 place-items-center rounded-full border bg-desk-panel-solid ${
              a.kind === "email_in" || a.kind === "created" || a.kind === "stage"
                ? "border-desk-ivy text-desk-ivy shadow-desk-glow"
                : "border-desk-line-strong text-desk-muted"
            }`}
          >
            <Icon name={kind.icon} className="size-[0.85rem]" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-[0.15rem] pt-[0.2rem]">
            <p className="flex flex-wrap items-baseline gap-x-[0.5rem] text-[0.75rem] text-desk-subtle">
              <span className="font-medium uppercase tracking-[0.12em]">{kind.label}</span>
              <time dateTime={a.createdAt.toISOString()} title={formatDateTime(a.createdAt)}>
                {relativeTime(a.createdAt, now)}
              </time>
            </p>
            <p className="whitespace-pre-wrap break-words text-[0.875rem] text-desk-ink">{a.body}</p>
          </div>
        </li>
      );
    })}
  </ol>
);
