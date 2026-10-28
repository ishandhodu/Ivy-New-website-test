"use client";

import { animated, easings, SpringValue, useInView } from "@react-spring/web";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { ProgressTrigger } from "@/components/animation/springs/progress-trigger";
import { useRobot } from "@/components/common/robot-view";
import type { Service } from "@/data/content/services";
import { useMotionOff } from "@/hooks/animation/use-motion-off";
import { useScroll } from "@/hooks/smooth-scroll/use-scroll";
import { useMediaQuery } from "@/hooks/use-media-query";
import { fadeMask } from "@/utils/animation/fade-mask";
import { MobileVisual } from "@/views/services/service-showcase-mobile";
import { preloadVisual, ServiceVisualView } from "@/views/services/visuals";

export interface ServiceShowcaseProps {
  services: Service[];
}

/** The pinned stage from Tailwind `lg` up… */
const STAGE_QUERY = "(min-width: 64rem)";
/**
 * …and below it, the same pinned stage laid out for a portrait screen (rail,
 * panel, then copy, stacked in one viewport). Server-false like `STAGE_QUERY`,
 * so the served markup (the stacked chapters) is unchanged.
 */
const COMPACT_QUERY = "(max-width: 63.99rem)";
/** Scroll length of one chapter (the track adds one screen for the pin). */
const CHAPTER_LVH = 90;
/** Visual cross-fade: the outgoing visual unmounts once it has faded out. */
const CROSSFADE_MS = 600;
const FADE = { duration: CROSSFADE_MS, easing: easings.easeInOutCubic };
/** Copy conveyor — the GetLayers `colonnade` slide, a touch quicker for scroll. */
const SWAP = { duration: 700, easing: easings.easeInOutQuart };
/** A rail jump lands this far into its chapter, after a glide of this long (s). */
const LAND = 0.08;
const GLIDE_S = 1.2;
/**
 * A chapter's visual mounts once the chapter has held this long (ms), so a
 * fling — or a rail jump, which waits for its target outright — passes
 * chapters without building their scenes (each WebGL one is a context, a
 * shader compile and buffers on the main thread).
 */
const SETTLE_MS = 160;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Per-chapter spring values, created once and driven imperatively (see
 * animation-system gotchas: hook springs replay on re-render). `y` is the copy
 * conveyor (1 parked below, 0 in, -1 gone out the top); `fade` the visual's.
 */
const useChapterMotion = (n: number) => {
  const motion = useMemo(
    () => ({
      y: Array.from({ length: n }, (_, i) => new SpringValue(i === 0 ? 0 : 1, { config: SWAP })),
      fade: Array.from({ length: n }, (_, i) => new SpringValue(i === 0 ? 1 : 0, { config: FADE })),
      meter: new SpringValue(0),
    }),
    [n],
  );
  useEffect(
    () => () => {
      [...motion.y, ...motion.fade, motion.meter].forEach((v) => v.stop());
    },
    [motion],
  );
  return motion;
};

const copyStyle = (y: SpringValue<number>): CSSProperties =>
  ({
    transform: y.to((v) => (v === 0 ? "none" : `translateY(${v * 3}rem)`)),
    maskImage: y.to((v) => fadeMask(1 - Math.min(1, Math.abs(v)))),
    WebkitMaskImage: y.to((v) => fadeMask(1 - Math.min(1, Math.abs(v)))),
  }) as unknown as CSSProperties;

/**
 * The six disciplines as a pinned showcase (replaces the GetLayers `colonnade`
 * strip). `lg` up: a tall track holds a sticky stage — a 01–06 rail and the
 * open chapter's copy on the left, a panel on the right hosting that service's
 * live visual. Scroll walks the chapters (`floor(progress × n)`); the copy
 * swaps on the colonnade conveyor and the visual cross-fades, mounting only
 * the open chapter's (plus the outgoing one while it fades) — and only where
 * scrolling settles, never for chapters a fling or rail jump passes. Below `lg`
 * (phones, tablets) the stage is the same one, with the same chapter maths,
 * cross-fade and settle gate, laid out for a portrait screen: the rail on top,
 * the visual panel, then the chapter copy, all in one pinned viewport. Before
 * hydration, and for robots, the chapters stack, each with its visual mounted
 * only while on screen.
 *
 * One copy DOM serves both layouts, so robots and screen readers get all six
 * services, in order, once.
 */
export const ServiceShowcase = ({ services }: ServiceShowcaseProps) => {
  const n = services.length;
  const still = useMotionOff();
  const robot = useRobot();
  const staged = useMediaQuery(STAGE_QUERY);
  // Portrait stage: the desktop's pinned showcase below `lg` (not for robots,
  // who keep the stacked chapters). `pinned` drives the behaviour, `compact`
  // only the layout classes, so desktop never takes a phone branch.
  const compact = useMediaQuery(COMPACT_QUERY) && !robot;
  const pinned = staged || compact;
  const lenis = useScroll((s) => s.lenis);

  const trackRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const chapter = useRef(0);
  const getProgress = useCallback(() => chapter.current, []);
  const motion = useChapterMotion(n);

  // Visuals on the stage: the open one last (on top), the outgoing one under
  // it. The stage follows the copy, but only where scrolling settles.
  const [stage, setStage] = useState(0);
  const stageIndex = useRef(0);
  const [shown, setShown] = useState<number[]>([0]);
  const timers = useRef({ unmount: 0, settle: 0, jump: 0 });
  const jumpTarget = useRef<number | null>(null);
  const [nearRef, near] = useInView({ rootMargin: "50% 0px" });
  const [viewRef, onScreen] = useInView({ rootMargin: "0px" });

  const showVisual = useCallback(
    (next: number) => {
      const prev = stageIndex.current;
      if (next === prev) return;
      stageIndex.current = next;
      setStage(next);
      // Cross-fade, then drop the outgoing one.
      motion.fade[next].start({ to: 1, immediate: still });
      motion.fade[prev].start({ to: 0, immediate: still });
      setShown(still ? [next] : [prev, next]);
      window.clearTimeout(timers.current.unmount);
      if (!still) timers.current.unmount = window.setTimeout(() => setShown([next]), CROSSFADE_MS + 60);
    },
    [motion, still],
  );

  const select = useCallback(
    (next: number) => {
      const prev = activeRef.current;
      if (next === prev) return;
      activeRef.current = next;
      setActive(next);
      const down = next > prev;
      // Copy: the incoming chapter rides in from the scroll direction while
      // the outgoing one leaves the other way.
      motion.y[next].set(down ? 1 : -1);
      motion.y[next].start({ to: 0, immediate: still });
      motion.y[prev].start({ to: down ? -1 : 1, immediate: still });
      preloadVisual(services[next + 1]?.visual.kind);
      // Visual: not for chapters a rail jump glides past; otherwise once the
      // chapter has held SETTLE_MS (at once for the jump's own target).
      const t = timers.current;
      window.clearTimeout(t.settle);
      const target = jumpTarget.current;
      if (target !== null && next !== target) return;
      t.settle = window.setTimeout(() => showVisual(activeRef.current), target === next || still ? 0 : SETTLE_MS);
    },
    [motion, still, services, showVisual],
  );

  useEffect(() => {
    const t = timers.current;
    return () => {
      window.clearTimeout(t.unmount);
      window.clearTimeout(t.settle);
      window.clearTimeout(t.jump);
    };
  }, []);

  // Fetch the first chunks as the section approaches.
  useEffect(() => {
    if (!near || !pinned) return;
    preloadVisual(services[activeRef.current]?.visual.kind);
    preloadVisual(services[activeRef.current + 1]?.visual.kind);
  }, [near, pinned, services]);

  const onProgress = useCallback(
    ({ progress }: { progress: number }) => {
      const scaled = clamp01(progress) * n;
      const i = Math.min(n - 1, Math.floor(scaled));
      chapter.current = clamp01(scaled - i);
      motion.meter.set(chapter.current);
      if (i !== activeRef.current) select(i);
    },
    [n, motion, select],
  );

  const jump = (i: number) => {
    const track = trackRef.current;
    if (!track) return;
    const top = track.getBoundingClientRect().top + window.scrollY;
    const y = top + ((i + LAND) / n) * (track.offsetHeight - window.innerHeight);
    // Hold the stage until the glide lands (or is interrupted — the fallback).
    const t = timers.current;
    jumpTarget.current = i;
    const land = () => {
      window.clearTimeout(t.jump);
      window.clearTimeout(t.settle);
      jumpTarget.current = null;
      showVisual(activeRef.current);
    };
    window.clearTimeout(t.jump);
    t.jump = window.setTimeout(land, GLIDE_S * 1000 + 300);
    if (lenis) lenis.scrollTo(y, { immediate: still, duration: GLIDE_S, onComplete: land });
    else window.scrollTo({ top: y, behavior: still ? "instant" : "smooth" });
  };

  if (n === 0) return null;

  const total = String(n).padStart(2, "0");
  const live = pinned && near && !robot;

  return (
    <ProgressTrigger
      tag="section"
      ref={trackRef}
      aria-label="Services"
      start="top top"
      end="bottom bottom"
      frameInterval={0}
      enabled={pinned}
      onChange={onProgress}
      className={compact ? "relative h-[calc(100lvh+var(--chapters)*var(--chapter-h))]" : "relative lg:h-[calc(100lvh+var(--chapters)*var(--chapter-h))]"}
      style={{ "--chapters": n, "--chapter-h": `${CHAPTER_LVH}lvh` } as CSSProperties}
    >
      {/* Portrait: the stage is `lvh` tall like desktop's, with its content in
          the top `svh`, so nothing sits under Safari's toolbars when they show. */}
      <div className={compact ? "sticky top-0 h-lvh" : "lg:sticky lg:top-0 lg:h-lvh"}>
        <div
          className={
            compact
              ? "mx-auto flex h-svh w-full max-w-[40rem] flex-col gap-[0.875rem] px-[1.25rem] pb-[1.25rem] pt-[3.75rem]"
              : "mx-auto grid w-full max-w-[90rem] grid-cols-1 gap-[3rem] px-[2.5rem] py-[6rem] max-sm:px-[1.25rem] max-sm:py-[4rem] lg:h-full lg:grid-cols-12 lg:items-center lg:gap-[2.5rem] lg:py-0"
          }
        >
          {/* Portrait: `contents`, so the rail, the panel and the copy order
              themselves in the one column. */}
          <div className={compact ? "contents" : "flex flex-col gap-[2.75rem] lg:col-span-5 lg:pt-[4rem]"}>
            <nav aria-label="Service chapters" className={compact ? "order-1" : "hidden lg:block"}>
              <ol className="m-0 flex list-none gap-[0.375rem] p-0">
                {services.map((service, i) => {
                  const on = i === active;
                  return (
                    <li key={service.id} className={compact ? "flex-1" : undefined}>
                      <button
                        type="button"
                        aria-current={on ? "step" : undefined}
                        aria-label={`${service.index} ${service.title}`}
                        onClick={() => jump(i)}
                        className={`relative flex h-[2.25rem] ${compact ? "w-full" : "w-[3rem]"} cursor-pointer items-center justify-center overflow-hidden rounded-btn border text-[0.75rem] tabular-nums tracking-[0.1em] outline-accent focus-visible:outline-2 focus-visible:outline-offset-2 ${on ? "border-accent text-paper" : "border-line text-ink-subtle hover:text-paper"}`}
                      >
                        {service.index}
                        {on && (
                          <animated.span
                            aria-hidden="true"
                            className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-accent"
                            style={{ transform: motion.meter.to((v) => `scaleX(${v})`) }}
                          />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>

            {/* Portrait: the chapters share one grid cell (like desktop's), so
                the copy block is as tall as the longest chapter and the panel
                above it never resizes between chapters. Same copy, tighter type,
                the points wrapped as small chips. */}
            <ol className={compact ? "order-3 m-0 grid list-none p-0" : "m-0 flex list-none flex-col gap-[5rem] p-0 max-sm:gap-[4rem] lg:grid lg:gap-0"}>
              {services.map((service, i) => (
                <animated.li
                  key={service.id}
                  aria-current={pinned && i === active ? "step" : undefined}
                  className={
                    compact
                      ? `flex flex-col gap-[0.625rem] [grid-area:1/1] ${i !== active ? "pointer-events-none" : ""}`
                      : `flex flex-col gap-[1.5rem] lg:[grid-area:1/1] ${i === 0 ? "" : "lg:[mask-image:linear-gradient(transparent,transparent)]"} ${staged && i !== active ? "lg:pointer-events-none" : ""}`
                  }
                  style={pinned ? copyStyle(motion.y[i]) : undefined}
                >
                  <p className="m-0 flex items-center gap-[0.75rem] text-[0.75rem] tabular-nums tracking-[0.18em] text-ink-subtle">
                    <span className="text-accent">{service.index}</span>
                    <span aria-hidden="true" className="h-px w-[2rem] bg-line" />
                    <span>/ {total}</span>
                  </p>
                  <h2
                    className={
                      compact
                        ? "m-0 text-[1.75rem] font-normal leading-[1] tracking-[-0.03em] text-paper"
                        : "m-0 max-w-[14ch] text-[clamp(2.25rem,3.6vw,3.75rem)] font-normal leading-[0.98] tracking-[-0.03em] text-paper"
                    }
                  >
                    {service.title}
                  </h2>
                  <p
                    className={
                      compact
                        ? "m-0 text-[0.9375rem] leading-[1.4] tracking-[-0.01em] text-ink-muted"
                        : "m-0 max-w-[36ch] text-[1.1875rem] leading-[1.35] tracking-[-0.01em] text-ink-muted"
                    }
                  >
                    {service.lead}
                  </p>
                  <ul className={compact ? "m-0 flex list-none flex-wrap gap-[0.375rem] p-0" : "m-0 flex list-none flex-col p-0"}>
                    {service.points.map((point) => (
                      <li
                        key={point}
                        className={
                          compact
                            ? "rounded-full border border-line px-[0.625rem] py-[0.3rem] text-[0.75rem] leading-[1.3] text-ink-muted"
                            : "border-t border-line py-[0.7rem] text-[0.9375rem] leading-[1.4] text-ink-muted"
                        }
                      >
                        {point}
                      </li>
                    ))}
                  </ul>
                  {!pinned && !robot && <MobileVisual visual={service.visual} index={service.index} still={still} />}
                </animated.li>
              ))}
            </ol>
          </div>

          <div
            ref={(el) => {
              nearRef.current = el;
              viewRef.current = el;
            }}
            className={
              compact
                ? "relative order-2 min-h-[30svh] flex-1 overflow-hidden rounded-panel border border-line bg-surface"
                : "relative hidden h-[min(78lvh,48rem)] overflow-hidden rounded-panel border border-line bg-surface lg:col-span-7 lg:block"
            }
          >
            {live &&
              shown.map((i) => (
                <animated.div key={services[i].id} className="absolute inset-0" style={{ opacity: motion.fade[i] }}>
                  <ServiceVisualView visual={services[i].visual} active={onScreen && i === stage} progress={getProgress} still={still} />
                </animated.div>
              ))}
            <StageChrome index={services[stage].index} total={total} hint={services[stage].visual.hint} />
          </div>
        </div>
      </div>
    </ProgressTrigger>
  );
};

/** Corner ticks and the caption strip over the stage panel (decoration). */
const StageChrome = ({ index, total, hint }: { index: string; total: string; hint: string }) => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2]">
    <span className="absolute inset-x-0 top-0 h-[4.5rem] bg-linear-to-b from-surface/85 to-transparent" />
    {["left-[0.875rem] top-[0.875rem] border-l border-t", "right-[0.875rem] top-[0.875rem] border-r border-t", "bottom-[0.875rem] left-[0.875rem] border-b border-l", "bottom-[0.875rem] right-[0.875rem] border-b border-r"].map((corner) => (
      <span key={corner} className={`absolute size-[0.75rem] border-paper/40 ${corner}`} />
    ))}
    <p className="absolute left-[1.75rem] top-[1.5rem] m-0 text-[0.6875rem] uppercase tracking-[0.2em] text-ink-subtle">
      ( {index} / {total} )
    </p>
    <p className="absolute right-[1.75rem] top-[1.5rem] m-0 flex items-center gap-[0.5rem] text-[0.6875rem] uppercase tracking-[0.2em] text-ink-subtle">
      <span className="size-[0.375rem] rounded-full bg-accent" />
      {hint}
    </p>
  </div>
);
