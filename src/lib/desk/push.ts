/**
 * Phone and desktop alerts (Web Push, ADR-0050; ported from Goldiam's House
 * Desk). Free and needs no DNS: each founder's browser hands us a
 * subscription, and each alert is encrypted for that device and posted to its
 * push service with our VAPID key. Server-only.
 *
 * Nothing here may fail an inquiry: callers wrap it, and a bad or missing key
 * only turns the alerts off.
 */
import { eq } from "drizzle-orm";
import webPush from "web-push";
import { z } from "zod";

import { getServerEnv } from "@/env";
import { adminPaths } from "@/lib/admin/paths";

import type { DeskDb } from "./db/client";
import { pushSubscriptions } from "./db/schema";

export interface PushConfig {
  publicKey: string;
  privateKey: string;
  subject: string;
}

/** What the service worker shows (`public/admin-sw.js` reads these fields). */
export interface PushPayload {
  title: string;
  body: string;
  /** Opened when the alert is tapped. */
  url: string;
  /** One alert per tag on screen: a newer one replaces it. */
  tag: string;
}

/** A browser's `PushSubscription.toJSON()`, as `/api/admin/push` accepts it. */
export const pushSubscriptionSchema = z.object({
  endpoint: z.url({ protocol: /^https$/ }).max(2048),
  keys: z.object({
    p256dh: z.string().min(1).max(256),
    auth: z.string().min(1).max(64),
  }),
});
export type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>;

const base64UrlBytes = (value: string): number =>
  /^[A-Za-z0-9_-]+$/.test(value) ? Buffer.from(value, "base64url").length : 0;

const configSchema = z.object({
  /** An uncompressed P-256 point: 65 bytes. */
  publicKey: z.string().refine((v) => base64UrlBytes(v) === 65),
  privateKey: z.string().refine((v) => base64UrlBytes(v) === 32),
  subject: z.string().regex(/^(mailto:.+@.+|https:\/\/.+)$/),
});

/** Null until all three `VAPID_*` values are set and valid. A bad value is logged by name. */
export function getPushConfig(): PushConfig | null {
  const env = getServerEnv();
  const raw = {
    publicKey: env.VAPID_PUBLIC_KEY,
    privateKey: env.VAPID_PRIVATE_KEY,
    subject: env.VAPID_SUBJECT,
  };
  if (!raw.publicKey && !raw.privateKey && !raw.subject) return null;
  const parsed = configSchema.safeParse(raw);
  if (!parsed.success) {
    console.error("[push] alerts not set up:", parsed.error.issues.map((i) => i.path.join(".")).join(", "));
    return null;
  }
  return parsed.data;
}

export async function savePushSubscription(
  db: DeskDb,
  sub: PushSubscriptionInput,
  label?: string,
): Promise<void> {
  await db
    .insert(pushSubscriptions)
    .values({ endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth, label })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: { p256dh: sub.keys.p256dh, auth: sub.keys.auth, label },
    });
}

export async function deletePushSubscription(db: DeskDb, endpoint: string): Promise<void> {
  await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint));
}

const isGone = (error: unknown): boolean => {
  const status = (error as { statusCode?: unknown } | null)?.statusCode;
  return status === 404 || status === 410;
};

export interface PushOutcome {
  sent: number;
  /** Answered 404/410 and deleted. */
  dropped: number;
  failed: number;
}

/** Sends one alert to every stored device (or only `only`). Forgotten devices are deleted. */
export async function sendPush(
  db: DeskDb,
  config: PushConfig,
  payload: PushPayload,
  only?: PushSubscriptionInput,
): Promise<PushOutcome> {
  const targets = only
    ? [{ endpoint: only.endpoint, p256dh: only.keys.p256dh, auth: only.keys.auth }]
    : await db
        .select({ endpoint: pushSubscriptions.endpoint, p256dh: pushSubscriptions.p256dh, auth: pushSubscriptions.auth })
        .from(pushSubscriptions);

  const body = JSON.stringify(payload);
  const results = await Promise.allSettled(
    targets.map((t) =>
      webPush.sendNotification({ endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth } }, body, {
        vapidDetails: config,
        TTL: 60 * 60 * 24,
        urgency: "high",
        timeout: 10_000,
      }),
    ),
  );

  const outcome: PushOutcome = { sent: 0, dropped: 0, failed: 0 };
  await Promise.all(
    results.map(async (result, i) => {
      if (result.status === "fulfilled") outcome.sent += 1;
      else if (isGone(result.reason)) {
        outcome.dropped += 1;
        await deletePushSubscription(db, targets[i].endpoint);
      } else outcome.failed += 1;
    }),
  );
  return outcome;
}

/** Push to every device; never throws. */
export async function pushAll(db: DeskDb, payload: PushPayload): Promise<PushOutcome | null> {
  try {
    const config = getPushConfig();
    if (!config) return null;
    const outcome = await sendPush(db, config, payload);
    if (outcome.failed > 0) console.error("[push] alerts not delivered:", outcome);
    return outcome;
  } catch (error) {
    console.error("[push] alert failed:", error instanceof Error ? error.message : "unknown error");
    return null;
  }
}

/** Sent once, to the device that just turned alerts on. */
export const confirmationAlert: PushPayload = {
  title: "Alerts are on ✦",
  body: "This device will hear about every new lead, reply and reminder.",
  url: adminPaths.home(),
  tag: "desk-alerts-on",
};
