"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MouseEvent } from "react";
import * as THREE from "three";

import { FrameCap } from "./frame-cap";
import { Prewarm } from "./prewarm";

// 📖 GetLayers scene "Blocky Grid" (getlayers.ai/?layer=blocky-grid),
// materialized with the committed `ai-studio-style`, violet roll 008 merged
// first and the style tint over it (as the variant instruction orders).
//
// Contract: skin is ours, motion + composition are preserved — the instanced
// tile field that lies flat until the pointer lifts a smooth patch through
// the base plane, the stacked click ripples, the rim + glass sheen on lifted
// tops and the fog are the source shaders unchanged. Ported differences: R3F
// instead of the raw renderer (WebGL2), the pointer is measured on this
// canvas rather than the window, the camera's idle drift is stepped here
// instead of by OrbitControls (drag-orbit is off in the source), and — so the
// panel is never a dead black field — a ghost cursor wanders the plane while
// no real pointer is on it (the house reveal rules: an invisible auto-cursor
// takes over between interactions), with one ripple from the centre on entry.

/** CONFIG — the full tint surface: defaults ← roll 008 ← `ai-studio-style` tint. */
const CONFIG = {
  bgColor: "#000000",
  underColor: "#f5f1ec",
  edgeColor: "#9a73f0",
  shadeColor: "#14110e",
  gridCols: 48,
  gridRows: 50,
  spacing: 0.37,
  tileScale: 0.89,
  tileHeight: 0.42,
  riseHeight: 1.22,
  diffuse: 0.92,
  fresnel: 0.42,
  edgeWidth: 0.155,
  edgeGlow: 1.83,
  underGlow: 2.14,
  pointerRadius: 3.85,
  pointerLift: 2.29,
  pulseSpeed: 9.7,
  pulseWidth: 2.5,
  fogNear: 8,
  fogFar: 28,
  autoRotate: 0.04,
  camDist: 9.5,
} as const;

/** Ghost cursor: Lissajous across the field (world units, rad/s); `park` is
 *  where it rests under reduced motion, so the still frame shows raised tiles. */
const GHOST = { rx: 3.2, rz: 2.4, wx: 0.37, wz: 0.23, idleAfter: 2.5, park: [0.9, 0.6] as const };
/** Pointer handoff damping (1/s) — the ghost glides in, the real pointer snaps. */
const DAMP = { ghost: 2.5, pointer: 18 };

const hexToVec3 = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

const VERT = /* glsl */ `
  precision highp float;
  attribute vec3 aGrid;
  attribute float aRand;
  uniform float iTime, uTileW, uHeight, uRiseHeight;
  uniform float uPtrRadius, uPtrLift, uPulseSpeed, uPulseWidth;
  uniform vec2 uPointer;
  uniform vec2 uPulseCenter[8];
  uniform float uPulseTime[8];
  varying vec3 vNormal, vWorld, vLocal;
  varying float vLift;

  void main(){
    vLocal = position;                                   // unit box in [-0.5,0.5]
    // the field lies FLAT and seamless white at rest — tiles only rise where the CURSOR is.
    // a compact smooth falloff (exactly 0 past uPtrRadius) keeps the rest of the field flat
    float pd = distance(aGrid.xz, uPointer);
    float f = clamp(1.0 - pd / uPtrRadius, 0.0, 1.0);
    float lift = uPtrLift * f * f * (3.0 - 2.0 * f);
    // overlapping click ripples — fast clicks stack in the ring buffer and each ring
    // runs its full life independently, so a new click never cuts off the previous one
    for (int i = 0; i < 8; i++) {
      float age = iTime - uPulseTime[i];
      if (age < 0.0 || age > 3.5) continue;
      float front = age * uPulseSpeed;
      float r = distance(aGrid.xz, uPulseCenter[i]);
      lift += exp(-pow((r - front) / uPulseWidth, 2.0)) * smoothstep(3.5, 0.0, age);
    }
    lift = clamp(lift, 0.0, 1.0);
    vLift = lift;
    vec3 sp = vec3(position.x * uTileW, position.y * uHeight, position.z * uTileW);
    vec3 wp = aGrid + sp;
    // at rest each tile sits JUST BELOW the white base plane (hidden → the field is one
    // even white); the wave lifts it up through the plane so its top + blue sides emerge
    wp.y += lift * uRiseHeight - (uHeight * 0.5 + 0.04);
    vNormal = position.y >  0.49 ? vec3(0.0, 1.0, 0.0)
            : position.y < -0.49 ? vec3(0.0,-1.0, 0.0)
            : normalize(vec3(position.x, 0.0, position.z));
    vWorld = wp;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(wp, 1.0);
  }`;

const FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uBg, uUnder, uEdge, uShade, uFogColor, uCam, uLightDir;
  uniform float uDiffuse, uFresnel, uEdgeWidth, uEdgeGlow, uUnderGlow, uFogNear, uFogFar;
  varying vec3 vNormal, vWorld, vLocal;
  varying float vLift;
  void main(){
    vec3 N = normalize(vNormal);
    vec3 V = normalize(uCam - vWorld);
    vec3 col;
    if (N.y > 0.5) {
      // TOP face — flat white at rest; a bright rim + glassy sheen only once lifted,
      // so the resting plane stays a perfectly even white with no visible squares
      col = uBg;
      vec3 a = 0.5 - abs(vLocal);
      float mx = max(a.x, max(a.y, a.z));
      float mn = min(a.x, min(a.y, a.z));
      float mid = a.x + a.y + a.z - mx - mn;
      float edge = 1.0 - smoothstep(0.0, uEdgeWidth, mid);
      float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
      col += (edge * uEdge * uEdgeGlow + fres * uFresnel * uUnder) * vLift;
    } else {
      // SIDE (and underside) — the SKY-BLUE that shows from beneath as tiles rise.
      // The whole side (colour AND shading) fades in from flat white with lift, so an
      // un-lifted tile's sides are pure white and the resting plane reads perfectly even.
      float dif = max(dot(N, uLightDir), 0.0);
      vec3 base = mix(uBg, uUnder, clamp(vLift * uUnderGlow, 0.0, 1.0));
      vec3 lit = base * (uShade + dif * uDiffuse);
      col = mix(uBg, lit, clamp(vLift, 0.0, 1.0));
    }
    float fog = smoothstep(uFogNear, uFogFar, distance(uCam, vWorld));
    col = mix(col, uFogColor, fog);
    gl_FragColor = vec4(col, 1.0);
  }`;

function buildField() {
  const cols = CONFIG.gridCols,
    rows = CONFIG.gridRows,
    sp = CONFIG.spacing;
  const box = new THREE.BoxGeometry(1, 1, 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = box.index;
  geo.setAttribute("position", box.attributes.position);
  geo.setAttribute("normal", box.attributes.normal);
  const count = cols * rows;
  const grid = new Float32Array(count * 3);
  const rand = new Float32Array(count);
  const ox = (cols - 1) * 0.5,
    oz = (rows - 1) * 0.5;
  let i = 0;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      grid[i * 3] = (c - ox) * sp;
      grid[i * 3 + 1] = 0;
      grid[i * 3 + 2] = (r - oz) * sp;
      const jit = (Math.sin(c * 12.9898 + r * 78.233) * 43758.5453) % 1;
      rand[i] = jit < 0 ? jit + 1 : jit;
      i++;
    }
  }
  geo.setAttribute("aGrid", new THREE.InstancedBufferAttribute(grid, 3));
  geo.setAttribute("aRand", new THREE.InstancedBufferAttribute(rand, 1));
  geo.instanceCount = count;
  return { geo, ext: Math.max(cols, rows) * sp * 1.4 };
}

/** Pointer state shared between the DOM handlers and the frame loop. */
export interface GridPointer {
  ndc: THREE.Vector2;
  active: boolean;
  /** `performance.now()` of the last real move. */
  last: number;
  /** Click NDCs waiting to become ripples. */
  clicks: THREE.Vector2[];
}

const TARGET = new THREE.Vector3(0, 0.3, 0);

function Field({ pointer, still }: { pointer: React.RefObject<GridPointer>; still: boolean }) {
  const { camera } = useThree();
  const uniforms = useMemo(
    () => ({
      iTime: { value: 0 },
      uCam: { value: new THREE.Vector3() },
      uPointer: { value: new THREE.Vector2(999, 999) },
      uBg: { value: hexToVec3(CONFIG.bgColor) },
      uUnder: { value: hexToVec3(CONFIG.underColor) },
      uEdge: { value: hexToVec3(CONFIG.edgeColor) },
      uShade: { value: hexToVec3(CONFIG.shadeColor) },
      uFogColor: { value: hexToVec3(CONFIG.bgColor) },
      uTileW: { value: CONFIG.spacing * CONFIG.tileScale },
      uHeight: { value: CONFIG.tileHeight },
      uRiseHeight: { value: CONFIG.riseHeight },
      uDiffuse: { value: CONFIG.diffuse },
      uFresnel: { value: CONFIG.fresnel },
      uEdgeWidth: { value: CONFIG.edgeWidth },
      uEdgeGlow: { value: CONFIG.edgeGlow },
      uUnderGlow: { value: CONFIG.underGlow },
      uPtrRadius: { value: CONFIG.pointerRadius },
      uPtrLift: { value: CONFIG.pointerLift },
      uPulseTime: { value: new Array<number>(8).fill(-999) },
      uPulseCenter: { value: Array.from({ length: 8 }, () => new THREE.Vector2(0, 0)) },
      uPulseSpeed: { value: CONFIG.pulseSpeed },
      uPulseWidth: { value: CONFIG.pulseWidth },
      uFogNear: { value: CONFIG.fogNear },
      uFogFar: { value: CONFIG.fogFar },
      uLightDir: { value: new THREE.Vector3(0.5, 0.62, 0.4).normalize() },
    }),
    [],
  );
  // Instances passed by reference: R3F copies a JSX `uniforms` object, so
  // per-frame writes to it would never reach the GPU.
  const material = useMemo(() => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, side: THREE.FrontSide }), [uniforms]);
  const field = useMemo(() => buildField(), []);
  const base = useMemo(
    () => ({ geo: new THREE.PlaneGeometry(1, 1), mat: new THREE.MeshBasicMaterial({ color: new THREE.Color(CONFIG.bgColor) }) }),
    [],
  );
  useEffect(
    () => () => {
      material.dispose();
      field.geo.dispose();
      base.geo.dispose();
      base.mat.dispose();
    },
    [material, field, base],
  );

  // Camera as the source places it: (4.5, 11.5, 9) re-placed at camDist from the target.
  useEffect(() => {
    const dir = new THREE.Vector3(4.5, 11.5, 9).sub(TARGET).normalize();
    camera.position.copy(TARGET).addScaledVector(dir, CONFIG.camDist);
    camera.lookAt(TARGET);
  }, [camera]);

  const tmp = useMemo(
    () => ({ ray: new THREE.Raycaster(), plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit: new THREE.Vector3(), want: new THREE.Vector2(), slot: 0, entered: false }),
    [],
  );

  const pulse = (x: number, z: number, at: number) => {
    uniforms.uPulseCenter.value[tmp.slot].set(x, z);
    uniforms.uPulseTime.value[tmp.slot] = at;
    tmp.slot = (tmp.slot + 1) % 8;
  };

  const project = (ndc: THREE.Vector2) => {
    tmp.ray.setFromCamera(ndc, camera);
    return tmp.ray.ray.intersectPlane(tmp.plane, tmp.hit);
  };

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const now = performance.now();
    const t = now / 1000;
    uniforms.iTime.value = t;
    const p = pointer.current;

    // Entrance: one ripple out from the centre.
    if (!tmp.entered) {
      tmp.entered = true;
      if (!still) pulse(0, 0, t + 0.25);
    }

    // Idle drift — OrbitControls autoRotate (2π/60 × speed rad/s), about the target.
    if (!still && CONFIG.autoRotate > 0.001) {
      const a = dt * ((2 * Math.PI) / 60) * CONFIG.autoRotate * 10;
      camera.position.sub(TARGET).applyAxisAngle(THREE.Object3D.DEFAULT_UP, a).add(TARGET);
      camera.lookAt(TARGET);
    }
    uniforms.uCam.value.copy(camera.position);

    for (const click of p.clicks) {
      if (project(click)) pulse(tmp.hit.x, tmp.hit.z, t);
    }
    p.clicks.length = 0;

    const real = p.active && (still || now - p.last < GHOST.idleAfter * 1000);
    const u = uniforms.uPointer.value;
    // Reduced motion draws on demand and never eases: the patch jumps to the
    // pointer, and back to its parked spot when the pointer leaves.
    if (real && project(p.ndc)) {
      tmp.want.set(tmp.hit.x, tmp.hit.z);
      if (still || u.x > 900) u.copy(tmp.want);
      else u.lerp(tmp.want, 1 - Math.exp(-DAMP.pointer * dt));
    } else if (still) {
      u.set(GHOST.park[0], GHOST.park[1]);
    } else {
      tmp.want.set(Math.sin(t * GHOST.wx) * GHOST.rx, Math.cos(t * GHOST.wz) * GHOST.rz);
      if (u.x > 900) u.copy(tmp.want);
      else u.lerp(tmp.want, 1 - Math.exp(-DAMP.ghost * dt));
    }
  });

  return (
    <>
      <mesh geometry={base.geo} material={base.mat} rotation={[-Math.PI / 2, 0, 0]} scale={[field.ext, field.ext, 1]} />
      <mesh geometry={field.geo} material={material} frustumCulled={false} />
    </>
  );
}

export interface BlockyGridProps {
  className?: string;
  /** Run the render loop (the stage is on screen and this chapter is open). */
  active?: boolean;
  /** Reduced motion: no drift, ripples or wandering — a parked patch that jumps to the pointer (drawn on demand). */
  still?: boolean;
}

export function BlockyGrid({ className, active = true, still = false }: BlockyGridProps) {
  const pointer = useRef<GridPointer>({ ndc: new THREE.Vector2(), active: false, last: 0, clicks: [] });
  const invalidate = useRef<(() => void) | null>(null);

  const toNdc = (e: MouseEvent<HTMLDivElement>, out: THREE.Vector2) => {
    const r = e.currentTarget.getBoundingClientRect();
    return out.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  };

  return (
    <div
      className={className}
      onPointerMove={(e) => {
        toNdc(e, pointer.current.ndc);
        pointer.current.active = true;
        pointer.current.last = performance.now();
        invalidate.current?.();
      }}
      onPointerLeave={() => {
        pointer.current.active = false;
        invalidate.current?.();
      }}
      onClick={(e) => {
        if (!still) pointer.current.clicks.push(toNdc(e, new THREE.Vector2()));
      }}
    >
      <Canvas
        camera={{ fov: 42, near: 0.1, far: 200, position: [4.5, 11.5, 9] }}
        style={{ width: "100%", height: "100%" }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        dpr={[1, 2]}
        frameloop={!active ? "never" : still ? "demand" : "always"}
        resize={{ offsetSize: true, scroll: false }}
        onCreated={(state) => {
          invalidate.current = () => state.invalidate();
        }}
      >
        <color attach="background" args={[CONFIG.bgColor]} />
        <Field pointer={pointer} still={still} />
        {!still && <FrameCap />}
        <Prewarm />
      </Canvas>
    </div>
  );
}
