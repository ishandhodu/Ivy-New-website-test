"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** How often the inbox reloads its data while it is on screen. */
const REFRESH_MS = 30_000;

/**
 * Keeps the inbox live (ADR-0050, ported from Goldiam): re-reads it from the server every 30 s
 * while the page is visible, and at once when a founder comes back to it.
 * `router.refresh()` keeps scroll and client state; nothing is cached.
 */
export const InboxRefresh = () => {
  const router = useRouter();

  useEffect(() => {
    let last = Date.now();
    const refresh = () => {
      last = Date.now();
      router.refresh();
    };
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - last > REFRESH_MS / 3) refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);

  return null;
};
