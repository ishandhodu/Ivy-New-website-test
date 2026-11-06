// 📖 Docs: obsidian/frontend/animation-system.md
"use client";

import Image from "next/image";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { animated, easings, to, useSpring, useSpringValue } from "@react-spring/web";

import { StudioReveal } from "@/components/3d/lazy";
import type { RevealTargets } from "@/components/3d/studio-reveal";
import { useLoaderStore } from "@/hooks/use-loader";
import { useScroll } from "@/hooks/smooth-scroll/use-scroll";
import { useMotionOff } from "@/hooks/animation/use-motion-off";
import { STAGE_PARTS, useStageWarmCount } from "@/hooks/use-stage-warm";
import { subscribeToTicker } from "@/lib/animation/ticker";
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
const MAX_WAIT = 9000;
/**
 * Film mode: if the 3D scene hasn't drawn by now (a slow chunk), play the
 * neon sign instead. Counted while the tab is in view only. 1.5 s used to trip
 * on a first visit's cold download, so newcomers got the sign, not the film.
 * No WebGL doesn't wait on this: the canvas throws and `FilmBoundary` hands over.
 */
const FILM_FALLBACK_MS = 4000;
/** Film mode: the DOM logo's beat on screen after the handoff, before the curtain may lift. */
const FILM_LIT_HOLD = 260;

/**
 * Neon-sign mode (phones): the curtain also waits for the stage, every scene
 * compiled and drawn and the tiles decoded (`use-stage-warm.ts`), then for the
 * frames to come back under budget. On a phone that warm-up outlasted the
 * timer, so the first scroll landed on a stage still loading: black, then lag.
 * Never longer than this (ms).
 */
const STAGE_CAP = 15000;
/** "Back under budget": this many consecutive frames, each shorter than this (ms)… */
const SETTLE_FRAMES = 15;
const SETTLE_FRAME_MS = 40;
/** …or this long after the stage is warm, whichever comes first (ms). */
const SETTLE_MAX = 2500;

/** The film plays on desktop-class screens only; phones keep the neon sign (ADR-0038). */
const filmCapable = (): boolean =>
  window.innerWidth >= 768 && !window.matchMedia("(hover: none) and (pointer: coarse)").matches;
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

/** A film that throws (its chunk failed to load, WebGL refused) hands over to the neon sign instead of the page's error screen. */
class FilmBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
/** `pending` until mounted (server and first client render agree), then one of the two intros. */
type Mode = "pending" | "film" | "flicker";

/**
 * Immersive intro loader, two ways (ADR-0038):
 *
 * - **Film** (desktop): the Studio Scene (`StudioReveal`) — the coder types,
 *   the logo switches on on their monitor, the camera flies into the screen,
 *   and at the handoff the DOM logo below fades in over the exact same pixels.
 *   Click or any key skips straight to the fly-in.
 * - **Neon sign** (phones, reduced motion, or if the film hasn't drawn within
 *   `FILM_FALLBACK_MS`): a full-screen black overlay where the neon Ivy Devs
 *   logo switches on like a sign — the leaf's tube flickers to life, then the
 *   wordmark's — over a green bloom that breathes with it.
 *
 * Either way, when the load window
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
  const [mode, setMode] = useState<Mode>("pending");
  useEffect(() => {
    if (skip) return;
    setMode((m) => (m === "pending" ? (!reduced && filmCapable() ? "film" : "flicker") : m));
  }, [skip, reduced]);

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
    return () => startScroll();
  }, [skip, startScroll, stopScroll]);
  // The film's hard cap restarts at its first frame, so a slow download can't
  // cut its ending.
  const [filmLive, setFilmLive] = useState(false);
  useEffect(() => {
    if (skip || mode === "pending") return;
    // The film paces itself — its end is the minimum.
    const min = window.setTimeout(() => setMinDone(true), mode === "film" ? 0 : reduced ? 700 : minDuration);
    return () => window.clearTimeout(min);
  }, [minDuration, reduced, skip, mode]);
  useEffect(() => {
    if (skip || mode === "pending") return;
    const cap = window.setTimeout(() => {
      setLit(true);
      setMinDone(true);
    }, MAX_WAIT);
    return () => window.clearTimeout(cap);
  }, [skip, mode, filmLive]);

  // Neon-sign mode: hold for the stage (desktop's film paces itself, unchanged).
  const gated = mode === "flicker";
  const warmCount = useStageWarmCount();
  const stageWarm = warmCount >= STAGE_PARTS.length;
  const [settled, setSettled] = useState(false);
  const [capped, setCapped] = useState(false);
  useEffect(() => {
    if (skip || !gated) return;
    const id = window.setTimeout(() => setCapped(true), STAGE_CAP);
    return () => window.clearTimeout(id);
  }, [skip, gated]);
  // Frames back under budget: the warm-up's heavy work (shader compiles, image
  // decodes, uploads) has drained, so scrolling won't hitch.
  useEffect(() => {
    if (skip || !gated || !stageWarm || settled) return;
    let calm = 0;
    let last = performance.now();
    const settle = () => setSettled(true);
    const fallback = window.setTimeout(settle, SETTLE_MAX);
    const unsubscribe = subscribeToTicker(
      (time) => {
        calm = time - last < SETTLE_FRAME_MS ? calm + 1 : 0;
        last = time;
        if (calm >= SETTLE_FRAMES) settle();
      },
      () => 0,
    );
    return () => {
      unsubscribe();
      window.clearTimeout(fallback);
    };
  }, [skip, gated, stageWarm, settled]);
  const stageReady = !gated || settled || capped;

  // Reveal the page + release scroll.
  useEffect(() => {
    if (skip || !minDone || !lit || !stageReady || exiting) return;
    setReady(true);
    setPhase("exiting");
    startScroll();
  }, [skip, minDone, lit, stageReady, exiting, setReady, startScroll]);

  // A hairline under the lit sign fills as the stage warms, so a longer wait on
  // a slow phone reads as loading, not frozen. Neon-sign mode only.
  const wait = useSpring({
    o: gated && lit && !stageReady && !exiting ? 1 : 0,
    p: warmCount / STAGE_PARTS.length,
    config: { tension: 120, friction: 26 },
  });

  // Neon switch-on: each tube flickers to life — a few stutters, then steady —
  // the leaf first, the wordmark after it. Opacity steps on one spring value
  // per tube, chained once (duration configs: a flicker is a timed stutter,
  // not a physical settle). Reduced motion: both simply on.
  const leafOn = useSpringValue(0);
  const wordOn = useSpringValue(0);
  const imagesIn = loaded >= 2;
  useEffect(() => {
    if (skip || mode !== "flicker" || !imagesIn) return;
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
  }, [skip, mode, reduced, imagesIn, leafOn, wordOn]);

  // ── Film mode ──
  const leafImg = useRef<HTMLImageElement>(null);
  const wordImg = useRef<HTMLImageElement>(null);
  const [skipFilm, setSkipFilm] = useState(false);
  const filmOpacity = useSpringValue(1);

  // The film never arrived → the neon sign instead (the canvas unmounts). A
  // background tab draws nothing, so the clock runs only while it's in view.
  // A canvas already there is the film warming up: its first frame can freeze
  // the page for seconds on a cold load, and this timer, due during the freeze,
  // used to fire straight after it and swap a film that was about to play for
  // the sign. The hard cap still covers a canvas that never draws.
  const filmBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (mode !== "film" || filmLive) return;
    let id = 0;
    const fallBack = () => {
      if (!filmBox.current?.querySelector("canvas")) setMode("flicker");
    };
    const arm = () => {
      window.clearTimeout(id);
      if (document.visibilityState === "visible") id = window.setTimeout(fallBack, FILM_FALLBACK_MS);
    };
    arm();
    document.addEventListener("visibilitychange", arm);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener("visibilitychange", arm);
    };
  }, [mode, filmLive]);

  // Click or any key skips to the fly-in.
  useEffect(() => {
    if (mode !== "film" || !filmLive || lit) return;
    const onSkip = () => setSkipFilm(true);
    window.addEventListener("pointerdown", onSkip);
    window.addEventListener("keydown", onSkip);
    return () => {
      window.removeEventListener("pointerdown", onSkip);
      window.removeEventListener("keydown", onSkip);
    };
  }, [mode, filmLive, lit]);

  // Where the DOM logo sits — the film draws its monitor logo onto these pixels.
  const getTargets = useCallback((): RevealTargets | null => {
    const leaf = leafImg.current?.getBoundingClientRect();
    const word = wordImg.current?.getBoundingClientRect();
    return leaf && word ? { leaf, word } : null;
  }, []);
  const onFirstFrame = useCallback(() => setFilmLive(true), []);
  const onFilmError = useCallback(() => setMode("flicker"), []);
  // The screen fills the viewport: the crisp DOM logo fades in over the
  // texture's identical one, then the canvas fades away under it.
  const onHandoff = useCallback(() => {
    void (async () => {
      const on = { to: 1, config: { duration: 160, easing: easings.easeOutCubic } };
      await Promise.all([leafOn.start(on), wordOn.start(on)]);
      await filmOpacity.start({ to: 0, config: { duration: 240, easing: easings.easeInOutCubic } });
      window.setTimeout(() => setLit(true), FILM_LIT_HOLD);
    })();
  }, [leafOn, wordOn, filmOpacity]);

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
      {mode === "film" && (
        <animated.div ref={filmBox} className="absolute inset-0" style={{ opacity: filmOpacity }}>
          <FilmBoundary onError={onFilmError}>
            <StudioReveal
              className="absolute inset-0"
              getTargets={getTargets}
              onFirstFrame={onFirstFrame}
              onHandoff={onHandoff}
              skip={skipFilm}
            />
          </FilmBoundary>
        </animated.div>
      )}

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
            ref={leafImg}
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
            ref={wordImg}
            onLoad={onImageLoad}
            className="h-auto w-[min(30vmin,230px)]"
          />
        </animated.div>
        {/* Positioned out of the flow, so the logo sits exactly where it did. */}
        {gated && (
          <animated.span
            aria-hidden="true"
            className="absolute -bottom-[5vmin] left-1/2 block h-px w-[min(30vmin,230px)] -translate-x-1/2 overflow-hidden bg-neon/15"
            style={{ opacity: wait.o }}
          >
            <animated.span
              className="absolute inset-0 origin-left bg-neon"
              style={{ transform: wait.p.to((v) => `scaleX(${v})`) }}
            />
          </animated.span>
        )}
      </animated.div>
    </animated.div>
  );
};
