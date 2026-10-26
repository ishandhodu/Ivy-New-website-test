"use client";

import { animated, type FrameValue } from "@react-spring/web";

export interface Point {
  x: number;
  y: number;
}

export interface ScribbleArrowProps {
  /** Tail and tip, in the parent `<svg>`'s user space (px for a viewBox-less svg). */
  from: Point;
  to: Point;
  /**
   * Draw progress 0→1 (a spring or an interpolation of one): the shaft draws
   * over the first 75%, then the head's two strokes. Driven by the caller so
   * several arrows can stagger off one spring.
   */
  draw: FrameValue<number>;
  /** Sideways bow, as a fraction of the arrow's length (sign picks the side). */
  bend?: number;
  /** Bow the second half the other way — an S-shaped squiggle instead of an arc. */
  squiggle?: boolean;
  strokeWidth?: number;
  className?: string;
}

const SHAFT_SHARE = 0.75;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/**
 * A hand-drawn arrow that draws itself stroke by stroke — a bowed cubic shaft,
 * then a two-stroke head, the way a pen would. Renders a `<g>`, so it goes
 * inside an `<svg>` (one svg can hold several). Decorative: `aria-hidden`.
 *
 * Each stroke is normalised with `pathLength={1}` and revealed through
 * `strokeDashoffset` (1 → 0), so the draw is a single spring value and no
 * length is measured. Inherits `currentColor`.
 */
export const ScribbleArrow = ({
  from,
  to,
  draw,
  bend = 0.18,
  squiggle = false,
  strokeWidth = 2.2,
  className,
}: ScribbleArrowProps) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  // Unit normal to the travel direction — the side the shaft bows towards.
  const nx = -dy / len;
  const ny = dx / len;
  const b1 = bend * len;
  const b2 = (squiggle ? -bend : bend * 0.6) * len;
  const c1 = { x: from.x + dx * 0.3 + nx * b1, y: from.y + dy * 0.3 + ny * b1 };
  const c2 = { x: from.x + dx * 0.7 + nx * b2, y: from.y + dy * 0.7 + ny * b2 };

  // Head: two short strokes swept back from the tip along the end tangent.
  const tx = to.x - c2.x;
  const ty = to.y - c2.y;
  const tl = Math.hypot(tx, ty) || 1;
  const ux = tx / tl;
  const uy = ty / tl;
  const head = Math.min(14, len * 0.28);
  const wing = (angle: number): Point => {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return { x: to.x - head * (ux * cos - uy * sin), y: to.y - head * (ux * sin + uy * cos) };
  };
  const w1 = wing(0.5);
  const w2 = wing(-0.45);

  const f = (n: number) => n.toFixed(1);
  const shaft = `M${f(from.x)} ${f(from.y)} C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(to.x)} ${f(to.y)}`;
  const tip = `M${f(w1.x)} ${f(w1.y)} L${f(to.x)} ${f(to.y)} L${f(w2.x)} ${f(w2.y)}`;

  return (
    <g
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <animated.path
        d={shaft}
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={draw.to((v) => 1 - clamp01(v / SHAFT_SHARE))}
      />
      <animated.path
        d={tip}
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={draw.to((v) => 1 - clamp01((v - SHAFT_SHARE) / (1 - SHAFT_SHARE)))}
      />
    </g>
  );
};
