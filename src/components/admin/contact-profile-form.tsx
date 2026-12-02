"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { apiFetch } from "@/lib/api-client";

import { BTN_PRIMARY, FIELD, LABEL } from "./styles";

export interface ContactProfile {
  id: string;
  name: string;
  company: string | null;
  phone: string | null;
  website: string | null;
  tags: string[];
  notes: string | null;
}

const val = (data: FormData, key: string) => String(data.get(key) ?? "").trim() || null;

/** Everything the founders know about a contact, edited in one form. */
export const ContactProfileForm = ({ contact }: { contact: ContactProfile }) => {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const tags = String(data.get("tags") ?? "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    setBusy(true);
    setStatus(null);
    try {
      await apiFetch(`/api/admin/contacts/${contact.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: val(data, "name") ?? contact.name,
          company: val(data, "company"),
          phone: val(data, "phone"),
          website: val(data, "website"),
          notes: val(data, "notes"),
          tags,
        }),
      });
      setStatus("Saved");
      router.refresh();
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Couldn't save.");
    } finally {
      setBusy(false);
    }
  };

  const field = (name: keyof ContactProfile, label: string, type = "text") => (
    <label className="flex flex-col gap-[0.35rem]">
      <span className={LABEL}>{label}</span>
      <input name={name} type={type} defaultValue={(contact[name] as string | null) ?? ""} maxLength={300} className={FIELD} />
    </label>
  );

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-[0.85rem]">
      {field("name", "Name")}
      {field("company", "Company")}
      {field("phone", "Phone", "tel")}
      {field("website", "Website", "url")}
      <label className="flex flex-col gap-[0.35rem]">
        <span className={LABEL}>Tags (comma-separated)</span>
        <input name="tags" defaultValue={contact.tags.join(", ")} placeholder="referral, boston, repeat" className={FIELD} />
      </label>
      <label className="flex flex-col gap-[0.35rem]">
        <span className={LABEL}>Notes</span>
        <textarea name="notes" rows={5} maxLength={5000} defaultValue={contact.notes ?? ""} className={FIELD} />
      </label>
      <div className="flex items-center justify-between gap-[0.75rem]">
        <p role="status" className="text-[0.8125rem] text-desk-subtle">
          {status}
        </p>
        <button type="submit" disabled={busy} className={BTN_PRIMARY}>
          {busy ? "Saving…" : "Save profile"}
        </button>
      </div>
    </form>
  );
};
