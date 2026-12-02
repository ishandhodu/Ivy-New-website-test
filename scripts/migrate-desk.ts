/**
 * Applies the Ivy Desk migrations to Neon during the Vercel production build (ADR-0051):
 *
 *   yarn vercel-build        # Vercel runs this instead of `build`
 *
 * The Marketplace marks DATABASE_URL as sensitive, so it can't be pulled to a laptop —
 * the build is the one place that can reach it. Only production migrates; previews and
 * local builds skip, so a branch's unmerged migration never touches live leads.
 */
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (process.env.VERCEL_ENV !== "production" || !url) {
    process.stdout.write("Desk migrations skipped (not a production build with a database).\n");
    return;
  }
  await migrate(drizzle(neon(url)), { migrationsFolder: "drizzle" });
  process.stdout.write("Desk migrations applied.\n");
}

main().catch((error: unknown) => {
  process.stderr.write(`Desk migrations failed: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
