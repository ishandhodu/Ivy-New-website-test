"use client";

import { animated, easings, useSpring, useSpringValue } from "@react-spring/web";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import TextEngine from "spring-text-engine";

import { CynosureGradient } from "@/components/3d/lazy";
import type { AimPoint } from "@/components/3d/cynosure-gradient";
import { Appear } from "@/components/ui/appear";
import { PillLink } from "@/components/ui/pill-link";
import { ScribbleArrow, type Point } from "@/components/ui/scribble-arrow";
import { TextReveal } from "@/components/ui/text-reveal";
import type { WelcomeContent } from "@/data/content/welcome";
import { useMotionOff } from "@/hooks/animation/use-motion-off";
import { useLoaderStore } from "@/hooks/use-loader";
import { useWindowSize } from "@/hooks/use-window-size";
import { warmHome, type WarmImage } from "@/views/welcome/warm-home";

/** The visible countdown; the hand-off follows once the homepage's files are in. */
const COUNTDOWN_MS = 5000;
/** The longest the hand-off waits on a slow download — it goes anyway after this. */
const HOLD_CAP_MS = 10000;
/** Where the timer parks while the homepage is still downloading (GetLayers' "holding ceiling"). */
const CEILING = 0.92;
/** After the header's 700 ms entrance, so the arrow aims at the bar at rest. */
const NOTE_DELAY = 900;
/** The note's second line writes in at NOTE_DELAY + 650; its digit joins once it has. */
const DIGIT_DELAY = NOTE_DELAY + 900;
/** Clearance between the arrow and the logo / the note. */
const GAP = 8;
/** The auto-tap's ripple plays this long before the hand-off. */
const TAP_MS = 380;

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const toBox = (r: DOMRect): Box => ({ left: r.left, top: r.top, width: r.width, height: r.height });

/** The header's logo tile (`[data-home-logo]`), once the bar has settled; re-measured on resize. */
const useLogoBox = (): Box | null => {
  const revealed = useLoaderStore((s) => s.revealed);
  const { width, height } = useWindowSize();
  const [box, setBox] = useState<Box | null>(null);
  useEffect(() => {
    if (!revealed) return;
    const id = window.setTimeout(() => {
      const r = document.querySelector<HTMLElement>("[data-home-logo]")?.getBoundingClientRect();
      setBox(r && r.width > 0 ? toBox(r) : null);
    }, NOTE_DELAY);
    return () => window.clearTimeout(id);
  }, [revealed, width, height]);
  return box;
};

/** One countdown number — each new one drops in as it replaces the last. */
const Tick = ({ value }: { value: number }) => {
  const { o, y } = useSpring({ from: { o: 0, y: -0.25 }, to: { o: 1, y: 0 }, config: { tension: 260, friction: 22 } });
  return (
    <animated.span className="inline-block tabular-nums" style={{ opacity: o, transform: y.to((v) => `translateY(${v}em)`) }}>
      {value}
    </animated.span>
  );
};

export interface WelcomeStageProps {
  content: WelcomeContent;
  /** The homepage's first-screen images, sized exactly as it will ask for them (built by the view). */
  warmImages: WarmImage[];
}

/**
 * The phone welcome screen (ADR-0042): a one-screen stop that buys the
 * homepage time on a fresh open. A Cynosure gradient whose every streak points
 * at the header logo; the homepage tour's handwritten note with a scribble
 * arrow up to it; the template's CTA skeleton (two-line heading, second line
 * dimmed, one line of copy, a pill) — the pill's fill is the 5-second timer.
 *
 * While it counts, `warmHome` downloads the homepage's route, scene chunks and
 * first-screen images. At 5 s — or as soon as the download lands, if that's
 * later (capped at 10 s) — the logo gets an auto-tap ripple and the page hands
 * off with `router.replace`: in-site, so the homepage skips its intro loader
 * (`LoaderRelease` in the view) and arrives the way a visit from another page
 * does. A tap on the logo or the pill goes at once. Nothing here pushes a
 * history entry, so the back button never returns to it.
 */
export const WelcomeStage = ({ content, warmImages }: WelcomeStageProps) => {
  const router = useRouter();
  const still = useMotionOff();
  const logo = useLogoBox();
  const [warm, setWarm] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [due, setDue] = useState(false);
  const [capped, setCapped] = useState(false);
  const startedAt = useRef(0);

  // The warm-up starts after the first paint, so this screen never waits on it.
  useEffect(() => {
    let live = true;
    const id = window.requestAnimationFrame(() => {
      void warmHome((href) => router.prefetch(href), warmImages).then(() => {
        if (live) setWarm(true);
      });
    });
    return () => {
      live = false;
      window.cancelAnimationFrame(id);
    };
  }, [router, warmImages]);

  // The clock: whole seconds for the digit, the 5 s mark, the hard cap.
  useEffect(() => {
    startedAt.current = performance.now();
    const tick = window.setInterval(() => {
      setElapsed(Math.floor((performance.now() - startedAt.current) / 1000));
    }, 250);
    const dueId = window.setTimeout(() => setDue(true), COUNTDOWN_MS);
    const capId = window.setTimeout(() => setCapped(true), HOLD_CAP_MS);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(dueId);
      window.clearTimeout(capId);
    };
  }, []);

  const leaving = (due && warm) || capped;
  const release = warm || capped;
  const remaining = Math.max(1, Math.ceil(COUNTDOWN_MS / 1000) - elapsed);

  // The timer: a constant-rate sweep that lands on 1 at the 5 s mark, parking
  // at the ceiling while the download is still in flight. Reduced motion
  // steps once a second instead.
  const fill = useSpringValue(0);
  useEffect(() => {
    if (still) return;
    const left = COUNTDOWN_MS - (performance.now() - startedAt.current);
    if (release) {
      void fill.start(1, { config: { duration: Math.max(250, left), easing: easings.linear } });
    } else {
      void fill.start(CEILING, { config: { duration: Math.max(0, left - (1 - CEILING) * COUNTDOWN_MS), easing: easings.linear } });
    }
  }, [release, still, fill]);
  useEffect(() => {
    if (!still) return;
    fill.set(leaving ? 1 : Math.min(CEILING, elapsed / (COUNTDOWN_MS / 1000)));
  }, [still, leaving, elapsed, fill]);

  // The auto-tap: the pill presses, the logo ripples, then the hand-off.
  useEffect(() => {
    if (!leaving) return;
    const id = window.setTimeout(
      () => router.replace(`/${window.location.search}${window.location.hash}`),
      still ? 0 : TAP_MS,
    );
    return () => window.clearTimeout(id);
  }, [leaving, still, router]);
  const { s } = useSpring({ s: leaving ? 0.95 : 1, config: { tension: 500, friction: 20 } });
  const { r } = useSpring({ r: leaving ? 1 : 0, config: { duration: 520, easing: easings.easeOutCubic } });

  // The arrow: from the note's leading edge up to the logo's bottom-centre.
  const noteRef = useRef<HTMLElement>(null);
  const [arrow, setArrow] = useState<{ from: Point; to: Point } | null>(null);
  useLayoutEffect(() => {
    const note = noteRef.current?.getBoundingClientRect();
    if (!note || !logo) return;
    setArrow({
      from: { x: note.left - GAP, y: note.top + note.height * 0.3 },
      to: { x: logo.left + logo.width / 2, y: logo.top + logo.height + GAP },
    });
  }, [logo]);
  const { draw } = useSpring({
    draw: arrow ? 1 : 0,
    delay: 250,
    config: { duration: 750, easing: easings.easeInOutSine },
  });
  const digit = useSpring({ from: { o: 0 }, to: { o: 1 }, delay: DIGIT_DELAY, config: { tension: 220, friction: 24 } });

  // Every streak points at the logo; until it's measured, at the centre.
  const aim = useMemo<AimPoint | null>(
    () => (logo ? { x: logo.left + logo.width / 2, y: logo.top + logo.height / 2 } : null),
    [logo],
  );

  return (
    <>
      <CynosureGradient className="absolute inset-0" aim={aim} />

      {/* One column under the header, so the note, heading and pill never
          overlap at any height, and on a typical phone the pill clears a
          first visit's cookie banner (which covers the bottom ~180 px). */}
      <div className="relative z-[1] flex h-full max-w-[44rem] flex-col px-[2.5rem] pt-[clamp(5.5rem,14svh,9rem)] max-sm:px-[1.25rem]">
        {/* The note mounts at once (its letters start hidden), so its
            handwriting face is fetched before it writes itself in. */}
        <aside
          ref={noteRef}
          aria-label={content.note.label}
          className="pointer-events-none mb-[3svh] mr-[2vw] flex -rotate-3 flex-col items-start self-end font-hand text-paper drop-shadow-lg"
        >
          <TextEngine
            tag="p"
            mode="once"
            delayIn={NOTE_DELAY}
            letterIn={{ opacity: 1, y: 0 }}
            letterOut={{ opacity: 0, y: 6 }}
            letterStagger={30}
            letterConfig={{ tension: 220, friction: 24 }}
            className="m-0 text-[4.2vmin] leading-none max-sm:text-[6vmin]"
          >
            {content.note.lead}
          </TextEngine>
          <p className="m-0 mt-[1vmin] flex items-baseline gap-[0.3em] text-[3vmin] leading-none opacity-85 max-sm:text-[4.4vmin]">
            <TextEngine
              tag="span"
              mode="once"
              delayIn={NOTE_DELAY + 650}
              letterIn={{ opacity: 1, y: 0 }}
              letterOut={{ opacity: 0, y: 6 }}
              letterStagger={18}
              letterConfig={{ tension: 220, friction: 24 }}
            >
              {content.note.follow}
            </TextEngine>
            <animated.span aria-hidden="true" style={{ opacity: digit.o }}>
              <Tick key={remaining} value={remaining} />
            </animated.span>
          </p>
        </aside>

        <h1 className="m-0 flex flex-col text-[clamp(3rem,7.4vw,8.75rem)] font-normal leading-[0.9] tracking-[-0.04em] max-sm:text-[12.5vw]">
          <TextReveal tag="span" className="block" delayIn={200}>
            {content.heading}
          </TextReveal>
          <TextReveal tag="span" className="block opacity-40" delayIn={400}>
            {content.headingFaded}
          </TextReveal>
        </h1>
        <Appear delay={600} y={16} blur={8}>
          <p className="m-0 mt-[1.25rem] max-w-[34ch] text-[1.0625rem] leading-relaxed text-paper/70 max-sm:text-[1rem]">{content.body}</p>
        </Appear>
        <Appear delay={760} y={16} blur={8} className="mt-[1.75rem] w-full max-w-[22rem]">
          <animated.div style={{ scale: s }}>
            <PillLink
              href="/"
              replace
              variant="paper"
              aria-label={content.enter.ariaLabel}
              className="w-full py-[1.1rem] text-[1.0625rem] font-medium"
            >
              <animated.span
                aria-hidden="true"
                className="absolute inset-0 origin-left bg-neon/60"
                style={{ transform: fill.to((v) => `scaleX(${v})`) }}
              />
              <span className="relative inline-flex items-center gap-[0.5rem]">
                {content.enter.label}
                <span aria-hidden="true">→</span>
              </span>
            </PillLink>
          </animated.div>
        </Appear>
        <p className="sr-only">{content.enter.hint}</p>
      </div>

      <svg className="pointer-events-none fixed inset-0 z-[99] size-full overflow-visible text-paper drop-shadow-lg" aria-hidden="true">
        {arrow && <ScribbleArrow from={arrow.from} to={arrow.to} bend={-0.3} draw={draw} />}
      </svg>

      {/* The auto-tap: a ring blooms off the logo just before the hand-off. */}
      {logo && (
        <animated.span
          aria-hidden="true"
          className="pointer-events-none fixed z-[101] rounded-btn border-2 border-neon"
          style={{
            left: logo.left,
            top: logo.top,
            width: logo.width,
            height: logo.height,
            opacity: r.to((v) => (v > 0 ? 1 - v : 0)),
            transform: r.to((v) => `scale(${1 + v * 0.9})`),
          }}
        />
      )}
    </>
  );
};
