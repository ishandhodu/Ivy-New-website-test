"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

import { useMotionOff } from "@/hooks/animation/use-motion-off";

import { Prewarm } from "./prewarm";

// 📖 GetLayers scene "Pixel Glass" (getlayers.ai/?layer=pixel-glass),
// materialized with the committed `ai-studio-style` and ported to R3F.
//
// Contract: skin is ours, motion + composition preserved — the locked camera,
// the glyph's idle sway + drift toward the pointer + bob + rare 3D glitch, the
// opaque wordmark refracted through real transmission glass, the far opaque
// nebula plane, the starfield, bloom and the grain/glitch pass. Brand skin:
// the glyph is a pixel-art ivy leaf (its vein is the hollow), the wordmark
// reads IVY DEVS, and the colours sit in the AI Studio violet family
// (getlayers.json records where they depart from the raw tint map).
//
// Two rules from the scene's own notes: the wordmark plane stays OPAQUE
// (alphaTest) — three's transmission pass skips transparent objects — and the
// backdrop is the frame-filling nebula plane, never a smaller disc.

const CONFIG = {
  glassColor: "#f5f1ec",
  interiorTint: "#c4b5fd",
  nebula: "#34146e",
  haze: "#9a73f0",
  roughness: 0.07,
  thickness: 3.8,
  ior: 1.5,
  dispersion: 4.0,
  attenuation: 9.0,
  iridescence: 0.3,
  clearcoat: 1.0,
  clearcoatRough: 0.22,
  envIntensity: 0.8,
  keyLight: 1.0,
  bloom: 0.32,
  grain: 0.06,
  glitch: 0.35,
  sway: 0.14,
  parallax: 0.9,
  floatAmount: 0.1,
} as const;

/** The wordmark behind the glass — one line in a landscape frame, stacked in a
 *  portrait one (the contact page's tall plate). */
const WORDMARK = ["IVY DEVS"];
const WORDMARK_STACKED = ["IVY", "DEVS"];
/** Wordmark plane sizes (world units) and the width the camera must fit. */
const TEXT_PLANE = { wide: [20, 5.4], stacked: [10, 7.5] } as const;
const TEXT_Z = -4.5;
/** Source camera distance — the floor; portrait frames dolly back from here. */
const CAMERA_Z = 14;

/** Pixel-art ivy leaf, '#' = solid cell. The vein (rows 4–5, centre) is the
 *  hollow the glass refracts through; the stem hangs below. */
const PATTERN = [
  "....#....",
  "...###...",
  ".#.###.#.",
  "#########",
  "####.####",
  ".###.###.",
  "..#####..",
  "....#....",
  "....#....",
];

const HAZE_Z = -116;
const DESKTOP_FRAME_MS = 12.5;

type Pt = [number, number];

/** Trace the filled cells into closed loops (outer CCW, holes CW) — as source. */
function buildOutlineShapes(pattern: string[]) {
  const rows = pattern.length;
  const cols = pattern[0].length;
  const filled = (c: number, r: number) => r >= 0 && r < rows && c >= 0 && c < cols && pattern[r][c] === "#";
  const edges: [Pt, Pt][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!filled(c, r)) continue;
      const yc = rows - 1 - r;
      const BL: Pt = [c, yc], BR: Pt = [c + 1, yc], TR: Pt = [c + 1, yc + 1], TL: Pt = [c, yc + 1];
      if (!filled(c, r + 1)) edges.push([BL, BR]);
      if (!filled(c + 1, r)) edges.push([BR, TR]);
      if (!filled(c, r - 1)) edges.push([TR, TL]);
      if (!filled(c - 1, r)) edges.push([TL, BL]);
    }
  }
  const key = (p: Pt) => `${p[0]},${p[1]}`;
  const byStart = new Map<string, [Pt, Pt][]>();
  for (const e of edges) {
    const k = key(e[0]);
    if (!byStart.has(k)) byStart.set(k, []);
    byStart.get(k)?.push(e);
  }
  const used = new Set<[Pt, Pt]>();
  const loops: Pt[][] = [];
  for (const e0 of edges) {
    if (used.has(e0)) continue;
    const loop: Pt[] = [];
    let cur: [Pt, Pt] | null = e0;
    const startK = key(e0[0]);
    while (cur && !used.has(cur)) {
      used.add(cur);
      loop.push(cur[0]);
      if (key(cur[1]) === startK) break;
      const nexts: [Pt, Pt][] = (byStart.get(key(cur[1])) ?? []).filter((x) => !used.has(x));
      if (nexts.length === 0) {
        cur = null;
        break;
      }
      if (nexts.length === 1) {
        cur = nexts[0];
        continue;
      }
      const from: [Pt, Pt] = cur;
      const dir = [from[1][0] - from[0][0], from[1][1] - from[0][1]];
      let best: [Pt, Pt] | null = null;
      let bestA = -Infinity;
      for (const cx of nexts) {
        const d2 = [cx[1][0] - cx[0][0], cx[1][1] - cx[0][1]];
        const a = Math.atan2(dir[0] * d2[1] - dir[1] * d2[0], dir[0] * d2[0] + dir[1] * d2[1]);
        if (a > bestA) {
          bestA = a;
          best = cx;
        }
      }
      cur = best;
    }
    if (loop.length >= 4) loops.push(loop);
  }
  const signedArea = (l: Pt[]) => l.reduce((a, p, i) => { const q = l[(i + 1) % l.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
  const pointInLoop = (pt: Pt, l: Pt[]) => {
    let inside = false;
    for (let i = 0, j = l.length - 1; i < l.length; j = i++) {
      const [xi, yi] = l[i];
      const [xj, yj] = l[j];
      if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };
  const outers = loops.filter((l) => signedArea(l) > 0).map((o) => ({ outer: o, holes: [] as Pt[][] }));
  for (const h of loops.filter((l) => signedArea(l) <= 0)) {
    outers.find((s) => pointInLoop(h[0], s.outer))?.holes.push(h);
  }
  return outers;
}

function buildGlyphGeometry() {
  const shapes = buildOutlineShapes(PATTERN).map((s) => {
    const sh = new THREE.Shape(s.outer.map((p) => new THREE.Vector2(p[0], p[1])));
    for (const h of s.holes) sh.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], p[1]))));
    return sh;
  });
  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth: 1.6,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.16,
    bevelSegments: 4,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function makeBackgroundTexture() {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 1024;
  const g = c.getContext("2d");
  if (g) {
    const grad = g.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, "#0b0616");
    grad.addColorStop(0.5, "#06040e");
    grad.addColorStop(1, "#03020a");
    g.fillStyle = grad;
    g.fillRect(0, 0, c.width, c.height);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Studio-glass env: dark field + soft elliptical softboxes (crisp bevel streaks). */
function makeEnvTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d");
  if (g) {
    const grad = g.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, "#17112e");
    grad.addColorStop(0.5, "#0c081c");
    grad.addColorStop(1, "#05030c");
    g.fillStyle = grad;
    g.fillRect(0, 0, c.width, c.height);
    const tint = g.createRadialGradient(c.width * 0.74, c.height * 0.5, 10, c.width * 0.74, c.height * 0.5, c.width * 0.42);
    tint.addColorStop(0, "rgba(120,80,200,0.4)");
    tint.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = tint;
    g.fillRect(0, 0, c.width, c.height);
    const softbox = (cx: number, cy: number, rw: number, rh: number, a: number) => {
      g.save();
      g.translate(cx, cy);
      g.scale(rw, rh);
      const rg = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      rg.addColorStop(0, `rgba(255,255,255,${a})`);
      rg.addColorStop(0.55, `rgba(255,255,255,${a * 0.4})`);
      rg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = rg;
      g.beginPath();
      g.arc(0, 0, 1, 0, Math.PI * 2);
      g.fill();
      g.restore();
    };
    softbox(c.width * 0.24, c.height * 0.4, 55, 150, 0.5);
    softbox(c.width * 0.52, c.height * 0.42, 32, 110, 0.32);
    softbox(c.width * 0.8, c.height * 0.42, 42, 130, 0.4);
    const spot = g.createRadialGradient(c.width * 0.34, c.height * 0.32, 1, c.width * 0.34, c.height * 0.32, c.width * 0.06);
    spot.addColorStop(0, "rgba(255,255,255,0.35)");
    spot.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = spot;
    g.fillRect(0, 0, c.width, c.height);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

/** The wordmark as an opaque-cutout texture — one line, or stacked lines for
 *  a portrait frame (each line fitted to the width, same tracking). */
function makeTextTexture(lines: string[]) {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = lines.length > 1 ? 1536 : 512;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = "#f5f1ec";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const fontOf = (s: number) => `700 ${s}px 'Helvetica Neue', 'Arial', sans-serif`;
    const trackRatio = 0.14;
    const rowH = c.height / lines.length;
    const fit = (text: string) => {
      const width = (s: number) => {
        g.font = fontOf(s);
        return [...text].reduce((a, ch) => a + g.measureText(ch).width, 0) + s * trackRatio * (text.length - 1);
      };
      let size = Math.min(rowH * 0.9, 640);
      while (width(size) > c.width * 0.86 && size > 20) size -= 4;
      return size;
    };
    // One size for every line (the smallest fit), so the stack reads as one mark.
    const size = Math.min(...lines.map((l) => fit(l.toUpperCase())));
    lines.forEach((raw, row) => {
      const text = raw.toUpperCase();
      g.font = fontOf(size);
      const tracking = size * trackRatio;
      const widths = [...text].map((ch) => g.measureText(ch).width);
      const total = widths.reduce((a, b) => a + b, 0) + tracking * (text.length - 1);
      let x = (c.width - total) / 2;
      [...text].forEach((ch, i) => {
        g.fillText(ch, x + widths[i] / 2, rowH * (row + 0.5));
        x += widths[i] + tracking;
      });
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeStars(pixelRatio: number) {
  const N = 1100;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const siz = new Float32Array(N);
  const tmp = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const r = 40 + Math.random() * 90;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
    pos[i * 3 + 2] = r * Math.cos(ph) - 20;
    tmp.setHSL(0.74, 0.35 + Math.random() * 0.3, 0.65 + Math.random() * 0.35);
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
    siz[i] = Math.random() * Math.random() * 2.2 + 0.3;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(siz, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uPixel: { value: pixelRatio }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float aSize; attribute vec3 color; varying vec3 vC; varying float vT;
      uniform float uPixel; uniform float uTime;
      void main(){
        vC = color;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vT = 0.6 + 0.4 * sin(uTime * 2.0 + position.x * 3.0 + position.y);
        gl_PointSize = aSize * uPixel * (300.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vC; varying float vT;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vC * vT, a); }`,
  });
  return new THREE.Points(geo, mat);
}

const HAZE_FRAG = /* glsl */ `
  uniform float uTime; uniform vec3 uDeep, uGlow, uBright; varying vec2 vUv;
  float hash(vec2 p){ p = fract(p*vec2(123.34,345.45)); p += dot(p,p+34.345); return fract(p.x*p.y); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    float a=hash(i),b=hash(i+vec2(1,0)),c=hash(i+vec2(0,1)),d=hash(i+vec2(1,1));
    return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
  float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*noise(p); p=p*2.+1.3; a*=.5; } return s; }
  void main(){
    vec2 uv = vUv; float t = uTime * 0.03; vec2 p = uv * 3.0;
    vec2 w = vec2(fbm(p*0.7 - t), fbm(p*0.7 + vec2(3.1,1.7) + t*0.9));
    float n = fbm(p + 1.7*w + vec2(t, -0.4*t)); n = pow(clamp(n, 0.0, 1.0), 1.6);
    float d = length((uv - vec2(0.53, 0.5)) * vec2(1.15, 1.5));
    float glow = smoothstep(0.42, 0.0, d);
    float vig = 1.0 - smoothstep(0.22, 0.72, length(uv - 0.5));
    vec3 col = uDeep * (0.25 + 0.7 * n);
    col += uGlow * glow * (0.5 + 0.7 * n);
    col += uBright * glow * glow * n * 0.6;
    col *= vig;
    gl_FragColor = vec4(col, 1.0);
  }`;

const GRAIN_GLITCH = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: CONFIG.grain },
    uGlitch: { value: CONFIG.glitch },
    uRes: { value: new THREE.Vector2(1, 1) },
  },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uTime, uGrain, uGlitch; uniform vec2 uRes; varying vec2 vUv;
    float hash(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
    void main(){
      vec2 uv = vUv;
      float slot = floor(uTime * 3.0);
      float burst = step(0.9, hash(vec2(slot, 11.0))) * uGlitch;
      float line = floor(uv.y * 90.0);
      float lineRnd = hash(vec2(line, slot));
      float sliceShift = (lineRnd - 0.5) * 0.03 * burst * step(0.6, lineRnd);
      float split = (0.0009 + 0.006 * burst) * (0.6 + 0.8 * uGlitch);
      vec2 duv = vec2(sliceShift, 0.0);
      vec3 col;
      col.r = texture2D(tDiffuse, uv + duv + vec2( split, 0.0)).r;
      col.g = texture2D(tDiffuse, uv + duv).g;
      col.b = texture2D(tDiffuse, uv + duv + vec2(-split, 0.0)).b;
      float g = hash(uv * uRes + fract(uTime) * 137.0) - 0.5;
      col += g * uGrain;
      gl_FragColor = vec4(col, 1.0);
    }`,
};

/** Rare, brief micro-jumps of the glyph (≈10 % of 1/3 s slots). */
function glitch3D(t: number) {
  const slot = Math.floor(t * 3);
  const r = Math.sin(slot * 91.7) * 43758.5453;
  if (r - Math.floor(r) <= 0.9) return { x: 0, y: 0, rz: 0 };
  const s = CONFIG.glitch * 0.06;
  const j = (n: number) => {
    const v = Math.sin((slot + n) * 127.1) * 43758.5453;
    return v - Math.floor(v) - 0.5;
  };
  return { x: j(1) * s, y: j(2) * s, rz: j(3) * s * 0.4 };
}

function Scene({ still }: { still: boolean }) {
  const { gl, scene, camera, size } = useThree();
  const perspective = camera as THREE.PerspectiveCamera;
  // Portrait frame → stacked wordmark (rebuilt only when the orientation flips).
  const stacked = size.width / Math.max(1, size.height) < 1.1;
  const glyphGroup = useRef<THREE.Group>(null);
  const mouse = useRef({ now: new THREE.Vector2(), target: new THREE.Vector2() });
  const last = useRef(-Infinity);
  const minMs = useRef(0);

  const built = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const bg = makeBackgroundTexture();
    const envSrc = makeEnvTexture();
    const envRT = pmrem.fromEquirectangular(envSrc);
    envSrc.dispose();
    pmrem.dispose();

    const glyphGeo = buildGlyphGeometry();
    const glass = new THREE.MeshPhysicalMaterial({
      color: CONFIG.glassColor,
      metalness: 0,
      roughness: CONFIG.roughness,
      transmission: 1,
      thickness: CONFIG.thickness,
      ior: CONFIG.ior,
      dispersion: CONFIG.dispersion,
      attenuationColor: new THREE.Color(CONFIG.interiorTint),
      attenuationDistance: CONFIG.attenuation,
      iridescence: CONFIG.iridescence,
      iridescenceIOR: 1.3,
      clearcoat: CONFIG.clearcoat,
      clearcoatRoughness: CONFIG.clearcoatRough,
      envMapIntensity: CONFIG.envIntensity,
      specularIntensity: 1,
    });
    const textTex = makeTextTexture(stacked ? WORDMARK_STACKED : WORDMARK);
    const textMat = new THREE.MeshBasicMaterial({ map: textTex, transparent: false, alphaTest: 0.5, side: THREE.DoubleSide });
    const hazeMat = new THREE.ShaderMaterial({
      transparent: false,
      uniforms: {
        uTime: { value: 0 },
        uDeep: { value: new THREE.Color("#07040f") },
        uGlow: { value: new THREE.Color(CONFIG.nebula) },
        uBright: { value: new THREE.Color(CONFIG.haze) },
      },
      vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: HAZE_FRAG,
    });
    const stars = makeStars(gl.getPixelRatio());

    const composer = new EffectComposer(gl);
    composer.addPass(new RenderPass(scene, camera));
    // Sized by `composer.setSize` in the effect below (follows the canvas box).
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), CONFIG.bloom, 0.6, 0.9);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    const grain = new ShaderPass(GRAIN_GLITCH);
    composer.addPass(grain);

    return { bg, envRT, glyphGeo, glass, textTex, textMat, hazeMat, stars, composer, grain };
  }, [gl, scene, camera, stacked]);

  // Scene graph state the source set imperatively.
  useEffect(() => {
    scene.background = built.bg;
    scene.environment = built.envRT.texture;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    return () => {
      scene.background = null;
      scene.environment = null;
      const b = built;
      [b.bg, b.textTex, b.envRT.texture].forEach((t) => t.dispose());
      b.envRT.dispose();
      [b.glyphGeo, b.stars.geometry].forEach((g) => g.dispose());
      [b.glass, b.textMat, b.hazeMat, b.stars.material as THREE.Material].forEach((m) => m.dispose());
      b.composer.dispose();
    };
  }, [built, gl, scene]);

  // Composer + grain resolution follow the canvas box.
  const haze = useRef<THREE.Mesh>(null);
  useEffect(() => {
    const dpr = gl.getPixelRatio();
    built.composer.setPixelRatio(dpr);
    built.composer.setSize(size.width, size.height);
    built.grain.uniforms.uRes.value.set(size.width * dpr, size.height * dpr);
    // Framing: keep the whole wordmark in frame. The source is a full-screen
    // landscape scene (camera z 14); a narrower frame dollies the camera back
    // just enough that the wordmark plane (+5 % margin) fits the width.
    const aspect = size.width / Math.max(1, size.height);
    const planeW = (stacked ? TEXT_PLANE.stacked : TEXT_PLANE.wide)[0] * 1.05;
    const halfTan = Math.tan(THREE.MathUtils.degToRad(perspective.fov / 2));
    const fitZ = TEXT_Z + planeW / (2 * halfTan * aspect);
    perspective.position.z = Math.max(CAMERA_Z, fitZ);
    perspective.updateProjectionMatrix();
    const dist = Math.abs(HAZE_Z - perspective.position.z);
    const fh = 2 * dist * Math.tan(THREE.MathUtils.degToRad(perspective.fov / 2));
    haze.current?.scale.set(fh * perspective.aspect * 1.04, fh * 1.04, 1);
  }, [built, gl, size, perspective, stacked]);

  useEffect(() => {
    const onMove = (e: PointerEvent) =>
      mouse.current.target.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    const updateCap = () => {
      minMs.current =
        window.innerWidth < 768 || window.matchMedia("(hover: none) and (pointer: coarse)").matches ? 0 : DESKTOP_FRAME_MS;
    };
    updateCap();
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", updateCap);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", updateCap);
    };
  }, []);

  // Priority 1: this frame owns the draw (through the composer), capped at
  // 60 fps on desktop like `FrameCap` (which can't drive a composer).
  useFrame((state) => {
    const now = performance.now();
    if (now - last.current < minMs.current) return;
    last.current = now;

    const t = still ? 0 : state.clock.getElapsedTime();
    const g = still ? { x: 0, y: 0, rz: 0 } : glitch3D(t);
    const m = mouse.current;
    m.now.lerp(m.target, 0.045);
    const group = glyphGroup.current;
    if (group) {
      group.rotation.y = Math.sin(t * 0.25) * CONFIG.sway + m.now.x * 0.28 + g.rz;
      group.rotation.x = -0.1 + Math.sin(t * 0.32) * CONFIG.sway * 0.5 - m.now.y * 0.18;
      group.rotation.z = 0.3 + g.rz * 0.6;
      group.position.set(
        m.now.x * CONFIG.parallax + g.x,
        -m.now.y * CONFIG.parallax * 0.6 + Math.sin(t * 0.6) * CONFIG.floatAmount + g.y,
        0,
      );
    }
    (built.stars.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
    built.stars.rotation.y = t * 0.006;
    built.hazeMat.uniforms.uTime.value = t;
    built.grain.uniforms.uTime.value = t;
    built.grain.uniforms.uGlitch.value = still ? 0 : CONFIG.glitch;
    built.composer.render();
  }, 1);

  return (
    <>
      <primitive object={built.stars} />
      <mesh ref={haze} position={[0, 0, HAZE_Z]} material={built.hazeMat}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <mesh position={[0, 0, TEXT_Z]} material={built.textMat}>
        <planeGeometry args={stacked ? [...TEXT_PLANE.stacked] : [...TEXT_PLANE.wide]} />
      </mesh>
      {/* The leaf glyph — 9 cells vs the source's 7, so scaled to the same footprint. */}
      <group ref={glyphGroup} rotation={[-0.12, -0.28, 0.3]} scale={0.62}>
        <mesh geometry={built.glyphGeo} material={built.glass} />
      </group>
      <directionalLight color={0xffffff} intensity={CONFIG.keyLight} position={[-6, 8, 6]} />
      <directionalLight color={0x8a5cff} intensity={1.6} position={[8, -3, -5]} />
      <ambientLight color={0x3a2a66} intensity={0.65} />
      <directionalLight color={0xc4b5fd} intensity={0.7} position={[0, 1, 10]} />
      <directionalLight color={0xddd6fe} intensity={0.9} position={[-2, 9, 2]} />
    </>
  );
}

export interface PixelGlassProps {
  className?: string;
  /** Pause the render loop when off-screen. */
  active?: boolean;
}

export function PixelGlass({ className, active = true }: PixelGlassProps) {
  // Reduced motion: the glyph rests in its pose; no sway, glitch or drift clock.
  const still = useMotionOff();
  return (
    <div className={className}>
      <Canvas
        camera={{ position: [0.4, 0.3, CAMERA_Z], fov: 38, near: 0.1, far: 400 }}
        style={{ width: "100%", height: "100%" }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        dpr={[1, 2]}
        frameloop={active ? "always" : "never"}
        resize={{ offsetSize: true, scroll: false }}
      >
        <Scene still={still} />
        <Prewarm />
      </Canvas>
    </div>
  );
}
