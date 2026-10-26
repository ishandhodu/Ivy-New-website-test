"use client";

import { easings, SpringValue } from "@react-spring/web";
import { useEffect, useMemo, useRef } from "react";

import { subscribeToTicker } from "@/lib/animation/ticker";

import { ParticleStudio } from "./particle-forms/engine";
import type { ParticleFieldSettings } from "./particle-forms/types";

// 📖 GetLayers Particle Forms tool, preset `portal` — the tool's engine,
// generators and worker ported verbatim (`./particle-forms/`), hosted as its
// prompt says: DPR cap 2, ResizeObserver sizing, the first form gathered in
// from a wide sphere, dt clamped to 50 ms, paused off-screen, speed capped at
// 0.12 under reduced motion. Ours: the loop rides the shared ticker; the
// colours are the `ai-studio-style` violet ramp; the count is trimmed for a
// panel that shares the page (the engine's opacity law keeps the luminance);
// a new seed morphs, a re-quote implodes + re-forms, and a bloom flash marks
// the quote landing.

const DPR_CAP = 2;
const FORM = { kind: "portal", seed: 0 } as const;
const SETTINGS: ParticleFieldSettings = {
  count: 160000,
  size: 1.95,
  speed: 0.45,
  opacity: 0.7,
  bloomStrength: 0.75,
  bloomRadius: 0.08,
  bloomThreshold: 0.21,
  colorA: "#ddd6fe",
  colorB: "#9a73f0",
  autorotate: false,
};
/** Phones and coarse pointers draw half the particles. */
const COARSE_COUNT = 80000;
const STILL_SPEED = 0.12;
/** Bloom flash when a quote lands: up fast, back slow. */
const FLASH = { peak: 1.7, up: 260, down: 1100 };
/** Under reduced motion the loop runs only until a morph settles (2.6 s). */
const SETTLE_MS = 2800;

export interface QuoteParticlesProps {
  /** Form seed — a change morphs to the new form. */
  seed: number;
  /** Bumped on every re-quote: the form implodes, re-forms and flashes. */
  pulse: number;
  active: boolean;
  still: boolean;
  className?: string;
}

export function QuoteParticles({ seed, pulse, active, still, className = "" }: QuoteParticlesProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const studio = useRef<ParticleStudio | null>(null);
  const settleUntil = useRef(0);
  const flash = useMemo(() => new SpringValue(SETTINGS.bloomStrength), []);

  // One studio per canvas, created once; the first form gathers in.
  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;
    const coarse = window.matchMedia("(hover: none) and (pointer: coarse)").matches || window.innerWidth < 768;
    let s: ParticleStudio;
    try {
      s = new ParticleStudio(canvas, { ...SETTINGS, count: coarse ? COARSE_COUNT : SETTINGS.count });
    } catch {
      return; // no WebGL — the quote UI stands on its own
    }
    studio.current = s;
    if (still) s.setSpeed(Math.min(SETTINGS.speed, STILL_SPEED));
    const resize = () => {
      const w = box.clientWidth,
        h = box.clientHeight;
      if (!w || !h) return;
      s.resize(w, h, Math.min(window.devicePixelRatio || 1, DPR_CAP));
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(box);
    settleUntil.current = performance.now() + SETTLE_MS;
    void s.showForm(FORM.kind, FORM.seed, "gather");
    return () => {
      observer.disconnect();
      s.dispose();
      // `renderer.dispose()` keeps the GL context alive until GC; the stage
      // mounts and unmounts visuals as chapters change, so release it now or
      // Chrome's ~16-context cap evicts the oldest (the hero's scene).
      canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
      studio.current = null;
    };
  }, [still]);

  // New seed → morph; new quote → implode + flash.
  const lastSeed = useRef<number>(FORM.seed);
  useEffect(() => {
    const s = studio.current;
    if (!s || seed === lastSeed.current) return;
    lastSeed.current = seed;
    settleUntil.current = performance.now() + SETTLE_MS;
    void s.showForm(FORM.kind, seed, "morph");
  }, [seed]);

  const lastPulse = useRef(pulse);
  useEffect(() => {
    const s = studio.current;
    if (!s || pulse === lastPulse.current) return;
    lastPulse.current = pulse;
    settleUntil.current = performance.now() + SETTLE_MS;
    void s.showForm(FORM.kind, lastSeed.current, "implode");
    if (still) return;
    const apply = () => s.setBloom(flash.get(), SETTINGS.bloomRadius, SETTINGS.bloomThreshold);
    void flash
      .start({ to: FLASH.peak, config: { duration: FLASH.up, easing: easings.easeOutCubic }, onChange: apply })
      .then((r) => {
        if (r.finished) void flash.start({ to: SETTINGS.bloomStrength, config: { duration: FLASH.down, easing: easings.easeInOutSine }, onChange: apply });
      });
  }, [pulse, still, flash]);

  useEffect(
    () => () => {
      flash.stop();
    },
    [flash],
  );

  // The live loop on the shared ticker (the prompt's rAF host, gated on view).
  useEffect(() => {
    if (!active) return;
    let last = -1;
    return subscribeToTicker(
      (now) => {
        const s = studio.current;
        if (!s) return;
        if (still && now > settleUntil.current) return;
        const dt = last < 0 ? 0 : Math.min(0.05, (now - last) / 1000);
        last = now;
        s.renderFrame(dt);
      },
      () => 0,
    );
  }, [active, still]);

  return (
    <div ref={boxRef} aria-hidden="true" className={`pointer-events-none ${className}`}>
      <canvas ref={canvasRef} className="absolute inset-0 block size-full" />
    </div>
  );
}
