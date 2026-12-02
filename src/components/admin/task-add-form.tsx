"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { apiFetch } from "@/lib/api-client";

import { BTN_PRIMARY, FIELD } from "./styles";

/**
 * Quick-add a task: a title and an optional due time. Used on the tasks page,
 * a lead's page (`leadId`), and the ⌘K "New task" dialog.
 */
export const TaskAddForm = ({
  leadId,
  onDone,
  autoFocus,
}: {
  leadId?: string;
  onDone?: () => void;
  autoFocus?: boolean;
}) => {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await apiFetch("/api/admin/tasks", {
        method: "POST",
        body: JSON.stringify({ title: title.trim(), leadId: leadId ?? null, dueAt: due ? new Date(due).toISOString() : null }),
      });
      setTitle("");
      setDue("");
      router.refresh();
      onDone?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't add the task.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-[0.5rem]">
      <div className="flex flex-wrap gap-[0.5rem]">
        <label className="min-w-[12rem] flex-1">
          <span className="sr-only">Task</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            autoFocus={autoFocus}
            placeholder="Add a follow-up…"
            className={FIELD}
          />
        </label>
        <label className="w-auto">
          <span className="sr-only">Due</span>
          <input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} className={`${FIELD} [color-scheme:dark]`} />
        </label>
        <button type="submit" disabled={busy || !title.trim()} className={BTN_PRIMARY}>
          {busy ? "Adding…" : "Add"}
        </button>
      </div>
      {error ? (
        <p role="alert" className="text-[0.8125rem] text-desk-danger">
          {error}
        </p>
      ) : null}
    </form>
  );
};
