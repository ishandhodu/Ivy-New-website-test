"use client";

import { animated, easings, useSpring, useTransition, type SpringValue } from "@react-spring/web";
import { memo, useLayoutEffect, useRef, useState } from "react";
import TextEngine from "spring-text-engine";

import { ScribbleArrow, type Point } from "@/components/ui/scribble-arrow";
import type { ShowreelContent } from "@/data/content/home";
import { useTour } from "@/hooks/use-tour";
import { useWindowSize } from "@/hooks/use-window-size";
import { fadeMask } from "@/utils/animation/fade-mask";

export interface TourHandoffProps {
  copy: ShowreelContent["tour"]["handoff"];
}

/** Lets the final block's CTA read before the tour speaks up. */
const ENTER_DELAY = 500;
/** Clearance between an arrow and the link it points at / the note it leaves. */
const GAP = 10;
/** Arrows draw one after another, offset by this share of one arrow's draw. */
const STAGGER = 0.35;

interface Target extends Point {
  /** `link` — a desktop nav link; `menu` — the phone menu button hiding them. */
  kind: string;
}

interface Arrow {
  from: Point;
  to: Point;
  bend: number;
}

/** Bottom-centre of every visible `[data-tour-target]` in the header. The
 *  hidden variant (the phone button on desktop, the link row on a phone) is
 *  `display: none`, so it measures 0 wide and drops out. */
const measureTargets = (): Target[] =>
  Array.from(document.querySelectorAll<HTMLElement>("[data-tour-target]"))
    .map((el) => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ r }) => r.width > 0)
    .map(({ el, r }) => ({ x: r.left + r.width / 2, y: r.bottom + GAP, kind: el.dataset.tourTarget ?? "link" }));

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/**
 * Tour beat 2 — when the visitor reaches the final block (`useTour().handoff`,
 * flipped from the stage's scroll frame), a handwritten note appears under the
 * nav and hand-drawn arrows draw themselves up to Work, Services and Contact
 * (on a phone: one arrow to the menu button). Every visit; scrolling back up
 * fades it out and unmounts it, so the next arrival redraws it.
 *
 * Arrows aim at the header's measured `[data-tour-target]`s (re-measured on
 * resize), so they follow the real bar at any width. The fade is a mask
 * (`fadeMask`); the layer is click-through and sits under the header (z 99 <
 * 100), so the phone menu's dropdown covers it when opened.
 */
// `memo`: the copy is stable — only the `handoff` flag re-renders this leaf.
export const TourHandoff = memo(({ copy }: TourHandoffProps) => {
  const handoff = useTour((s) => s.handoff);
  const transitions = useTransition(handoff, {
    from: { a: 0 },
    enter: { a: 1, delay: ENTER_DELAY },
    leave: { a: 0 },
    config: { duration: 450, easing: easings.easeOutCubic },
  });
  return transitions((style, on) => (on ? <HandoffLayer a={style.a} copy={copy} /> : null));
});
TourHandoff.displayName = "TourHandoff";

const HandoffLayer = ({ a, copy }: { a: SpringValue<number> } & TourHandoffProps) => {
  const { width, height } = useWindowSize();
  const noteRef = useRef<HTMLElement>(null);
  const [targets, setTargets] = useState<Target[] | null>(null);
  const [arrows, setArrows] = useState<Arrow[]>([]);

  // Two passes, both before paint: find the targets (which picks the copy),
  // then aim the arrows from the rendered note.
  useLayoutEffect(() => {
    setTargets(measureTargets());
  }, [width, height]);

  useLayoutEffect(() => {
    const note = noteRef.current?.getBoundingClientRect();
    if (!note || !targets) return;
    const cx = note.left + note.width / 2;
    setArrows(
      targets.map((t) => {
        const lean = t.x - cx;
        // Tails spread along the note's top edge, leaning towards their target.
        const fromX = cx + clamp(lean * 0.4, -note.width * 0.4, note.width * 0.4);
        return {
          from: { x: fromX, y: note.top - GAP },
          to: { x: t.x, y: t.y },
          bend: Math.abs(lean) < 24 ? 0.12 : Math.sign(lean) * 0.2,
        };
      }),
    );
  }, [targets]);

  // One spring draws every arrow; each takes its staggered slice of it.
  const span = 1 + STAGGER * Math.max(0, arrows.length - 1);
  const { d } = useSpring({
    from: { d: 0 },
    to: { d: 1 },
    delay: ENTER_DELAY + 700,
    config: { duration: 750 * span, easing: easings.easeInOutSine },
  });

  const note = targets?.length === 1 && targets[0].kind === "menu" ? copy.phone : copy.desktop;
  const mask = a.to(fadeMask);

  return (
    <animated.div
      className="pointer-events-none fixed inset-0 z-[99] text-paper"
      style={{ maskImage: mask, WebkitMaskImage: mask }}
    >
      <svg className="absolute inset-0 size-full overflow-visible drop-shadow-lg" aria-hidden="true">
        {arrows.map((arrow, i) => (
          <ScribbleArrow
            key={i}
            from={arrow.from}
            to={arrow.to}
            bend={arrow.bend}
            draw={d.to((v) => clamp01(v * span - i * STAGGER))}
          />
        ))}
      </svg>
      {targets && (
        <aside
          ref={noteRef}
          aria-label="Where to next"
          className="absolute left-1/2 top-[20vh] flex w-max max-w-[88vw] -translate-x-1/2 flex-col items-center text-center font-hand drop-shadow-lg max-sm:top-[17vh]"
        >
          <TextEngine
            tag="p"
            mode="once"
            delayIn={ENTER_DELAY}
            letterIn={{ opacity: 1, y: 0 }}
            letterOut={{ opacity: 0, y: 6 }}
            letterStagger={28}
            letterConfig={{ tension: 220, friction: 24 }}
            className="m-0 text-[4.2vmin] leading-none max-sm:text-[6.4vmin]"
          >
            {note.lead}
          </TextEngine>
          <TextEngine
            tag="p"
            mode="once"
            delayIn={ENTER_DELAY + 450}
            letterIn={{ opacity: 0.85, y: 0 }}
            letterOut={{ opacity: 0, y: 6 }}
            letterStagger={16}
            letterConfig={{ tension: 220, friction: 24 }}
            className="m-0 mt-[1vmin] text-[3vmin] leading-none max-sm:text-[4.6vmin]"
          >
            {note.follow}
          </TextEngine>
        </aside>
      )}
    </animated.div>
  );
};
