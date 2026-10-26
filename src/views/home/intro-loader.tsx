// 📖 Docs: obsidian/frontend/animation-system.md
"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { animated, easings, to, useSpring, useSpringValue } from "@react-spring/web";

import { useLoaderStore } from "@/hooks/use-loader";
import { useScroll } from "@/hooks/smooth-scroll/use-scroll";
import { useMotionOff } from "@/hooks/animation/use-motion-off";
import { NEON_LEAF } from "@/lib/brand";

/** Neon flicker steps, [opacity, ms] — a couple of stutters, then steady. */
const LEAF_FLICKER = [
  [0.85, 40],
  [0.1, 60],
  [0.9, 40],
  [0.25, 110],
  [1, 50],
  [0.55, 70],
  [1, 220],
] as const;
/** The sign stays lit this long (ms) before the curtain may lift. */
const LIT_HOLD = 450;
/** The curtain lifts by now whatever happens (ms) — an image that never loads. */
const MAX_WAIT = 7000;
const WORD_FLICKER = [
  [0.9, 40],
  [0.15, 70],
  [1, 50],
  [0.6, 60],
  [1, 180],
] as const;

export interface IntroLoaderProps {
  /**
   * Minimum time (ms) the loader stays up before it reveals the page. Gives the
   * heavy WebGL scenes underneath time to warm up while the intro plays.
   */
  minDuration?: number;
}

type Phase = "loading" | "exiting" | "done";

/**
 * Immersive intro loader. A full-screen black overlay where the neon Ivy Devs
 * logo switches on like a sign — the leaf's tube flickers to life, then the
 * wordmark's — over a green bloom that breathes with it. When the load window
 * elapses it flips the global `useLoaderStore.ready` flag (un-gating the
 * staggered page reveal), swells the mark away and cross-fades the overlay
 * out, then unmounts itself.
 *
 * The art is the owner's logo, cropped (`NEON_LEAF` in `lib/brand.ts`), never
 * redrawn. All motion is react-spring; scroll is frozen for the duration via
 * the Lenis store. Reduced motion: no flicker, a shorter beat.
 *
 * A first-impression instrument: it plays on a hard load of `/` only. A
 * client-side return to `/` (the header already revealed — by this loader
 * earlier, or by `LoaderRelease` on a sub-page) skips straight to "done".
 */
export const IntroLoader = ({ minDuration = 2600 }: IntroLoaderProps) => {
  const setReady = useLoaderStore((s) => s.setReady);
  const setRevealed = useLoaderStore((s) => s.setRevealed);
  const stopScroll = useScroll((s) => s.stop);
  const startScroll = useScroll((s) => s.start);

  // Read once, on the first render: navigating back to `/` mid-visit.
  const [skip] = useState(() => useLoaderStore.getState().revealed);
  const [phase, setPhase] = useState<Phase>(skip ? "done" : "loading");
  // Known on the FIRST render, so reduced-motion visitors never see a flicker
  // frame. (There is no `loop` spring here any more — the old turning leaf
  // had one, and under `skipAnimation` it hung the page; keep it that way.)
  const reduced = useMotionOff();
  const exiting = phase !== "loading";

  // The sign switches on only once both tubes' images have loaded — a cold
  // optimizer cache would otherwise flicker an empty frame — and the curtain
  // lifts only once it has finished: after `minDuration` AND the flicker (+ a
  // beat lit), or at `MAX_WAIT` if an image never arrives.
  const [loaded, setLoaded] = useState(0);
  const [lit, setLit] = useState(false);
  const [minDone, setMinDone] = useState(false);
  const onImageLoad = () => setLoaded((n) => n + 1);

  // Lock scroll while the loader is up; the minimum window and the hard cap.
  useEffect(() => {
    if (skip) return;
    stopScroll();
    const min = window.setTimeout(() => setMinDone(true), reduced ? 700 : minDuration);
    const cap = window.setTimeout(() => {
      setLit(true);
      setMinDone(true);
    }, MAX_WAIT);
    return () => {
      window.clearTimeout(min);
      window.clearTimeout(cap);
      startScroll();
    };
  }, [minDuration, reduced, skip, startScroll, stopScroll]);

  // Reveal the page + release scroll.
  useEffect(() => {
    if (skip || !minDone || !lit || exiting) return;
    setReady(true);
    setPhase("exiting");
    startScroll();
  }, [skip, minDone, lit, exiting, setReady, startScroll]);

  // Neon switch-on: each tube flickers to life — a few stutters, then steady —
  // the leaf first, the wordmark after it. Opacity steps on one spring value
  // per tube, chained once (duration configs: a flicker is a timed stutter,
  // not a physical settle). Reduced motion: both simply on.
  const leafOn = useSpringValue(0);
  const wordOn = useSpringValue(0);
  const imagesIn = loaded >= 2;
  useEffect(() => {
    if (skip || !imagesIn) return;
    if (reduced) {
      leafOn.set(1);
      wordOn.set(1);
      setLit(true);
      return;
    }
    let live = true;
    const pause = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
    const flicker = async (value: typeof leafOn, steps: readonly (readonly [number, number])[]) => {
      for (const [to, ms] of steps) {
        if (!live) return;
        await value.start({ to, config: { duration: ms, easing: easings.linear } });
      }
    };
    void (async () => {
      await pause(120);
      await flicker(leafOn, LEAF_FLICKER);
      await pause(140);
      await flicker(wordOn, WORD_FLICKER);
      await pause(LIT_HOLD);
      if (live) setLit(true);
    })();
    return () => {
      live = false;
      leafOn.stop();
      wordOn.stop();
    };
  }, [skip, reduced, imagesIn, leafOn, wordOn]);

  // Exit: the lit mark swells a touch and fades as the curtain lifts.
  const mark = useSpring({
    o: exiting ? 0 : 1,
    s: exiting ? 1.12 : 1,
    y: exiting ? -3 : 0,
    config: { tension: 90, friction: 20 },
  });

  // Overlay cross-fade + lift. Duration-based (not a spring) so the exit is crisp
  // and `onRest` fires *exactly* when the overlay is gone — an overdamped spring's
  // long opacity tail delayed `revealed` well past the visual disappearance,
  // leaving a gap before the header faded in.
  // 0.999, not 1: an opaque full-screen overlay lets Chrome skip rasterizing
  // everything under it, so the frame that lifts the curtain rasterized the
  // whole stage at once — a 130–175 ms hitch right as the page appeared (the
  // scroll test's one bad frame, 3/3 runs on PC). At 99.9 % the stage below
  // counts as visible and is painted while the loader is still up.
  const overlay = useSpring({
    opacity: exiting ? 0 : 0.999,
    y: exiting ? -3 : 0,
    config: { duration: exiting ? 650 : 0, easing: easings.easeInOutCubic },
    onRest: () => {
      if (exiting) {
        // Loader has fully lifted → un-gate the header's entrance, then unmount.
        setRevealed(true);
        setPhase("done");
      }
    },
  });

  if (phase === "done") return null;

  return (
    <animated.div
      aria-hidden="true"
      className="fixed inset-0 z-[200] flex items-center justify-center overflow-hidden bg-background"
      style={{
        opacity: overlay.opacity,
        transform: overlay.y.to((y) => `translateY(${y}vh)`),
        pointerEvents: exiting ? "none" : "auto",
      }}
    >
      {/* Green bloom behind the tubes — it breathes with the leaf's flicker.
          Opacity-only, so the blur layer is rasterised once. */}
      <animated.div
        className="pointer-events-none absolute size-[70vmin] rounded-full bg-[radial-gradient(closest-side,var(--neon-glow),transparent)] blur-[40px]"
        style={{ opacity: to([leafOn, mark.o], (l, o) => l * o) }}
      />

      <animated.div
        className="relative flex flex-col items-center gap-[3.2vmin] will-change-transform"
        style={{
          opacity: mark.o,
          transform: to([mark.s, mark.y], (sc, y) => `translateY(${y}vh) scale(${sc})`),
        }}
      >
        <animated.div style={{ opacity: leafOn }}>
          <Image
            src={NEON_LEAF.leaf}
            alt=""
            width={NEON_LEAF.leafSize[0]}
            height={NEON_LEAF.leafSize[1]}
            sizes="40vmin"
            priority
            onLoad={onImageLoad}
            className="h-auto w-[min(40vmin,300px)]"
          />
        </animated.div>
        <animated.div style={{ opacity: wordOn }}>
          <Image
            src={NEON_LEAF.wordmark}
            alt=""
            width={NEON_LEAF.wordmarkSize[0]}
            height={NEON_LEAF.wordmarkSize[1]}
            sizes="30vmin"
            priority
            onLoad={onImageLoad}
            className="h-auto w-[min(30vmin,230px)]"
          />
        </animated.div>
      </animated.div>
    </animated.div>
  );
};
