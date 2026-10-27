"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { useMotionOff } from "@/hooks/animation/use-motion-off";

import { FrameCap } from "./frame-cap";
import { Prewarm } from "./prewarm";

// 📖 "Studio Scene" — a hooded developer typing at a desk (monitor scrolling
// live code, steaming mug, lamp, floating UI panels, dust), ported from the
// standalone Three.js page to R3F.
//
// Contract: the source's geometry, palette, lights and motion are kept — the
// breathing, the out-of-phase typing arms, random key flashes, monitor/lamp
// flicker, rising steam, bobbing panels, dust and the ~14 fps screen redraw,
// plus the pointer parallax (stage tilt + camera nudge). What changed: the
// screen copy names Ivy Devs, a portrait frame (the contact page's tall
// plate) dollies the camera back and stacks the side panels above and below
// the desk, and the pointer reads the canvas box rather than a wrapper.

import {
  buildStudio,
  CAM_BASE,
  CAM_FOV,
  CAM_LOOK,
  CAM_LOOK_PORTRAIT,
  disposeTree,
  FIT_WIDTH,
  PANEL_BOB,
  PANELS,
} from "./studio/build-studio";
import { drawScreen } from "./studio/screen";

function Studio({ still, onPointer }: { still: boolean; onPointer?: () => void }) {
  const { gl, scene, camera, size } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const portrait = size.width / Math.max(1, size.height) < 1.1;
  const built = useMemo(() => buildStudio(still), [still]);
  const camBase = useRef(CAM_BASE.clone());
  const look = portrait ? CAM_LOOK_PORTRAIT : CAM_LOOK;
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const anim = useRef({ type: 0, scroll: 0, cursorT: 0, cursorOn: true, screenT: 0 });
  const flashes = useRef<{ mat: THREE.MeshStandardMaterial; until: number }[]>([]);
  const onPointerRef = useRef(onPointer);
  useEffect(() => {
    onPointerRef.current = onPointer;
  });

  useEffect(() => {
    scene.fog = new THREE.Fog(0x05050a, 12, 36);
    return () => {
      scene.fog = null;
      disposeTree(built.stage);
      disposeTree(built.dust);
    };
  }, [built, scene]);

  // Framing: the source is a 16:9 frame. A narrower one dollies the camera
  // back along its view line until the desk fits the width; panels stack.
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const dir = CAM_BASE.clone().sub(CAM_LOOK);
    const baseDist = dir.length();
    const halfTan = Math.tan(THREE.MathUtils.degToRad(CAM_FOV / 2));
    const fitDist = FIT_WIDTH / (2 * halfTan * aspect);
    camBase.current.copy(look).add(dir.setLength(Math.max(baseDist, fitDist)));
    built.panels.forEach((g, i) => {
      const [x, y, z, ry] = portrait ? PANELS[i].tall : PANELS[i].wide;
      g.position.set(x, y, z);
      g.rotation.y = ry;
    });
    cam.position.copy(camBase.current);
    cam.lookAt(look);
    if (built.screen.ctx) drawScreen(built.screen.ctx, 0, true);
    built.screen.tex.needsUpdate = true;
  }, [built, cam, size, portrait, look]);

  // Pointer parallax — read against the canvas box, with an 80 px apron.
  useEffect(() => {
    if (still) return;
    const el = gl.domElement;
    const p = pointer.current;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (e.clientX < r.left - 80 || e.clientX > r.right + 80 || e.clientY < r.top - 80 || e.clientY > r.bottom + 80) {
        p.tx = 0;
        p.ty = 0;
        return;
      }
      p.tx = THREE.MathUtils.clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      p.ty = THREE.MathUtils.clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
      onPointerRef.current?.();
    };
    const onLeave = () => {
      p.tx = 0;
      p.ty = 0;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [gl, still]);

  useFrame((state, delta) => {
    if (still) return;
    const b = built;
    const dt = Math.min(0.05, delta);
    const t = state.clock.getElapsedTime();
    const now = performance.now();
    const p = pointer.current;
    const a = anim.current;

    p.x += (p.tx - p.x) * 0.07;
    p.y += (p.ty - p.y) * 0.07;
    b.stage.rotation.y = p.x * 0.18;
    b.stage.rotation.x = p.y * 0.05;
    cam.position.x = camBase.current.x + p.x * 0.4;
    cam.position.y = camBase.current.y - p.y * 0.25;
    cam.lookAt(look);

    // Breathing
    b.torso.scale.set(1, 1 + Math.sin(t * 1.4) * 0.014, 1);
    b.head.position.y = 1.7 + Math.sin(t * 1.4) * 0.012;
    b.hood.position.y = 1.6 + Math.sin(t * 1.4) * 0.01;
    b.head.rotation.z = Math.sin(t * 0.65) * 0.045;
    b.head.rotation.y = Math.sin(t * 0.42) * 0.06;

    // Typing — arms bob, slightly out of phase
    a.type += dt * 9;
    b.leftArm.rotation.x = -0.18 + (Math.sin(a.type) * 0.5 + 0.5) * 0.18;
    b.rightArm.rotation.x = -0.18 + (Math.sin(a.type + Math.PI * 0.55) * 0.5 + 0.5) * 0.18;
    b.leftArm.rotation.z = -0.05 + Math.sin(t * 1.7) * 0.02;
    b.rightArm.rotation.z = 0.05 + Math.sin(t * 1.6 + 1) * 0.02;

    // Random key flashes
    if (Math.random() < 0.55) {
      const mat = b.keys[Math.floor(Math.random() * b.keys.length)];
      mat.emissiveIntensity = 0.85;
      flashes.current.push({ mat, until: now + 110 });
    }
    const f = flashes.current;
    for (let i = f.length - 1; i >= 0; i--) {
      if (now > f[i].until) {
        f[i].mat.emissiveIntensity = 0;
        f.splice(i, 1);
      }
    }

    // Lamp flicker (the monitor light flickers in <Lights>)
    b.lampLight.intensity = 0.7 + Math.sin(t * 2.1) * 0.04;

    // Steam rising + drifting
    const { geo: sg, count: sc } = b.steam;
    if (sc > 0) {
      const sp = sg.attributes.position.array as Float32Array;
      const m = b.mugPos;
      for (let i = 0; i < sc; i++) {
        sp[i * 3 + 1] += 0.005 + Math.sin(t * 2 + i) * 0.0014;
        sp[i * 3] += Math.sin(t * 1.4 + i * 0.7) * 0.0016;
        if (sp[i * 3 + 1] > m.y + 1.4) {
          sp[i * 3] = m.x + (Math.random() - 0.5) * 0.06;
          sp[i * 3 + 1] = m.y + 0.13;
          sp[i * 3 + 2] = m.z + (Math.random() - 0.5) * 0.06;
        }
      }
      sg.attributes.position.needsUpdate = true;
    }

    // Floating panels bob around their pose
    b.panels.forEach((g, i) => {
      const base = (portrait ? PANELS[i].tall : PANELS[i].wide)[1];
      const ph = PANELS[i].phase;
      g.position.y = base + Math.sin(t * PANEL_BOB[i].y + ph) * 0.08;
      g.rotation.z = Math.sin(t * PANEL_BOB[i].z + ph) * 0.02;
    });

    // Dust drift
    const { geo: dg, count: dc } = b.dustInfo;
    if (dc > 0) {
      const dp = dg.attributes.position.array as Float32Array;
      for (let i = 0; i < dc; i++) {
        dp[i * 3 + 1] += 0.0022;
        if (dp[i * 3 + 1] > 4) dp[i * 3 + 1] = -0.5;
      }
      dg.attributes.position.needsUpdate = true;
    }

    // Screen scroll + redraw at ~14 fps
    a.scroll += dt * 1.1;
    a.cursorT += dt;
    if (a.cursorT > 0.5) {
      a.cursorT = 0;
      a.cursorOn = !a.cursorOn;
    }
    a.screenT += dt;
    if (a.screenT > 0.07 && b.screen.ctx) {
      a.screenT = 0;
      drawScreen(b.screen.ctx, a.scroll, a.cursorOn);
      b.screen.tex.needsUpdate = true;
    }
  });

  return (
    <>
      <primitive object={built.stage} />
      <primitive object={built.dust} />
      <Lights still={still} />
    </>
  );
}

function Lights({ still }: { still: boolean }) {
  const monitor = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    if (still || !monitor.current) return;
    const t = clock.getElapsedTime();
    monitor.current.intensity = 1.1 + Math.sin(t * 9) * 0.07 + Math.sin(t * 2.3) * 0.04;
  });
  return (
    <>
      <ambientLight color={0xffffff} intensity={0.5} />
      <directionalLight color={0xffe2b6} intensity={0.95} position={[5, 7, 5]} />
      <directionalLight color={0x6cf2ff} intensity={0.65} position={[-6, 4, -5]} />
      {/* Warm light from the monitor — subtly flickers */}
      <pointLight ref={monitor} color={0xffb547} intensity={1.1} distance={12} decay={1.3} position={[0, 2.0, -0.05]} />
      {/* Warm fill from the camera side, so the face and hood read */}
      <pointLight color={0xffd9a0} intensity={0.7} distance={7} decay={1.5} position={[2.6, 2.2, 3.4]} />
      {/* Cool back-light edge on the hood and headphones */}
      <pointLight color={0x9ad8ff} intensity={0.5} distance={5} decay={1.6} position={[-1.4, 2.4, 2.6]} />
    </>
  );
}

export interface StudioDeskProps {
  className?: string;
  /** Pause the render loop when off-screen. */
  active?: boolean;
  /** Called on the first pointer move over (or near) the scene. */
  onPointer?: () => void;
}

export function StudioDesk({ className, active = true, onPointer }: StudioDeskProps) {
  // Reduced motion: the desk rests in its first pose — no clock, dust or steam.
  const still = useMotionOff();
  return (
    <div className={className}>
      <Canvas
        camera={{ position: CAM_BASE.toArray(), fov: CAM_FOV, near: 0.1, far: 100 }}
        style={{ width: "100%", height: "100%" }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        flat
        dpr={[1, 2]}
        frameloop={active ? "always" : "never"}
        resize={{ offsetSize: true, scroll: false }}
      >
        <Studio still={still} onPointer={onPointer} />
        <FrameCap />
        <Prewarm />
      </Canvas>
    </div>
  );
}
