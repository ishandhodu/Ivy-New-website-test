import * as THREE from "three";

import { LEAF_PATH, LEAF_VEIN_POINTS } from "@/lib/brand";

/**
 * The Ivy Devs leaf as an extruded, bevelled solid — the chrome mark at the end
 * of the showreel (`target-star.tsx`).
 *
 * Geometry follows the GetLayers "SVG to 3D" tool's recipe (getlayers.ai/tools/
 * svg-to-3d): extrude the outline with the vein "Y" as a hole, an adaptive
 * bevel clamped below the hole's width, centre + scale into a fixed box, flip
 * SVG's y-down to three's y-up (and fix the winding that flip inverts), then
 * flat cap normals with smoothed bevel/wall normals. Its r158-pinned material
 * and bloom spec are NOT used — the scene keeps the template's chrome material,
 * environment and lights, so the look matches the rest of the showreel.
 */

/** Parse LEAF_PATH (M / C / L / Z) into a THREE.Shape, in SVG units. */
const leafShape = () => {
  const shape = new THREE.Shape();
  for (const [, cmd, args] of LEAF_PATH.matchAll(/([MCLZ])([^MCLZ]*)/g)) {
    const n = args.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
    if (cmd === "M") shape.moveTo(n[0], n[1]);
    else if (cmd === "L") shape.lineTo(n[0], n[1]);
    else if (cmd === "C") shape.bezierCurveTo(n[0], n[1], n[2], n[3], n[4], n[5]);
    else shape.closePath();
  }
  const vein = new THREE.Path();
  LEAF_VEIN_POINTS.forEach(([x, y], i) => (i === 0 ? vein.moveTo(x, y) : vein.lineTo(x, y)));
  vein.closePath();
  shape.holes.push(vein);
  return shape;
};

/** Smallest dimension of the vein hole (its stroke width), in SVG units. */
const VEIN_WIDTH = 20;
/** Target box the mesh is scaled into (tool units). */
const BOX = 200;
/** Extrusion depth + bevel in tool units. The tool's default depth is 60; at
 *  the showreel's close final framing that read as a chrome slab whenever the
 *  leaf turned edge-on, so it is thinner here — a coin, not a block. */
const DEPTH = 30;
const BEVEL = 4;

export function createLeafGeometry(): THREE.BufferGeometry {
  const shape = leafShape();

  const pts = shape.getPoints(16);
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const sourceSize = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const k = BOX / sourceSize;

  const bevelSize = Math.max(0.18 / k, Math.min(BEVEL / k, VEIN_WIDTH * 0.38));
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: DEPTH / k,
    bevelEnabled: true,
    bevelSize,
    bevelThickness: bevelSize * (2.4 / 1.45),
    bevelOffset: -0.2 * bevelSize,
    bevelSegments: 32,
    curveSegments: 20,
    steps: 2,
  });

  geometry.center();
  geometry.scale(k, -k, k);

  // The negative y-scale mirrored every triangle: swap two corners back so
  // faces point outwards again. ExtrudeGeometry is non-indexed.
  const pos = geometry.getAttribute("position") as THREE.BufferAttribute;
  const uv = geometry.getAttribute("uv") as THREE.BufferAttribute | undefined;
  for (let i = 0; i < pos.count; i += 3) {
    for (const attr of uv ? [pos, uv] : [pos]) {
      const size = attr.itemSize;
      for (let c = 0; c < size; c++) {
        const a = attr.array[(i + 1) * size + c];
        (attr.array as Float32Array)[(i + 1) * size + c] = attr.array[(i + 2) * size + c];
        (attr.array as Float32Array)[(i + 2) * size + c] = a;
      }
    }
  }
  pos.needsUpdate = true;

  // Normals: caps forced flat (0,0,±1); everything else gets angle-weighted
  // face normals averaged per welded position — smooth bevels and walls that
  // don't bleed into the caps.
  const normals = new Float32Array(pos.count * 3);
  const accum = new Map<string, THREE.Vector3>();
  const key = (v: THREE.Vector3) => `${Math.round(v.x * 1e4)},${Math.round(v.y * 1e4)},${Math.round(v.z * 1e4)}`;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const faceN = new THREE.Vector3();
  const isCap: boolean[] = [];
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    faceN.subVectors(c, b).cross(new THREE.Vector3().subVectors(a, b)).normalize();
    const cap = Math.abs(faceN.z) > 0.94;
    isCap.push(cap);
    if (cap) continue;
    const corners = [a, b, c];
    corners.forEach((v, j) => {
      const e1 = new THREE.Vector3().subVectors(corners[(j + 1) % 3], v).normalize();
      const e2 = new THREE.Vector3().subVectors(corners[(j + 2) % 3], v).normalize();
      const angle = Math.acos(THREE.MathUtils.clamp(e1.dot(e2), -1, 1));
      const k2 = key(v);
      const sum = accum.get(k2) ?? new THREE.Vector3();
      sum.addScaledVector(faceN, angle);
      accum.set(k2, sum);
    });
  }
  for (let f = 0; f < isCap.length; f++) {
    for (let j = 0; j < 3; j++) {
      const i = f * 3 + j;
      a.fromBufferAttribute(pos, i);
      if (isCap[f]) {
        b.fromBufferAttribute(pos, f * 3);
        c.fromBufferAttribute(pos, f * 3 + 1);
        const z = new THREE.Vector3().fromBufferAttribute(pos, f * 3 + 2);
        const n = new THREE.Vector3().subVectors(z, c).cross(new THREE.Vector3().subVectors(b, c));
        normals.set([0, 0, Math.sign(n.z) || 1], i * 3);
      } else {
        const n = (accum.get(key(a)) ?? new THREE.Vector3(0, 0, 1)).clone().normalize();
        normals.set([n.x, n.y, n.z], i * 3);
      }
    }
  }
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}
