"use client";

import { animated, easings, useSpring } from "@react-spring/web";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

import { useMotionOff } from "@/hooks/animation/use-motion-off";

import { DEMILUNE_FRAG, DEMILUNE_VERT } from "./demilune-shader";
import { FrameCap } from "./frame-cap";
import { Prewarm } from "./prewarm";

// 📖 GetLayers gradient "Demilune" (getlayers.ai/?layer=demilune), default
// violet roll, materialized with the committed `ai-studio-style` and ported
// to R3F.
//
// Contract: motion is preserved — the cursor carries the light through the
// source's two-pole follower (lead 0.085, body 0.035 per 60 Hz frame,
// frame-rate normalised), `flow` 0.9 and the whole weather/source/light field
// are the default roll's values. Skin is ours: the palette, `glow` and the
// DPR ceiling. Ported differences: one plane in an R3F canvas instead of a
// raw WebGL2 triangle, the pointer is mapped to this canvas's own box (the
// source assumed a full-window canvas), and the source's 1.1 s cover fade is
// a react-spring opacity on the wrapper.

/** CONFIG — the full tint surface. Colours are `#rrggbb`, fed as raw sRGB. */
const CONFIG = {
  // palette — `ai-studio-style` tint: bg #000 and the #9a73f0 accent family.
  // Deviation from the mechanical tint map (colorB → accent, colorC → #14110e,
  // colorD → paper): that ramp dips to black mid-field and peaks at paper
  // white, which put the hotspot at ~1:1 against the hero's paper headline.
  // The ramp stays monotonic in the accent's hue and peaks at a dimmed accent,
  // so the brightest pixel stays ≥ 4.5:1 under paper text (CPU-sampled).
  bgColor: "#000000",
  colorA: "#040209",
  colorB: "#150c2d",
  colorC: "#2d1b60",
  colorD: "#664bb8",

  // weather
  scale: 0.2,
  speed: 0.33,
  flow: 0.9,
  warp: 2.2,
  warpScale: 1.97,
  roughness: 0.44,
  lacunarity: 1.61,

  // source
  haloRadius: 1.11,
  coreRadius: 0.54,
  haloPower: 1.33,
  crescent: 0.76,
  crescentGap: 0.41,
  scatter: 0.71,

  // light
  tilt: 0.22,
  spread: 0.97,
  lightCurve: 1.49,
  amount: 0.38,

  // tone — `glow` 0.42 → 0.28 so the cursor core can't out-shine the copy.
  contrast: 0.94,
  midpoint: 0.59,
  glow: 0.28,
  sink: 0.12,

  // finish
  grain: 0,
  grainAnim: 0,
  dither: 1.46,
  vignette: 0.19,

  // pointer — `cursor` 1 follows the hand, 0 leaves the light at rest.
  cursor: 1,
  pointerRadius: 1.67,
  pointerFollow: 1.12,
  pointerBloom: 0.3,
  pointerSmear: 1.3,
  parallax: 0.019,

  // perf — the source caps at 1 (soft field, dithered); the canvas allows 2.
  maxDpr: 2,
} as const;

/** CONFIG keys that drive the JS side only (no `u*` uniform). */
const JS_ONLY = new Set<string>(["cursor", "maxDpr"]);

type UniformValue = number | THREE.Vector2 | THREE.Vector3;

const hexToVec3 = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

/** CONFIG → uniforms, mapped mechanically as the source does (haloRadius → uHaloRadius). */
function buildUniforms() {
  const resolution = new THREE.Vector2(1, 1);
  const mouse = new THREE.Vector2();
  const mouseVel = new THREE.Vector2();
  const time: THREE.IUniform<number> = { value: 0 };
  const uniforms: Record<string, THREE.IUniform<UniformValue>> = {
    iResolution: { value: resolution },
    iTime: time,
    iMouse: { value: mouse },
    iMouseVel: { value: mouseVel },
  };
  for (const [key, value] of Object.entries(CONFIG)) {
    if (JS_ONLY.has(key)) continue;
    uniforms[`u${key[0].toUpperCase()}${key.slice(1)}`] = {
      value: typeof value === "string" ? hexToVec3(value) : value,
    };
  }
  return { uniforms, resolution, mouse, mouseVel, time };
}

function DemiluneField({ still }: { still: boolean }) {
  const gl = useThree((s) => s.gl);
  const field = useMemo(() => buildUniforms(), []);
  // An instance passed by reference: a `uniforms` object given to a JSX
  // <shaderMaterial> is copied by R3F, so per-frame writes (time, mouse) never
  // reached the GPU and the field stood still (see animation-system gotchas).
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: field.uniforms,
        vertexShader: DEMILUNE_VERT,
        fragmentShader: DEMILUNE_FRAG,
        depthTest: false,
        depthWrite: false,
      }),
    [field],
  );
  useEffect(() => () => material.dispose(), [material]);
  // tx/ty: where the hand is; ax/ay: the lead pole; x/y: the body the light rides.
  const light = useRef({ x: 0, y: 0, ax: 0, ay: 0, tx: 0, ty: 0, clock: 0 });
  const pointer = useRef({ x: 0, y: 0, dirty: false });

  useEffect(() => {
    if (still || !CONFIG.cursor) return;
    const aim = (e: PointerEvent) => {
      const p = pointer.current;
      p.x = e.clientX;
      p.y = e.clientY;
      p.dirty = true;
    };
    window.addEventListener("pointermove", aim, { passive: true });
    window.addEventListener("pointerdown", aim, { passive: true });
    return () => {
      window.removeEventListener("pointermove", aim);
      window.removeEventListener("pointerdown", aim);
    };
  }, [still]);

  useFrame((_, delta) => {
    const m = light.current;
    const p = pointer.current;
    gl.getDrawingBufferSize(field.resolution);

    // The source maps the pointer against a full-window canvas; this one sits
    // in a hero, so aim against its own box (aspect-corrected, centre = 0).
    if (p.dirty) {
      p.dirty = false;
      const r = gl.domElement.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        m.tx = ((p.x - r.left) / r.width - 0.5) * (r.width / r.height);
        m.ty = 0.5 - (p.y - r.top) / r.height;
      }
    }

    if (!still) {
      // Frame-rate-normalised two-pole follower, exactly as the source.
      const ms = Math.min(50, Math.max(4.167, delta * 1000));
      const s = ms > 36.7 ? 2.2 : ms * 0.06;
      m.clock += ms * 0.001;
      const kLead = 0.085 * s;
      const kBody = 0.035 * s;
      m.ax += (m.tx - m.ax) * kLead;
      m.ay += (m.ty - m.ay) * kLead;
      m.x += (m.ax - m.x) * kBody;
      m.y += (m.ay - m.y) * kBody;
    }

    field.time.value = m.clock;
    field.mouse.set(m.x, m.y);
    field.mouseVel.set(m.ax - m.x, m.ay - m.y);
  });

  return (
    <mesh frustumCulled={false} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

export interface DemiluneGradientProps {
  className?: string;
  /** Pause the render loop when off-screen. */
  active?: boolean;
}

/**
 * A soft violet source behind weather; the cursor carries the light and the
 * room brightens a beat after the hand stops. Dark enough to sit behind paper
 * type. Decorative — hidden from assistive tech.
 */
export function DemiluneGradient({ className, active = true }: DemiluneGradientProps) {
  // Reduced motion: time is frozen and the light rests at centre — the field
  // still renders, on demand only (resize / re-activation), not every frame.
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
        <DemiluneField still={still} />
        <FrameCap />
        <Prewarm />
      </Canvas>
    </animated.div>
  );
}
