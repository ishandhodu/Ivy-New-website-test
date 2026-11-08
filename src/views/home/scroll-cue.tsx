"use client";

import { animated, easings, to, useSpring, type SpringValue } from "@react-spring/web";
import { memo, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import TextEngine from "spring-text-engine";

import { Hover } from "@/components/animation/springs/hover";
import type { ShowreelContent } from "@/data/content/home";
import { useMotionOff } from "@/hooks/animation/use-motion-off";
import { useLoaderStore } from "@/hooks/use-loader";
import { useScroll } from "@/hooks/smooth-scroll/use-scroll";
import { useWindowSize } from "@/hooks/use-window-size";
import { fadeMask } from "@/utils/animation/fade-mask";
import { scrollCueFade } from "@/utils/showreel/timeline";

export interface ScrollCueProps {
  /** Global scroll spring (0→1). */
  p: SpringValue<number>;
  copy: ShowreelContent["tour"]["cue"];
}

/** Tailwind's `xl` (80rem) and up: room for the pill on the hero buttons' row. */
const WIDE = "(min-width: 80rem)";
/** After the loader has lifted — lands just after the header, ahead of the hello note. */
const SHOW_DELAY = 400;
/** A click scrolls this share of a screen: enough to start the hero's turn. */
const NUDGE = 0.25;
const NUDGE_S = 1.1;
/** One lap of the wheel dot + chevron cascade. */
const CYCLE_MS = 1700;
/** One breath of the halo and the pill's float (each way). */
const BREATH_MS = 2100;
/** One lap of the sheen across the glass (it crosses in the first ~35%). */
const SHEEN_MS = 3600;
/** Where the loops rest when motion is off — a readable still. */
const STILL = 0.3;
/** Magnetic lean towards the cursor at the pill's edge, px. */
const LEAN_X = 6;
const LEAN_Y = 3;
/** Least clearance between the hero buttons and the pill, px. */
const CLEAR = 32;
/** Gap between the pill and the hero copy under it (narrow screens), px. */
const ABOVE = 16;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Wheel dot: fades in, rolls down the mouse, fades out, rests. */
const dotTravel = (t: number) => smooth(clamp01(t / 0.62));
const dotAlpha = (t: number) => Math.min(clamp01(t / 0.12), 1 - clamp01((t - 0.4) / 0.24));
/** Chevron `i`'s slice of the lap: each lights a beat after the one above. */
const chevron = (t: number, i: number) => clamp01((t - i * 0.15) / 0.5);

interface Spot {
  x: number;
  y: number;
}

/**
 * The hero's "scroll down to continue" pill — people went straight for the
 * hero buttons and never found the showreel. A small frosted-glass pill: a
 * mouse whose wheel dot rolls down (hidden on touch screens), the label, and a
 * cascade of chevrons, over a faint green halo; it leans towards a mouse
 * cursor. A click or tap nudges the page a quarter screen (Lenis), so the hero
 * visibly starts to turn.
 *
 * Where it sits is measured from the hero at the top of the page:
 * - `xl` and up: on the hero buttons' row (`[data-scroll-cue-anchor]`), centred
 *   on the screen. That row is empty from the buttons to the leaf's stem.
 * - narrower, phones included: just above the hero copy
 *   (`[data-scroll-cue-copy]`), centred on it, under the leaf.
 *
 * Every visit, every width; on a phone it greets the visitor arriving from
 * `/welcome` (the loader is already `revealed`). Shown once the loader has
 * lifted; fades out with the first scroll (`scrollCueFade`) and comes back at
 * the top. It sits under the cookie banner (z 50). The fade is a mask
 * (`fadeMask`), and a faded pill stops taking pointer events.
 */
// `memo`: props are stable, so the stage's re-renders never reach it.
export const ScrollCue = memo(({ p, copy }: ScrollCueProps) => {
  const revealed = useLoaderStore((s) => s.revealed);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!revealed) return;
    const id = window.setTimeout(() => setShow(true), SHOW_DELAY);
    return () => window.clearTimeout(id);
  }, [revealed]);

  return show ? <Pill p={p} copy={copy} /> : null;
});
ScrollCue.displayName = "ScrollCue";

const nudge = () => {
  const top = window.scrollY + window.innerHeight * NUDGE;
  const { lenis } = useScroll.getState();
  if (lenis) lenis.scrollTo(top, { duration: NUDGE_S, easing: easings.easeInOutCubic });
  else window.scrollTo({ top, behavior: "smooth" });
};

const Pill = ({ p, copy }: ScrollCueProps) => {
  const motionOff = useMotionOff();
  const { width, height } = useWindowSize();
  const pillRef = useRef<HTMLButtonElement>(null);
  const [spot, setSpot] = useState<Spot | null>(null);

  // Before paint: place the pill against the hero. Only at the top — once the
  // card turns its rects are transformed, so the last spot is kept.
  useLayoutEffect(() => {
    if (scrollCueFade(p.get()) < 1) return;
    const pill = pillRef.current;
    const pillW = pill?.offsetWidth ?? 0;
    const pillH = pill?.offsetHeight ?? 0;
    if (window.matchMedia(WIDE).matches) {
      const row = document.querySelector<HTMLElement>("[data-scroll-cue-anchor]")?.getBoundingClientRect();
      if (!row) return;
      const vw = document.documentElement.clientWidth;
      setSpot({ x: Math.max(vw / 2, row.right + CLEAR + pillW / 2), y: row.top + row.height / 2 });
      return;
    }
    const copy = document.querySelector<HTMLElement>("[data-scroll-cue-copy]")?.getBoundingClientRect();
    if (!copy) return;
    setSpot({ x: copy.left + copy.width / 2, y: copy.top - ABOVE - pillH / 2 });
  }, [width, height, p]);

  const { e } = useSpring({ from: { e: 0 }, to: { e: 1 }, config: { tension: 200, friction: 20 } });
  const { t } = useSpring({
    from: { t: motionOff ? STILL : 0 },
    to: { t: motionOff ? STILL : 1 },
    loop: !motionOff,
    config: { duration: CYCLE_MS, easing: easings.linear },
  });
  const { b } = useSpring({
    from: { b: 0 },
    to: { b: 1 },
    loop: motionOff ? false : { reverse: true },
    config: { duration: BREATH_MS, easing: easings.easeInOutSine },
  });
  const { s } = useSpring({
    from: { s: motionOff ? 1 : 0 },
    to: { s: 1 },
    loop: !motionOff,
    config: { duration: SHEEN_MS, easing: easings.linear },
  });
  const [lean, leanApi] = useSpring(() => ({ x: 0, y: 0, k: 1, config: { tension: 260, friction: 20 } }));

  const alpha = to([p, e], (pv, ev) => (spot ? scrollCueFade(pv) * clamp01(ev) : 0));
  const mask = alpha.to(fadeMask);

  const onMove = (ev: PointerEvent<HTMLButtonElement>) => {
    if (motionOff || ev.pointerType !== "mouse") return;
    const r = ev.currentTarget.getBoundingClientRect();
    const nx = ((ev.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((ev.clientY - r.top) / r.height) * 2 - 1;
    leanApi.start({ x: nx * LEAN_X, y: ny * LEAN_Y, k: 1.04 });
  };
  const onLeave = () => leanApi.start({ x: 0, y: 0, k: 1 });

  return (
    <animated.div
      className="pointer-events-none fixed left-0 top-0 z-[45]"
      style={{
        maskImage: mask,
        WebkitMaskImage: mask,
        transform: to(
          [e, b],
          (ev, bv) =>
            `translate(${spot?.x ?? 0}px, ${spot?.y ?? 0}px) translate(-50%, -50%) translateY(calc(${(1 - ev) * 0.75}rem + ${(bv - 0.5) * 0.25}rem)) scale(${0.94 + 0.06 * ev})`,
        ),
      }}
    >
      {/* Faint breathing halo — the logo's green, rationed to a glow. */}
      <animated.span
        aria-hidden="true"
        className="absolute -inset-x-6 -inset-y-5 rounded-full bg-[radial-gradient(closest-side,var(--neon-glow),transparent)]"
        style={{ opacity: b.to((v) => 0.3 + 0.3 * v) }}
      />

      <animated.button
        ref={pillRef}
        type="button"
        aria-label={copy.label}
        onClick={nudge}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="relative isolate flex items-center gap-[0.7rem] overflow-hidden rounded-full border border-white/20 bg-white/10 py-[0.6rem] pl-[0.9rem] pr-[1.1rem] text-white pointer-coarse:pl-[1.1rem] max-sm:gap-[0.55rem] max-sm:py-[0.5rem] backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neon"
        style={{
          pointerEvents: alpha.to((a) => (a > 0.05 ? "auto" : "none")),
          transform: to([lean.x, lean.y, lean.k], (x, y, k) => `translate(${x}px, ${y}px) scale(${k})`),
        }}
      >
        <Hover
          tag="span"
          aria-hidden="true"
          from={{ opacity: 0 }}
          to={{ opacity: 0.12 }}
          config={{ tension: 300, friction: 28 }}
          className="absolute inset-0 -z-10 bg-white"
        />
        {/* Sheen — a soft band of light crossing the glass now and then. */}
        <animated.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 -z-10 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/20 to-transparent"
          style={{ transform: s.to((v) => `translateX(${-120 + smooth(clamp01(v / 0.35)) * 440}%)`) }}
        />

        {/* Mouse, its wheel dot rolling down — not on touch screens. */}
        <svg aria-hidden="true" viewBox="0 0 24 36" className="pointer-events-none h-[1.5rem] w-[1rem] shrink-0 overflow-visible pointer-coarse:hidden">
          <rect x="1.5" y="1.5" width="21" height="33" rx="10.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <animated.circle
            cx="12"
            r="2.6"
            fill="currentColor"
            cy={t.to((v) => 8 + dotTravel(v) * 9)}
            opacity={t.to(dotAlpha)}
          />
        </svg>
        <TextEngine
          tag="span"
          mode="once"
          letterIn={{ opacity: 1, y: 0 }}
          letterOut={{ opacity: 0, y: 4 }}
          letterStagger={18}
          letterConfig={{ tension: 240, friction: 24 }}
          className="pointer-events-none whitespace-nowrap text-[0.95rem] font-normal leading-none max-sm:text-[0.875rem]"
        >
          {copy.label}
        </TextEngine>
        {/* Chevrons cascading down. */}
        <svg aria-hidden="true" viewBox="0 0 24 30" className="pointer-events-none h-[1.15rem] w-[0.9rem] shrink-0 overflow-visible">
          {[0, 1, 2].map((i) => (
            <animated.path
              key={i}
              d={`M5 ${3 + i * 9} L12 ${9 + i * 9} L19 ${3 + i * 9}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={t.to((v) => 0.2 + 0.8 * Math.sin(Math.PI * chevron(v, i)))}
              transform={t.to((v) => `translate(0 ${chevron(v, i) * 3})`)}
            />
          ))}
        </svg>
      </animated.button>
    </animated.div>
  );
};
