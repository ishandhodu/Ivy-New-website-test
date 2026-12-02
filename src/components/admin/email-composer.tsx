"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { ApiClientError, apiFetch } from "@/lib/api-client";

import { BTN_PRIMARY, FIELD, LABEL } from "./styles";

/**
 * Write to the lead from the desk (ADR-0050). Their reply threads back here.
 * A template fills subject and body with the lead's name and project.
 */
export const EmailComposer = ({
  leadId,
  to,
  defaultSubject,
  templates,
}: {
  leadId: string;
  to: string;
  defaultSubject: string;
  templates: { id: string; title: string }[];
}) => {
  const router = useRouter();
  const [subject, setSubject] = useState(defaultSubject);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const applyTemplate = async (id: string) => {
    if (!id) return;
    try {
      const filled = await apiFetch<{ subject: string; body: string }>(
        `/api/admin/templates/render?id=${encodeURIComponent(id)}&leadId=${encodeURIComponent(leadId)}`,
      );
      setSubject(filled.subject);
      setText(filled.body);
    } catch (err) {
      setNote({ tone: "error", text: err instanceof Error ? err.message : "Couldn't load the template." });
    }
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    try {
      await apiFetch(`/api/admin/leads/${leadId}/emails`, { method: "POST", body: JSON.stringify({ subject, text }) });
      setText("");
      setNote({ tone: "ok", text: "Sent. Their reply will land in this thread." });
      router.refresh();
    } catch (err) {
      const off = err instanceof ApiClientError && err.code === "mail_off";
      setNote({ tone: "error", text: off ? `${err.message} Connect Resend in Settings.` : err instanceof Error ? err.message : "Not sent." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-[0.7rem]">
      <div className="flex flex-wrap items-end gap-[0.6rem]">
        <p className="flex-1 text-[0.8125rem] text-desk-subtle">
          To <span className="text-desk-ink">{to}</span>
        </p>
        {templates.length ? (
          <label className="flex flex-col gap-[0.3rem]">
            <span className="sr-only">Use a template</span>
            <select defaultValue="" onChange={(e) => void applyTemplate(e.target.value)} className={`${FIELD} w-auto py-[0.4rem]`}>
              <option value="">Use a template…</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      <label className="flex flex-col gap-[0.3rem]">
        <span className={LABEL}>Subject</span>
        <input value={subject} onChange={(e) => setSubject(e.target.value)} required maxLength={200} className={FIELD} />
      </label>
      <label className="flex flex-col gap-[0.3rem]">
        <span className={LABEL}>Message</span>
        <textarea value={text} onChange={(e) => setText(e.target.value)} required rows={6} maxLength={20000} className={FIELD} />
      </label>
      <div className="flex items-center justify-between gap-[0.75rem]">
        <p role="status" className={`text-[0.8125rem] ${note?.tone === "error" ? "text-desk-danger" : "text-desk-ivy"}`}>
          {note?.text}
        </p>
        <button type="submit" disabled={busy || !text.trim() || !subject.trim()} className={BTN_PRIMARY}>
          {busy ? "Sending…" : "Send email"}
        </button>
      </div>
    </form>
  );
};
