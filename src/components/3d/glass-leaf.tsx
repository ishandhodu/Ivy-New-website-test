"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

import { useMotionOff } from "@/hooks/animation/use-motion-off";
import { NEON_LEAF } from "@/lib/brand";
import { optimisedSrc } from "@/utils/media/load-image";

import { Prewarm } from "./prewarm";

// 📖 Glass ivy leaf — the hero card's centrepiece (replaced the stone still,
// 2026-10-25). Built from two GetLayers recipes already in the project:
//  - "SVG to 3D" (getlayers.ai/tools/svg-to-3d): extrude the outline, adaptive
//    bevel, centre + scale, flip SVG's y-down — as in `leaf-geometry.ts`;
//  - "Pixel Glass" (getlayers.ai/?layer=pixel-glass, `pixel-glass.tsx`): real
//    transmission glass refracting a lit mark behind it, a studio env for the
//    bevel streaks, bloom through an EffectComposer, a 60 fps desktop cap.
// Ours: the solid is the neon logo's own outline (`NEON_LEAF.path`) and what
// it bends is the neon logo itself, on an additive plane behind the glass —
// so the hero opens on the same mark the loader just switched on.
//
// Two rules carried over from Pixel Glass: the neon plane is NOT `transparent`
// (three's transmission pass skips transparent objects — additive blending
// keeps its black invisible instead), and colour lives in CONFIG.

const CONFIG = {
  /** Backdrop: the hero gradient behind the card at rest (navy → ocean blue →
   *  teal, top to bottom), so the card's feathered edges melt into it. These
   *  are the inputs that come out as #02173b / #03336e / #076a99 after ACES
   *  (the OutputPass) — it darkens and saturates this range. */
  backdropTop: "#152847",
  backdropMid: "#213f6b",
  backdropBottom: "#29658b",
  glassColor: "#f5f1ec",
  interiorTint: "#d6ffe2",
  roughness: 0.05,
  thickness: 2.2,
  ior: 1.45,
  dispersion: 3.2,
  attenuation: 7.0,
  iridescence: 0.35,
  clearcoat: 1.0,
  clearcoatRough: 0.16,
  envIntensity: 0.95,
  /** Neon plane brightness under the glass (1 = the art as drawn). */
  neon: 1.0,
  bloom: 0.6,
  bloomRadius: 0.55,
  bloomThreshold: 0.55,
  /** Idle motion: a slow sway (rad), a lean and a bob — never a full turn. */
  sway: 0.4,
  lean: 0.07,
  bob: 0.07,
} as const;

/** The glass leaf's width in world units, and its slab depth. */
const LEAF_W = 3.0;
const LEAF_DEPTH = 0.42;
/** The neon plane sits this far behind the glass. */
const NEON_Z = -2.4;
const FOV = 35;
const CAMERA_Z = 9;
/** Breathing room around the leaf when the camera fits a narrow frame —
 *  more in a tall (phone) frame, where a full-width leaf reads as heavy. */
const FIT_MARGIN = 1.35;
const FIT_MARGIN_PORTRAIT = 1.8;
const DESKTOP_FRAME_MS = 12.5;
/** Optimizer WebP of the neon leaf (~1024 px). */
const NEON_TEXTURE_WIDTH = 520;

/** Parse an M / C / L / Z path (absolute, SVG units) into a THREE.Shape. */
function shapeFromPath(d: string) {
  const shape = new THREE.Shape();
  for (const [, cmd, args] of d.matchAll(/([MCLZ])([^MCLZ]*)/g)) {
    const n = args.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
    if (cmd === "M") shape.moveTo(n[0], n[1]);
    else if (cmd === "L") shape.lineTo(n[0], n[1]);
    else if (cmd === "C") shape.bezierCurveTo(n[0], n[1], n[2], n[3], n[4], n[5]);
    else shape.closePath();
  }
  return shape;
}

/** The neon logo's outline as a bevelled glass slab, centred, y-up, LEAF_W wide. */
function buildLeafGeometry() {
  const shape = shapeFromPath(NEON_LEAF.path);
  const pts = shape.getPoints(24);
  const xs = pts.map((p) => p.x);
  const k = LEAF_W / (Math.max(...xs) - Math.min(...xs));
  const bevel = 0.06 / k;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: LEAF_DEPTH / k,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel * (2.4 / 1.45),
    bevelOffset: -0.2 * bevel,
    bevelSegments: 12,
    curveSegments: 32,
    steps: 1,
  });
  geo.center();
  // SVG is y-down: flip it, then swap two corners of every triangle so the
  // mirrored faces point outwards again (ExtrudeGeometry is non-indexed).
  geo.scale(k, -k, k);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const arr = pos.array as Float32Array;
  for (let i = 0; i < pos.count; i += 3) {
    for (let c = 0; c < 3; c++) {
      const a = arr[(i + 1) * 3 + c];
      arr[(i + 1) * 3 + c] = arr[(i + 2) * 3 + c];
      arr[(i + 2) * 3 + c] = a;
    }
  }
  geo.computeVertexNormals();
  return { geo, k };
}

/** Screen-filling backdrop: the hero gradient's navy → blue → teal. */
function makeBackdrop() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d");
  if (g) {
    const grad = g.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, CONFIG.backdropTop);
    grad.addColorStop(0.5, CONFIG.backdropMid);
    grad.addColorStop(1, CONFIG.backdropBottom);
    g.fillStyle = grad;
    g.fillRect(0, 0, c.width, c.height);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Studio env for the glass: a dark field and soft softboxes — the bevel streaks. */
function makeEnvTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d");
  if (g) {
    const grad = g.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, "#0c1a2c");
    grad.addColorStop(1, "#02060b");
    g.fillStyle = grad;
    g.fillRect(0, 0, c.width, c.height);
    const softbox = (cx: number, cy: number, rw: number, rh: number, a: number, rgb: string) => {
      g.save();
      g.translate(cx, cy);
      g.scale(rw, rh);
      const rg = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      rg.addColorStop(0, `rgba(${rgb},${a})`);
      rg.addColorStop(0.55, `rgba(${rgb},${a * 0.4})`);
      rg.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = rg;
      g.beginPath();
      g.arc(0, 0, 1, 0, Math.PI * 2);
      g.fill();
      g.restore();
    };
    softbox(c.width * 0.24, c.height * 0.4, 55, 150, 0.55, "255,255,255");
    softbox(c.width * 0.52, c.height * 0.42, 30, 110, 0.3, "200,255,215");
    softbox(c.width * 0.8, c.height * 0.42, 42, 130, 0.45, "165,205,255");
  }
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

function Scene({ still }: { still: boolean }) {
  const { gl, scene, camera, size } = useThree();
  const perspective = camera as THREE.PerspectiveCamera;
  const leaf = useRef<THREE.Group>(null);
  const last = useRef(-Infinity);
  const minMs = useRef(0);

  const built = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envSrc = makeEnvTexture();
    const envRT = pmrem.fromEquirectangular(envSrc);
    envSrc.dispose();
    pmrem.dispose();

    const { geo } = buildLeafGeometry();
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

    const neonTex = new THREE.TextureLoader().load(optimisedSrc(NEON_LEAF.leaf, NEON_TEXTURE_WIDTH));
    neonTex.colorSpace = THREE.SRGBColorSpace;
    neonTex.anisotropy = 8;
    const neonMat = new THREE.MeshBasicMaterial({
      map: neonTex,
      color: new THREE.Color().setScalar(CONFIG.neon),
      blending: THREE.AdditiveBlending,
      transparent: false,
      depthWrite: false,
      toneMapped: false,
    });

    const backdrop = makeBackdrop();

    const composer = new EffectComposer(gl);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), CONFIG.bloom, CONFIG.bloomRadius, CONFIG.bloomThreshold));
    composer.addPass(new OutputPass());

    return { envRT, geo, glass, neonTex, neonMat, backdrop, composer };
  }, [gl, scene, camera]);

  // Neon plane: the art's leaf outline (x 38–482 of 520 px; centre y 238 of
  // 560) is sized and shifted so it sits behind the glass leaf at the same
  // apparent size — scaled up by the extra distance to the camera.
  const neonPlane = useMemo(() => {
    const [w, h] = NEON_LEAF.leafSize;
    const depthScale = (CAMERA_Z - NEON_Z) / CAMERA_Z;
    const width = LEAF_W * (w / 444) * depthScale;
    const height = width * (h / w);
    return { width, height, y: -((h / 2 - 238) / h) * height };
  }, []);

  useEffect(() => {
    scene.background = built.backdrop;
    scene.environment = built.envRT.texture;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    return () => {
      scene.background = null;
      scene.environment = null;
      const b = built;
      [b.backdrop, b.neonTex, b.envRT.texture].forEach((t) => t.dispose());
      b.envRT.dispose();
      b.geo.dispose();
      [b.glass, b.neonMat].forEach((m) => m.dispose());
      b.composer.dispose();
    };
  }, [built, gl, scene]);

  // Composer follows the canvas box; the camera dollies back just enough that
  // the leaf (plus margin) fits a narrow frame — the card is portrait.
  useEffect(() => {
    built.composer.setPixelRatio(gl.getPixelRatio());
    built.composer.setSize(size.width, size.height);
    const aspect = size.width / Math.max(1, size.height);
    const halfTan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const margin = aspect < 0.8 ? FIT_MARGIN_PORTRAIT : FIT_MARGIN;
    perspective.position.z = Math.max(CAMERA_Z, (LEAF_W * margin) / (2 * halfTan * aspect));
    perspective.updateProjectionMatrix();
  }, [built, gl, size, perspective]);

  useEffect(() => {
    const updateCap = () => {
      minMs.current =
        window.innerWidth < 768 || window.matchMedia("(hover: none) and (pointer: coarse)").matches ? 0 : DESKTOP_FRAME_MS;
    };
    updateCap();
    window.addEventListener("resize", updateCap);
    return () => window.removeEventListener("resize", updateCap);
  }, []);

  // Priority 1: this frame owns the draw (through the composer), capped at
  // 60 fps on desktop like `FrameCap` (which can't drive a composer).
  useFrame((state) => {
    const now = performance.now();
    if (now - last.current < minMs.current) return;
    last.current = now;
    const t = still ? 0 : state.clock.getElapsedTime();
    const group = leaf.current;
    if (group) {
      group.rotation.y = -0.18 + Math.sin(t * 0.32) * CONFIG.sway;
      group.rotation.x = -0.06 + Math.sin(t * 0.23) * CONFIG.lean;
      group.position.y = Math.sin(t * 0.55) * CONFIG.bob;
    }
    built.composer.render();
  }, 1);

  return (
    <>
      <mesh position={[0, neonPlane.y, NEON_Z]} material={built.neonMat}>
        <planeGeometry args={[neonPlane.width, neonPlane.height]} />
      </mesh>
      <group ref={leaf}>
        <mesh geometry={built.geo} material={built.glass} />
      </group>
      <directionalLight color={0xffffff} intensity={1.0} position={[-6, 8, 6]} />
      <directionalLight color={0x4a8cff} intensity={1.4} position={[8, -3, -5]} />
      <directionalLight color={0x7dff9c} intensity={0.6} position={[0, -6, 4]} />
      <ambientLight color={0x1f3a5c} intensity={0.6} />
    </>
  );
}

export interface GlassLeafProps {
  className?: string;
  /** Pause the render loop when off-screen. */
  active?: boolean;
}

export function GlassLeaf({ className, active = true }: GlassLeafProps) {
  // Reduced motion: the leaf rests in its pose; no sway or bob clock.
  const still = useMotionOff();
  return (
    <div className={className}>
      <Canvas
        camera={{ position: [0, 0, CAMERA_Z], fov: FOV, near: 0.1, far: 100 }}
        style={{ width: "100%", height: "100%" }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        dpr={[1, 2]}
        frameloop={active ? "always" : "never"}
        resize={{ offsetSize: true, scroll: false }}
      >
        <Scene still={still} />
        <Prewarm name="glass-leaf" />
      </Canvas>
    </div>
  );
}
