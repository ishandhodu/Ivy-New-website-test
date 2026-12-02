"use client";

import { animated, easings, useSpring } from "@react-spring/web";
import { createOrb, createOrbTheme, type OrbController } from "orbloom";
import { useEffect, useRef, useState } from "react";

import { useMotionOff } from "@/hooks/animation/use-motion-off";

/**
 * The desk's ivy palette on the GetLayers Orb Studio nebula (orbloom, the
 * package `/services` uses): base and dust tinted to the logo's green over
 * ocean. Resolved once at module scope.
 */
const IVY_ORB = createOrbTheme({
  preset: "nebula-cyan-01",
  id: "ivy-desk-pulse",
  seed: 7,
  colors: { base: "#04150f", interior: "#020807", accents: ["#5fd6a4", "#d4fbe4", "#1c6fa6"] },
  appearance: { intensity: 0.8, detail: 0.65, glow: 0.85, glass: 0.3 },
  motion: { speed: 0.55, drift: 0.6 },
});

const RIM = {
  boxShadow:
    "inset 0 1px 1px rgba(255,255,255,0.6), inset 0 -1px 1px rgba(255,255,255,0.3), inset 0 0 0 1px rgba(255,255,255,0.18), inset 0 0 14px rgba(255,255,255,0.14)",
};

/**
 * Today's "pulse" (ADR-0050): a small living orb beside the greeting. It
 * glows a little brighter when there are unread leads. Desktop only (the
 * caller hides it on phones); a WebGL failure or reduced motion shows a
 * still CSS sphere in the same colours. The only WebGL context on Today.
 */
export const DeskPulseOrb = ({ excited }: { excited: boolean }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  const still = useMotionOff();
  const enter = useSpring({ from: { s: 0.6, o: 0 }, to: { s: 1, o: 1 }, immediate: still, config: { duration: 700, easing: easings.easeOutQuint } });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || still) return;
    let orb: OrbController | null = null;
    try {
      orb = createOrb(canvas, { theme: IVY_ORB, quality: "high", state: excited ? "listening" : "idle", reducedMotion: "user", onError: () => setFailed(true) });
    } catch {
      setFailed(true);
    }
    const onVisibility = () => (document.visibilityState === "visible" ? orb?.resume() : orb?.pause());
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      const gl: unknown = orb ? Reflect.get(orb.engine, "gl") : null;
      orb?.destroy();
      if (gl instanceof WebGLRenderingContext) gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [still, excited]);

  return (
    <animated.div
      aria-hidden
      style={{ opacity: enter.o, transform: enter.s.to((s) => (s >= 1 ? "none" : `scale(${s})`)) }}
      className="relative size-[4.25rem] shrink-0 rounded-full shadow-desk-glow"
    >
      <div className="absolute inset-0 overflow-hidden rounded-full [clip-path:circle(50%_at_50%_50%)]">
        <div className="absolute inset-0 rounded-full bg-[image:var(--desk-ring)] opacity-70" />
        {still || failed ? null : <canvas ref={canvasRef} className="relative z-[1] block size-full" />}
      </div>
      <div className="pointer-events-none absolute inset-0 z-[2] rounded-full opacity-40" style={RIM} />
    </animated.div>
  );
};
