"use client";

import { animated, useInView, useSpringValue } from "@react-spring/web";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";

import { TextReveal } from "@/components/ui/text-reveal";
import type { Testimonial } from "@/data/content/testimonials";
import { useMotionOff } from "@/hooks/animation/use-motion-off";

import { CarouselButton, CarouselGlyph } from "./carousel-button";
import { COVERFLOW, COVERFLOW_VARS, SOURCE_GAP_PX, coverflowCard, mod, wrap } from "./coverflow-geometry";
import { TestimonialCard } from "./testimonial-card";
import { useDragSpin } from "./use-drag-spin";

export interface TestimonialCoverflowProps {
  testimonials: Testimonial[];
  eyebrow: string;
  heading: string;
  headingFaded: string;
}

/** The source's glide (`(target − pos) × 0.14` per frame) as a critically damped spring. */
const GLIDE = { tension: 170, friction: 26 };
/** Halo opacity at rest (source .32) and at the bloom when a new card takes centre. */
const HALO = { rest: 0.32, peak: 0.46 };
const pad2 = (v: number) => String(v).padStart(2, "0");

/**
 * Testimonials as a coverflow fan on a near-black stage (GetLayers section
 * `slider-spectra`, re-skinned to `ai-studio-style`). Preserved: one
 * fractional index drives every card from its shortest wrapped offset, so a
 * drag scrubs smoothly and release glides to a whole card the shortest way
 * round; a >5 px travel suppresses click-to-centre; autoplay yields to hover,
 * drag and a hidden tab; the centre card casts the halo. Re-skinned: the halo
 * is the one accent (it blooms as each card takes centre) instead of a
 * per-card hue. Keyboard focus pauses autoplay, with an explicit play/pause.
 */
export const TestimonialCoverflow = ({ testimonials, eyebrow, heading, headingFaded }: TestimonialCoverflowProps) => {
  const uid = useId();
  const headingId = `${uid}-heading`;
  const hintId = `${uid}-hint`;
  const still = useMotionOff();
  const n = testimonials.length;

  const [active, setActive] = useState(mod(COVERFLOW.start, Math.max(1, n)));
  const [pressed, setPressed] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [paused, setPaused] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);
  const [nav, setNav] = useState(0);
  const [viewRef, inView] = useInView();
  const activeRef = useRef(active);
  const countRef = useRef(n);
  const target = useRef<number>(COVERFLOW.start);
  const deckRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    countRef.current = n;
  }, [n]);

  const pos = useSpringValue<number>(COVERFLOW.start, {
    config: GLIDE,
    onChange: (_, spring) => {
      const next = mod(Math.round(spring.get()), Math.max(1, countRef.current));
      if (next === activeRef.current) return;
      activeRef.current = next;
      setActive(next);
    },
  });
  const halo = useSpringValue<number>(HALO.rest);
  const cards = useMemo(() => testimonials.map((_, i) => coverflowCard(pos, i, n)), [testimonials, pos, n]);

  const glideTo = useCallback(
    (index: number, velocity = 0) => {
      target.current = index;
      pos.start({ to: index, config: { ...GLIDE, velocity }, immediate: still });
    },
    [pos, still],
  );
  const step = useCallback(
    (delta: number) => {
      setNav((v) => v + 1);
      glideTo(target.current + delta);
    },
    [glideTo],
  );
  const goTo = useCallback(
    (i: number) => {
      const cur = Math.round(target.current);
      setNav((v) => v + 1);
      glideTo(cur + wrap(i - cur, n));
    },
    [glideTo, n],
  );

  const { handlers, wasDrag } = useDragSpin({
    value: pos,
    // The source's per-px sensitivity, rescaled from its 164 px gap to this card's.
    unitsPerPx: () => {
      const card = deckRef.current?.firstElementChild;
      const gapPx = card instanceof HTMLElement ? card.offsetWidth * COVERFLOW.gap : SOURCE_GAP_PX;
      return -COVERFLOW.sensitivity * (SOURCE_GAP_PX / Math.max(1, gapPx));
    },
    threshold: 5,
    onPressChange: setPressed,
    // The source: project the momentum (`vel × 8` frames), then snap to the nearest card.
    onRelease: (p, vel) => {
      setNav((v) => v + 1);
      glideTo(Math.round(p + ((vel * 1000) / 60) * 8), vel);
    },
  });

  // Autoplay — yields to hover, a press, a hidden tab, being off-screen, and the toggle.
  // Gated on a mounted flag: `still` is known on the client's first render but
  // not the server's, and the toggle button must not differ at hydration.
  const [motionReady, setMotionReady] = useState(false);
  useEffect(() => setMotionReady(!still), [still]);
  const canAutoplay = COVERFLOW.autoplayMs > 0 && motionReady && n > 1;
  const autoplaying = canAutoplay && !paused && !hovering && !pressed && !pageHidden && inView;
  useEffect(() => {
    if (!autoplaying) return;
    const id = window.setInterval(() => glideTo(target.current + 1), COVERFLOW.autoplayMs);
    return () => window.clearInterval(id);
  }, [autoplaying, glideTo, nav]);

  useEffect(() => {
    const sync = () => setPageHidden(document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  // The halo answers each new centre card with a short bloom.
  useEffect(() => {
    if (still) return;
    halo.start({ to: HALO.peak, config: { tension: 280, friction: 30 } }).then((r) => {
      if (r.finished) halo.start({ to: HALO.rest, config: { tension: 60, friction: 20 } });
    });
  }, [active, halo, still]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, () => void> = {
      ArrowRight: () => step(1),
      ArrowLeft: () => step(-1),
      Home: () => goTo(0),
      End: () => goTo(n - 1),
    };
    const act = keys[e.key];
    if (!act) return;
    e.preventDefault();
    act();
  };
  // Keyboard focus entering the carousel stops autoplay (WAI-ARIA carousel); the toggle restarts it.
  const onFocusIn = (e: FocusEvent<HTMLElement>) => {
    if (e.target.matches(":focus-visible")) setPaused(true);
  };

  if (n === 0) return null;

  return (
    <section
      ref={viewRef}
      aria-labelledby={headingId}
      onFocus={onFocusIn}
      className="relative isolate flex min-h-svh flex-col items-center justify-center gap-[clamp(1.5rem,4vh,3rem)] overflow-hidden bg-background bg-[radial-gradient(140%_100%_at_50%_-8%,var(--surface-raised)_0%,transparent_55%)] px-[1rem] py-[clamp(4rem,10vh,7rem)] text-paper [--cw:22rem] max-sm:min-h-0 max-sm:[--cw:17rem] max-sm:[--ratio:1.36]"
    >
      {/* `SectionHeading`'s markup, centred: the text engine lays each line out as a flex row. */}
      <header className="flex flex-col items-center gap-[1.25rem] text-center">
        <p className="m-0 flex items-center gap-[0.75rem] text-[0.75rem] font-medium uppercase tracking-[0.18em] text-ink-subtle">
          <span aria-hidden="true" className="h-px w-[1.5rem] bg-accent" />
          {eyebrow}
        </p>
        <h2 id={headingId} className="m-0 flex flex-col text-[clamp(2.25rem,4.6vw,4.75rem)] font-normal leading-[0.95] tracking-[-0.03em]">
          <TextReveal tag="span" className="justify-center">{heading}</TextReveal>
          <TextReveal tag="span" className="justify-center opacity-40" delayIn={120}>
            {headingFaded}
          </TextReveal>
        </h2>
      </header>

      <div className="relative w-full">
        <animated.span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[46%] -z-10 aspect-square w-[min(70vw,40rem)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-radial from-accent to-transparent to-72% blur-2xl"
          style={{ opacity: halo }}
        />
        <div
          role="group"
          aria-roledescription="carousel"
          aria-labelledby={headingId}
          aria-describedby={hintId}
          tabIndex={0}
          onKeyDown={onKeyDown}
          {...handlers}
          // A real mouse only: iOS emulates mouseenter on a tap and never sends
          // the leave, which left autoplay paused for good.
          onPointerEnter={(e) => e.pointerType === "mouse" && setHovering(true)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setHovering(false)}
          className={`relative grid h-[calc(var(--ch)+5.625rem)] w-full touch-pan-y select-none place-items-center outline-none [perspective-origin:50%_44%] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent ${
            pressed ? "cursor-grabbing" : "cursor-grab"
          }`}
          style={COVERFLOW_VARS}
        >
          <ul ref={deckRef} className="relative m-0 size-0 list-none p-0 [transform-style:preserve-3d]">
            {testimonials.map((t, i) => (
              <animated.li
                key={`${t.initials}-${i}`}
                style={cards[i].style}
                onClick={() => {
                  if (!wasDrag()) goTo(i);
                }}
                onFocus={() => goTo(i)}
                className="absolute left-[calc(var(--cw)/-2)] top-[calc(var(--ch)/-2)] h-(--ch) w-(--cw) will-change-transform"
              >
                <TestimonialCard testimonial={t} />
                <animated.span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-panel bg-background"
                  style={{ opacity: cards[i].veil }}
                />
              </animated.li>
            ))}
          </ul>
        </div>
      </div>
      <p id={hintId} className="sr-only">
        Drag, swipe or use the arrow keys to browse.
      </p>

      <div className="relative flex items-center gap-[0.5rem] rounded-full border border-line bg-white/5 p-[0.375rem] backdrop-blur-sm">
        <CarouselButton label="Previous testimonial" onClick={() => step(-1)}>
          <CarouselGlyph kind="prev" />
        </CarouselButton>
        <p aria-hidden="true" className="m-0 min-w-[4.5rem] text-center text-[0.8125rem] tracking-[0.04em] tabular-nums text-ink-subtle">
          <span className="text-paper">{pad2(active + 1)}</span> / {pad2(n)}
        </p>
        {canAutoplay && (
          <CarouselButton label={paused ? "Play testimonials" : "Pause testimonials"} onClick={() => setPaused((p) => !p)}>
            <CarouselGlyph kind={paused ? "play" : "pause"} />
          </CarouselButton>
        )}
        <CarouselButton label="Next testimonial" onClick={() => step(1)}>
          <CarouselGlyph kind="next" />
        </CarouselButton>
      </div>

      <p className="sr-only" aria-live={autoplaying ? "off" : "polite"}>
        {testimonials[active].name}, {active + 1} of {n}
      </p>
    </section>
  );
};
