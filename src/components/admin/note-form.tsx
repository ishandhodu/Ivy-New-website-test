"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { apiFetch } from "@/lib/api-client";

import { BTN_GHOST, FIELD } from "./styles";

/** Add a note to the lead's timeline (calls, impressions, anything). */
export const NoteForm = ({ leadId }: { leadId: string }) => {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/api/admin/leads/${leadId}/notes`, { method: "POST", body: JSON.stringify({ body: body.trim() }) });
      setBody("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't add the note.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-[0.5rem]">
      <label>
        <span className="sr-only">Note</span>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit();
          }}
          rows={2}
          maxLength={5000}
          placeholder="Add a note… (⌘↵ to save)"
          className={FIELD}
        />
      </label>
      <div className="flex items-center justify-between">
        <p role="alert" className="text-[0.8125rem] text-desk-danger">
          {error}
        </p>
        <button type="submit" disabled={busy || !body.trim()} className={BTN_GHOST}>
          {busy ? "Saving…" : "Add note"}
        </button>
      </div>
    </form>
  );
};
