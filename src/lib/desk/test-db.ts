/**
 * A real Postgres in memory (PGlite) with the desk's migrations applied: the
 * desk's queries run in tests exactly as they will against Neon.
 */
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

import type { DeskDb } from "./db/client";
import * as schema from "./db/schema";

export async function createTestDb(): Promise<DeskDb> {
  const db = drizzle(new PGlite(), { schema });
  await migrate(db, { migrationsFolder: "drizzle" });
  return db;
}
