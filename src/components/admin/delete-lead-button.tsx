"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { adminPaths } from "@/lib/admin/paths";
import { apiFetch } from "@/lib/api-client";

import { Icon } from "./icons";
import { BTN_DANGER } from "./styles";

/** Delete a lead (spam, a duplicate) after a confirm. The contact stays. */
export const DeleteLeadButton = ({ leadId, label }: { leadId: string; label: string }) => {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        if (!window.confirm(`Delete ${label}? Its notes, emails and tasks go too. This can't be undone.`)) return;
        setBusy(true);
        try {
          await apiFetch(`/api/admin/leads/${leadId}`, { method: "DELETE" });
          router.replace(adminPaths.inbox());
          router.refresh();
        } catch (err) {
          window.alert(err instanceof Error ? err.message : "Couldn't delete it.");
          setBusy(false);
        }
      }}
      className={BTN_DANGER}
    >
      <Icon name="trash" />
      {busy ? "Deleting…" : "Delete lead"}
    </button>
  );
};
