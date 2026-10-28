"use client";

import { easings, SpringValue } from "@react-spring/web";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

import { ProgressTrigger } from "@/components/animation/springs/progress-trigger";
import { useRobot } from "@/components/common/robot-view";
import { SectionHeading } from "@/components/ui/section-heading";
import type { ProcessStep } from "@/data/content/services";
import { useMotionOff } from "@/hooks/animation/use-motion-off";
import { PHONE_QUERY, useMediaQuery } from "@/hooks/use-media-query";
import { useWindowHeight, useWindowWidth } from "@/hooks/use-window-size";
import { ProcessCard, type CardMotion, type RevealKey } from "@/views/services/process-card";

export interface ProcessStackProps {
  steps: ProcessStep[];
  eyebrow: string;
  heading: string;
  /** Second heading line, at 40 % like the rest of the site. */
  headingFaded: string;
}

/**
 * The pile's feel — GetLayers `cards-almanac` CONFIG.stack, unchanged. The two
 * pixel lengths that are card geometry (peek, lift) are in rem so they keep
 * their proportion on the rem-scaled sub-pages; the scroll-tuned ones stay px.
 */
const STACK = {
  baseVh: 5, // never pin a card higher than this
  peekRem: 2.125, // 34px — how much of each earlier card peeks above the next
  revealPx: 480, // distance over which an incoming card eases from arriving to pinned
  revealAt: 0.5, // reveal a card's copy once this fraction of it is on screen
  hideAt: 0.04, // …and re-arm it once it is back below by all but this
  arriveTilt: 15, // deg an incoming card is inclined as it rises
  buriedTilt: 3, // deg each buried card reclines per card stacked on top
  scaleStep: 0.035, // shrink per card on top
  dimStep: 0.02, // dim per card on top
  liftRem: 0.25, // 4px — tuck-up per card on top
} as const;

/** Reveal-on-arrival: the source's `cubic-bezier(.2,.7,.2,1)` curves and stagger. */
const TEXT = { duration: 650, easing: easings.easeOutCubic };
const COVER = { duration: 1150, easing: easings.easeOutCubic };
const REVEAL: Record<RevealKey, number> = { cover: 0, meta: 120, title: 200, body: 300 }; // stagger (ms)
const REVEAL_KEYS = Object.keys(REVEAL) as RevealKey[];

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

interface Layout {
  tops: number[];
  cardH: number;
}

/**
 * Standalone spring values per card, driven imperatively — not `useSprings`:
 * this react-spring build replays a hook's initial update on every commit, so
 * a resize (new pins) would flatten the pile and re-hide every revealed card.
 */
const useCardMotion = (n: number, revealed: boolean): CardMotion[] => {
  const motion = useMemo(
    () =>
      Array.from({ length: n }, () => {
        const v = revealed ? 1 : 0;
        return {
          rx: new SpringValue(0),
          ty: new SpringValue(0),
          s: new SpringValue(1),
          br: new SpringValue(1),
          cover: new SpringValue(v, { config: COVER }),
          meta: new SpringValue(v, { config: TEXT }),
          title: new SpringValue(v, { config: TEXT }),
          body: new SpringValue(v, { config: TEXT }),
        };
      }),
    [n, revealed],
  );
  useEffect(() => () => motion.forEach((card) => Object.values(card).forEach((value) => value.stop())), [motion]);
  return motion;
};

/**
 * "How we work" as a pile of dispatch cards (GetLayers section
 * `cards-almanac`). Each card is `position: sticky` at `base + i·peek`, so the
 * next one slides up over it and the earlier ones peek above — that per-card
 * offset and the DOM order are the mechanic. Per frame (on the shared ticker,
 * via `ProgressTrigger` after Lenis has advanced) an arriving card inclines
 * flat as it pins and buried cards recline, shrink and dim; each card's copy
 * reveals once half of it is on screen.
 */
export const ProcessStack = ({ steps, eyebrow, heading, headingFaded }: ProcessStackProps) => {
  const headingId = useId();
  const still = useMotionOff();
  const robot = useRobot();
  const vh = useWindowHeight();
  const vw = useWindowWidth();
  // Phones re-pin on a width change only: iOS Safari's toolbars change the
  // height mid-scroll, and re-pinning on that made the whole pile jump.
  const phone = useMediaQuery(PHONE_QUERY);
  const pinKey = phone ? vw : vh;
  const n = steps.length;

  const items = useRef<(HTMLLIElement | null)[]>([]);
  const layout = useRef<Layout>({ tops: [], cardH: 0 });
  const shown = useRef<boolean[]>([]);
  const [tops, setTops] = useState<number[] | null>(null);

  // The robot form renders the copy at rest (same on server and client).
  const motion = useCardMotion(n, robot);

  const setShown = useCallback(
    (i: number, on: boolean) => {
      const card = motion[i];
      if (!card) return;
      shown.current[i] = on;
      for (const key of REVEAL_KEYS) card[key].start({ to: on ? 1 : 0, delay: on ? REVEAL[key] : 0 });
    },
    [motion],
  );

  // One frame of the pile — the source's rAF `update()`, run on the ticker.
  const update = useCallback(() => {
    const { tops: rest, cardH } = layout.current;
    if (still || rest.length !== n) return;
    const view = window.innerHeight;
    const revealLine = view - STACK.revealAt * cardH;
    const hideLine = view - STACK.hideAt * cardH;
    const top = items.current.map((el) => (el ? el.getBoundingClientRect().top : Infinity));
    // risen[i] ∈ [0,1]: how fully card i has arrived at its pin.
    const risen = top.map((t, i) => clamp((rest[i] + STACK.revealPx - t) / STACK.revealPx, 0, 1));
    const next: { rx: number; ty: number; s: number; br: number }[] = [];
    let buried = 0; // how many later cards are stacked over card i (continuous)
    for (let i = n - 1; i >= 0; i--) {
      next[i] = {
        rx: STACK.arriveTilt * (1 - risen[i]) - STACK.buriedTilt * buried,
        ty: -buried * STACK.liftRem,
        s: 1 - STACK.scaleStep * buried,
        br: 1 - STACK.dimStep * buried,
      };
      if (!shown.current[i] && top[i] <= revealLine) setShown(i, true);
      else if (shown.current[i] && top[i] >= hideLine) setShown(i, false);
      buried += risen[i];
    }
    motion.forEach((card, i) => {
      card.rx.set(next[i].rx);
      card.ty.set(next[i].ty);
      card.s.set(next[i].s);
      card.br.set(next[i].br);
    });
  }, [still, n, motion, setShown]);

  // Pin positions: centre the pile (the middle card mid-viewport, the rest
  // fanned around it), never above the baseVh floor. Re-run on card resize
  // (the observer fires once on attach) and on viewport-height changes (width
  // changes on phones, see `pinKey`).
  useEffect(() => {
    const first = items.current[0];
    if (!first) return;
    const measure = () => {
      const view = window.innerHeight;
      const cardH = first.offsetHeight;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const peek = STACK.peekRem * rem;
      const centred = (view - cardH) / 2 - ((n - 1) / 2) * peek;
      const base = Math.max(centred, (STACK.baseVh / 100) * view);
      const next = Array.from({ length: n }, (_, i) => Math.round(base + i * peek));
      layout.current = { tops: next, cardH };
      setTops((prev) => (prev && prev.length === n && prev.every((t, i) => t === next[i]) ? prev : next));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(first);
    return () => observer.disconnect();
  }, [pinKey, n]);

  // Re-read the pile once the new pins are committed (no scroll may follow).
  useEffect(() => {
    if (tops) update();
  }, [tops, update]);

  // Reduced motion / robot: flat cards, copy at rest — springs jump to the end.
  useEffect(() => {
    if (!still) return;
    shown.current = motion.map(() => true);
    motion.forEach((card) => {
      for (const key of REVEAL_KEYS) card[key].set(1);
      card.rx.set(0);
      card.ty.set(0);
      card.s.set(1);
      card.br.set(1);
    });
  }, [still, motion]);

  if (n === 0) return null;

  return (
    <section aria-labelledby={headingId} className="relative px-[2.5rem] pb-[7rem] max-sm:px-[1.25rem] max-sm:pb-[4.5rem]">
      <SectionHeading
        id={headingId}
        eyebrow={eyebrow}
        heading={heading}
        headingFaded={headingFaded}
        className="mx-auto max-w-[44rem] items-center pb-[2.5rem] pt-[7rem] text-center max-sm:pt-[4.5rem]"
      />

      <ProgressTrigger
        tag="ol"
        start="top bottom"
        end="bottom top"
        frameInterval={0}
        onChange={update}
        // `::after` is the source's tail: scroll room AFTER the last card (inside
        // the list — the cards' sticky boundary) so it fully rises and rests on
        // the pile. A flex column so no card margin collapses out of the list.
        className="mx-auto my-0 flex w-[min(80vw,67.5rem)] list-none flex-col p-0 after:h-[66vh] after:shrink-0 max-md:w-full"
      >
        {steps.map((step, i) => (
          <li
            key={step.index}
            ref={(el) => {
              items.current[i] = el;
            }}
            className="sticky mb-[46vh]"
            style={{ top: tops ? `${tops[i]}px` : `calc(${STACK.baseVh}vh + ${i * STACK.peekRem}rem)` }}
          >
            <ProcessCard step={step} total={n} motion={motion[i]} />
          </li>
        ))}
      </ProgressTrigger>
    </section>
  );
};
