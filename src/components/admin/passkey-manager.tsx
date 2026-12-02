"use client";

import { startRegistration } from "@simplewebauthn/browser";
import type { PublicKeyCredentialCreationOptionsJSON } from "@simplewebauthn/browser";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { apiFetch } from "@/lib/api-client";
import { formatDay } from "@/lib/desk/format";

import { Icon } from "./icons";
import { BTN_ICON, BTN_PRIMARY, FIELD, RAISED } from "./styles";

export interface PasskeyItem {
  id: string;
  label: string;
  createdAt: string;
  lastUsedAt: string | null;
}

/** Add Face ID / Touch ID to this device, or forget a lost one (ADR-0050). */
export const PasskeyManager = ({ keys }: { keys: PasskeyItem[] }) => {
  const router = useRouter();
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const optionsJSON = await apiFetch<PublicKeyCredentialCreationOptionsJSON>("/api/admin/passkeys");
      const response = await startRegistration({ optionsJSON });
      await apiFetch("/api/admin/passkeys", { method: "POST", body: JSON.stringify({ label: label.trim(), response }) });
      setLabel("");
      setMessage({ ok: true, text: "Passkey added — next time, sign in with one tap." });
      router.refresh();
    } catch (err) {
      const cancelled = err instanceof Error && err.name === "NotAllowedError";
      setMessage({ ok: false, text: cancelled ? "Cancelled." : err instanceof Error ? err.message : "Couldn't add the passkey." });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (key: PasskeyItem) => {
    if (!window.confirm(`Remove the passkey “${key.label}”?`)) return;
    try {
      await apiFetch(`/api/admin/passkeys/${encodeURIComponent(key.id)}`, { method: "DELETE" });
      router.refresh();
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "Couldn't remove it." });
    }
  };

  return (
    <div className="flex flex-col gap-[0.85rem]">
      {keys.length ? (
        <ul className="flex flex-col gap-[0.4rem]">
          {keys.map((k) => (
            <li key={k.id} className={`${RAISED} flex items-center gap-[0.7rem] px-[0.8rem] py-[0.55rem]`}>
              <Icon name="key" className="size-[1rem] text-desk-ivy" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[0.875rem] text-desk-ink">{k.label}</span>
                <span className="text-[0.75rem] text-desk-subtle">
                  Added {formatDay(k.createdAt)} · {k.lastUsedAt ? `last used ${formatDay(k.lastUsedAt)}` : "never used"}
                </span>
              </span>
              <button type="button" onClick={() => void remove(k)} aria-label={`Remove ${k.label}`} className={BTN_ICON}>
                <Icon name="trash" className="size-[0.95rem]" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[0.875rem] text-desk-muted">No passkeys yet. Add one on each phone and laptop you use.</p>
      )}
      <form onSubmit={add} className="flex flex-wrap gap-[0.5rem]">
        <label className="min-w-[12rem] flex-1">
          <span className="sr-only">Name this device</span>
          <input value={label} onChange={(e) => setLabel(e.target.value)} required maxLength={60} placeholder="e.g. Viraj's iPhone" className={FIELD} />
        </label>
        <button type="submit" disabled={busy || !label.trim()} className={BTN_PRIMARY}>
          <Icon name="key" />
          {busy ? "Waiting for device…" : "Add passkey"}
        </button>
      </form>
      {message ? (
        <p role="status" className={`text-[0.8125rem] ${message.ok ? "text-desk-ivy" : "text-desk-danger"}`}>
          {message.text}
        </p>
      ) : null}
    </div>
  );
};
