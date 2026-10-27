/**
 * Brand mark — the Ivy Devs pointed three-lobed ivy leaf, as drawn in the
 * owner's neon logo.
 *
 * The single source of truth for the flat logo geometry, shared by the generated
 * icons (`app/icon.tsx`, `app/apple-icon.tsx`), share images
 * (`app/opengraph-image.tsx`, `app/twitter-image.tsx`) and the chrome 3D leaf
 * (`components/3d/leaf-geometry.ts`). Mirrors `public/assets/brand/leaf.svg`
 * (with veins) and `leaf-solid.svg` (silhouette only, used as the sphere mask).
 * The outline is `NEON_LEAF.path` below (traced from the logo, 520 x 560 px
 * space, y down); the veins are the logo's Y — midrib and two side veins — cut
 * out of the silhouette, stopping short of the cusp so the lobes stay joined.
 */
export const LEAF_VIEWBOX = "28 28 464 416";

/** Leaf outline — one closed path (SVG units, y down). Same as `NEON_LEAF.path`. */
export const LEAF_PATH =
  "M260 40 C 300 95, 340 170, 358 240 L 482 228 C 485 300, 450 400, 360 428 C 318 436, 276 410, 260 378 C 244 410, 202 436, 160 428 C 70 400, 35 300, 38 228 L 162 240 C 180 170, 220 95, 260 40 Z";

/**
 * The veins as ONE closed "Y" polygon (central stem + two side branches), so
 * it can be cut out of the silhouette — as an SVG mask in the 2D marks and as
 * a hole in the extruded 3D leaf (overlapping separate holes can't be
 * triangulated). Half-width 10 units: wide enough to read at favicon size and
 * to survive the 3D bevel.
 */
export const LEAF_VEIN_POINTS: readonly (readonly [number, number])[] = [
  [270, 356],
  [270, 351.3],
  [432.3, 275],
  [423.7, 257],
  [270, 329.2],
  [270, 78],
  [250, 78],
  [250, 329.2],
  [96.3, 257],
  [87.7, 275],
  [250, 351.3],
  [250, 356]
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

/** The flat mark in the logo's green (`leaf.svg` with the fill baked in) — a plain
 *  image, for the header and footer tiles. */
export const NEON_MARK = "/assets/brand/leaf-neon.svg";

/** Brand palette for generated imagery (kept in sync with `globals.css`). */
export const BRAND = {
  background: "#000000",
  paper: "#f5f1ec",
  violet: "#9a73f0",
  /** Deep ocean blue — the icon tile's glow (the hero gradient's blue). */
  blueDeep: "#0a2550",
  /** The neon logo's tube colour and its halo. */
  neon: "#7dff9c",
} as const;
