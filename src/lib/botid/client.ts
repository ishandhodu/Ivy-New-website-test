/**
 * Vercel BotID in the browser, started only where a protected request can
 * come from (ADR-0050): the contact form and the desk sign-in. No other page
 * pays for it — `botid/client/core` is a small chunk fetched when one of
 * those forms mounts.
 *
 * `initBotId` wraps `window.fetch` so a POST to a listed route carries the
 * BotID headers. The challenge is primed on mount (with an already-aborted
 * request, so nothing is sent) so Send is never slowed by it.
 *
 * In development `initBotId` is a no-op (BotID's own rule).
 */
import { BOTID_PROTECTED_ROUTES } from "./routes";

let started: Promise<void> | null = null;

const primeBotId = () => {
  const aborted = new AbortController();
  aborted.abort();
  fetch(BOTID_PROTECTED_ROUTES[0].path, { method: "POST", signal: aborted.signal }).catch(() => {});
};

/** Start BotID once per page session; safe to call from every mount. */
export const ensureBotId = (): Promise<void> => {
  if (typeof window === "undefined") return Promise.resolve();
  started ??= import("botid/client/core")
    .then(({ initBotId }) => {
      initBotId({ protect: BOTID_PROTECTED_ROUTES });
      primeBotId();
    })
    .catch((error: unknown) => {
      // The chunk failed to load: requests go out unwrapped, and the server decides.
      console.warn("[botid] client not started:", error instanceof Error ? error.message : error);
    });
  return started;
};
