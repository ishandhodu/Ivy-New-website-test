"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { apiFetch } from "@/lib/api-client";

import { BTN_DANGER, BTN_GHOST, BTN_PRIMARY, FIELD, LABEL, RAISED } from "./styles";

export interface TemplateItem {
  id: string;
  title: string;
  subject: string;
  body: string;
}

const Fields = ({ t }: { t?: TemplateItem }) => (
  <>
    <label className="flex flex-col gap-[0.3rem]">
      <span className={LABEL}>Name</span>
      <input name="title" required maxLength={80} defaultValue={t?.title} className={FIELD} />
    </label>
    <label className="flex flex-col gap-[0.3rem]">
      <span className={LABEL}>Subject</span>
      <input name="subject" required maxLength={200} defaultValue={t?.subject} className={FIELD} />
    </label>
    <label className="flex flex-col gap-[0.3rem]">
      <span className={LABEL}>Body</span>
      <textarea name="body" required rows={7} maxLength={10000} defaultValue={t?.body} className={FIELD} />
    </label>
  </>
);

const read = (e: FormEvent<HTMLFormElement>) => {
  const d = new FormData(e.currentTarget);
  return { title: String(d.get("title") ?? "").trim(), subject: String(d.get("subject") ?? "").trim(), body: String(d.get("body") ?? "") };
};

/**
 * Ready replies (ADR-0050). `{first}`, `{name}` and `{project}` are filled in
 * per lead when one is picked in the e-mail composer.
 */
export const TemplateEditor = ({ templates }: { templates: TemplateItem[] }) => {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const call = async (path: string, method: string, body?: object) => {
    setError(null);
    try {
      await apiFetch(path, { method, body: body ? JSON.stringify(body) : undefined });
      setOpen(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save.");
    }
  };

  return (
    <div className="flex flex-col gap-[0.6rem]">
      <p className="text-[0.8125rem] text-desk-subtle">
        Placeholders: <code className="text-desk-ink">{"{first}"}</code> <code className="text-desk-ink">{"{name}"}</code>{" "}
        <code className="text-desk-ink">{"{project}"}</code>
      </p>
      <ul className="flex flex-col gap-[0.4rem]">
        {templates.map((t) => (
          <li key={t.id} className={`${RAISED} p-[0.2rem]`}>
            <button
              type="button"
              aria-expanded={open === t.id}
              onClick={() => setOpen(open === t.id ? null : t.id)}
              className="flex w-full items-center justify-between gap-[0.5rem] rounded-[0.5rem] px-[0.6rem] py-[0.5rem] text-left text-[0.875rem] text-desk-ink hover:bg-desk-raised-hover"
            >
              <span className="truncate">{t.title}</span>
              <span className="truncate text-[0.75rem] text-desk-subtle">{t.subject}</span>
            </button>
            {open === t.id ? (
              <form onSubmit={(e) => { e.preventDefault(); void call(`/api/admin/templates/${t.id}`, "PATCH", read(e)); }} className="flex flex-col gap-[0.6rem] p-[0.6rem]">
                <Fields t={t} />
                <div className="flex justify-between gap-[0.5rem]">
                  <button type="button" onClick={() => window.confirm(`Delete “${t.title}”?`) && void call(`/api/admin/templates/${t.id}`, "DELETE")} className={BTN_DANGER}>
                    Delete
                  </button>
                  <button type="submit" className={BTN_PRIMARY}>Save</button>
                </div>
              </form>
            ) : null}
          </li>
        ))}
      </ul>
      {open === "new" ? (
        <form onSubmit={(e) => { e.preventDefault(); void call("/api/admin/templates", "POST", read(e)); }} className={`${RAISED} flex flex-col gap-[0.6rem] p-[0.8rem]`}>
          <Fields />
          <div className="flex justify-end gap-[0.5rem]">
            <button type="button" onClick={() => setOpen(null)} className={BTN_GHOST}>Cancel</button>
            <button type="submit" className={BTN_PRIMARY}>Add template</button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setOpen("new")} className={`${BTN_GHOST} w-fit`}>+ New template</button>
      )}
      {error ? <p role="alert" className="text-[0.8125rem] text-desk-danger">{error}</p> : null}
    </div>
  );
};
