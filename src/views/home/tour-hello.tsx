"use client";

import { animated, easings, useSpring, type SpringValue } from "@react-spring/web";
import { memo, useEffect, useState } from "react";
import TextEngine from "spring-text-engine";

import { ScribbleArrow } from "@/components/ui/scribble-arrow";
import type { TourNote } from "@/data/content/home";
import { useLoaderStore } from "@/hooks/use-loader";
import { fadeMask } from "@/utils/animation/fade-mask";
import { tourHelloFade } from "@/utils/showreel/timeline";

export interface TourHelloProps {
  /** Global scroll spring (0→1). */
  p: SpringValue<number>;
  note: TourNote;
}

/** localStorage flag: the hello has been shown in this browser. */
const SEEN_KEY = "ivy-tour-hello-seen";
/** After the loader has lifted — lets the header's 700 ms entrance land first. */
const SHOW_DELAY = 1100;

const hasSeen = (): boolean => {
  try {
    if (new URLSearchParams(window.location.search).has("tour")) return false;
    return window.localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
};

const markSeen = () => {
  try {
    window.localStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* ignore storage failures (private mode, quota) */
  }
};

/**
 * Tour beat 1 — a handwritten "welcome, scroll for the tour" note beside the
 * hero card, with a squiggle arrow pointing down. First visit only (`?tour`
 * forces it back). It writes itself in once the intro loader has lifted, and
 * fades out (`tourHelloFade`, ahead of the hero copy) as soon as they scroll.
 *
 * Shown only when the page is at the top: a visit restored mid-scroll skips it
 * and doesn't spend the first-visit flag. The fade is drawn as a mask
 * (`fadeMask`) so an a11y pass never samples the copy mid-fade.
 */
// `memo`: props are stable, so the stage's re-renders never reach it.
export const TourHello = memo(({ p, note }: TourHelloProps) => {
  const revealed = useLoaderStore((s) => s.revealed);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!revealed || hasSeen()) return;
    const id = window.setTimeout(() => {
      if (tourHelloFade(p.get()) < 1) return;
      markSeen();
      setShow(true);
    }, SHOW_DELAY);
    return () => window.clearTimeout(id);
  }, [revealed, p]);

  return show ? <HelloNote p={p} note={note} /> : null;
});
TourHello.displayName = "TourHello";

const HelloNote = ({ p, note }: TourHelloProps) => {
  const { draw } = useSpring({
    from: { draw: 0 },
    to: { draw: 1 },
    delay: 1300,
    config: { duration: 700, easing: easings.easeInOutCubic },
  });
  const mask = p.to((v) => fadeMask(tourHelloFade(v)));

  return (
    <animated.aside
      aria-label="Welcome note"
      className="pointer-events-none fixed right-[7vw] top-1/2 z-[99] flex -translate-y-1/2 -rotate-3 flex-col items-center font-hand text-paper drop-shadow-lg max-sm:right-[5vw] max-sm:top-[19vh] max-sm:translate-y-0"
      style={{
        maskImage: mask,
        WebkitMaskImage: mask,
      }}
    >
      <TextEngine
        tag="p"
        mode="once"
        letterIn={{ opacity: 1, y: 0 }}
        letterOut={{ opacity: 0, y: 6 }}
        letterStagger={32}
        letterConfig={{ tension: 220, friction: 24 }}
        className="m-0 text-[4.2vmin] leading-none max-sm:text-[6vmin]"
      >
        {note.lead}
      </TextEngine>
      <TextEngine
        tag="p"
        mode="once"
        delayIn={650}
        letterIn={{ opacity: 0.85, y: 0 }}
        letterOut={{ opacity: 0, y: 6 }}
        letterStagger={18}
        letterConfig={{ tension: 220, friction: 24 }}
        className="m-0 mt-[1vmin] text-[3vmin] leading-none max-sm:text-[4.2vmin]"
      >
        {note.follow}
      </TextEngine>
      <svg width="48" height="76" className="mt-[1.5vmin] overflow-visible" aria-hidden="true">
        <ScribbleArrow from={{ x: 20, y: 4 }} to={{ x: 26, y: 70 }} draw={draw} bend={0.2} squiggle />
      </svg>
    </animated.aside>
  );
};
