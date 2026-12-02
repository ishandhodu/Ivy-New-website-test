"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent } from "react";

import { adminPaths } from "@/lib/admin/paths";
import { apiFetch } from "@/lib/api-client";

import { BTN_GHOST, LABEL } from "./styles";

interface ImportResult {
  imported: number;
  skipped: { row: number; reason: string }[];
}

/** Download everything as CSV, or bring past leads in from one (ADR-0050). */
export const CsvTools = ({ columns }: { columns: readonly string[] }) => {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const csv = await file.text();
      setResult(await apiFetch<ImportResult>("/api/admin/import", { method: "POST", body: JSON.stringify({ csv }) }));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-[1rem]">
      <div className="flex flex-wrap gap-[0.5rem]">
        <a href={adminPaths.exportCsv("leads")} download className={BTN_GHOST}>Export leads.csv</a>
        <a href={adminPaths.exportCsv("contacts")} download className={BTN_GHOST}>Export contacts.csv</a>
      </div>
      <div className="flex flex-col gap-[0.4rem]">
        <p className={LABEL}>Import leads</p>
        <p className="text-[0.8125rem] text-desk-subtle">
          A CSV with a header row. <code className="text-desk-ink">name</code> and <code className="text-desk-ink">email</code> are required; also
          read: {columns.filter((c) => c !== "name" && c !== "email").join(", ")}. Imported leads are marked read and send no alerts.
        </p>
        <label className={`${BTN_GHOST} w-fit cursor-pointer`}>
          {busy ? "Importing…" : "Choose a CSV…"}
          <input type="file" accept=".csv,text/csv" onChange={onFile} disabled={busy} className="sr-only" />
        </label>
        {result ? (
          <div role="status" className="text-[0.8125rem] text-desk-muted">
            <p className="text-desk-ivy">Imported {result.imported} lead{result.imported === 1 ? "" : "s"}.</p>
            {result.skipped.length ? (
              <ul className="mt-[0.3rem] list-disc pl-[1.1rem]">
                {result.skipped.slice(0, 10).map((s) => (
                  <li key={s.row}>Row {s.row}: {s.reason}</li>
                ))}
                {result.skipped.length > 10 ? <li>…and {result.skipped.length - 10} more skipped</li> : null}
              </ul>
            ) : null}
          </div>
        ) : null}
        {error ? <p role="alert" className="text-[0.8125rem] text-desk-danger">{error}</p> : null}
      </div>
    </div>
  );
};
