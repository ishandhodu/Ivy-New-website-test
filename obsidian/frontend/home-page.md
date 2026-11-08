---
tags: [frontend, page, stable]
updated: 2026-10-28
---

# Home Page — Ivy Devs Showreel ("The internet is being rebuilt")

The landing page on route `/`, a **1:1 rebuild** of a vanilla scroll-driven
WebGL showreel on this starter's spring + R3F stack. `HomeView`
(`src/views/home.tsx`) is a Server Component composing the fixed nav and the
scroll stage; all motion/3D lives in client leaves. ADR: [[decisions-log]]
ADR-0016. Replaces the former "Flourish with Laurin" page.

## Ivy Devs rebrand (2026-10-25, ADR-0025)

Same choreography, timeline and performance work; new content and mark.
Content: `src/data/content/home.ts` (moved from `mocks/`, ADR-0028).

| Piece | Now |
|-------|-----|
| Brand mark | The neon logo's pointed leaf (`lib/brand.ts`, ADR-0036 — header, footer, sphere, chrome end-leaf, icons all share it). `public/assets/brand/leaf.svg` (veins cut out) is the header logo and the sphere's white logo; `leaf-solid.svg` is the sphere's reveal **mask** (a vein cut-out would slice bands through the reveal). The **neon logo** (`NEON_LEAF` in `lib/brand.ts`: `logo-neon-leaf.png` + `logo-neon-wordmark.png`, and the traced outline `NEON_LEAF.path`) is the loader mark and the hero glass leaf's shape (ADR-0033). |
| `IntroLoader` | **Desktop: the studio film** (ADR-0038, `components/3d/studio-reveal.tsx`): the contact page's Studio Scene switches on out of the dark, the coder types a few lines, hits Enter (build bar, glitch, cut to black), the room swings amber → neon green, the logo flickers on on the monitor and the chair spins aside, then the camera flies into the screen (FOV 36 → 60) until it fills the viewport. At the handoff the DOM logo fades in over the identical pixels (the film draws its monitor logo onto the DOM images' measured rects) and the canvas fades out; then the usual exit. ~4 s; click or any key skips to the fly-in. The timeline holds on the dark opening frame until the scene draws smoothly and the tab is visible (ADR-0043). Falls back to the neon sign if the film's chunk hasn't arrived in 4 s of visible time, or if it throws (`FilmBoundary`). **Phones and reduced motion:** the **neon logo switching on** (ADR-0033): the owner's logo, cropped into leaf + wordmark (`NEON_LEAF`, keyed to transparency), flickers on like a neon sign — leaf, then wordmark — over a green `--neon-glow` bloom. Plays only on a hard load of `/`: if the loader store is already `revealed` (a client-side return, or a visit from a sub-page via `LoaderRelease`) it skips straight to done. |
| `SiteHeader` | Moved to `components/common/` (shared with sub-pages); `next/link`, `aria-current`, logo → `/`. Nav: Work · Services · Contact; CTA "Book a call" → `/contact`. |
| `HeroCard` | "The internet is / being rebuilt."; rotated label "See what we've built"; buttons are real links from content (`bottomBlock.links` → `PillLink`); social proof = local initials chips + `trustLine` (pravatar removed). Images from `hero.images` (`front` = `glass-leaf-v2.jpg`, a still of the glass leaf — the preloaded LCP and the robot form's image). |
| `CatalistCard` | Product cards: Footy Up (dark — its site is dark) and Outfittr (light) — portrait captures of the live sites (`card-footyup.jpg`, `card-outfittr.jpg`, 1640×2420) under a scrim, monogram logo tile. Image path comes from content (`image`), not the stage. (ApplyWise was planned for the dark card; its site is offline — see [[work-page]].) |
| `SphereCard` | "Software / with a / pulse" + the AI-agency body copy; props `mask` + `logo` replace `star`. |
| Parallax grid | 14 project screenshots (`content.gridImages`, from `projects.ts`) — the camera flight flies through the archive. `GRID_ITEMS` is now geometry-only; the stage pairs tile `i` with `gridImages[i]`. Still optimizer WebP as `background-image`. |
| `Portfolio` | The three live client builds (Footy Up, Eastwick, Outfittr) as recorded scroll-throughs of the live sites (1600×1000 H.264, ≤3 MB, ~10 s; capture scripts were one-off, kept out of the repo) (`portfolio-<slug>.mp4` + poster `.jpg`), tag line `client · discipline · Built in N days`, a "Visit site →" link, scrims, a visually hidden `<h2>`. `video` is optional (poster-only fallback). |
| Target block | `TargetStar` now renders a **chrome extruded ivy leaf** (`components/3d/leaf-geometry.ts`, GetLayers SVG-to-3D geometry recipe) on a turntable, in the template's unchanged chrome material/env/lights. `model.glb` is gone. |
| `CtaBlock` | "Ready to build / what comes next?" → `PillLink` to `/contact`. Carousel CTA "See all 20 builds" → `/work`. |
| `RobotHome` | Mirrors all of the above as static sections (same copy, D-016). |

## Palette — logo green + blue (2026-10-25, ADR-0035)

The homepage is no longer violet: every scene is retuned to the neon logo's
green (`#7dff9c`) over ocean blues — navy at the top, blue through the middle,
teal and a mint glow at the bottom. Green is rationed to glows and highlights;
blue carries the large areas.

| Scene | Now |
|-------|-----|
| `HeroGradient` | night navy → ocean blue → teal → mint hotspot (same blob layout). |
| `GlassLeaf` | Backdrop is the gradient behind the card (navy → blue → teal, inverted through ACES so it renders as the hero's colours); blue rim light and ambient; blue-white softbox. |
| `TargetStar` | Final-block backdrop uses the hero palette. |
| `FlameBackground` | Blue curtains, green crests (northern lights). |
| `ParticleSphere` | Blue at the bottom, logo green at the top, mint-white edge. |
| `SphereCard` face | `--card-ivy`: mint → green → ocean blue → navy. |

Sub-pages (`/work`, `/services`, `/contact`) keep the violet `--accent` for now.
Stills captured from the shaders were re-shot: `glass-leaf-v2.jpg` (new name so
image-optimizer caches can't serve the violet one) and
`robot/hero-gradient-{desktop,mobile}.webp`.

## First-visit tour (2026-10-25, ADR-0030)

The page ends on the CTA with no footer, so visitors read it as the end of the
site and never find Work / Services / Contact. Two handwritten beats (Caveat,
`font-hand`), copy in `homeContent.tour`, both fixed overlays at the stage root
(outside the 3D transform):

| Beat | Component | When |
|------|-----------|------|
| Hello | `views/home/tour-hello.tsx` | First visit only (`localStorage` `ivy-tour-hello-seen`; `?tour` forces it). ~1.1 s after the loader has lifted, only if the page is at the top. Fades via `tourHelloFade` (2x faster than `heroContentFade`) so it clears before the card turns. |
| Handoff | `views/home/tour-handoff.tsx` | Every visit. `useTour().handoff` flips at `tourHandoff` (p7 >= 0.9); after 500 ms the note appears and `ScribbleArrow`s draw to each `[data-tour-target]` in the header (the three nav links, at every width). Scrolling up fades and unmounts it, so it redraws next time. |
| Scroll cue | `views/home/scroll-cue.tsx` | Every visit, every width; on a phone it greets the visitor arriving from `/welcome` (the loader is already `revealed`). 400 ms after the loader has lifted. A small frosted-glass pill: a mouse with a rolling wheel dot (hidden on `pointer-coarse`), "Scroll down to continue" (`homeContent.tour.cue`), cascading chevrons, a faint `--neon-glow` halo, a sheen, a magnetic lean (mouse only). Placement is measured from the hero at the top. At `xl` and up it sits on the hero buttons' row (`[data-scroll-cue-anchor]`), centred on the screen, or just right of the buttons. Narrower, phones included, it sits 16 px above the hero copy (`[data-scroll-cue-copy]`), centred on it. Tap/click/Enter nudges 25 vh through Lenis. Fades via `scrollCueFade` (6x phase 1) and stops taking pointer events; returns at the top. z 45, under the cookie banner (z 50). Added 2026-11-08, ADR-0046. |

Robots never see it (the robot form renders `RobotHome`). Fades are drawn with
`fadeMask`; landmarks are `aside`s named "Welcome note" / "Where to next".

## Phones: the showreel is left as built (ADR-0040)

The phone layer (ADR-0039) does **not** reach inside the showreel. A first pass
retuned its phone layout (flight tile shape, portfolio phone clips and card
shape, card-face text, sphere copy width, final-leaf position, CTA placement)
and the owner read it as the scroll animation being broken on his iPhone, so on
2026-10-27 every showreel file went back to its `e5b9b08` state. What phones get
on `/` beyond desktop's choreography is outside the scroll animation:

| Where | Phone change |
|-------|--------------|
| Header | The inline Work / Services / Contact bar (every page, ADR-0039). It does **not** hide on scroll on `/` (sub-pages only). |
| Hero headline | `max-sm:pt-[3.5rem]`, so the wider link bar doesn't cover "The internet is"; the hello note sits at 19vh to clear it. Static first screen only. |
| Aurora canvas | `pointerEvents: "none"` on the R3F canvas (`flame-background.tsx`): its wrapper's default `pointer-events: auto` beat the parent's `pointer-events-none`, so the full-screen overlay swallowed taps meant for the hero and final-block buttons (all sizes). |

Do not change the showreel's geometry, timeline, scenes or cards for phones
without the owner asking for that specific change.

**Phone load (ADR-0041).** Two loading changes, invisible in the showreel itself:
- The camera-flight tiles on portrait phones are static 1280-px WebPs
  (`gridImagesPhone` → `public/assets/work/tiles/`), not the optimizer's 2560-px
  output. The stage decodes them up front and reports `tiles` warm.
- The **neon-sign loader** (phones, reduced motion) lifts only once the stage is
  ready:
  - all five scenes' `<Prewarm name>` have reported (`use-stage-warm.ts`)
  - the tiles are decoded
  - 15 consecutive frames come in under 40 ms (or 2.5 s after warm), with a 15 s
    hard cap
  - While it waits, a neon hairline under the wordmark fills.
- Desktop's film loader is unchanged.

**Phone entry (ADR-0042).** A phone's fresh open of `/` now goes through the
welcome screen first ([[welcome-page]]). The proxy redirects it to `/welcome`,
which counts down about 5 s while it downloads this page's route, scene chunks
and first-screen images, then arrives here in-site. So on phones `IntroLoader`
is skipped (`revealed` is already set) and the stage mounts from cache, exactly
like a visit from another page. Nothing in this page changed for it. Keep the
welcome screen's warm-up `sizes` in step with `hero-card.tsx` and
`catalist-card.tsx`, and new scenes in step with `preloadShowreelScenes`.

## The model — one scroll, one spring

The whole experience is a single tall scroll **track** (`TRACK_VH = 2000vh`)
with a sticky `h-screen` stage. A **single `ProgressTrigger`** (off the track,
`start="top top"` `end="bottom bottom"`) scrubs **one** spring `p` (0→1) via
imperative `useSpring({ immediate: true })`. Every animated value is a pure
function of `p` in `src/utils/showreel/timeline.ts` (a faithful port of the
original `updateScroll()`), consumed as `p.to(selector)`. The original's
2200vh-physical → 5500vh-virtual scroll compression (`SCROLL_COMPRESS = 0.4`) is
reproduced inside the timeline (`vScroll`, `gp`, phase progresses).

## Scenes (`src/views/home/`)

| Component | Notes |
|-----------|-------|
| `IntroLoader` | **Immersive intro** (`views/home/intro-loader.tsx`, `z-200`). A `mode` chosen after mount (`pending` on the server, so hydration agrees): `film` on desktop (≥ 768 px, fine pointer, motion on) mounts the lazy `StudioReveal` behind the logo layer, and its `onHandoff` lights the DOM logo, fades the canvas and sets `lit` (no `minDuration` — the film paces itself; its 9 s cap restarts at the film's first frame, and the fallback to the sign fires only if the chunk never arrived — ADR-0043); `flicker` everywhere else, or after a film fallback, is the neon sign below. The neon sign: the flicker (opacity steps on one `useSpringValue` per tube, duration configs) starts only once both logo images have loaded (`onLoad`, so a cold optimizer cache never flickers an empty frame), over a green bloom that follows the leaf (opacity-only — rasterised once). The curtain lifts after `minDuration` (2.6 s) **and** the flicker + a 450 ms lit beat, capped at 9 s; reduced motion: no flicker, ~0.7 s. No `loop` springs (the old turning leaf had one — it hung the page under `skipAnimation`). Once ready it flips `useLoaderStore.ready`, accelerates the star away and **lifts + cross-fades** the overlay out, then unmounts. Spring-only, freezes Lenis scroll, reduced-motion-aware. The exit's `onRest` flips a `revealed` flag; `SiteHeader` fades its nav in on that (self-contained spring) so the fade plays on the fully-revealed page. The **stage is not opacity-gated** — it renders at full opacity *under* the opaque loader so its WebGL scenes warm up (shaders compile, first frames draw) during the intro, and is simply **uncovered** as the loader lifts. Fading the stage in would re-composite the live WebGL surface every frame for ~900ms at the reveal (a visible hitch). The stage also **mounts client-only** (returns `null` until a `mounted` effect fires) to avoid react-spring SSR hydration mismatches — see ADR-0022. |
| `SiteHeader` | Fixed, opaque **segmented** bar (8px, no shadow). Each item is its own tile 1px from the bar edges/neighbours (base shows as hairlines): square logo tile (black, with the green `leaf-neon.svg` mark), **equal-width** link tiles, black **CTA** on the right (`home.ts` `headerCta`). Logo spins 90° on `Hover`; links fade on `Hover` (no CSS transitions). Click-through header, interactive bar. **Self-reveals** its `<nav>` bar (opacity + small `translateY`) once `useLoaderStore.revealed` flips — the fade is on the normal-flow nav, **not** a wrapper around the fixed `<header>` (which would snap, not animate). **Responsive:** the link row shows at every width. Phones (< 640 px) get smaller tiles (58 px links, 12 px type, tighter CTA), a 307 px bar that fits 320–430 px screens, because a menu behind an icon went unnoticed (ADR-0039, replacing the ADR-0024 menu toggle and dropdown). |
| `ShowreelStage` | **The orchestrator.** Owns `p` + the `ProgressTrigger`. Renders the fixed **pinned corner aurora** overlay (`FlameBackground`, alpha, `z-30`; ADR-0018; its Canvas is `pointerEvents: "none"` — R3F's wrapper defaults to `auto` and would block the hero buttons), the sticky scene (`[perspective:1500px]` → `camera-rig` → `carousel` of 4 cards, cosine **z-sorted**), the white→dark backdrop, the marquee, a **carousel CTA** button pinned under the cards (sibling overlay of the 3D scene; appears the instant the hero card snaps vertical via `carouselCtaReveal`, sits `bottom-[2vmin]` to mirror the header offset; content `home.ts` `carouselCta`), the parallax grid, the target block, and the fixed `Portfolio`. |
| `HeroCard` | Carousel slot 1. `HeroGradient` shader bg (cursor parallax; tuned for perf — `dpr={1}` + `frameloop="demand"` ~36fps, see [[tech-stack]]); top-left headline sized to the marquee that descends + blurs out on scroll (`ScrollLetters`); a paired image card that **floats over the headline** (`z-[6]`, `[perspective]`) with a **cursor-driven 3D tilt** (`useSpring` + window `pointermove`, faded by `heroTiltFade`) and pans + grows to fully cover the card; rotated "Browse our templates" label (`z-[7]`, **above** the image so it reads over the carousel face). Front face = the **glass ivy leaf** (`GlassLeaf`, ADR-0033) over its poster `glass-leaf-v2.jpg`; at rest the card sits **right of the headline** on landscape screens (`geo.heroLeafXVw`, 16vw; 0 on portrait, where the card is near full-width) and its edges are **feathered** into the gradient (`heroSliderMask(p)`, no shadow) — both ease out over phase 1 so the card is centred and solid before it flips (ADR-0035); the canvas is held at a fixed size (the larger of the card's rest and flipped boxes) so the scrubbed resize only crops it. The flipped/carousel face = `hero-image-2.png` (green). The headline + bottom content block fade out on scroll via `heroContentFade` (opacity only, absolutely positioned → no layout shift). |
| `CatalistCard` | Slots 2 (dark) & 3 (light) — the "Catalist" product UI mockups, full-bleed image + overlaid chrome. Logo chip = a **white tile with a brand sparkle icon** (no glow). The light card's copy is light (`text-paper`/`text-white`) so it reads on the dark lower half. |
| `SphereCard` | Slot 4. Carousel face = **green-blue** mesh gradient (`--card-ivy`) + product chrome (pill + url + heading, like cards 2/3). A star-masked **black** panel (`300vw`) grows `8→1508vmin`, revealing `ParticleSphere` (boosted bloom, DPR `[2,3]` so the CSS-upscaled scene stays crisp) + a white star logo on black (the panel covers the green-blue face as it opens); supporting copy (`sphere.body`) fades in bottom-left; the blue-green corner aurora glows around it. Once open, the sphere **grows** (`sphereScale`) while the **logo shrinks** (`sphereCollapse`); then the particles softly **dissolve** (`sphereDisperse` → `uDisperse`, a live getter so it reassembles on scroll-back) into the portfolio handoff. Block heading rises into focus. Panel + inner-scene **counter-scales** keep the masked content optically stable. |
| `Marquee` | Seamless services strip — content rendered twice, translated 0→-50% on an infinite **react-spring loop** (replaces the source CSS `@keyframes`). |
| `Portfolio` | **Fixed** section — **no header** now, just the horizontally scrolling video cards (max-pan measured from the track); flies up, scrolls, then exits left with scale. Sits on the shared pinned aurora (no background of its own). The fixed section gets generous top/bottom padding (`pt-[9vmin]`/`pb-[8vmin]`) so the shorter cards clear the centred header. Each card: **one tag line** (`client · year · discipline`) at the top and the one-word case **title** at the bottom at the section-H1 scale (`text-[7vw]`, `leading-[0.95]`, `tracking-[-0.03em]`, `capitalize`). The clips are multi-MB, so each `<video>` only mounts (and downloads + autoplays) once the section enters its scroll range — gated by the `portfolio` flag in `sceneVisibility(p)` (`active` prop) to keep them out of the initial page load. Each card + video is pinned to a stable GPU layer (`translateZ(0)` + `backface-visibility:hidden`) so the horizontal pan composites cleanly without re-raster flicker; the component is `React.memo`-wrapped. |
| `CtaBlock` | Call-to-action overlaid on the final chrome-star block (which also carries a **solid white margin band** — a `4vmin` white area (transparent centre) with rounded inner corners like the hero card, matching the hero stage's `p-[4vmin]` white margin; implemented as a `border-[8vmin]` ring overhanging the block by `-4vmin` so the rounded outer corners clip square (band still reaches the screen corners) while the `3vmin` inner radius shows — revealed almost at the very end via `finalFrameReveal`) — two-line `<h2>` (hero-H1 scale `text-[7vw]`; second line `headingFaded` at `opacity-40`, like the hero subtitle) + sub + a real `<a>` button, left-aligned (star sits to the right). Fades + rises in via `ctaReveal(p)` as the camera flies in. Content from `home.ts` `cta`. |

3D scenes (`src/components/3d/`, all R3F): `hero-gradient` (hero card bg +
cursor parallax), `particle-sphere`, `target-star`, and `flame-background`
(restyled to the shared "northern lights" **corner aurora** — alpha overlay
pinned at `z-30` behind the sphere + portfolio; ADR-0018). GLSL ported from the
source; DPR capped `[1,2]`. See [[tech-stack]].

**Performance (ADR-0017).** Five canvases mount at once, so two safeguards keep
scrolling smooth: every `<Canvas>` sizes its buffer from the **layout box**
(`resize={{ offsetSize: true, scroll: false }}`) so CSS-transform zoom can't
balloon the framebuffer; and each scene takes an `active` prop that gates its
`frameloop`, computed by `sceneVisibility(p)` in the timeline and committed (on
flag-flips only) by `ShowreelStage`, so off-screen scenes stop rendering.

## Conventions applied & exceptions

- **Tokens, not values** — colours/surfaces/fonts/radii from `globals.css`
  (ADR-0016). The bespoke proportional sizing is viewport-unit based
  (`vmin`/`vw`/`vh`) via arbitrary utilities, matching the original.
- **Spring-only DOM motion** — `ProgressTrigger` + `useSpring`, `Hover`, and a
  react-spring marquee loop. No CSS transitions/keyframes.
- **Text-engine exception** — the hero title and sphere block heading are
  scroll-scrubbed while pinned (where `TextEngine` viewport triggers can't
  reach), so they use the `ScrollLetters` helper driven by the global `p`. See
  ADR-0016 §4.
- **Server-first** — `HomeView` is server; interactivity is in `"use client"`
  leaves. Content flows from `src/data/mocks/home.ts` via props.
- **Assets** — `public/assets/showreel/` (images, videos, `model.glb`,
  `star.svg`); the parallax-grid cards pull from `public/assets/grid-images/`
  (distributed across the 14 items in `GRID_ITEMS`). The 14 grid tiles are built
  **once** in a `useMemo` (`gridTiles`) so the stage's `setVis` re-renders don't
  reconcile them and re-apply their static 3D transforms; only `opacity`
  (`s.gridOpacity`) stays live. The tiles are **plain** (no `will-change`/
  `backface-visibility`): the scroll-flicker was actually the rAF desync
  (ADR-0023), and layer-promoting tiles that the camera flight scales to many
  screens wide created enormous GPU layers that lagged badly on scroll-back. See
  ADR-0021.

## Follow-ups

- Compress the three portfolio videos (large MP4s).
- Remove `next.config.ts` `ignoreBuildErrors` once the `#do-not-modify` spring
  engine's `@types/react` 19 typing is fixed (needs sign-off — ADR-0016 §5).
- ~~Mobile tuning~~ **Done (ADR-0024).** The Showreel is now responsive for
  portrait phones + tablets via a single per-layout geometry table
  (`utils/showreel/geometry.ts`) delivered as `--sr-*` CSS vars + a numeric `geo`
  param, driven by `useShowreelLayout`. Carousel cards/headings retune for portrait,
  content blocks restack (hero bottom block, CTA), the header collapses to a
  spring-animated menu on phones, and the scroll track shortens on touch (`trackVh`).
  Desktop output is byte-identical. See [[design-system]] · [[hooks]] · [[utils]].
- Hero gradient still resizes its buffer during the phase-1 layout shrink
  (bounded, brief) — could be pinned to a fixed resolution if it ever shows up
  in a profile (ADR-0017).

## Related

[[new-page]] · [[design-system]] · [[animation-system]] · [[text-engine]] · [[tech-stack]]
