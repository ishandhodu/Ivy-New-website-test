import * as THREE from "three";

// 📖 The Studio Scene's geometry — a hooded developer at a desk (monitor,
// keyboard, mug, lamp, floating UI panels, steam, dust). Shared by the contact
// plate (`studio-desk.tsx`) and the homepage intro film (`studio-reveal.tsx`).
// Plain three.js, no React: each scene builds one, drives it in `useFrame`
// and disposes it with `disposeTree`.

export const COL = {
  wood: 0x2b201a,
  woodEdge: 0x3a2c24,
  metal: 0x12121a,
  hoodie: 0x2a3554,
  hoodieDk: 0x1f2944,
  skin: 0xe8c5a0,
  hair: 0x231915,
  mug: 0xffb547,
  amber: 0xffb547,
  magenta: 0xff3b6f,
  ice: 0x6cf2ff,
  keyTop: 0x2a2a36,
  keyShine: 0xffe6b8,
} as const;

export const CAM_FOV = 36;
export const CAM_BASE = new THREE.Vector3(3.9, 2.75, 5.85);
export const CAM_LOOK = new THREE.Vector3(0, 1.45, 0.4);
/** Portrait frames look a touch higher, so the stacked panels share the frame. */
export const CAM_LOOK_PORTRAIT = new THREE.Vector3(0, 1.6, 0.3);
/** Width (world units) a narrow frame must still fit — the desk plus a margin. */
export const FIT_WIDTH = 3.9;

/** Floating panels: [width, height, accent, wide pose, portrait pose]. Pose = x, y, z, rotY. */
export const PANELS = [
  { w: 1.45, h: 0.95, accent: COL.amber, wide: [-2.85, 2.5, -1.4, 0.4], tall: [-1.15, 3.45, -1.6, 0.3], phase: 0 },
  { w: 1.05, h: 1.45, accent: COL.ice, wide: [2.85, 2.05, -1.6, -0.5], tall: [1.0, 3.25, -1.8, -0.4], phase: 1 },
  { w: 0.95, h: 0.65, accent: COL.magenta, wide: [-2.6, 0.95, -1.9, 0.55], tall: [-1.15, -0.35, 1.3, 0.55], phase: 2 },
] as const;
export const PANEL_BOB = [
  { y: 0.8, z: 0.4 },
  { y: 0.7, z: 0.35 },
  { y: 0.6, z: 0.5 },
] as const;

const DUST_COUNT = 90;
const STEAM_COUNT = 26;

type MatOpts = {
  roughness?: number;
  metalness?: number;
  emissive?: number;
  emissiveIntensity?: number;
  edges?: number;
  edgeColor?: number;
};

const standard = (color: number, o: MatOpts, roughness: number, metalness: number) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness: o.roughness ?? roughness,
    metalness: o.metalness ?? metalness,
    emissive: o.emissive ?? 0x000000,
    emissiveIntensity: o.emissiveIntensity ?? 0,
  });

function box(w: number, h: number, d: number, color: number, o: MatOpts = {}) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, standard(color, o, 0.7, 0.05));
  if (o.edges) {
    m.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: o.edgeColor ?? 0xffffff, transparent: true, opacity: o.edges }),
      ),
    );
  }
  return m;
}
const cyl = (rt: number, rb: number, h: number, segs: number, color: number, o: MatOpts = {}) =>
  new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), standard(color, o, 0.6, 0.1));
const sph = (r: number, segs: number, color: number, o: MatOpts = {}) =>
  new THREE.Mesh(new THREE.SphereGeometry(r, segs, segs), standard(color, o, 0.55, 0.05));

const flat = (color: number, opacity: number) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide });

function makePanel(w: number, h: number, accent: number) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat(0x07070d, 0.78)));
  g.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, h)),
      new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.7 }),
    ),
  );
  const header = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.94, h * 0.1), flat(accent, 0.18));
  header.position.set(0, h * 0.4, 0.001);
  g.add(header);
  for (let i = 0; i < 3; i++) {
    const dot = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.04), flat(accent, 0.85));
    dot.position.set(-w * 0.4 + i * 0.06, h * 0.4, 0.002);
    g.add(dot);
  }
  for (let i = 0; i < 5; i++) {
    const ww = w * (0.3 + Math.random() * 0.55);
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(ww, 0.035), flat(accent, 0.45));
    ln.position.set(-w * 0.45 + ww * 0.5, h * 0.22 - i * (h * 0.13), 0.001);
    g.add(ln);
  }
  const pill = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.32, h * 0.12), flat(accent, 0.55));
  pill.position.set(-w * 0.27, -h * 0.36, 0.002);
  g.add(pill);
  return g;
}

// Arms pivot from the shoulder so the typing loop can rotate them.
function makeArm(side: 1 | -1) {
  const g = new THREE.Group();
  g.position.set(side * 0.5, 1.4, 0);
  const parts: [THREE.Mesh, [number, number, number], number][] = [
    [box(0.2, 0.22, 0.45, COL.hoodie, { roughness: 0.85 }), [0, -0.12, -0.05], 0],
    [box(0.18, 0.18, 0.55, COL.hoodie, { roughness: 0.85 }), [side * -0.18, -0.32, -0.4], -0.55],
    [box(0.16, 0.16, 0.12, COL.skin, { roughness: 0.55 }), [side * -0.3, -0.55, -0.72], 0],
    [box(0.18, 0.08, 0.2, COL.skin, { roughness: 0.55 }), [side * -0.34, -0.62, -0.85], 0.2],
  ];
  parts.forEach(([m, p, rx]) => {
    m.position.set(...p);
    m.rotation.x = rx;
    g.add(m);
  });
  return g;
}

/** The monitor's screen plane — its size and centre, for framing a fly-in. */
export const SCREEN_PLANE = { w: 2.5, h: 1.55, center: new THREE.Vector3(0, 1.95, -0.39) } as const;

/** Builds the studio. `screenSize` is the monitor canvas in px (16:10). */
export function buildStudio(still: boolean, screenSize: readonly [number, number] = [384, 240]) {
  const stage = new THREE.Group();

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(6, 48),
    new THREE.MeshBasicMaterial({ color: 0xffb547, transparent: true, opacity: 0.05, depthWrite: false }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.001;
  stage.add(floor);

  // Desk
  const desk = box(4.6, 0.18, 1.8, COL.wood, { roughness: 0.85, edges: 0.18, edgeColor: COL.woodEdge });
  desk.position.set(0, 0.6, 0);
  stage.add(desk);
  [[-2.05, -0.78], [2.05, -0.78], [-2.05, 0.78], [2.05, 0.78]].forEach(([x, z]) => {
    const leg = box(0.12, 1.16, 0.12, COL.metal, { roughness: 0.7 });
    leg.position.set(x, 0.06, z);
    stage.add(leg);
  });

  // Monitor
  const foot = box(0.7, 0.06, 0.42, COL.metal, { roughness: 0.4, metalness: 0.6 });
  foot.position.set(0, 0.72, -0.45);
  const pole = cyl(0.04, 0.04, 0.5, 12, COL.metal, { roughness: 0.4, metalness: 0.6 });
  pole.position.set(0, 1.0, -0.45);
  const monitor = box(2.7, 1.7, 0.1, 0x07070b, { roughness: 0.35, metalness: 0.3, edges: 0.22, edgeColor: COL.amber });
  monitor.position.set(0, 1.95, -0.45);
  const logo = box(0.18, 0.02, 0.02, COL.amber, { emissive: COL.amber, emissiveIntensity: 0.6, roughness: 0.4 });
  logo.position.set(0, 1.95 - 0.86, -0.39);
  stage.add(foot, pole, monitor, logo);

  const screenCanvas = document.createElement("canvas");
  [screenCanvas.width, screenCanvas.height] = screenSize;
  const screenCtx = screenCanvas.getContext("2d");
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.minFilter = THREE.LinearFilter;
  screenTex.magFilter = THREE.LinearFilter;
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(SCREEN_PLANE.w, SCREEN_PLANE.h),
    new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }),
  );
  screen.position.copy(SCREEN_PLANE.center);
  stage.add(screen);

  // Keyboard
  const KB_TILT = -0.06;
  const keyboard = box(1.7, 0.07, 0.55, 0x18181f, { roughness: 0.5, edges: 0.16, edgeColor: 0x3a3a4a });
  keyboard.position.set(0, 0.74, 0.6);
  keyboard.rotation.x = KB_TILT;
  stage.add(keyboard);
  const keys: THREE.MeshStandardMaterial[] = [];
  const KW = 0.1;
  const KGAP = 0.018;
  const COLS = 13;
  const totalW = COLS * (KW + KGAP) - KGAP;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < COLS; col++) {
      const k = box(KW, 0.02, KW, COL.keyTop, { roughness: 0.5 });
      const x = -totalW / 2 + KW / 2 + col * (KW + KGAP) + (row === 1 ? 0.04 : row === 2 ? -0.02 : 0);
      const z = 0.45 + row * (KW + KGAP);
      k.position.set(x, 0.795 + Math.tan(KB_TILT) * (z - 0.6) + row * 0.0013, z);
      k.rotation.x = KB_TILT;
      (k.material as THREE.MeshStandardMaterial).emissive.setHex(COL.keyShine);
      keys.push(k.material as THREE.MeshStandardMaterial);
      stage.add(k);
    }
  }

  // Mug
  const mug = cyl(0.13, 0.13, 0.24, 24, COL.mug, { roughness: 0.35, emissive: 0xff7a3a, emissiveIntensity: 0.22 });
  mug.position.set(1.45, 0.81, 0.4);
  const coffee = cyl(0.115, 0.115, 0.005, 24, 0x251812, { roughness: 0.9 });
  coffee.position.set(1.45, 0.93, 0.4);
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.075, 0.018, 10, 22, Math.PI),
    new THREE.MeshStandardMaterial({ color: COL.mug, roughness: 0.4, emissive: 0xff7a3a, emissiveIntensity: 0.18 }),
  );
  handle.position.set(1.58, 0.81, 0.4);
  handle.rotation.set(0, Math.PI / 2, Math.PI / 2);
  stage.add(mug, coffee, handle);

  // Lamp
  const lampBase = cyl(0.13, 0.13, 0.04, 16, 0x1d1d24, { roughness: 0.5 });
  lampBase.position.set(-1.85, 0.71, -0.05);
  const lampArm = cyl(0.025, 0.025, 0.6, 8, 0x1d1d24, { roughness: 0.5 });
  lampArm.position.set(-1.85, 1.02, -0.05);
  const lampHead = cyl(0.18, 0.1, 0.18, 16, 0x1d1d24, { roughness: 0.4, metalness: 0.4 });
  lampHead.position.set(-1.7, 1.32, 0.05);
  lampHead.rotation.z = -0.6;
  const lampGlow = sph(0.07, 16, 0xffd9a0, { emissive: 0xffd9a0, emissiveIntensity: 1.3, roughness: 0.2 });
  lampGlow.position.set(-1.65, 1.27, 0.1);
  const lampLight = new THREE.PointLight(0xffc88a, 0.7, 4, 1.6);
  lampLight.position.set(-1.6, 1.22, 0.16);
  stage.add(lampBase, lampArm, lampHead, lampGlow, lampLight);

  // Character
  const dev = new THREE.Group();
  dev.position.set(0, 0, 1.55);
  dev.rotation.y = -0.18;
  stage.add(dev);
  const torso = box(0.95, 0.85, 0.55, COL.hoodie, { roughness: 0.85, edges: 0.14, edgeColor: COL.hoodieDk });
  torso.position.set(0, 1.05, 0);
  const collar = box(0.85, 0.18, 0.5, COL.hoodieDk, { roughness: 0.85 });
  collar.position.set(0, 1.45, 0);
  const hood = sph(0.46, 16, COL.hoodie, { roughness: 0.85 });
  hood.position.set(0, 1.6, -0.04);
  hood.scale.set(1.05, 1.0, 1.15);
  const head = sph(0.32, 18, COL.skin, { roughness: 0.55 });
  head.position.set(0, 1.7, 0.04);
  const fringe = box(0.42, 0.06, 0.32, COL.hair, { roughness: 0.8 });
  fringe.position.set(0, 1.92, 0.1);
  fringe.rotation.x = -0.1;
  dev.add(torso, collar, hood, head, fringe);
  [-0.1, 0.1].forEach((sx) => {
    const eye = sph(0.025, 10, 0x101013, { roughness: 0.2 });
    eye.position.set(sx, 1.72, 0.31);
    const sparkle = sph(0.008, 6, 0xffffff, { roughness: 0.1 });
    sparkle.position.set(sx + 0.008, 1.728, 0.328);
    dev.add(eye, sparkle);
  });
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.025, 10, 24, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x131418, roughness: 0.4, metalness: 0.4 }),
  );
  band.position.set(0, 1.92, 0);
  band.rotation.x = -Math.PI / 2;
  dev.add(band);
  [-0.32, 0.32].forEach((sx) => {
    const can = sph(0.1, 14, 0x131418, { roughness: 0.4, metalness: 0.4 });
    can.scale.set(0.65, 1, 1);
    can.position.set(sx, 1.7, 0.04);
    const accent = sph(0.045, 10, COL.magenta, { emissive: COL.magenta, emissiveIntensity: 0.8, roughness: 0.4 });
    accent.scale.set(0.4, 0.7, 0.7);
    accent.position.set(sx, 1.7, 0.04);
    dev.add(can, accent);
  });
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  const chair = box(1.05, 0.7, 0.08, 0x14141a, { roughness: 0.6, edges: 0.2 });
  chair.position.set(0, 0.95, 0.32);
  dev.add(leftArm, rightArm, chair);

  const panels = PANELS.map((p) => {
    const g = makePanel(p.w, p.h, p.accent);
    stage.add(g);
    return g;
  });

  // Steam from the mug (in the stage, so it tilts with it)
  const steamCount = still ? 0 : STEAM_COUNT;
  const steamPos = new Float32Array(steamCount * 3);
  for (let i = 0; i < steamCount; i++) {
    steamPos[i * 3] = mug.position.x + (Math.random() - 0.5) * 0.08;
    steamPos[i * 3 + 1] = mug.position.y + 0.13 + Math.random() * 0.6;
    steamPos[i * 3 + 2] = mug.position.z + (Math.random() - 0.5) * 0.08;
  }
  const steamGeo = new THREE.BufferGeometry();
  steamGeo.setAttribute("position", new THREE.BufferAttribute(steamPos, 3));
  const steam = new THREE.Points(
    steamGeo,
    new THREE.PointsMaterial({
      size: 0.085,
      color: 0xeaf2ff,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  stage.add(steam);

  // Ambient dust (in world space — it doesn't tilt)
  const dustCount = still ? 0 : DUST_COUNT;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 9;
    dustPos[i * 3 + 1] = Math.random() * 4 - 0.2;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 5 - 1;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      size: 0.045,
      color: 0xffd9a0,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );

  return {
    stage,
    dust,
    dev,
    monitorEdge: monitor.children[0] as THREE.LineSegments<THREE.EdgesGeometry, THREE.LineBasicMaterial>,
    logoMat: logo.material as THREE.MeshStandardMaterial,
    lampGlowMat: lampGlow.material as THREE.MeshStandardMaterial,
    torso,
    head,
    hood,
    leftArm,
    rightArm,
    keys,
    lampLight,
    panels,
    mugPos: mug.position.clone(),
    steam: { geo: steamGeo, count: steamCount },
    dustInfo: { geo: dustGeo, count: dustCount },
    screen: { ctx: screenCtx, tex: screenTex, mat: screen.material as THREE.MeshBasicMaterial },
  };
}

/** Disposes every geometry, material and texture under a root. */
export function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    mats.forEach((mat) => {
      (mat as THREE.MeshBasicMaterial).map?.dispose();
      mat.dispose();
    });
  });
}