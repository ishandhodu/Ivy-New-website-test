import { z } from "zod";

import { assertAdmin } from "@/lib/admin/auth";
import { handle } from "@/lib/api";
import { requireDeskDb } from "@/lib/desk/db/client";
import {
  confirmationAlert,
  deletePushSubscription,
  getPushConfig,
  pushSubscriptionSchema,
  savePushSubscription,
  sendPush,
} from "@/lib/desk/push";

/**
 * This device's alerts (ADR-0050).
 *
 * - GET: the VAPID public key the browser subscribes with (null = alerts not set up).
 * - POST: save the device and send it a confirmation.
 * - DELETE: forget it.
 */
export const GET = handle(async (req) => {
  assertAdmin(req);
  return { publicKey: getPushConfig()?.publicKey ?? null };
});

const subscribeSchema = z.object({
  subscription: pushSubscriptionSchema,
  label: z.string().trim().max(60).optional(),
});

export const POST = handle(async (req) => {
  assertAdmin(req);
  const { subscription, label } = subscribeSchema.parse(await req.json());
  const db = requireDeskDb();
  await savePushSubscription(db, subscription, label);
  const config = getPushConfig();
  if (config) await sendPush(db, config, confirmationAlert, subscription);
  return { ok: true };
});

const unsubscribeSchema = z.object({ endpoint: z.string().max(2048) });

export const DELETE = handle(async (req) => {
  assertAdmin(req);
  const { endpoint } = unsubscribeSchema.parse(await req.json());
  await deletePushSubscription(requireDeskDb(), endpoint);
  return { ok: true };
});
