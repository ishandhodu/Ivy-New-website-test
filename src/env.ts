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
  /**
   * Optional Supabase project the contact form also writes to (table
   * `ivdevs_contact_inquiries`, RLS: anon may INSERT only). Server-only — the
   * browser never sees either value; it posts to `/api/contact`.
   */
  SUPABASE_URL: z.url().optional(),
  SUPABASE_ANON_KEY: z.string().min(1).optional(),
  /** Discord incoming-webhook URL — the contact inbox, one embed per inquiry (ADR-0044). */
  DISCORD_WEBHOOK_URL: z.url().optional(),
});

/** Public env — safe to read anywhere (server or client). */
export const publicEnv = publicSchema.parse({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
});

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
    SUPABASE_URL: process.env.SUPABASE_URL || undefined,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || undefined,
    DISCORD_WEBHOOK_URL: process.env.DISCORD_WEBHOOK_URL || undefined,
    VERCEL_PROJECT_PRODUCTION_URL:
      process.env.VERCEL_PROJECT_PRODUCTION_URL || undefined,
  });
  return cachedServerEnv;
}
