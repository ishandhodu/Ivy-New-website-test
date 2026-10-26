"use client";

import type { SpringValue } from "@react-spring/web";
import { useCallback, useRef, type PointerEvent } from "react";

export interface DragSpinOptions {
  value: SpringValue<number>;
  /** Spring units per pixel of horizontal drag (sign included), read when a press starts. */
  unitsPerPx: () => number;
  /** Pixels of travel that turn a press into a drag (and suppress click-to-focus). */
  threshold: number;
  /** On release: the value now and the release velocity in units / ms (0 after a tap or a held stop). */
  onRelease: (value: number, velocity: number) => void;
  onPressChange?: (pressed: boolean) => void;
}

/** A velocity older than this at release means the pointer stopped before letting go. */
const STALE_MS = 80;

/**
 * Pointer drag for the /work carousels (both GetLayers sources share it):
 * scrubs a spring value under the pointer with `set` — no animation, so the
 * motion is the hand's — tracks the release velocity, and captures the
 * pointer only once a press becomes a drag, so a plain click still reaches
 * the links inside the cards.
 */
export const useDragSpin = ({ value, unitsPerPx, threshold, onRelease, onPressChange }: DragSpinOptions) => {
  const press = useRef({ id: -1, downX: 0, lastX: 0, lastT: 0, vel: 0, moved: false, k: 0 });

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    Object.assign(press.current, {
      id: e.pointerId,
      downX: e.clientX,
      lastX: e.clientX,
      lastT: e.timeStamp,
      vel: 0,
      moved: false,
      k: unitsPerPx(),
    });
    value.stop();
    onPressChange?.(true);
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const p = press.current;
    if (e.pointerId !== p.id) return;
    const d = (e.clientX - p.lastX) * p.k;
    const dt = e.timeStamp - p.lastT;
    p.lastX = e.clientX;
    p.lastT = e.timeStamp;
    if (!p.moved && Math.abs(e.clientX - p.downX) > threshold) {
      p.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (dt > 0) p.vel = d / dt;
    value.set(value.get() + d);
  };

  const onPointerEnd = (e: PointerEvent<HTMLElement>) => {
    const p = press.current;
    if (e.pointerId !== p.id) return;
    p.id = -1;
    onPressChange?.(false);
    onRelease(value.get(), p.moved && e.timeStamp - p.lastT < STALE_MS ? p.vel : 0);
  };

  /** True when the last press travelled past the threshold — a drag, not a click. */
  const wasDrag = useCallback(() => press.current.moved, []);

  return {
    handlers: { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd },
    wasDrag,
  };
};
