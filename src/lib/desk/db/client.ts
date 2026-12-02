/**
 * Ivy Desk's database (ADR-0050): Neon Postgres over HTTP (one request per query, no pool
 * to keep warm — right for serverless functions). Server-only.
 *
 * `null` until `DATABASE_URL` is set, so the site runs unchanged before the
 * database is provisioned: callers fall back to logging.
 *
 * Local development can skip Neon entirely: `DATABASE_URL=pglite:./.desk-db`
 * runs an in-process Postgres on disk (`yarn db:local` creates it). Local only
 * (refused on Vercel); loaded with a runtime `require`, so it is never bundled.
 */
import { createRequire } from "node:module";

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import { getServerEnv } from "@/env";
import { ApiError } from "@/lib/api";

import * as schema from "./schema";

/** Any Postgres driver's database over the desk schema: Neon in production, PGlite in tests. */
export type DeskDb = PgDatabase<PgQueryResultHKT, typeof schema>;

let cached: DeskDb | undefined;

/** Dev hot reload re-runs this module; two engines on one data folder corrupt it. */
const devCache = globalThis as typeof globalThis & { __ivyDeskLocalDb?: DeskDb };

const LOCAL_PREFIX = "pglite:";

/** The on-disk dev database. Opaque to the bundler on purpose. */
function localDb(dir: string): DeskDb {
  // Allowed for `next start` on a laptop (QA of a production build), never on Vercel.
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL=pglite: is for local machines only");
  }
  const load = createRequire(import.meta.url);
  const { PGlite } = load("@electric-sql/pglite") as typeof import("@electric-sql/pglite");
  const { drizzle: drizzleLocal } = load("drizzle-orm/pglite") as typeof import("drizzle-orm/pglite");
  devCache.__ivyDeskLocalDb ??= drizzleLocal(new PGlite(dir), { schema });
  return devCache.__ivyDeskLocalDb;
}

export function getDeskDb(): DeskDb | null {
  const { DATABASE_URL } = getServerEnv();
  if (!DATABASE_URL) return null;
  cached ??= DATABASE_URL.startsWith(LOCAL_PREFIX)
    ? localDb(DATABASE_URL.slice(LOCAL_PREFIX.length))
    : drizzle(neon(DATABASE_URL), { schema });
  return cached;
}

/** For `/api/admin/*`: the database, or a 503 the desk shows as "not set up". */
export function requireDeskDb(): DeskDb {
  const db = getDeskDb();
  if (!db) throw new ApiError(503, "no_database", "The desk's database is not connected yet.");
  return db;
}
