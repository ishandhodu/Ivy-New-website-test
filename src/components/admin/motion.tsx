"use client";

import { animated, useSpring } from "@react-spring/web";
import { useState, type ReactNode } from "react";

import { useMotionOff } from "@/hooks/animation/use-motion-off";

/** How far apart, in ms, staggered panels start rising. */
const STAGGER = 70;

/**
 * A panel's arrival (ADR-0050): rises 14 px and fades in, `order` steps
 * later than the first. The transform is dropped once settled so text and
 * `backdrop-filter` render crisp.
 */
export const Rise = ({ order = 0, className, children }: { order?: number; className?: string; children: ReactNode }) => {
  const reduced = useMotionOff();
  const { o, y } = useSpring({
    from: { o: 0, y: 14 },
    to: { o: 1, y: 0 },
    delay: order * STAGGER,
    immediate: reduced,
    config: { tension: 230, friction: 28 },
  });
  return (
    <animated.div
      className={className}
      style={{ opacity: o, transform: y.to((v) => (Math.abs(v) < 0.05 ? "none" : `translate3d(0, ${v}px, 0)`)) }}
    >
      {children}
    </animated.div>
  );
};

/**
 * Hover lift for list rows and cards: lifts 2 px and lights a glow layer
 * behind the content, on a spring. Pointer only — touch taps don't stick.
 */
export const HoverLift = ({
  className = "",
  glowClassName = "",
  children,
}: {
  className?: string;
  glowClassName?: string;
  children: ReactNode;
}) => {
  const reduced = useMotionOff();
  const [on, setOn] = useState(false);
  const { lift } = useSpring({ lift: on ? 1 : 0, immediate: reduced, config: { tension: 380, friction: 26 } });
  return (
    <animated.div
      className={`relative isolate ${className}`}
      onPointerEnter={(e) => e.pointerType === "mouse" && setOn(true)}
      onPointerLeave={() => setOn(false)}
      style={{ transform: lift.to((v) => (v < 0.01 ? "none" : `translate3d(0, ${-2 * v}px, 0)`)) }}
    >
      <animated.span aria-hidden style={{ opacity: lift }} className={`pointer-events-none absolute inset-0 -z-10 ${glowClassName}`} />
      {children}
    </animated.div>
  );
};
