import type { SpringValue } from "@react-spring/web";
import type { CSSProperties } from "react";

/**
 * CONFIG — the source's tuned values (GetLayers section `slider-spectra`).
 * Lengths are in card widths: the source's px at its 260 px card (gap 164,
 * depth 150, drop 24, perspective 1680), so the fan keeps its proportions at
 * the larger quote card.
 */
export const COVERFLOW = {
  cardRatio: 1.18, // source 330 / 260, squared up a touch for a quote
  gap: 0.63,
  depth: 0.577,
  drop: 0.092,
  persp: 6.46,
  rotate: 38,
  shrink: 0.14,
  fade: 0.26,
  dim: 0.2,
  visible: 3,
  autoplayMs: 3200,
  sensitivity: 0.0072, // cards per px at the source's 164 px gap — rescaled to ours on drag
  start: 0,
} as const;
export const SOURCE_GAP_PX = 164;

/**
 * Card geometry as custom properties off `--cw` (set per breakpoint on the
 * section). `--ratio` overrides the card's height ratio, e.g. on phones, where
 * the narrower card wraps a quote onto more lines.
 */
export const COVERFLOW_VARS = {
  "--ch": `calc(var(--cw) * var(--ratio, ${COVERFLOW.cardRatio}))`,
  "--gap": `calc(var(--cw) * ${COVERFLOW.gap})`,
  "--depth": `calc(var(--cw) * ${COVERFLOW.depth})`,
  "--drop": `calc(var(--cw) * ${COVERFLOW.drop})`,
  perspective: `calc(var(--cw) * ${COVERFLOW.persp})`,
} as CSSProperties;

export const mod = (a: number, n: number) => ((a % n) + n) % n;

/** The source's `wrap()`: fold an offset into [−n/2, n/2] so a few cards loop seamlessly. */
export const wrap = (o: number, n: number) => {
  const m = mod(o, n);
  return m > n / 2 ? m - n : m;
};

/**
 * The source's `paint()` as react-spring interpolations of the one fractional
 * index `pos`: each card is placed from its shortest wrapped offset `o`.
 */
export const coverflowCard = (pos: SpringValue<number>, i: number, n: number) => {
  const { rotate, shrink, fade, dim, visible } = COVERFLOW;
  const off = (p: number) => wrap(i - p, n);
  const gone = (ao: number) => ao > visible + 0.5;
  return {
    style: {
      transform: pos.to((p) => {
        const o = off(p);
        const ao = Math.abs(o);
        return `translateX(calc(var(--gap) * ${o})) translateY(calc(var(--drop) * ${ao})) translateZ(calc(var(--depth) * ${-ao})) rotateY(${-o * rotate}deg) scale(${Math.max(0.4, 1 - ao * shrink)})`;
      }),
      opacity: pos.to((p) => {
        const ao = Math.abs(off(p));
        return gone(ao) ? 0 : Math.max(0, 1 - ao * fade);
      }),
      zIndex: pos.to((p) => Math.round(100 - Math.abs(off(p)) * 10)),
      pointerEvents: pos.to((p): "none" | "auto" => (gone(Math.abs(off(p))) ? "none" : "auto")),
    },
    // The source's `brightness()` as a black veil: the same read on a dark card, no re-raster per frame.
    veil: pos.to((p) => 1 - Math.max(0.3, 1 - Math.abs(off(p)) * dim)),
  };
};
