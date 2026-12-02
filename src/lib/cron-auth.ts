/**
 * Vercel Cron's authorisation (ADR-0050): Vercel sends
 * `Authorization: Bearer <CRON_SECRET>` with every scheduled call. Anything
 * else is refused, and an unset or short secret refuses everything — a cron
 * route is never open. Server-only.
 */
import { createHash, timingSafeEqual } from "node:crypto";

import { getServerEnv } from "@/env";

/** Shorter than this is a typo, not a secret: the routes stay shut. */
export const CRON_SECRET_MIN_LENGTH = 32;

/** The secret, or null when it is unset or too short to trust. */
export function getCronSecret(): string | null {
  const secret = getServerEnv().CRON_SECRET?.trim();
  return secret && secret.length >= CRON_SECRET_MIN_LENGTH ? secret : null;
}

const digest = (value: string) => createHash("sha256").update(value).digest();

/**
 * True only for `Bearer <secret>`. Both sides are hashed first, so the
 * comparison takes the same time whatever the header's length or content.
 */
export function isCronAuthorised(header: string | null, secret = getCronSecret()): boolean {
  if (!secret) return false;
  return timingSafeEqual(digest(header ?? ""), digest(`Bearer ${secret}`));
}
