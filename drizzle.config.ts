import { defineConfig } from "drizzle-kit";

/**
 * Ivy Desk migrations (ADR-0050). `yarn db:generate` writes SQL into
 * `drizzle/` from `src/lib/desk/db/schema.ts` (no database needed);
 * `yarn db:migrate` applies it to `DATABASE_URL`.
 */
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/desk/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
