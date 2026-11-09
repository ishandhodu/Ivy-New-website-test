---
tags: [frontend, page, stable]
updated: 2026-11-09
---

# Work Page — `/work`

`WorkView` (`src/views/work.tsx`, Server Component) inside `SubPageLayout`.
Content: `src/data/content/projects.ts` (20 builds — 4 client + 16 concepts in the data, shown together without a client/concept split,
always labelled) and `testimonials.ts`. ADR: [[decisions-log]] ADR-0026.

| Section | File | GetLayers source |
|---------|------|------------------|
| Hero | `views/work/work-hero.tsx` (client) | composition `gring-x-hero` + gradient **Demilune** (`components/3d/demilune-gradient.tsx`) — headline high-left, ruled bottom band: body + CTA left. (The metric grid was dropped 2026-10-25, ADR-0032.) |
| Project wall | `views/work/project-wall.tsx` (section) + `work-wall.tsx` (canvas host) + `board-engine.ts` (engine) + `project-sheet.tsx` (dialog) | Image Motion tool preset **`rf-motif-board` "Endless Board"** in composition **`stride-works`** (ADR-0032). A full-bleed dark stage: every build's screenshot tiled into an endless shuffled board (Canvas 2D, engine ported verbatim + marked `OURS` hooks) drifting up-left on the shared ticker, paused off-screen. Drag pans on any axis (touch: sideways only, `touch-pan-y`) with flick inertia; the drift eases to 12 % while the pointer is over it; the tile under the pointer lifts (spring) over a veil with an accent ring. The foot row names the last-hovered build (`07 / 20`, name, tag, "View project"); a click on a tile, the button, a chip, or `/work#<slug>` opens it in `ProjectSheet` — a native modal `<dialog>` (screenshot, category, summary, days · stack, Visit site / Site offline, and "Read the case study" → `/work/<slug>` for the four client builds, ADR-0048), spring in/out with the panel fade as a mask, Esc/backdrop/close all play the exit, page scroll held while open. The canvas is `aria-hidden`; the chip row under the stage lists all 20 as buttons. Phone (ADR-0039): heading above a 60svh stage (bottom scrim 7rem, was 13rem), the preset's `scaleIntensity` 0.2 (≈ three columns, the desktop wall's density; portrait tablets ≥ 640 px keep 0.13), the chip row is one swipeable line (`overflow-x-auto`, edge mask) and the focused chip glides to its middle (a `SpringValue` driving `scrollLeft`; a wrapped row has nothing to scroll). Drift and engine maths unchanged. Reduced motion: still board (t 0.12), drag + hover still redraw. Textures: `utils/media/load-image.ts` (optimizer WebP ~640 px). |
| Testimonials | `views/work/testimonial-coverflow.tsx` + `testimonial-card.tsx`, `coverflow-geometry.ts` | section **Slider Spectra** — one fractional position drives every card (shortest wrap offset, the source's tilt/shrink/fade values); release glides to a whole card; autoplay 3.2 s pauses on hover (a real mouse only — `pointerType === "mouse"`; iOS's emulated mouseenter used to stop it for good after a tap), drag, hidden tab, off-screen and keyboard focus, with a play/pause button (WAI-ARIA carousel). Quotes verbatim in `<blockquote>` + `<figcaption>`, initials avatars, "See the build" → `/work#<slug>` (opens that project's sheet). One accent halo (not per-card hues). |
| Footer | `components/common/site-footer.tsx` | composition `lumora-footer` |

JSON-LD: an `ItemList` of `CreativeWork` .

Phone sizing (ADR-0039): hero `min-h-[78svh]` (was a mostly empty `lvh`),
testimonials section not forced to a full screen and the card's height ratio
1.36 (`--ratio`, read by `COVERFLOW_VARS`; 1.18 elsewhere) so the longest quote
fits.

The testimonial coverflow uses `views/work/use-drag-spin.ts` (drag → inertial
spin hook) and `views/work/carousel-button.tsx` (`CarouselButton`, `CarouselGlyph`).

**Demilune port notes.** Shader verbatim apart from the GLSL header lines three
needs; the two-pole cursor follower (0.085 / 0.035, frame-rate normalised),
`flow` 0.9, 1.1 s opacity fade-in (react-spring). Tint: the raw style map put a
paper-white hotspot behind the headline (~0.9:1), so the ramp stays violet —
bg `#000000`, A `#040209`, B `#150c2d`, C `#2d1b60`, D `#664bb8`, glow 0.28 —
measured ≥ 5.55:1 against paper text. Material is an instance passed by
reference (R3F copied the JSX `uniforms`; the field stood still until fixed).
Reduced motion: time frozen, `frameloop="demand"`.

**ApplyWise is offline** (Oct 2026: TLS expired 1 Aug, Vercel deployment
gone) — `offline: true` in `projects.ts`; flip it once redeployed.

## Related
[[home-page]] · [[services-page]] · [[contact-page]]

> [!note] 2026-10-25 (ADR-0031)
> The filterable archive (and its client/concept framing) was removed so the page
> doesn't read as "four clients and sixteen mockups". Copy never calls a concept
> "client work"; the four real client builds keep their `summary` and sit first.
