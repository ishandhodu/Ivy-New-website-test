/**
 * Creates (or migrates) the local dev database for Ivy Desk (ADR-0050):
 *
 *   yarn db:local            # → ./.desk-db, then set DATABASE_URL=pglite:./.desk-db
 *
 * An in-process Postgres on disk, so local work never touches production leads.
 */
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

async function main() {
  const dir = process.argv[2] ?? "./.desk-db";
  const client = new PGlite(dir);
  await migrate(drizzle(client), { migrationsFolder: "drizzle" });
  await client.close();
  process.stdout.write(`Local desk database ready: DATABASE_URL=pglite:${dir}\n`);
}

void main();
