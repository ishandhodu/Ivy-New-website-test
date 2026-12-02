import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Logic-layer tests only (Ivy Desk, ADR-0050). Database tests run on PGlite —
 * a real in-memory Postgres with the `drizzle/` migrations applied. UI is
 * verified with Playwright screenshots instead.
 */
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    testTimeout: 30_000,
  },
});
