"use client";

import { animated, easings, SpringValue, to } from "@react-spring/web";
import { createOrb, createOrbTheme, type OrbController, type OrbState } from "orbloom";
import { useEffect, useMemo, useRef, useState } from "react";

import { subscribeToTicker } from "@/lib/animation/ticker";

// 📖 GetLayers Orb Studio, preset `nebula-violet-01` ("Violet Nebula"), built
// from the tool's prompt with the `orbloom` package pinned at 0.1.0: the
// theme is resolved once at module scope, the controller is created once per
// canvas and destroyed on unmount, state changes go through `setState`, a
// WebGL failure adds `orb-no-webgl` and reveals the fallback, reduced motion
// is left to the package (`reducedMotion: "user"`).
//
// One deviation, for the house rule "no CSS keyframes": the package
// stylesheet is NOT imported — its float and entrance are @keyframes. The
// five-element structure is styled here, and the per-variant ambient float
// (`theme.ambientMotion`, mapped exactly as the prompt says, travel negated)
// and the 600 ms entrance run on springs instead.

/** Tinted through the tool's config: accents → the `ai-studio-style` violet ramp. */
export const ORB_THEME = createOrbTheme({
  preset: "nebula-violet-01",
  id: "orb-studio-nebula-violet-01",
  seed: 1,
  colors: {
    base: "#1c0a2b", // deep ground
    interior: "#08040d", // behind the stars — lift off pure black on light surfaces
    accents: ["#9a73f0", "#ddd6fe", "#6d28d9"], // dust, stars, aurora/highlights
  },
  appearance: { intensity: 0.85, detail: 0.7, glow: 0.8, glass: 0.28 },
  motion: { speed: 0.7, drift: 0.75 },
  audioResponse: { brightness: 1.2, motion: 0.55, pulse: 0.85 },
});

/** The package's `.orb-chrome` glass rim (orb.css), as an inline style. */
const CHROME = {
  boxShadow:
    "inset 0 1px 1px rgba(255,255,255,0.7), inset 0 -1px 1px rgba(255,255,255,0.45), inset 0 0 0 1px rgba(255,255,255,0.22), inset 0 0 15.8px rgba(255,255,255,0.18)",
};

/** Synthetic voice level per state — speech is a syllable envelope. */
const level = (state: OrbState, t: number) => {
  switch (state) {
    case "speaking":
      return Math.min(1, 0.22 + 0.62 * Math.abs(Math.sin(t * 9.3)) * (0.55 + 0.45 * Math.sin(t * 2.7)) ** 2);
    case "listening":
      return 0.12 + 0.1 * Math.abs(Math.sin(t * 6.1));
    case "thinking":
      return 0.06;
    default:
      return 0;
  }
};

export interface AgentOrbProps {
  state: OrbState;
  /** Run the orb (its chapter is open and on screen); paused otherwise. */
  active: boolean;
  still: boolean;
  className?: string;
}

export function AgentOrb({ state, active, still, className = "" }: AgentOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const orb = useRef<OrbController | null>(null);
  const [failed, setFailed] = useState(false);

  // Float + entrance springs (in place of the package's @keyframes).
  const motion = useMemo(
    () => ({
      float: new SpringValue(0),
      enter: new SpringValue(still ? 1 : 0, { config: { duration: 600, easing: easings.easeOutQuint } }),
    }),
    [still],
  );
  const m = ORB_THEME.ambientMotion;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      orb.current = createOrb(canvas, {
        theme: ORB_THEME,
        quality: "high",
        state: "idle",
        reducedMotion: "user",
        onError: () => setFailed(true),
      });
    } catch {
      setFailed(true);
    }
    return () => {
      const ctl = orb.current;
      ctl?.destroy();
      // orbloom's destroy() frees its program but not the context on its
      // internal canvas (`engine.gl`, untyped) — lose it now rather than at GC,
      // so remounts on chapter changes never pile up WebGL contexts.
      const gl: unknown = ctl ? Reflect.get(ctl.engine, "gl") : null;
      if (gl instanceof WebGLRenderingContext) gl.getExtension("WEBGL_lose_context")?.loseContext();
      orb.current = null;
    };
  }, []);

  useEffect(() => {
    orb.current?.setState(state);
  }, [state]);

  useEffect(() => {
    if (active) orb.current?.resume();
    else orb.current?.pause();
  }, [active]);

  // Voice level on the shared ticker while it runs.
  useEffect(() => {
    const ctl = orb.current;
    if (!ctl || !active || still) return;
    return subscribeToTicker((now) => ctl.setAudioLevel(level(state, now / 1000)), () => 0);
  }, [state, active, still]);

  useEffect(() => {
    if (still) return;
    void motion.enter.start({ to: 1 });
    if (!m.enabled) return;
    // Ping-pong 0 → 1 → 0 over one period, ease-in-out each way.
    void motion.float.start({
      from: 0,
      to: 1,
      delay: m.delaySeconds * 1000,
      loop: { reverse: true },
      config: { duration: (m.durationSeconds * 1000) / 2, easing: easings.easeInOutSine },
    });
    return () => {
      motion.float.stop();
      motion.enter.stop();
    };
  }, [motion, still, m]);

  return (
    <animated.div
      className={`orb-motion relative aspect-square ${failed ? "orb-no-webgl" : ""} ${className}`}
      data-ambient-motion={String(m.enabled)}
      style={{
        opacity: motion.enter,
        transform: to([motion.float, motion.enter], (f, e) => {
          const s = (0.92 + 0.08 * e) * (1 + (m.scale - 1) * f);
          const y = -m.verticalTravel * f; // the float goes up
          return f === 0 && e >= 1 ? "none" : `translateY(${y}px) scale(${s})`;
        }),
      }}
    >
      <div className="orb-shell relative size-full">
        <div className="orb-clip absolute inset-0 overflow-hidden rounded-full [clip-path:circle(50%_at_50%_50%)]">
          <canvas
            ref={canvasRef}
            aria-label="Voice activity"
            className={`orb-canvas relative z-[1] block size-full [clip-path:circle(50%_at_50%_50%)] ${failed ? "hidden" : ""}`}
          />
          <div
            aria-hidden="true"
            className={`orb-fallback absolute inset-0 z-0 rounded-full bg-[radial-gradient(circle_at_40%_35%,var(--accent-light),var(--accent)_35%,var(--ink)_72%)] ${failed ? "opacity-100" : "opacity-0"}`}
          />
        </div>
        <div
          aria-hidden="true"
          className="orb-chrome pointer-events-none absolute inset-0 z-[2] rounded-full opacity-35"
          style={CHROME}
        />
      </div>
    </animated.div>
  );
}
