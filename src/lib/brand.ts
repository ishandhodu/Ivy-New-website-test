/**
 * Brand mark — the Ivy Devs three-lobed ivy leaf.
 *
 * The single source of truth for the logo geometry, shared by the generated
 * icons (`app/icon.tsx`, `app/apple-icon.tsx`), share images
 * (`app/opengraph-image.tsx`, `app/twitter-image.tsx`) and the chrome 3D leaf
 * (`components/3d/leaf-geometry.ts`). Mirrors `public/assets/brand/leaf.svg`
 * (with veins) and `leaf-solid.svg` (silhouette only, used as the sphere mask).
 * The outline is the one from ivy-dev.com's `favicon.svg`.
 */
export const LEAF_VIEWBOX = "4 13 192 192";

/** Leaf outline — one closed path of eight cubic curves (SVG units, y down). */
export const LEAF_PATH =
  "M100 18 C 122 28, 140 52, 138 78 C 162 70, 184 84, 180 108 C 178 130, 158 142, 140 138 C 142 162, 124 188, 100 200 C 76 188, 58 162, 60 138 C 42 142, 22 130, 20 108 C 16 84, 38 70, 62 78 C 60 52, 78 28, 100 18 Z";

/**
 * The veins as ONE closed "Y" polygon (central stem + two side branches), so
 * it can be cut out of the silhouette — as an SVG mask in the 2D marks and as
 * a hole in the extruded 3D leaf (overlapping separate holes can't be
 * triangulated). Half-width 5 units: wide enough to read at favicon size and
 * to survive the 3D bevel.
 */
export const LEAF_VEIN_POINTS: readonly (readonly [number, number])[] = [
  [95, 186],
  [105, 186],
  [105, 127],
  [138.3, 109.4],
  [133.7, 100.6],
  [105, 115.7],
  [105, 94],
  [95, 94],
  [95, 115.7],
  [66.3, 100.6],
  [61.7, 109.4],
  [95, 127],
];

/** The vein polygon as an SVG path `d`. */
export const LEAF_VEIN_PATH = `M${LEAF_VEIN_POINTS.map(([x, y]) => `${x} ${y}`).join(" L")} Z`;

/**
 * The neon logo (2026-10-25) — the pointed three-lobed leaf drawn as a lit
 * outline over "IVY DEVS". Raster art only (`/assets/brand/logo-neon-leaf.png`
 * and `logo-neon-wordmark.png`, cropped from the owner's 1024 px master); this
 * outline is traced from that leaf crop, in its pixel space (520 × 560, y down),
 * for geometry that has to match it — the glass leaf in the hero.
 */
export const NEON_LEAF = {
  leaf: "/assets/brand/logo-neon-leaf.png",
  wordmark: "/assets/brand/logo-neon-wordmark.png",
  /** Crop sizes, px — the images' intrinsic sizes. */
  leafSize: [520, 560] as const,
  wordmarkSize: [420, 110] as const,
  /** Outline: tip, upper edges, the two notches, the side lobes, the cusp. */
  path:
    "M260 40 C 300 95, 340 170, 358 240 L 482 228 C 485 300, 450 400, 360 428 C 318 436, 276 410, 260 378 C 244 410, 202 436, 160 428 C 70 400, 35 300, 38 228 L 162 240 C 180 170, 220 95, 260 40 Z",
} as const;

/** Brand palette for generated imagery (kept in sync with `globals.css`). */
export const BRAND = {
  background: "#000000",
  paper: "#f5f1ec",
  violet: "#9a73f0",
  violetDeep: "#34146e",
  /** The neon logo's tube colour and its halo. */
  neon: "#7dff9c",
} as const;
