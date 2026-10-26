"use client";

import { animated, to, type SpringValue } from "@react-spring/web";

import type { ProcessStep } from "@/data/content/services";
import { fadeMask } from "@/utils/animation/fade-mask";

/** 3D perspective (px) per card — GetLayers `cards-almanac` CONFIG.stack.persp. */
const PERSPECTIVE = 1500;

const pad = (n: number) => String(n).padStart(2, "0");

export type RevealKey = "cover" | "meta" | "title" | "body";

/** Per card: the depth pose (set every frame) and the reveal pieces (0 → 1). */
export type CardMotion = Record<"rx" | "ty" | "s" | "br" | RevealKey, SpringValue<number>>;

/** A revealed piece: rises 1.25rem and fades in — the fade drawn as a mask (axe reads the resting colours). */
const piece = (v: SpringValue<number>) => ({
  transform: v.to((a) => `translateY(${(1 - a) * 1.25}rem)`),
  maskImage: v.to(fadeMask),
  WebkitMaskImage: v.to(fadeMask),
});

export interface ProcessCardProps {
  step: ProcessStep;
  total: number;
  motion: CardMotion;
}

/**
 * One dispatch card: a cover (the step numeral under the violet halo — the
 * source's cover art) beside the copy. The cover settles from 1.12 → 1 and the
 * meta / title / body rise in, staggered, as the card arrives.
 */
export const ProcessCard = ({ step, total, motion: m }: ProcessCardProps) => (
  <animated.article
    className="grid min-h-[clamp(18.75rem,46vh,30rem)] origin-top grid-cols-[minmax(11.25rem,42%)_1fr] gap-[1.5rem] rounded-panel border border-line bg-surface p-[1.25rem] will-change-[transform,filter] max-sm:min-h-0 max-sm:grid-cols-1 max-sm:gap-[0.8rem] max-sm:p-[0.75rem]"
    style={{
      transform: to(
        [m.rx, m.ty, m.s],
        (rx, ty, s) => `perspective(${PERSPECTIVE}px) translateY(${ty}rem) rotateX(${rx}deg) scale(${s})`,
      ),
      filter: m.br.to((b) => (b >= 0.9999 ? "none" : `brightness(${b})`)),
    }}
  >
    <div aria-hidden="true" className="relative overflow-hidden rounded-[1rem] bg-surface-raised max-sm:aspect-[16/9]">
      <animated.div
        className="absolute inset-0 flex items-end bg-[radial-gradient(110%_80%_at_20%_0%,var(--accent-soft),transparent_70%)] p-[1.5rem] max-sm:p-[1rem]"
        style={{ transform: m.cover.to((v) => `scale(${1.12 - 0.12 * v})`) }}
      >
        <span className="text-[9rem] leading-[0.8] tracking-[-0.04em] text-paper max-sm:text-[5.5rem]">{step.index}</span>
      </animated.div>
    </div>

    <div className="flex flex-col py-[0.5rem] pr-[1rem] max-sm:px-[0.25rem] max-sm:py-0">
      <animated.p aria-hidden="true" className="m-0 mb-[1.25rem] text-[0.8125rem] tabular-nums tracking-[0.1em] text-ink-subtle" style={piece(m.meta)}>
        {step.index} / {pad(total)}
      </animated.p>
      <animated.h3 className="m-0 text-[2.5rem] font-normal leading-[0.95] tracking-[-0.03em] text-paper max-sm:text-[1.75rem]" style={piece(m.title)}>
        {step.title}
      </animated.h3>
      <animated.p className="m-0 mt-auto max-w-[40ch] pt-[1.5rem] text-[1.25rem] leading-[1.45] text-ink-muted max-sm:pt-[0.75rem] max-sm:text-[1rem]" style={piece(m.body)}>
        {step.body}
      </animated.p>
    </div>
  </animated.article>
);
