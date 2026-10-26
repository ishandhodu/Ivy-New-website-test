"use client";

import { useSyncExternalStore } from "react";

/**
 * Live `matchMedia(query).matches`. `false` on the server and on the hydrating
 * render, so markup must be correct for the `false` case (style the other
 * case with CSS breakpoints, and use this only to decide what JS mounts).
 */
export const useMediaQuery = (query: string): boolean =>
  useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
