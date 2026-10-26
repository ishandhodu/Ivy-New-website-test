"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { useMotionOff } from "@/hooks/animation/use-motion-off";

import { FrameCap } from "./frame-cap";
import { Prewarm } from "./prewarm";

// 📖 GetLayers scene "Spiral Network" (getlayers.ai/?layer=spiral-network),
// materialized with the committed `ai-studio-style` and ported to R3F.
//
// Contract: skin is ours, motion + composition are preserved — the two-arm
// spiral, the differential per-arm spin (inner faster), the camera-relative
// tilt that resolves the web, the scroll dive, the cursor "void" and the
// drifting atmosphere motes are all as in the source. Ported differences:
// one canvas instead of three EffectComposers (the bloom is approximated by a
// soft halo in the point shader, as `particle-sphere` does), scroll comes in
// as a 0→1 getter for the hero's own range, and the loop pauses off-screen.

/** CONFIG — the full tint surface. Colours from the GetLayers tint map for
 *  `ai-studio-style` (bg / inner / flame), with the rim and atmosphere moved
 *  into the same violet family (getlayers.json records the deviation). */
const CONFIG = {
  bgColor: "#000000",
  flameColor: "#9a73f0",
  flameColor2: "#ddd6fe",
  flameAmt: 0.2,
  atmoColor: "#c4b5fd",
  atmoCount: 300,
  atmoSize: 24,
  atmoSpeed: 1.0,
  innerColor: "#f5f1ec",
  outerColor: "#9a73f0",
  opacity: 1,
  pointSize: 24,
  brightness: 1.15,
  spin: 0.86,
  repelRadius: 1.6,
  repelStrength: 1,
  scrollDive: 3.4,
  scrollSpin: 1.2,
  parallax: 0.8,
} as const;

const COUNT = 80000;
const RADIUS = 5;
const BRANCHES = 2;

const SPIRAL_VERT = /* glsl */ `
  uniform float uTime; uniform vec3 uCamPos; uniform float uOpacity; uniform float uSize;
  uniform vec3 uCursor; uniform float uRepelRadius; uniform float uRepelStrength; uniform float uActivity;
  uniform vec3 uInner; uniform vec3 uOuter;
  attribute vec3 aRandom; attribute float aScale; attribute float aMix;
  varying vec3 vColor; varying float vAlpha;
  void main() {
    vec4 modelPosition = modelMatrix * vec4(position, 1.0);
    float angle = atan(modelPosition.y, modelPosition.x);
    float vecLength = length(modelPosition.xy);
    float angleOffset = (1.0 / vecLength) * uTime;
    angle += angleOffset;
    modelPosition.x = cos(angle) * vecLength;
    modelPosition.z = sin(angle) * vecLength;
    modelPosition.y += tan(angle) * dot(normalize(uCamPos), vec3(0.0, 0.0, 1.0));
    modelPosition.xyz += aRandom;

    vec3 toParticle = modelPosition.xyz - uCursor;
    float dist = length(toParticle);
    float falloff = smoothstep(uRepelRadius, 0.0, dist);
    modelPosition.xyz += normalize(toParticle + vec3(0.0001)) * falloff * uRepelStrength * uActivity;

    vec4 mvPosition = viewMatrix * modelPosition;
    gl_Position = projectionMatrix * mvPosition;
    // Framebuffer pixels, as the source (renderer at devicePixelRatio), a
    // touch larger to carry the glow the source got from bloom.
    gl_PointSize = uSize * aScale * 1.15;
    gl_PointSize *= (1.0 / -mvPosition.z);

    vColor = mix(uInner, uOuter, aMix);
    vAlpha = uOpacity;
  }
`;

// The source's full disc (radius 0.5 of the sprite) with a soft rim, plus a
// faint outer glow — standing in for the source's two bloom composers.
const SPIRAL_FRAG = /* glsl */ `
  uniform float uBrightness;
  varying vec3 vColor; varying float vAlpha;
  void main() {
    float d = distance(gl_PointCoord, vec2(0.5));
    float disc = 1.0 - smoothstep(0.3, 0.5, d);
    float glow = exp(-d * d * 9.0) * 0.25;
    float strength = max(disc, glow);
    if (strength < 0.01) discard;
    gl_FragColor = vec4(vColor * uBrightness * strength, strength * vAlpha);
  }
`;

const BG_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
// The source FinalPass's ground: a dark complementary vignette + corner flames.
const BG_FRAG = /* glsl */ `
  uniform float iTime; uniform vec3 uBg; uniform vec3 uFlameA; uniform vec3 uFlameB; uniform float uFlameAmt;
  varying vec2 vUv;
  vec3 warp3d(vec3 pos, float t){ float curv=.8,a=1.9,b=0.7; pos*=2.;
    pos.x+=curv*sin(t+a*pos.y)+t*b; pos.y+=curv*cos(t+a*pos.x);
    pos.y+=curv*sin(t+a*pos.z)+t*b; pos.z+=curv*cos(t+a*pos.y);
    pos.z+=curv*sin(t+a*pos.x)+t*b; pos.x+=curv*cos(t+a*pos.z);
    return 0.5+0.5*cos(pos.xyz+vec3(1,2,4)); }
  void main(){
    vec2 uv = 2.*vUv - 1.;
    vec3 w = pow(warp3d(vec3(uv.x, sin(uv.y), uv.y), iTime*1.5), vec3(1.5));
    vec3 flame = 1.5*uFlameA*w.x; flame*=w.y; flame += uFlameB*w.z;
    flame *= smoothstep(0.25, 1., abs(uv.y));
    float md = smoothstep(-0.7, 1., -uv.y*uv.x); flame *= md*md;
    vec3 bg = uBg * (1.0 - 0.4 * length(uv));
    gl_FragColor = vec4(bg + flame*uFlameAmt, 1.);
  }
`;

const ATMO_VERT = /* glsl */ `
  attribute float size; uniform float uTime; uniform vec2 uRes;
  varying float vA;
  vec3 warp(vec3 p, float t){ float c=0.9,a=1.9,b=0.02,s=0.05; p*=2.;
    p.x+=c*sin(s*t+a*p.y)+t*b; p.y+=c*cos(s*t+a*p.x); p.y+=c*sin(s*t+a*p.z)+t*b;
    p.z+=c*cos(s*t+a*p.y); p.z+=c*sin(s*t+a*p.x)+t*b; p.x+=c*cos(s*t+a*p.z);
    return cos(p+vec3(1,2,4)); }
  void main(){
    vec3 v = position*4.0 + warp(position, uTime)*1.2;
    vec4 mv = modelViewMatrix * vec4(v, 1.0);
    float r = length(v); float farF = 1.0 - smoothstep(5.0, 6.5, r); float nearF = smoothstep(0.0, 0.5, -mv.z);
    vA = farF * nearF;
    gl_PointSize = size * uRes.y / 900.0 / -mv.z; gl_PointSize = max(gl_PointSize, 1.0);
    gl_Position = projectionMatrix * mv;
  }
`;
const ATMO_FRAG = /* glsl */ `
  uniform vec3 uColor; varying float vA;
  void main(){ vec2 p = gl_PointCoord - 0.5; float l = length(p); if (l > 0.5) discard;
    float tex = smoothstep(0.5, 0.0, l); gl_FragColor = vec4(uColor * tex, tex * vA * 0.6); }
`;

const color = (hex: string) => new THREE.Color(hex);

/** Seeded PRNG so the cloud is identical across mounts (SSR-safe, no flicker). */
const mulberry32 = (seed: number) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

function buildSpiral() {
  const rand = mulberry32(7);
  const positions = new Float32Array(COUNT * 3);
  const randomness = new Float32Array(COUNT * 3);
  const scales = new Float32Array(COUNT);
  const mix = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const i3 = i * 3;
    const t = ((i % BRANCHES) / BRANCHES) * Math.PI * 2;
    const r = rand() * RADIUS;
    positions[i3] = Math.cos(t + Math.PI * 0.5) * r;
    positions[i3 + 1] = Math.sin(t + Math.PI * 0.5) * r;
    positions[i3 + 2] = 0;
    for (let j = 0; j < 3; j++) {
      randomness[i3 + j] = Math.pow(rand(), 2) * (rand() < 0.5 ? -1 : 1) * 0.777 * r;
    }
    mix[i] = r / RADIUS;
    scales[i] = rand();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  g.setAttribute("aRandom", new THREE.BufferAttribute(randomness, 3));
  g.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
  g.setAttribute("aMix", new THREE.BufferAttribute(mix, 1));
  return g;
}

function buildAtmosphere() {
  const rand = mulberry32(11);
  const n = CONFIG.atmoCount;
  const positions = new Float32Array(n * 3);
  const sizes = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    positions[i * 3] = 2 * rand() - 1;
    positions[i * 3 + 1] = 2 * rand() - 1;
    positions[i * 3 + 2] = 2 * rand() - 1;
    sizes[i] = CONFIG.atmoSize * (0.4 + rand());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  g.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
  return g;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function Scene({ progress, still }: { progress: () => number; still: boolean }) {
  const { camera, gl, size } = useThree();
  const group = useRef<THREE.Group>(null);
  const atmo = useRef<THREE.Points>(null);
  // `born` is stamped on the first frame (reading the clock during render is impure).
  const smooth = useRef({ s1: 0, s2: 0, mx: 0, my: 0, born: -1 });
  const pointer = useRef({ ndc: new THREE.Vector2(), world: new THREE.Vector3(), activity: 0, active: false, last: 0 });

  const spiralGeo = useMemo(() => buildSpiral(), []);
  const atmoGeo = useMemo(() => buildAtmosphere(), []);
  const spiralUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uCamPos: { value: new THREE.Vector3() },
      uOpacity: { value: 0 },
      uCursor: { value: new THREE.Vector3() },
      uRepelRadius: { value: CONFIG.repelRadius },
      uRepelStrength: { value: CONFIG.repelStrength },
      uActivity: { value: 0 },
      uInner: { value: color(CONFIG.innerColor) },
      uOuter: { value: color(CONFIG.outerColor) },
      uBrightness: { value: CONFIG.brightness },
      uSize: { value: CONFIG.pointSize },
    }),
    [],
  );
  const bgUniforms = useMemo(
    () => ({
      iTime: { value: 0 },
      uBg: { value: color(CONFIG.bgColor) },
      uFlameA: { value: color(CONFIG.flameColor) },
      uFlameB: { value: color(CONFIG.flameColor2) },
      uFlameAmt: { value: CONFIG.flameAmt },
    }),
    [],
  );
  const atmoUniforms = useMemo(
    () => ({ uTime: { value: 0 }, uColor: { value: color(CONFIG.atmoColor) }, uRes: { value: new THREE.Vector2(1, 1) } }),
    [],
  );

  // Materials are built as instances and passed by reference: a `uniforms`
  // object given to a JSX <shaderMaterial> is copied by R3F, so per-frame
  // writes to it never reach the GPU (the spiral stayed at opacity 0).
  const materials = useMemo(
    () => ({
      bg: new THREE.ShaderMaterial({ uniforms: bgUniforms, vertexShader: BG_VERT, fragmentShader: BG_FRAG, depthTest: false, depthWrite: false }),
      spiral: new THREE.ShaderMaterial({
        uniforms: spiralUniforms,
        vertexShader: SPIRAL_VERT,
        fragmentShader: SPIRAL_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      atmo: new THREE.ShaderMaterial({
        uniforms: atmoUniforms,
        vertexShader: ATMO_VERT,
        fragmentShader: ATMO_FRAG,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      }),
    }),
    [bgUniforms, spiralUniforms, atmoUniforms],
  );
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials]);

  useEffect(() => {
    const dpr = gl.getPixelRatio();
    atmoUniforms.uRes.value.set(size.width * dpr, size.height * dpr);
  }, [gl, size, atmoUniforms]);

  useEffect(
    () => () => {
      spiralGeo.dispose();
      atmoGeo.dispose();
    },
    [spiralGeo, atmoGeo],
  );

  // World-space cursor "void": the pointer unprojected onto z=0.
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const p = pointer.current;
      p.ndc.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
      p.active = true;
      p.last = performance.now();
    };
    const onOut = () => {
      pointer.current.active = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onOut);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onOut);
    };
  }, []);

  const tmp = useMemo(() => ({ ndc: new THREE.Vector3(), dir: new THREE.Vector3(), target: new THREE.Vector3() }), []);

  useFrame((_, delta) => {
    const s = smooth.current;
    const p = pointer.current;
    const dt = Math.min(0.05, delta);
    const t = performance.now() / 1000;
    if (s.born < 0) s.born = performance.now();

    // Double-damped scroll + mouse, as the source.
    s.s1 = lerp(s.s1, progress(), 0.1);
    s.s2 = lerp(s.s2, s.s1, 0.06);
    s.mx = lerp(s.mx, p.ndc.x, 0.06);
    s.my = lerp(s.my, p.ndc.y, 0.06);
    const scroll = s.s2;

    camera.position.set(
      2.6 - scroll * 2.0 + s.mx * CONFIG.parallax,
      2.6 - scroll * 1.6 + s.my * CONFIG.parallax,
      7 - scroll * CONFIG.scrollDive,
    );
    camera.lookAt(0, 0.6 * scroll, 0);

    tmp.target.set(0, 0, 0);
    if (p.active) {
      tmp.ndc.set(p.ndc.x, p.ndc.y, 0.5).unproject(camera);
      tmp.dir.copy(tmp.ndc).sub(camera.position).normalize();
      if (Math.abs(tmp.dir.z) > 1e-4) {
        const k = -camera.position.z / tmp.dir.z;
        if (k > 0 && Number.isFinite(k)) tmp.target.copy(camera.position).addScaledVector(tmp.dir, k);
      }
    }
    p.world.lerp(tmp.target, 0.12);
    const want = p.active && (performance.now() - p.last) / 1000 < 3 ? 1 : 0;
    p.activity += (want - p.activity) * 0.06;

    const u = spiralUniforms;
    u.uTime.value = still ? 0 : t;
    u.uCamPos.value.copy(camera.position);
    u.uOpacity.value = Math.max(0, Math.min(1, (performance.now() - s.born - 300) / 1400)) * CONFIG.opacity;
    u.uCursor.value.copy(p.world);
    u.uActivity.value = p.activity;
    if (group.current && !still) group.current.rotation.y += dt * (CONFIG.spin + scroll * CONFIG.scrollSpin);

    bgUniforms.iTime.value = still ? 0 : t;
    atmoUniforms.uTime.value = still ? 0 : t * CONFIG.atmoSpeed * 8.0;
    atmo.current?.position.copy(camera.position);
  });

  return (
    <>
      <mesh frustumCulled={false} renderOrder={-1} material={materials.bg}>
        <planeGeometry args={[2, 2]} />
      </mesh>
      <group ref={group} rotation={[-0.35, 0, 0]}>
        <points geometry={spiralGeo} material={materials.spiral} frustumCulled={false} />
      </group>
      <points ref={atmo} geometry={atmoGeo} material={materials.atmo} frustumCulled={false} />
    </>
  );
}

export interface SpiralNetworkProps {
  className?: string;
  /** Scroll progress through the host section, 0 → 1 (drives the dive). */
  progress: () => number;
  /** Pause the render loop when off-screen. */
  active?: boolean;
}

export function SpiralNetwork({ className, progress, active = true }: SpiralNetworkProps) {
  // Reduced motion: the web holds still (no spin, no drift) but still renders.
  const still = useMotionOff();
  return (
    <div className={className}>
      <Canvas
        camera={{ position: [2.6, 2.6, 7], fov: 45, near: 0.1, far: 80 }}
        style={{ width: "100%", height: "100%", pointerEvents: "none" }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        dpr={[1, 2]}
        frameloop={active ? "always" : "never"}
        resize={{ offsetSize: true, scroll: false }}
      >
        <color attach="background" args={[CONFIG.bgColor]} />
        <fog attach="fog" args={[CONFIG.bgColor, 0, 15]} />
        <Scene progress={progress} still={still} />
        <FrameCap />
        <Prewarm />
      </Canvas>
    </div>
  );
}
