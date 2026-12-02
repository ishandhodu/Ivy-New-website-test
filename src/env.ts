/**
 * Validated environment variables.
 *
 * `publicEnv` holds `NEXT_PUBLIC_*` values — inlined into the client bundle,
 * safe in the browser. `getServerEnv()` holds server-only values (secrets) —
 * never read it from client code; on the client those values are `undefined`.
 *
 * A missing/invalid variable fails fast with a clear zod error rather than
 * surfacing as a confusing runtime bug later.
 */

import { z } from "zod";

const publicSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url().optional(),
});

const serverSchema = z.object({
  /**
   * Vercel's production domain (a system variable, set at build time). The
   * site's origin falls back to it when `NEXT_PUBLIC_SITE_URL` is unset (D-019).
   */
  VERCEL_PROJECT_PRODUCTION_URL: z.string().optional(),
  /** Discord incoming-webhook URL — optional extra alert per inquiry (ADR-0044, ADR-0050). */
  DISCORD_WEBHOOK_URL: z.url().optional(),

  // ── Ivy Desk, the CRM at /admin (ADR-0050). All optional: the site runs
  //    unchanged until they are set, and /admin says what is missing. ──
  /** Neon Postgres (Vercel Marketplace). Pooled URL for queries. */
  DATABASE_URL: z.string().optional(),
  /** The one shared sign-in: e-mail, `scrypt:` hash (`yarn admin:hash-password`), cookie secret. */
  ADMIN_USERNAME: z.string().optional(),
  ADMIN_PASSWORD_HASH: z.string().optional(),
  ADMIN_SESSION_SECRET: z.string().optional(),
  /** Web Push (VAPID) — phone/desktop alerts. `npx web-push generate-vapid-keys`. */
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_SUBJECT: z.string().optional(),
  /** Resend — alert e-mails, outbound replies, inbound replies via webhook. */
  RESEND_API_KEY: z.string().optional(),
  RESEND_WEBHOOK_SECRET: z.string().optional(),
  /** Verified sender, e.g. `Ivy Devs <hello@ivy-dev.com>`. */
  DESK_FROM_EMAIL: z.string().optional(),
  /** Domain whose inbound mail Resend forwards to the webhook, e.g. `reply.ivy-dev.com`. */
  DESK_REPLY_DOMAIN: z.string().optional(),
  /** Comma-separated founder inboxes for new-lead alerts and the daily digest. */
  DESK_ALERT_EMAILS: z.string().optional(),
  /** Vercel Cron's bearer secret (32+ chars). */
  CRON_SECRET: z.string().optional(),
});

/** Public env — safe to read anywhere (server or client). */
export const publicEnv = publicSchema.parse({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
});

const DESK_KEYS = [
  "DATABASE_URL",
  "ADMIN_USERNAME",
  "ADMIN_PASSWORD_HASH",
  "ADMIN_SESSION_SECRET",
  "VAPID_PUBLIC_KEY",
  "VAPID_PRIVATE_KEY",
  "VAPID_SUBJECT",
  "RESEND_API_KEY",
  "RESEND_WEBHOOK_SECRET",
  "DESK_FROM_EMAIL",
  "DESK_REPLY_DOMAIN",
  "DESK_ALERT_EMAILS",
  "CRON_SECRET",
] as const;

let cachedServerEnv: z.infer<typeof serverSchema> | undefined;

/**
 * Server-only env. Call from route handlers / server code only — parsed
 * lazily so the client bundle never evaluates it.
 */
export function getServerEnv() {
  cachedServerEnv ??= serverSchema.parse({
    // An empty `KEY=` (a copied .env.example) is unset, not an invalid URL —
    // `site.ts` reads this env at import since D-019, so a bad value would
    // fail the build.
    DISCORD_WEBHOOK_URL: process.env.DISCORD_WEBHOOK_URL || undefined,
    VERCEL_PROJECT_PRODUCTION_URL:
      process.env.VERCEL_PROJECT_PRODUCTION_URL || undefined,
    ...Object.fromEntries(
      DESK_KEYS.map((key) => [key, process.env[key]?.trim() || undefined]),
    ),
  });
  return cachedServerEnv;
}
