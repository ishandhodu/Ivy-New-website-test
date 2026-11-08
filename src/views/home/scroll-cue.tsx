"use client";

import { animated, easings, to, useSpring, type SpringValue } from "@react-spring/web";
import { memo, useEffect, useState, type PointerEvent } from "react";
import TextEngine from "spring-text-engine";

import { Hover } from "@/components/animation/springs/hover";
import type { ShowreelContent } from "@/data/content/home";
import { useMotionOff } from "@/hooks/animation/use-motion-off";
import { useLoaderStore } from "@/hooks/use-loader";
import { PHONE_QUERY, useMediaQuery } from "@/hooks/use-media-query";
import { useScroll } from "@/hooks/smooth-scroll/use-scroll";
import { fadeMask } from "@/utils/animation/fade-mask";
import { scrollCueFade } from "@/utils/showreel/timeline";

export interface ScrollCueProps {
  /** Global scroll spring (0→1). */
  p: SpringValue<number>;
  copy: ShowreelContent["tour"]["cue"];
}

/** After the loader has lifted — lands just after the header, ahead of the hello note. */
const SHOW_DELAY = 400;
/** A click scrolls this share of a screen: enough to start the hero's turn. */
const NUDGE = 0.25;
const NUDGE_S = 1.1;
/** One lap of the wheel dot + chevron cascade. */
const CYCLE_MS = 1700;
/** One breath of the halo and the capsule's float (each way). */
const BREATH_MS = 2100;
/** One lap of the sheen across the glass (it crosses in the first ~35%). */
const SHEEN_MS = 3600;
/** Where the loops rest when motion is off — a readable still. */
const STILL = 0.3;
/** Magnetic lean towards the cursor at the capsule's edge, px. */
const LEAN_X = 14;
const LEAN_Y = 8;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Wheel dot: fades in, rolls down the mouse, fades out, rests. */
const dotTravel = (t: number) => smooth(clamp01(t / 0.62));
const dotAlpha = (t: number) => Math.min(clamp01(t / 0.12), 1 - clamp01((t - 0.4) / 0.24));
/** Chevron `i`'s slice of the lap: each lights a beat after the one above. */
const chevron = (t: number, i: number) => clamp01((t - i * 0.15) / 0.5);

/**
 * The hero's "scroll down to continue" capsule — people went straight for the
 * hero buttons and never found the showreel. A frosted-glass pill centred on
 * the screen: a mouse whose wheel dot rolls down, the label, and a cascade of
 * chevrons, over a breathing green halo; it leans towards the cursor. A click
 * nudges the page a quarter screen (Lenis), so the hero visibly starts to turn.
 *
 * Below `xl` it sits a little left of centre, clear of the hello note.
 *
 * Every visit, desktop and tablet only — the phone showreel is off-limits and
 * phones enter through `/welcome`. Shown once the loader has lifted; fades out
 * with the first scroll (`scrollCueFade`) and comes back at the top. The fade
 * is a mask (`fadeMask`), and a faded capsule stops taking pointer events.
 */
// `memo`: props are stable, so the stage's re-renders never reach it.
export const ScrollCue = memo(({ p, copy }: ScrollCueProps) => {
  const revealed = useLoaderStore((s) => s.revealed);
  const phone = useMediaQuery(PHONE_QUERY);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!revealed) return;
    const id = window.setTimeout(() => setShow(true), SHOW_DELAY);
    return () => window.clearTimeout(id);
  }, [revealed]);

  return show && !phone ? <Capsule p={p} copy={copy} /> : null;
});
ScrollCue.displayName = "ScrollCue";

const nudge = () => {
  const top = window.scrollY + window.innerHeight * NUDGE;
  const { lenis } = useScroll.getState();
  if (lenis) lenis.scrollTo(top, { duration: NUDGE_S, easing: easings.easeInOutCubic });
  else window.scrollTo({ top, behavior: "smooth" });
};

const Capsule = ({ p, copy }: ScrollCueProps) => {
  const motionOff = useMotionOff();

  const { e } = useSpring({ from: { e: 0 }, to: { e: 1 }, config: { tension: 170, friction: 16 } });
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

  const alpha = to([p, e], (pv, ev) => scrollCueFade(pv) * clamp01(ev));
  const mask = alpha.to(fadeMask);

  const onMove = (ev: PointerEvent<HTMLButtonElement>) => {
    if (motionOff) return;
    const r = ev.currentTarget.getBoundingClientRect();
    const nx = ((ev.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((ev.clientY - r.top) / r.height) * 2 - 1;
    leanApi.start({ x: nx * LEAN_X, y: ny * LEAN_Y, k: 1.05 });
  };
  const onLeave = () => leanApi.start({ x: 0, y: 0, k: 1 });

  return (
    <animated.div
      className="pointer-events-none fixed left-1/2 top-1/2 z-[99] max-xl:left-[45%] max-sm:hidden"
      style={{
        maskImage: mask,
        WebkitMaskImage: mask,
        transform: to(
          [e, b],
          (ev, bv) =>
            `translate(-50%, -50%) translateY(calc(${(1 - ev) * 3}vmin + ${(bv - 0.5) * 1.2}vmin)) scale(${0.9 + 0.1 * ev})`,
        ),
      }}
    >
      {/* Breathing halo — the logo's green, rationed to a glow. */}
      <animated.span
        aria-hidden="true"
        className="absolute -inset-x-[8vmin] -inset-y-[7vmin] rounded-full bg-[radial-gradient(closest-side,var(--neon-glow),transparent)]"
        style={{ opacity: b.to((v) => 0.55 + 0.45 * v), transform: b.to((v) => `scale(${0.92 + 0.14 * v})`) }}
      />

      <animated.button
        type="button"
        aria-label={copy.label}
        onClick={nudge}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="relative isolate flex flex-col items-center gap-[1.4vmin] overflow-hidden rounded-[4vmin] border border-white/20 bg-white/10 px-[4.4vmin] pb-[2vmin] pt-[2.6vmin] text-white shadow-2xl backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neon"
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
          className="pointer-events-none absolute inset-y-0 left-0 -z-10 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
          style={{ transform: s.to((v) => `translateX(${-120 + smooth(clamp01(v / 0.35)) * 440}%)`) }}
        />

        <span aria-hidden="true" className="pointer-events-none flex items-center gap-[2.4vmin]">
          {/* Mouse, its wheel dot rolling down. */}
          <svg viewBox="0 0 24 36" className="h-[5.6vmin] w-[3.8vmin] shrink-0 overflow-visible">
            <rect x="1.5" y="1.5" width="21" height="33" rx="10.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <animated.circle
              cx="12"
              r="2.4"
              fill="currentColor"
              cy={t.to((v) => 8 + dotTravel(v) * 9)}
              opacity={t.to(dotAlpha)}
            />
          </svg>
          <TextEngine
            tag="span"
            mode="once"
            letterIn={{ opacity: 1, y: 0 }}
            letterOut={{ opacity: 0, y: 8 }}
            letterStagger={22}
            letterConfig={{ tension: 240, friction: 24 }}
            className="whitespace-nowrap text-[3.6vmin] font-normal leading-none tracking-[-0.02em]"
          >
            {copy.label}
          </TextEngine>
        </span>

        {/* Chevrons cascading down. */}
        <svg aria-hidden="true" viewBox="0 0 24 30" className="pointer-events-none h-[4.2vmin] w-[3.4vmin] overflow-visible">
          {[0, 1, 2].map((i) => (
            <animated.path
              key={i}
              d={`M5 ${3 + i * 9} L12 ${9 + i * 9} L19 ${3 + i * 9}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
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
