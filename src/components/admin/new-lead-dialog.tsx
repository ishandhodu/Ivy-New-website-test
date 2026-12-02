"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { PROJECT_TYPES } from "@/data/content/contact";
import { adminPaths } from "@/lib/admin/paths";
import { apiFetch } from "@/lib/api-client";
import { STAGES } from "@/lib/desk/stages";

import { DeskDialog } from "./desk-dialog";
import { useDeskUi } from "./desk-ui-store";
import { BTN_GHOST, BTN_PRIMARY, FIELD, LABEL } from "./styles";

const text = (data: FormData, key: string) => String(data.get(key) ?? "").trim() || undefined;

/** Add a lead by hand (a referral, a call, a DM) — then open it. */
export const NewLeadDialog = () => {
  const router = useRouter();
  const { overlay, close } = useDeskUi();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const value = Number(data.get("value"));
    setBusy(true);
    setError(null);
    try {
      const { id } = await apiFetch<{ id: string }>("/api/admin/leads", {
        method: "POST",
        body: JSON.stringify({
          name: text(data, "name"),
          email: text(data, "email"),
          company: text(data, "company"),
          title: text(data, "title"),
          projectType: text(data, "projectType"),
          message: text(data, "message"),
          stage: text(data, "stage"),
          value: Number.isFinite(value) && value > 0 ? Math.round(value) : undefined,
        }),
      });
      close();
      router.push(adminPaths.lead(id));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't add the lead.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DeskDialog open={overlay === "new-lead"} onClose={close} title="New lead">
      <form onSubmit={onSubmit} className="grid grid-cols-2 gap-[0.9rem] p-[1.25rem]">
        <label className="col-span-2 flex flex-col gap-[0.35rem] sm:col-span-1">
          <span className={LABEL}>Name</span>
          <input name="name" required maxLength={120} autoFocus className={FIELD} />
        </label>
        <label className="col-span-2 flex flex-col gap-[0.35rem] sm:col-span-1">
          <span className={LABEL}>Email</span>
          <input name="email" type="email" required maxLength={180} className={FIELD} />
        </label>
        <label className="col-span-2 flex flex-col gap-[0.35rem] sm:col-span-1">
          <span className={LABEL}>Company</span>
          <input name="company" maxLength={160} className={FIELD} />
        </label>
        <label className="col-span-2 flex flex-col gap-[0.35rem] sm:col-span-1">
          <span className={LABEL}>Deal name</span>
          <input name="title" maxLength={160} placeholder="e.g. Bakery site rebuild" className={FIELD} />
        </label>
        <label className="flex flex-col gap-[0.35rem]">
          <span className={LABEL}>Project</span>
          <select name="projectType" defaultValue="" className={FIELD}>
            <option value="">—</option>
            {PROJECT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-[0.35rem]">
          <span className={LABEL}>Stage</span>
          <select name="stage" defaultValue="new" className={FIELD}>
            {STAGES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="col-span-2 flex flex-col gap-[0.35rem]">
          <span className={LABEL}>Estimated value (USD, internal)</span>
          <input name="value" type="number" min={0} step={100} inputMode="numeric" className={FIELD} />
        </label>
        <label className="col-span-2 flex flex-col gap-[0.35rem]">
          <span className={LABEL}>Notes / what they asked for</span>
          <textarea name="message" rows={3} maxLength={5000} className={FIELD} />
        </label>
        {error ? (
          <p role="alert" className="col-span-2 text-[0.8125rem] text-desk-danger">
            {error}
          </p>
        ) : null}
        <div className="col-span-2 flex justify-end gap-[0.6rem]">
          <button type="button" onClick={close} className={BTN_GHOST}>
            Cancel
          </button>
          <button type="submit" disabled={busy} className={BTN_PRIMARY}>
            {busy ? "Adding…" : "Add lead"}
          </button>
        </div>
      </form>
    </DeskDialog>
  );
};
