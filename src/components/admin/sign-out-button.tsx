"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { adminPaths } from "@/lib/admin/paths";
import { apiFetch } from "@/lib/api-client";

import { Icon } from "./icons";
import { FOCUS } from "./styles";

/** Ends the shared session and goes to the sign-in. */
export const SignOutButton = () => {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await apiFetch("/api/admin/session", { method: "DELETE" }).catch(() => null);
        router.replace(adminPaths.login());
        router.refresh();
      }}
      className={`flex w-full items-center gap-[0.7rem] rounded-desk-sm px-[0.75rem] py-[0.5rem] text-[0.8125rem] text-desk-subtle hover:bg-desk-raised-hover hover:text-desk-ink ${FOCUS}`}
    >
      <Icon name="signout" />
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
};
