"use client";

import { useEffect, useState } from "react";

/** Scroll distance (px) in one direction before the state flips. */
const THRESHOLD = 8;
/** Always shown this close to the top of the page (px). */
const TOP_ZONE = 64;

/**
 * `true` while the visitor scrolls down past the top of the page, `false` as
 * soon as they scroll back up: the phone header's get-out-of-the-way rule. It
 * returns `false` whenever `enabled` is off, so callers gate it on a phone query
 * and desktop never hides. It listens to the native `scroll` event, since Lenis
 * leaves touch scrolling native and still moves `window.scrollY`.
 */
export const useHideOnScroll = (enabled: boolean): boolean => {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let last = window.scrollY;
    let anchor = last; // where the current run in one direction started
    let dir = 0;
    const onScroll = () => {
      const y = window.scrollY;
      const d = y - last;
      last = y;
      if (y < TOP_ZONE) {
        anchor = y;
        setHidden(false);
        return;
      }
      const next = Math.sign(d);
      if (next === 0) return;
      if (next !== dir) {
        dir = next;
        anchor = y - d;
      }
      if (Math.abs(y - anchor) > THRESHOLD) setHidden(dir > 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [enabled]);

  return enabled && hidden;
};
