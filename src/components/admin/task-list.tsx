"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { adminPaths } from "@/lib/admin/paths";
import { apiFetch } from "@/lib/api-client";
import { formatDateTime, relativeTime } from "@/lib/desk/format";

import { Icon } from "./icons";
import { BTN_ICON, FOCUS, LINK } from "./styles";

/** A task as the client gets it (dates as ISO strings). */
export interface TaskItem {
  id: string;
  title: string;
  dueAt: string | null;
  doneAt: string | null;
  leadId: string | null;
  leadRef?: string | null;
  contactName?: string | null;
}

const TaskRow = ({ task, showLead }: { task: TaskItem; showLead: boolean }) => {
  const router = useRouter();
  const [done, setDone] = useState(Boolean(task.doneAt));
  const [gone, setGone] = useState(false);
  const overdue = !done && task.dueAt && new Date(task.dueAt) < new Date();

  const toggle = async () => {
    const next = !done;
    setDone(next);
    try {
      await apiFetch(`/api/admin/tasks/${task.id}`, { method: "PATCH", body: JSON.stringify({ done: next }) });
      router.refresh();
    } catch {
      setDone(!next);
    }
  };
  const remove = async () => {
    setGone(true);
    try {
      await apiFetch(`/api/admin/tasks/${task.id}`, { method: "DELETE" });
      router.refresh();
    } catch {
      setGone(false);
    }
  };
  if (gone) return null;

  return (
    <li className="group flex min-w-0 items-center gap-[0.7rem] rounded-desk-sm px-[0.5rem] py-[0.45rem] hover:bg-desk-raised-hover">
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={`${done ? "Reopen" : "Complete"}: ${task.title}`}
        onClick={toggle}
        className={`grid size-[1.15rem] shrink-0 place-items-center rounded-[0.35rem] border ${FOCUS} ${
          done ? "border-desk-ivy bg-desk-ivy text-desk-on-accent" : "border-desk-line-strong hover:border-desk-ivy"
        }`}
      >
        {done ? <Icon name="check" className="size-[0.8rem]" strokeWidth={2.4} /> : null}
      </button>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={`truncate text-[0.875rem] ${done ? "text-desk-subtle line-through" : "text-desk-ink"}`}>{task.title}</span>
        {showLead && task.leadId ? (
          <Link href={adminPaths.lead(task.leadId)} className={`max-w-full truncate text-[0.75rem] ${LINK}`}>
            {task.contactName ?? "Lead"} {task.leadRef ? `· ${task.leadRef}` : ""}
          </Link>
        ) : null}
      </span>
      {task.dueAt ? (
        <time
          dateTime={task.dueAt}
          title={formatDateTime(task.dueAt)}
          className={`shrink-0 text-[0.75rem] tabular-nums ${overdue ? "text-desk-danger" : "text-desk-subtle"}`}
        >
          {relativeTime(task.dueAt)}
        </time>
      ) : null}
      <button type="button" onClick={remove} aria-label={`Delete: ${task.title}`} className={`${BTN_ICON} opacity-60 group-hover:opacity-100`}>
        <Icon name="trash" className="size-[0.95rem]" />
      </button>
    </li>
  );
};

/** Check off, reopen or delete tasks in place. */
export const TaskList = ({ tasks, showLead = true }: { tasks: TaskItem[]; showLead?: boolean }) => (
  <ul className="flex flex-col">
    {tasks.map((t) => (
      <TaskRow key={t.id} task={t} showLead={showLead} />
    ))}
  </ul>
);
