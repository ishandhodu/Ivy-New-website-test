"use client";

import { startAuthentication } from "@simplewebauthn/browser";
import type { PublicKeyCredentialRequestOptionsJSON } from "@simplewebauthn/browser";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { adminPaths } from "@/lib/admin/paths";
import { apiFetch } from "@/lib/api-client";
import { ensureBotId } from "@/lib/botid/client";

import { Icon } from "./icons";
import { HoverLift } from "./motion";
import { BTN_GHOST, BTN_PRIMARY, FIELD, LABEL } from "./styles";

/**
 * The shared sign-in (ADR-0050): e-mail + password, or one tap with a passkey
 * (Face ID / Touch ID) once a device has added one in Settings.
 */
export const LoginForm = () => {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"password" | "passkey" | null>(null);

  // The password sign-in is BotID-protected: start the client early.
  useEffect(() => {
    void ensureBotId();
  }, []);

  const done = () => {
    router.replace(adminPaths.home());
    router.refresh();
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy("password");
    setError(null);
    try {
      await ensureBotId();
      await apiFetch("/api/admin/session", {
        method: "POST",
        body: JSON.stringify({ username: String(data.get("username") ?? ""), password: String(data.get("password") ?? "") }),
      });
      done();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't sign in.");
      setBusy(null);
    }
  };

  const withPasskey = async () => {
    setBusy("passkey");
    setError(null);
    try {
      const optionsJSON = await apiFetch<PublicKeyCredentialRequestOptionsJSON>("/api/admin/session/passkey");
      const response = await startAuthentication({ optionsJSON });
      await apiFetch("/api/admin/session/passkey", { method: "POST", body: JSON.stringify({ response }) });
      done();
    } catch (err) {
      const cancelled = err instanceof Error && err.name === "NotAllowedError";
      setError(cancelled ? "Passkey sign-in was cancelled." : err instanceof Error ? err.message : "Passkey sign-in failed.");
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-[1.25rem]">
      <HoverLift className="rounded-desk-sm" glowClassName="rounded-desk-sm shadow-desk-glow">
        <button type="button" onClick={withPasskey} disabled={busy !== null} className={`${BTN_PRIMARY} w-full py-[0.8rem] text-[0.875rem]`}>
          <Icon name="key" />
          {busy === "passkey" ? "Waiting for your device…" : "Sign in with Face ID / passkey"}
        </button>
      </HoverLift>
      <div className="flex items-center gap-[0.75rem] text-[0.6875rem] uppercase tracking-[0.16em] text-desk-subtle">
        <span aria-hidden className="h-px flex-1 bg-desk-line" />
        or
        <span aria-hidden className="h-px flex-1 bg-desk-line" />
      </div>
      <form onSubmit={onSubmit} className="flex flex-col gap-[0.9rem]">
        <label className="flex flex-col gap-[0.35rem]">
          <span className={LABEL}>Username</span>
          <input name="username" type="text" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username webauthn" required className={FIELD} />
        </label>
        <label className="flex flex-col gap-[0.35rem]">
          <span className={LABEL}>Password</span>
          <input name="password" type="password" autoComplete="current-password" required className={FIELD} />
        </label>
        {error ? (
          <p role="alert" className="text-[0.8125rem] text-desk-danger">
            {error}
          </p>
        ) : null}
        <button type="submit" disabled={busy !== null} className={`${BTN_GHOST} w-full py-[0.7rem]`}>
          {busy === "password" ? "Signing in…" : "Sign in with password"}
        </button>
      </form>
    </div>
  );
};
