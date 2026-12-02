"use client";

import { useEffect, useState } from "react";

import { adminServiceWorker } from "@/lib/admin/paths";
import { apiFetch } from "@/lib/api-client";

import { BTN_GHOST, BTN_PRIMARY } from "./styles";

/**
 * "Turn on alerts" (ADR-0050, ported from Goldiam): a push on every new lead,
 * reply and reminder, on this device. An iPhone only receives them from the
 * Home Screen app (iOS 16.4+), so Safari is shown how to add it first.
 */
type DeviceState = "checking" | "ios-install" | "ios-update" | "unsupported" | "denied" | "off" | "on";

const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const keyBytes = (base64Url: string): Uint8Array<ArrayBuffer> => {
  const base64 = (base64Url + "=".repeat((4 - (base64Url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return bytes;
};

const deskRegistration = () => navigator.serviceWorker.getRegistration(adminServiceWorker.scope);

const activeRegistration = async () => {
  const reg = await navigator.serviceWorker.register(adminServiceWorker.url, { scope: adminServiceWorker.scope });
  const pending = reg.installing ?? reg.waiting;
  if (!reg.active && pending) {
    await new Promise<void>((resolve) => pending.addEventListener("statechange", () => pending.state === "activated" && resolve()));
  }
  return reg;
};

const deviceLabel = () => {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) return "Android";
  if (/Mac/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "Windows PC";
  return "This device";
};

const detect = async (): Promise<DeviceState> => {
  const ios = isIos();
  if (ios && !isStandalone()) return "ios-install";
  if (!pushSupported()) return ios ? "ios-update" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  const sub = await (await deskRegistration())?.pushManager.getSubscription();
  return sub ? "on" : "off";
};

const COPY: Record<Exclude<DeviceState, "off" | "on">, string> = {
  checking: "Checking this device…",
  "ios-install": "On iPhone, alerts only reach the Home Screen app: in Safari tap Share → Add to Home Screen, open Ivy Desk from there, sign in, then turn alerts on.",
  "ios-update": "This iPhone needs iOS 16.4 or later for alerts (Settings → General → Software Update).",
  unsupported: "This browser can't show alerts. Use Chrome, Edge, Firefox or Safari, or the Home Screen app on iPhone.",
  denied: "Alerts are blocked for this site. Allow notifications in the browser's (or iPhone's) settings, then reload.",
};

/** This device's alert state and the actions on it — shared by Settings and the desk-wide prompt. */
export const usePushAlerts = (publicKey: string | null) => {
  const [state, setState] = useState<DeviceState>("checking");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    detect()
      .then((s) => live && setState(s))
      .catch(() => live && setState("unsupported"));
    return () => {
      live = false;
    };
  }, []);

  const run = async (work: () => Promise<string>) => {
    setBusy(true);
    setMessage(null);
    try {
      setMessage(await work());
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Something went wrong — try again.");
    } finally {
      setBusy(false);
    }
  };

  const turnOn = () =>
    run(async () => {
      if (!publicKey) return "Alerts aren't set up yet.";
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return "Permission wasn't granted.";
      }
      const reg = await activeRegistration();
      const options = { userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) };
      const sub = await reg.pushManager.subscribe(options).catch(async (error: unknown) => {
        const old = await reg.pushManager.getSubscription();
        if (!old) throw error;
        await old.unsubscribe();
        return reg.pushManager.subscribe(options);
      });
      await apiFetch("/api/admin/push", { method: "POST", body: JSON.stringify({ subscription: sub.toJSON(), label: deviceLabel() }) });
      setState("on");
      return "Done — a first alert is on its way to this device.";
    });

  const turnOff = () =>
    run(async () => {
      const sub = await (await deskRegistration())?.pushManager.getSubscription();
      if (sub) {
        await apiFetch("/api/admin/push", { method: "DELETE", body: JSON.stringify({ endpoint: sub.endpoint }) });
        await sub.unsubscribe();
      }
      setState("off");
      return "Alerts are off on this device.";
    });

  const test = () =>
    run(async () => {
      const r = await apiFetch<{ sent: number; failed: number }>("/api/admin/push/test", { method: "POST" });
      return `Test sent to ${r.sent} device${r.sent === 1 ? "" : "s"}${r.failed ? ` (${r.failed} failed)` : ""}.`;
    });

  return { state, busy, message, turnOn, turnOff, test };
};

export const PushAlerts = ({ publicKey }: { publicKey: string | null }) => {
  const { state, busy, message, turnOn, turnOff, test } = usePushAlerts(publicKey);

  if (!publicKey) {
    return <p className="text-[0.875rem] text-desk-muted">Alerts need the VAPID keys in Vercel (see the checklist below).</p>;
  }
  return (
    <div className="flex flex-col gap-[0.75rem]">
      {state === "off" || state === "on" ? (
        <div className="flex flex-wrap items-center justify-between gap-[0.75rem]">
          <p className="text-[0.875rem] text-desk-muted">
            {state === "on" ? "Alerts are on for this device." : "Get an alert on this device for every new lead, reply and reminder."}
          </p>
          <div className="flex gap-[0.5rem]">
            {state === "on" ? (
              <>
                <button type="button" onClick={test} disabled={busy} className={BTN_GHOST}>Send a test</button>
                <button type="button" onClick={turnOff} disabled={busy} className={BTN_GHOST}>Turn off</button>
              </>
            ) : (
              <button type="button" onClick={turnOn} disabled={busy} className={BTN_PRIMARY}>{busy ? "Turning on…" : "Turn on alerts"}</button>
            )}
          </div>
        </div>
      ) : (
        <p className="text-[0.875rem] text-desk-muted">{COPY[state]}</p>
      )}
      <p role="status" className="text-[0.8125rem] text-desk-ivy">{message}</p>
    </div>
  );
};
