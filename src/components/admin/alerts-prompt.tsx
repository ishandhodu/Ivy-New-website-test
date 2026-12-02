"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { adminPaths } from "@/lib/admin/paths";

import { usePushAlerts } from "./push-alerts";
import { BTN_GHOST, BTN_PRIMARY, PANEL } from "./styles";

/**
 * The desk-wide "get alerts on this device" prompt (ADR-0052). Settings → Alerts
 * stays the full control; this surfaces the one next step on every desk page:
 *
 * - iPhone in Safari: how to add the Home Screen app (the only place iOS allows push).
 * - Home Screen app or a desktop browser with alerts off: the "Turn on alerts" button.
 * - Blocked: where to allow them.
 *
 * Hidden once alerts are on. "Not now" hides it on this device for a week.
 */
const SNOOZE_KEY = "ivy-desk-alerts-snoozed";
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

const snoozed = () => {
  try {
    return Date.now() - Number(localStorage.getItem(SNOOZE_KEY) ?? 0) < SNOOZE_MS;
  } catch {
    return false;
  }
};

const snooze = () => {
  try {
    localStorage.setItem(SNOOZE_KEY, String(Date.now()));
  } catch {
    // Private mode: the prompt simply returns next visit.
  }
};

const ShareIcon = () => (
  <svg viewBox="0 0 24 24" className="inline size-[1em] align-[-0.125em]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-label="Share">
    <path d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1" />
  </svg>
);

export const AlertsPrompt = ({ publicKey }: { publicKey: string | null }) => {
  const { state, busy, message, turnOn } = usePushAlerts(publicKey);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    setHidden(snoozed());
  }, []);

  if (!publicKey || hidden) return null;
  if (state === "checking" || state === "unsupported") return null;
  if (state === "on" && !message) return null;

  const dismiss = () => {
    snooze();
    setHidden(true);
  };

  const body =
    state === "ios-install" ? (
      <>
        <strong className="font-medium text-desk-ink">Get a ping for every new lead.</strong> In Safari tap <ShareIcon /> Share →{" "}
        <strong className="font-medium text-desk-ink">Add to Home Screen</strong>, open <strong className="font-medium text-desk-ink">Ivy Desk</strong> from
        your Home Screen, sign in, and turn alerts on there.
      </>
    ) : state === "ios-update" ? (
      "Alerts on iPhone need iOS 16.4 or later — Settings → General → Software Update."
    ) : state === "denied" ? (
      "Alerts are blocked on this device. On iPhone: Settings → Notifications → Ivy Desk → Allow. In a browser: the site settings by the address bar."
    ) : state === "on" ? (
      message
    ) : (
      <>
        <strong className="font-medium text-desk-ink">Turn on alerts for this device</strong> — new leads, client replies and reminders, the
        moment they happen.
      </>
    );

  return (
    <aside aria-label="Alerts" className={`${PANEL} mb-[1.25rem] flex flex-col gap-[0.75rem] p-[1rem] sm:flex-row sm:items-center`}>
      <p className="flex-1 text-[0.875rem] leading-relaxed text-desk-muted">{body}</p>
      <div className="flex shrink-0 gap-[0.5rem]">
        {state === "off" ? (
          <button type="button" onClick={turnOn} disabled={busy} className={BTN_PRIMARY}>
            {busy ? "Turning on…" : "Turn on alerts"}
          </button>
        ) : null}
        {state !== "on" ? (
          <button type="button" onClick={dismiss} className={BTN_GHOST}>
            Not now
          </button>
        ) : (
          <Link href={adminPaths.settings()} className={BTN_GHOST}>
            Alert settings
          </Link>
        )}
      </div>
      {message && state !== "on" ? <p role="status" className="text-[0.8125rem] text-desk-ivy sm:basis-full">{message}</p> : null}
    </aside>
  );
};
