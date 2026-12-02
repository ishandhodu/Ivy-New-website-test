"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { apiFetch } from "@/lib/api-client";
import { toLocalInput } from "@/lib/desk/format";
import { STAGES, type Stage } from "@/lib/desk/stages";

import { FIELD, LABEL } from "./styles";

export interface LeadControlValues {
  id: string;
  stage: Stage;
  value: number | null;
  nextStep: string | null;
  nextStepAt: string | null;
  handled: boolean;
  lostReason: string | null;
}

/**
 * The deal's levers (ADR-0050): stage, value, next step, answered. Each field
 * saves on its own as soon as it changes — no Save button to forget.
 */
export const LeadControls = ({ lead }: { lead: LeadControlValues }) => {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>(lead.stage);
  const [handled, setHandled] = useState(lead.handled);
  const [status, setStatus] = useState<string | null>(null);

  const save = async (patch: Record<string, unknown>) => {
    setStatus("Saving…");
    try {
      await apiFetch(`/api/admin/leads/${lead.id}`, { method: "PATCH", body: JSON.stringify(patch) });
      setStatus("Saved");
      router.refresh();
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Couldn't save.");
    }
  };

  return (
    <div className="grid grid-cols-2 gap-[0.85rem]">
      <label className="flex flex-col gap-[0.35rem]">
        <span className={LABEL}>Stage</span>
        <select
          value={stage}
          onChange={(e) => {
            const next = e.target.value as Stage;
            setStage(next);
            const patch: Record<string, unknown> = { stage: next };
            if (next === "lost") {
              const reason = window.prompt("Why was it lost? (optional)", lead.lostReason ?? "");
              if (reason !== null) patch.lostReason = reason.trim() || null;
            }
            void save(patch);
          }}
          className={FIELD}
        >
          {STAGES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-[0.35rem]">
        <span className={LABEL}>Value (USD)</span>
        <input
          type="number"
          min={0}
          step={100}
          inputMode="numeric"
          defaultValue={lead.value ?? ""}
          onBlur={(e) => {
            const raw = e.target.value.trim();
            const value = raw === "" ? null : Math.max(0, Math.round(Number(raw)));
            if (value !== lead.value && (value === null || Number.isFinite(value))) void save({ value });
          }}
          className={`${FIELD} tabular-nums`}
        />
      </label>
      <label className="col-span-2 flex flex-col gap-[0.35rem]">
        <span className={LABEL}>Next step</span>
        <input
          defaultValue={lead.nextStep ?? ""}
          maxLength={200}
          placeholder="e.g. Send proposal"
          onBlur={(e) => {
            const v = e.target.value.trim() || null;
            if (v !== lead.nextStep) void save({ nextStep: v });
          }}
          className={FIELD}
        />
      </label>
      <label className="col-span-2 flex flex-col gap-[0.35rem]">
        <span className={LABEL}>Next step on</span>
        <input
          type="datetime-local"
          defaultValue={toLocalInput(lead.nextStepAt)}
          onChange={(e) => void save({ nextStepAt: e.target.value ? new Date(e.target.value).toISOString() : null })}
          className={`${FIELD} [color-scheme:dark]`}
        />
      </label>
      <label className="col-span-2 flex items-center gap-[0.6rem] text-[0.8125rem] text-desk-muted">
        <input
          type="checkbox"
          checked={handled}
          onChange={(e) => {
            setHandled(e.target.checked);
            void save({ handled: e.target.checked });
          }}
          className="size-[1rem] accent-desk-ivy"
        />
        Answered — stop the &ldquo;unanswered&rdquo; reminder
      </label>
      {stage === "lost" && lead.lostReason ? (
        <p className="col-span-2 text-[0.8125rem] text-desk-subtle">Lost because: {lead.lostReason}</p>
      ) : null}
      <p role="status" className="col-span-2 min-h-[1rem] text-[0.75rem] text-desk-subtle">
        {status}
      </p>
    </div>
  );
};
