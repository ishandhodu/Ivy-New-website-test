"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { easings, SpringValue } from "@react-spring/web";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { BRAND, NEON_LEAF } from "@/lib/brand";

import { FrameCap } from "./frame-cap";
import { Prewarm } from "./prewarm";
import { buildStudio, CAM_BASE, CAM_FOV, CAM_LOOK, COL, disposeTree, SCREEN_PLANE } from "./studio/build-studio";
import { drawReveal, REVEAL_CHARS, type RevealArt, type ScreenRect } from "./studio/screen";

// 📖 The homepage intro film (ADR-0038) — the contact page's Studio Scene as a
// logo reveal. The room switches on out of the dark, the coder types a few
// lines, hits Enter: build bar, glitch, cut to black, the room swings from
// amber to neon green and the Ivy Devs logo switches on on the monitor while
// the coder spins their chair aside. Then the camera flies into the screen
// (FOV widening as it goes) until the monitor IS the viewport, and the loader
// swaps the texture for the crisp DOM logo drawn at the same pixels.
//
// Every beat is a react-spring value (ADR-0002) read in `useFrame`: timed
// steps use duration configs like the loader's flicker; the chair spin and the
// fly-in are physical springs. The canvas is the loader's; R3F loses its GL
// context when the loader unmounts.

/** Monitor canvas, px (16:10) — big enough to stay sharp at full viewport. */
const SCREEN_PX = [1280, 800] as const;
/** The film opens a little further back and dollies in to the contact framing. */
const CAM_START = CAM_LOOK.clone().add(CAM_BASE.clone().sub(CAM_LOOK).multiplyScalar(1.35));
/** FOV at the end of the fly-in — wide, so the camera ends in front of the coder. */
const FOV_END = 60;

/** Condensed versions of the loader's neon flicker steps, [opacity, ms]. */
const LEAF_STEPS = [[0.85, 35], [0.1, 50], [0.9, 35], [0.25, 80], [1, 40], [0.55, 50], [1, 90]] as const;
const WORD_STEPS = [[0.9, 35], [0.15, 55], [1, 40], [0.6, 45], [1, 80]] as const;

/**
 * The timeline holds on the dark opening frame until the scene draws smoothly:
 * this many consecutive frames, each shorter than this (ms)… On a cold first
 * visit the opening frames are shader compiles and uploads (each one long),
 * and a timeline started at mount had played half the film by the time the
 * canvas showed — the visitor landed on the logo.
 */
const CALM_FRAMES = 4;
const CALM_FRAME_MS = 50;
/** …or this long after the first frame, whichever comes first (ms). */
const CALM_MAX = 3000;

/** Full intensities of the rim light and the two character fills (contact-plate values). */
const EXTRA_LIGHTS = [0.65, 0.7, 0.5] as const;

const AMBER = new THREE.Color(COL.amber);
const NEON = new THREE.Color(BRAND.neon);

/** The DOM logo's two images, measured by the loader (viewport px). */
export interface RevealTargets {
  leaf: DOMRect;
  word: DOMRect;
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

interface FilmProps {
  getTargets: () => RevealTargets | null;
  onFirstFrame?: () => void;
  onHandoff?: () => void;
  skip: boolean;
}

function Film({ getTargets, onFirstFrame, onHandoff, skip }: FilmProps) {
  const { gl, scene, camera, size } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const built = useMemo(() => buildStudio(false, SCREEN_PX), []);
  const monitorLight = useRef<THREE.PointLight>(null);
  const ambient = useRef<THREE.AmbientLight>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  /** The rim + two fills, with their full intensities — they come up with `lights`. */
  const extras = useRef<(THREE.Light | null)[]>([]);
  const art = useRef<RevealArt | null>(null);
  const images = useRef<{ leaf: HTMLImageElement; word: HTMLImageElement } | null>(null);
  const flags = useRef({ first: false, handedOff: false, lastFrame: "", cursorT: 0, cursorOn: true, typeT: 0 });
  const flashes = useRef<{ mat: THREE.MeshStandardMaterial; until: number }[]>([]);
  const cb = useRef({ getTargets, onFirstFrame, onHandoff });
  /** Set by a skip: the timeline's pending beats stand down. */
  const skipped = useRef(false);
  /** Resolves once the scene draws smoothly (`CALM_FRAMES`) — the timeline waits on it. */
  const calm = useMemo(() => {
    let resolve = () => {};
    const ready = new Promise<void>((r) => (resolve = r));
    return { ready, resolve, count: 0, last: 0, firstAt: 0 };
  }, []);
  useEffect(() => {
    cb.current = { getTargets, onFirstFrame, onHandoff };
  });

  // One standalone spring value per beat, made once (see animation-system.md:
  // function-form springs snap back on re-render).
  const tl = useMemo(
    () => ({
      lights: new SpringValue(0),
      dolly: new SpringValue(0),
      typed: new SpringValue(0),
      build: new SpringValue(0),
      glitch: new SpringValue(0),
      black: new SpringValue(0),
      green: new SpringValue(0),
      swivel: new SpringValue(0),
      leaf: new SpringValue(0),
      word: new SpringValue(0),
      fly: new SpringValue(0),
    }),
    [],
  );

  // Where the camera ends: square-on to the screen, close enough that the
  // screen covers the viewport. `k` = viewport px per world unit there.
  const end = useMemo(() => {
    const k = Math.max(size.width / SCREEN_PLANE.w, size.height / SCREEN_PLANE.h);
    const d = size.height / (2 * k * Math.tan(THREE.MathUtils.degToRad(FOV_END / 2)));
    return { k, pos: SCREEN_PLANE.center.clone().add(new THREE.Vector3(0, 0, d)) };
  }, [size]);

  /** Maps the DOM logo's viewport rects onto the monitor canvas at the end pose. */
  const measureArt = () => {
    const imgs = images.current;
    if (!imgs) return;
    const box = gl.domElement.getBoundingClientRect();
    const [CW, CH] = SCREEN_PX;
    const toScreen = (r: DOMRect): ScreenRect => {
      const wx = (r.left - box.left - box.width / 2) / end.k;
      const wy = -(r.top - box.top - box.height / 2) / end.k;
      return {
        x: (wx / SCREEN_PLANE.w + 0.5) * CW,
        y: (0.5 - wy / SCREEN_PLANE.h) * CH,
        w: (r.width / end.k / SCREEN_PLANE.w) * CW,
        h: (r.height / end.k / SCREEN_PLANE.h) * CH,
      };
    };
    const t = cb.current.getTargets();
    // No DOM logo to match (never expected): centre a stacked mark.
    const leafRect = t ? toScreen(t.leaf) : { x: CW * 0.4, y: CH * 0.2, w: CW * 0.2, h: CW * 0.215 };
    const wordRect = t ? toScreen(t.word) : { x: CW * 0.41, y: CH * 0.68, w: CW * 0.18, h: CW * 0.047 };
    art.current = { ...imgs, leafRect, wordRect, neon: BRAND.neon };
  };

  useEffect(() => {
    scene.fog = new THREE.Fog(0x05050a, 12, 36);
    return () => {
      scene.fog = null;
      Object.values(tl).forEach((v) => v.stop());
      disposeTree(built.stage);
      disposeTree(built.dust);
    };
  }, [built, scene, tl]);

  // The timeline. Starts once the logo art has decoded, the scene draws
  // smoothly and the tab is in view (a background tab doesn't draw, but its
  // timers still run).
  useEffect(() => {
    let mounted = true;
    // Stopping a spring resolves its promise, so every await re-checks this.
    const on = () => mounted && !skipped.current;
    const pause = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
    const run = (v: SpringValue<number>, to: number, ms: number, easing = easings.linear) =>
      v.start({ to, config: { duration: ms, easing } });
    const flicker = async (v: SpringValue<number>, steps: readonly (readonly [number, number])[]) => {
      for (const [to, ms] of steps) {
        if (!on()) return;
        await run(v, to, ms);
      }
    };
    void (async () => {
      try {
        const [leaf, word] = await Promise.all([loadImage(NEON_LEAF.leaf), loadImage(NEON_LEAF.wordmark)]);
        images.current = { leaf, word };
      } catch {
        /* no art: the loader's DOM logo still lands at the handoff */
      }
      await calm.ready;
      if (document.visibilityState !== "visible") {
        await new Promise<void>((r) => {
          const onShow = () => {
            if (document.visibilityState !== "visible") return;
            document.removeEventListener("visibilitychange", onShow);
            r();
          };
          document.addEventListener("visibilitychange", onShow);
        });
      }
      if (!on()) return;
      // Lights up out of the dark; slow dolly in under the whole scene.
      void run(tl.lights, 1, 450, easings.easeOutCubic);
      void run(tl.dolly, 1, 2400, easings.easeOutCubic);
      await pause(250);
      if (!on()) return;
      await run(tl.typed, REVEAL_CHARS, 1050);
      await pause(110);
      if (!on()) return;
      // Enter → build.
      await run(tl.build, 1, 300, easings.easeInOutCubic);
      if (!on()) return;
      measureArt();
      // Glitch, cut to black; the room swings green; the chair spins aside.
      tl.glitch.set(1);
      void run(tl.green, 1, 380, easings.easeOutCubic);
      void tl.swivel.start({ to: 1, config: { tension: 120, friction: 16 } });
      await run(tl.black, 1, 200);
      if (!on()) return;
      tl.glitch.set(0);
      await flicker(tl.leaf, LEAF_STEPS);
      if (!on()) return;
      // The fly-in starts as the wordmark switches on.
      void tl.fly.start({ to: 1, config: { tension: 85, friction: 20 } });
      await flicker(tl.word, WORD_STEPS);
    })();
    return () => {
      mounted = false;
    };
    // The timeline runs once per mount; `measureArt` reads refs and `end`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tl]);

  // Skip: jump to the logo lit on the monitor and fly straight in.
  useEffect(() => {
    if (!skip) return;
    skipped.current = true;
    Object.values(tl).forEach((v) => v.stop());
    if (!art.current) measureArt();
    tl.lights.set(1);
    tl.dolly.set(1);
    tl.typed.set(REVEAL_CHARS);
    tl.build.set(1);
    tl.glitch.set(0);
    tl.black.set(1);
    tl.green.set(1);
    tl.swivel.set(1);
    tl.leaf.set(1);
    tl.word.set(1);
    void tl.fly.start({ to: 1, config: { tension: 220, friction: 28 } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skip, tl]);

  const wide = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const tint = useMemo(() => new THREE.Color(), []);

  useFrame((state, delta) => {
    const b = built;
    const f = flags.current;
    const t = state.clock.getElapsedTime();
    const now = performance.now();
    const dt = Math.min(0.05, delta);
    if (!f.first) {
      f.first = true;
      calm.firstAt = now;
      cb.current.onFirstFrame?.();
    } else if (calm.count < CALM_FRAMES) {
      calm.count = now - calm.last < CALM_FRAME_MS ? calm.count + 1 : 0;
      if (calm.count >= CALM_FRAMES || now - calm.firstAt > CALM_MAX) {
        calm.count = CALM_FRAMES;
        calm.resolve();
      }
    }
    calm.last = now;
    const lights = tl.lights.get();
    const green = tl.green.get();
    const swivel = tl.swivel.get();
    const fly = THREE.MathUtils.clamp(tl.fly.get(), 0, 1);
    const typing = tl.typed.isAnimating;

    // Camera: dolly in, then fly into the screen, widening the lens.
    wide.lerpVectors(CAM_START, CAM_BASE, tl.dolly.get());
    cam.position.lerpVectors(wide, end.pos, fly);
    look.lerpVectors(CAM_LOOK, SCREEN_PLANE.center, fly);
    cam.lookAt(look);
    const fov = THREE.MathUtils.lerp(CAM_FOV, FOV_END, fly);
    if (Math.abs(cam.fov - fov) > 1e-4) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }

    // Lights: the room switches on; the monitor's light swings amber → neon.
    tint.copy(AMBER).lerp(NEON, green);
    if (monitorLight.current) {
      monitorLight.current.color.copy(tint);
      monitorLight.current.intensity = lights * (1.1 + green * 1.8 + Math.sin(t * 9) * 0.07);
    }
    if (ambient.current) ambient.current.intensity = 0.5 * lights * (1 - green * 0.35);
    if (key.current) key.current.intensity = 0.95 * lights * (1 - green * 0.4);
    extras.current.forEach((l, i) => {
      if (l) l.intensity = EXTRA_LIGHTS[i] * lights;
    });
    b.lampLight.intensity = 0.7 * lights;
    b.lampGlowMat.emissiveIntensity = 1.3 * lights;
    b.monitorEdge.material.color.copy(tint);
    b.monitorEdge.material.opacity = 0.22 + green * 0.5;
    b.logoMat.color.copy(tint);
    b.logoMat.emissive.copy(tint);
    b.screen.mat.color.setScalar(Math.max(lights, green));

    // The coder: breathing, typing while the code types, then hands up and the
    // chair spins aside — out of the camera's path into the screen.
    b.torso.scale.set(1, 1 + Math.sin(t * 1.4) * 0.014, 1);
    b.head.position.y = 1.7 + Math.sin(t * 1.4) * 0.012;
    b.hood.position.y = 1.6 + Math.sin(t * 1.4) * 0.01;
    if (typing) f.typeT += dt * 16;
    const lType = -0.18 + (Math.sin(f.typeT) * 0.5 + 0.5) * 0.18;
    const rType = -0.18 + (Math.sin(f.typeT + Math.PI * 0.55) * 0.5 + 0.5) * 0.18;
    b.leftArm.rotation.x = THREE.MathUtils.lerp(lType, -0.75, swivel);
    b.rightArm.rotation.x = THREE.MathUtils.lerp(rType, -0.75, swivel);
    // The camera comes in from +x, so the chair rolls to −x, out of its path.
    b.dev.rotation.y = -0.18 - swivel * 1.15;
    b.dev.position.x = -swivel * 1.05;
    b.head.rotation.x = -swivel * 0.25;

    // Key flashes while typing.
    if (typing && Math.random() < 0.8) {
      const mat = b.keys[Math.floor(Math.random() * b.keys.length)];
      mat.emissiveIntensity = 0.9;
      flashes.current.push({ mat, until: now + 90 });
    }
    const fl = flashes.current;
    for (let i = fl.length - 1; i >= 0; i--) {
      if (now > fl[i].until) {
        fl[i].mat.emissiveIntensity = 0;
        fl.splice(i, 1);
      }
    }

    // Steam, dust and panels keep drifting.
    const { geo: sg, count: sc } = b.steam;
    const sp = sg.attributes.position.array as Float32Array;
    for (let i = 0; i < sc; i++) {
      sp[i * 3 + 1] += 0.005 + Math.sin(t * 2 + i) * 0.0014;
      sp[i * 3] += Math.sin(t * 1.4 + i * 0.7) * 0.0016;
      if (sp[i * 3 + 1] > b.mugPos.y + 1.4) {
        sp[i * 3] = b.mugPos.x + (Math.random() - 0.5) * 0.06;
        sp[i * 3 + 1] = b.mugPos.y + 0.13;
        sp[i * 3 + 2] = b.mugPos.z + (Math.random() - 0.5) * 0.06;
      }
    }
    sg.attributes.position.needsUpdate = true;
    const { geo: dg, count: dc } = b.dustInfo;
    const dp = dg.attributes.position.array as Float32Array;
    for (let i = 0; i < dc; i++) {
      dp[i * 3 + 1] += 0.0022 + fly * 0.01;
      if (dp[i * 3 + 1] > 4) dp[i * 3 + 1] = -0.5;
    }
    dg.attributes.position.needsUpdate = true;

    // Monitor: redraw only when what it shows changes (every frame mid-glitch).
    f.cursorT += dt;
    if (f.cursorT > 0.45) {
      f.cursorT = 0;
      f.cursorOn = !f.cursorOn;
    }
    const frame = {
      typed: Math.floor(tl.typed.get()),
      build: tl.build.get(),
      glitch: tl.glitch.get(),
      black: tl.black.get(),
      leaf: tl.leaf.get(),
      word: tl.word.get(),
      cursorOn: f.cursorOn,
    };
    const sig = `${frame.typed}|${frame.build.toFixed(2)}|${frame.black.toFixed(2)}|${frame.leaf.toFixed(2)}|${frame.word.toFixed(2)}|${frame.cursorOn}`;
    if (b.screen.ctx && (frame.glitch > 0 || sig !== f.lastFrame)) {
      f.lastFrame = sig;
      drawReveal(b.screen.ctx, frame, art.current);
      b.screen.tex.needsUpdate = true;
    }

    // Handoff: the screen fills the viewport — the loader takes it from here.
    if (!f.handedOff && fly > 0.995) {
      f.handedOff = true;
      cb.current.onHandoff?.();
    }
  });

  return (
    <>
      <primitive object={built.stage} />
      <primitive object={built.dust} />
      <ambientLight ref={ambient} color={0xffffff} intensity={0} />
      <directionalLight ref={key} color={0xffe2b6} intensity={0} position={[5, 7, 5]} />
      <directionalLight ref={(l) => void (extras.current[0] = l)} color={0x6cf2ff} intensity={0} position={[-6, 4, -5]} />
      <pointLight ref={monitorLight} color={COL.amber} intensity={0} distance={12} decay={1.3} position={[0, 2.0, -0.05]} />
      <pointLight ref={(l) => void (extras.current[1] = l)} color={0xffd9a0} intensity={0} distance={7} decay={1.5} position={[2.6, 2.2, 3.4]} />
      <pointLight ref={(l) => void (extras.current[2] = l)} color={0x9ad8ff} intensity={0} distance={5} decay={1.6} position={[-1.4, 2.4, 2.6]} />
    </>
  );
}

export interface StudioRevealProps extends Partial<FilmProps> {
  className?: string;
  getTargets: () => RevealTargets | null;
}

export function StudioReveal({ className, getTargets, onFirstFrame, onHandoff, skip = false }: StudioRevealProps) {
  return (
    <div className={className}>
      <Canvas
        camera={{ position: CAM_START.toArray(), fov: CAM_FOV, near: 0.05, far: 100 }}
        style={{ width: "100%", height: "100%" }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        flat
        dpr={[1, 1.5]}
        resize={{ offsetSize: true, scroll: false }}
      >
        <Film getTargets={getTargets} onFirstFrame={onFirstFrame} onHandoff={onHandoff} skip={skip} />
        <FrameCap />
        <Prewarm />
      </Canvas>
    </div>
  );
}
