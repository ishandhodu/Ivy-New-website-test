"use client";

import { animated, easings, useSpring } from "@react-spring/web";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

import { useMotionOff } from "@/hooks/animation/use-motion-off";

import { CYNOSURE_FRAG, CYNOSURE_VERT } from "./cynosure-shader";
import { FrameCap } from "./frame-cap";
import { Prewarm } from "./prewarm";

// 📖 GetLayers gradient "Cynosure" (getlayers.ai/?layer=cynosure), roll 001
// (long streaks, small core), materialized with the committed
// `ai-studio-style` and ported to R3F — the phone welcome screen's background
// (ADR-0042).
//
// Contract: motion is preserved — the two-pole follower (lead 0.105, body
// 0.043 per 60 Hz frame, frame-rate normalised), `pointerFollow` and the whole
// field / burst / tone are roll 001's values. Skin is ours: the palette.
// Ported differences: one plane in an R3F canvas instead of a raw WebGL2
// triangle; the burst is aimed at a point the page passes in (`aim`) instead
// of resting at the centre — a touch still re-aims it, and it swings back on
// release; and the source's 1.1 s cover fade is a react-spring opacity on the
// wrapper.

/** CONFIG — the full tint surface. Colours are `#rrggbb`, fed as raw sRGB. */
const CONFIG = {
  // palette — the owner's pick (ADR-0042): the logo's green and blue instead
  // of the mechanical violet tint map (A accent, C paper, D #14110e). The
  // `--card-ivy` stops on the page black — navy base, ocean-blue lows, mint
  // core — with the brights in the neon tube green (`--neon`). Roles as the
  // shader reads them: A base, C low, B bright, D core. Tone kept at roll
  // 001's: a brighter midpoint / glow put the logo's core behind the heading
  // at ~2.3:1 (bg-only screenshots, 2026-10-28); at these values the heading
  // stays ≥ 4.3:1 and the body ≥ 11:1.
  bgColor: "#000000",
  colorA: "#0a2550",
  colorB: "#7dff9c",
  colorC: "#1c6fa6",
  colorD: "#d4fbe4",

  // field
  scale: 0.2,
  speed: 0.33,
  flow: 0.2,
  warp: 0.5,
  warpScale: 0.5,
  roughness: 0.44,
  lacunarity: 2.05,
  gate: 0.58,
  gateSoft: 0.25,

  // burst
  zoom: 0.95,
  taper: 0.2,
  core: 0.5,
  coreRadius: 0.3,

  // tone
  contrast: 2.6,
  midpoint: 0.62,
  glow: 0.6,

  // finish
  grain: 0.015,
  grainAnim: 0,
  dither: 1.1,
  vignette: 0.3,

  // pointer — `cursor` 1 lets a touch re-aim the burst, 0 holds it on the aim.
  cursor: 1,
  pointerRadius: 0.7,
  pointerFollow: 0.85,
  pointerLift: 0.2,
  parallax: 0.0023,

  // perf — the source's own ceiling: a soft, dithered field.
  maxDpr: 1,
} as const;

/** CONFIG keys that drive the JS side only (no `u*` uniform). */
const JS_ONLY = new Set<string>(["cursor", "maxDpr"]);

/** CONFIG key → uniform, as the source's `applyConfig` names them (bgColor → uBg, scale → uScale). */
const uniformName = (key: string) => (key === "bgColor" ? "uBg" : `u${key[0].toUpperCase()}${key.slice(1)}`);

type UniformValue = number | THREE.Vector2 | THREE.Vector3;

const hexToVec3 = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

function buildUniforms() {
  const resolution = new THREE.Vector2(1, 1);
  const mouse = new THREE.Vector2();
  const time: THREE.IUniform<number> = { value: 0 };
  const uniforms: Record<string, THREE.IUniform<UniformValue>> = {
    iResolution: { value: resolution },
    iTime: time,
    iMouse: { value: mouse },
  };
  for (const [key, value] of Object.entries(CONFIG)) {
    if (JS_ONLY.has(key)) continue;
    uniforms[uniformName(key)] = { value: typeof value === "string" ? hexToVec3(value) : value };
  }
  return { uniforms, resolution, mouse, time };
}

/** A point in viewport px. */
export interface AimPoint {
  x: number;
  y: number;
}

function CynosureField({ still, aim }: { still: boolean; aim: AimPoint | null }) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const field = useMemo(() => buildUniforms(), []);
  // An instance passed by reference: a `uniforms` object given to a JSX
  // <shaderMaterial> is copied by R3F, so per-frame writes (time, mouse) never
  // reached the GPU and the field stood still (see animation-system gotchas).
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: field.uniforms,
        vertexShader: CYNOSURE_VERT,
        fragmentShader: CYNOSURE_FRAG,
        depthTest: false,
        depthWrite: false,
      }),
    [field],
  );
  useEffect(() => () => material.dispose(), [material]);
  // tx/ty: where the burst is headed; ax/ay: the lead pole; x/y: the body the rays ride.
  // It starts at the centre, so the first swing to the aim is the entrance.
  const burst = useRef({ x: 0, y: 0, ax: 0, ay: 0, tx: 0, ty: 0, clock: 0 });
  // The page's aim, and a pointer that overrides it while it's held (touch) or moving (mouse).
  const target = useRef<{ aim: AimPoint | null; held: AimPoint | null; dirty: boolean }>({
    aim,
    held: null,
    dirty: true,
  });

  useEffect(() => {
    target.current.aim = aim;
    target.current.dirty = true;
    invalidate();
  }, [aim, invalidate]);

  useEffect(() => {
    if (still || !CONFIG.cursor) return;
    const t = target.current;
    const hold = (e: PointerEvent) => {
      t.held = { x: e.clientX, y: e.clientY };
      t.dirty = true;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || t.held) hold(e);
    };
    const release = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      t.held = null;
      t.dirty = true;
    };
    window.addEventListener("pointerdown", hold, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", release, { passive: true });
    window.addEventListener("pointercancel", release, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", hold);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [still]);

  useFrame((_, delta) => {
    const m = burst.current;
    const t = target.current;
    gl.getDrawingBufferSize(field.resolution);

    // Aim against this canvas's own box (aspect-corrected, centre = 0), with
    // `pointerFollow` divided out so the burst's centre lands ON the point.
    if (t.dirty) {
      t.dirty = false;
      const point = t.held ?? t.aim;
      const r = gl.domElement.getBoundingClientRect();
      if (point && r.width > 0 && r.height > 0) {
        m.tx = (((point.x - r.left) / r.width - 0.5) * (r.width / r.height)) / CONFIG.pointerFollow;
        m.ty = (0.5 - (point.y - r.top) / r.height) / CONFIG.pointerFollow;
      } else {
        m.tx = 0;
        m.ty = 0;
      }
    }

    if (still) {
      // Reduced motion: no swing and no clock — the rays simply point at the aim.
      m.x = m.ax = m.tx;
      m.y = m.ay = m.ty;
    } else {
      // Frame-rate-normalised two-pole follower, exactly as the source.
      const ms = Math.min(50, Math.max(4.167, delta * 1000));
      const s = ms > 36.7 ? 2.2 : ms * 0.06;
      m.clock += ms * 0.001;
      const kLead = 0.105 * s;
      const kBody = 0.043 * s;
      m.ax += (m.tx - m.ax) * kLead;
      m.ay += (m.ty - m.ay) * kLead;
      m.x += (m.ax - m.x) * kBody;
      m.y += (m.ay - m.y) * kBody;
    }

    field.time.value = m.clock;
    field.mouse.set(m.x, m.y);
  });

  return (
    <mesh frustumCulled={false} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

export interface CynosureGradientProps {
  className?: string;
  /** Pause the render loop when off-screen. */
  active?: boolean;
  /** Where every streak points, in viewport px; the centre while null. */
  aim?: AimPoint | null;
}

/**
 * A radial zoom smear in the logo's green and blue: every streak points at
 * `aim` (the welcome screen passes the header logo), and the rays keep
 * swinging for a beat after it moves. Decorative — hidden from assistive tech.
 */
export function CynosureGradient({ className, active = true, aim = null }: CynosureGradientProps) {
  // Reduced motion: time is frozen and the burst sits on the aim — the field
  // still renders, on demand only (aim / resize / re-activation).
  const still = useMotionOff();
  const [created, setCreated] = useState(false);
  // The source lifts a page-coloured cover over 1.1 s once it has drawn.
  const cover = useSpring({
    opacity: created ? 1 : 0,
    config: { duration: 1100, easing: easings.easeInOutSine },
    immediate: still,
  });

  const frameloop = !active ? "never" : still ? "demand" : "always";

  return (
    <animated.div className={className} style={cover} aria-hidden="true">
      <Canvas
        style={{ width: "100%", height: "100%", pointerEvents: "none" }}
        gl={{ antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" }}
        dpr={[1, CONFIG.maxDpr]}
        frameloop={frameloop}
        resize={{ offsetSize: true, scroll: false }}
        onCreated={() => setCreated(true)}
      >
        <color attach="background" args={[CONFIG.bgColor]} />
        <CynosureField still={still} aim={aim} />
        <FrameCap />
        <Prewarm />
      </Canvas>
    </animated.div>
  );
}
