---
tags: [meta, optimization]
updated: 2026-11-09
---

# Optimization history — AI Studio (Superconscious)

What the performance/SEO optimization pipeline changed in this project, why,
and what must not be undone. Maintained by the optimization pipeline
(`getlayers-pipeline/optimization-pipeline`); the full chronological record with
every measurement is its `obsidian/Projects/ai-studio.md`, raw runs in
`runs/ai-studio/`. Per-change prose is in [[changelog]] (entries from
2026-10-03 and 2026-10-05); design ADRs in [[decisions-log]]. D-numbers are the
pipeline's decisions log. Last updated 2026-10-06.

## Current state

- **Live:** https://getlayers-ai-studio-guyoibjkdskajfhbln.vercel.app (Vercel
  project `ai-studio`, deploys `main`). Status: **optimized with the owner's
  scroll exception** (D-032, 2026-10-06 — "mark them all optimized, I'll review
  manually"); before that `blocked` on scroll.
- **Lighthouse, production** (D-029 sweep, 2026-10-04, 3 runs): people desktop
  98 / mobile 94, A11y/BP/SEO 100; robot desktop 100 across, mobile 98/100/100/100.
  D-031 verification (2026-10-05): people 99 / 94, A11y/BP/SEO 100.
- **Scroll, production** (D-031 sweep, 2026-10-06, 3 runs): desktop **smooth**
  (1.11 %, max 42.2 ms), mobile **janky** (5.85 %, max 125.4 ms). Short of the
  ideal bar — see Open items.
- Last optimization commit on `main`: `bd5c069`.

## 2026-11-09 — SEO content pages (not a pipeline pass)

ADR-0047/0048 added 13+ static pages (service detail, case studies, blog, about,
Boston). None mounts WebGL, and the homepage, `/services` showcase, `/work` board,
`/welcome` redirect, fonts and robot form are untouched. What touches the
numbers, so **re-measure** them:

- `@vercel/analytics` + `@vercel/speed-insights` in the root layout. Two small
  deferred scripts on every page, the homepage included. If home performance drops,
  this is the first suspect.
- The footer (all sub-pages) has a fifth link column, and `/services` ends with a
  plain link index.
- The SEO fixes: every page now has `og:image`, the sitemap is data-driven, and
  `/llms.txt` + RSS were added. None of them affects load.
- Don't undo: every sub-page names its share image in `generateMetadata`. A
  page's `openGraph` replaces the root's, so leaving it out drops `og:image`.

## 2026-10-25 — Ivy Devs rebrand (not a pipeline pass)

The content/brand swap (ADR-0025 → ADR-0028) kept every invariant below. What
changed that touches performance — **re-measure before trusting the numbers
above for the rebranded site**:

- Grid tiles now point at the project screenshots (`/assets/work/<slug>.jpg`,
  no spaces) — still optimizer WebP via `getImageProps` as `background-image`.
- Portfolio clips are new screen recordings (≤3 MB each, flag-gated as before);
  four cards instead of three.
- The chrome target object is an extruded leaf built in JS (one-off geometry
  cost at mount, ~60k vertices) instead of a 13 KB GLB; `useGLTF` is gone from
  the chunk. Same `FrameCap` / `Prewarm`.
- The intro loader skips on client-side returns to `/` (so the stage mounts
  uncovered in that case — its canvases still stagger by 160 ms).
- Marck Script removed (one fewer font request).
- New sub-pages each mount at most one scene above the fold (Spiral Network,
  Pixel Glass, Demilune), lazy chunks, paused off-screen. Pixel Glass runs an
  EffectComposer (bloom + grain), capped at 60 fps on desktop in its own
  priority-1 frame.

- The homepage adds one lazily fetched Caveat Latin subset (18 KB, not
  preloaded) for the tour notes (ADR-0030); `/work`, `/services`, `/contact`
  don't load it. Not yet re-measured with the pipeline.

- `/work`'s project wall is one Canvas 2D board on the shared ticker, paused
  off-screen (IntersectionObserver), 20 optimizer WebPs at ~640 px; it replaced
  the CSS-3D ring with 20 `<Image fill>` cards (ADR-0032). Not yet measured.

- The home hero now holds **two** WebGL contexts above the fold — the gradient
  and the glass leaf (ADR-0033), the leaf a stagger slot later, paused by the
  `hero` flag, 60 fps desktop cap, fixed-size canvas (never resized by the
  scroll-scrubbed card). The loader waits for its two logo images (≤ 7 s cap)
  and lifts at ~3.2 s locally (was 2.6 s + hydration). Not yet re-measured.

- **Homepage palette → green + blue (ADR-0035).** Colour-only shader edits
  (same blob/curtain/particle maths), plus one new paint cost in the hero: the
  leaf card carries a `mask-image` (two intersected gradients) that changes
  with `p` during the first half of phase 1 and is `none` after it; at rest it
  is static (only the tilt transform moves). The card's `shadow-2xl` is gone.
  The LCP poster was re-shot (48 KB, was 108 KB) and renamed
  `glass-leaf-v2.jpg`; robot gradient stills 8 / 17 KB (were 12 / 27 KB).
  Not yet re-measured with the pipeline.

- **Desktop intro film (ADR-0038, 2026-10-26).** On desktop the loader mounts its own R3F canvas (`StudioReveal`, lazy slot 0, `FrameCap`, dpr ≤ 1.5) **while** the hero gradient and glass leaf warm up underneath, so three contexts are live during the intro. The film's is released when the loader unmounts (R3F `forceContextLoss`). The loader is still at 0.999 opacity, with the same 650 ms curtain. Phones are unaffected (they keep the neon sign). Not yet re-measured: if the first frames hitch, start the film first and push the hero canvases back a stagger slot while the loader is up.

- **Film waits for the scene (ADR-0043, 2026-11-06).** The desktop film's timeline starts after 4 frames under 50 ms (≤ 3 s after its first frame) and only with the tab visible; it used to start at mount and play through the cold-load compile frames. The neon-sign fallback (4 s, visible time) no longer fires once the film's canvas exists: a long first-frame freeze used to trip it. Don't move the timeline start back to mount.

- **Phone layout pass (ADR-0039, 2026-10-27).** Layout only; desktop's served HTML, layout and motion are unchanged (offset-metric dump identical at 1440×900 / 1280×800). Phone-relevant costs:
  - The homepage showreel is back to its `e5b9b08` state on phones (ADR-0040): the phone portfolio clips are gone, phones load the 1600×1000 clips as before. The header no longer hides on `/`.
  - The `/services` showcase on phones is the pinned stage, so one visual at rest (≤ 2 during a 600 ms cross-fade, with the settle gate). The old stacked layout could mount two side by side at chapter boundaries.
  - The header adds one passive scroll listener on phone sub-pages.
  - The cookie banner (the phone LCP element) is smaller.
  - Re-measure mobile Lighthouse and scroll before trusting the numbers above.

- **Phone load on iPhone (ADR-0041, 2026-10-28).** Symptom: a black screen and lag if you scrolled right away, smooth after ~30 s. Measured locally:
  - The phone loader lifted on a timer, before the scenes existed. Cold cache: unlock 4.2 s, 4 of 5 canvases at 6.3–6.9 s.
  - The tiles requested `w=2560`: 14 × 2160×1350 decodes, ~160 MB.
  - Each tile was a 2–5 s AVIF encode on a cold optimizer cache, with freezes recurring for ~28 s after unlock.
  - Fix: phones get static 1280-px WebP tiles (496 KB total), and the neon-sign loader waits for every stage scene, the tiles and settled frames (15 s cap).
  - After (Chrome at CPU ×4 + 4G, cold cache): unlock 4.9 s with all scenes up, 0 ms of freezes after unlock. Swiping at unlock went from 490 ms frozen (worst 283 ms) to 0 ms.
  - Desktop: film loader timing unchanged (5.1 vs 5.3 s), same tile URLs, layout dumps identical.

- **Phone entry through `/welcome` (ADR-0042, 2026-10-28).** After ADR-0041 the owner still saw a fresh phone load glitch, while arriving from another page (`/work`, then the logo) played fine.
  - The welcome screen reproduces that path: a fresh load elsewhere, then an in-site arrival that skips `IntroLoader`.
  - Its countdown downloads the homepage's route, the five scenes' chunks (`preloadShowreelScenes`) and the first-screen images at the homepage's own URLs.
  - Measured (production build):
    - WebKit re-requested nothing after the hand-off. Chromium sent only 304 revalidations (4.2 KB of headers for 587 KB of images).
    - Five canvases up about 0.8 s after the hand-off.
    - Swiping straight after arriving (Chrome CPU ×4 + Fast 4G): 533–676 ms frozen in total, worst 192–217 ms, while the scenes create their contexts and compile. The owner's `/work` → logo path measured 744 ms, worst 209 ms. No black frames.
  - Not covered: context creation and shader compiles still happen after arrival; only downloads and decodes move to the welcome screen.
  - Don't remove or weaken the phone redirect without re-testing a fresh load on a real iPhone. If a fresh load still glitches, the owner's test also scrolled `/work` first, so the next step is "swipe up to enter" ([[welcome-page]]).

### `/services` WebGL budget (ADR-0029)

The six-service showcase mounts **one visual at a time** (two during a 600 ms
cross-fade), so the stage never holds more than one WebGL context at rest
(QA 2026-10-25: canvas count 1/0/1/0/1/1 per chapter at 1440×900). Keep it
that way: do not pre-mount visuals, only `preloadVisual` their chunks; keep
the settle gate (a visual mounts after its chapter holds 160 ms; rail jumps
mount only their target) and the explicit `loseContext()` on the orb and
particle unmounts — without them a jump 01 → 06 built three contexts and
none were ever released (probe, 2026-10-25). The
tunnel is Canvas 2D; its three recordings load only while chapter 1 is
mounted. Particle Forms runs 160k points (80k on touch) with its bloom
composer — the heaviest visual; re-measure it before raising the count.
Not yet measured with the pipeline (Lighthouse / scroll) — do that before
trusting the numbers above for `/services`.

## Invariants — do not undo

- **Fonts are self-hosted Latin WOFF2 subsets** of Zen Kaku Gothic New
  (`src/app/fonts/ZenKakuGothicNew-{Regular,Medium,Bold}.woff2`, ~13 KB each,
  `next/font/local`). `next/font/google` with this CJK family emitted ~240
  unicode-range slices (2.8 MB) per visit; robot mobile LCP 15.8 → 2.2 s,
  people mobile 69 → 83.
- **Grid tiles use the optimizer's WebP as `background-image`**
  (`getImageProps` w=1080), not raw PNGs and **not `<Image fill>`** — page
  11.4 → 0.8 MB. Note: `getImageProps(...).props.src` is the srcset's
  *largest* candidate, so desktop tiles actually request `w=2560` (2160-px
  sources). **Portrait phones use static 1280-px WebPs instead**
  (`public/assets/work/tiles/`, ADR-0041); keep it that way. `<Image fill>` inside the rounded 3D-transformed tiles took
  phone scroll from 2 % to 50 % dropped frames. Tile files were renamed: a
  `%20` in a `next/image` src is encoded twice → 404.
- **The hero LCP image is `preload()`ed from the server view** (since ADR-0033
  that image is the glass leaf's poster under its canvas — `glass-leaf-v2.jpg`
  since ADR-0035)
  (`src/views/home.tsx`, `getImageProps` candidates + `fetchPriority: "high"`)
  because the stage that renders it mounts client-only. People mobile 83 → 95,
  LCP 4.5 → 2.8 s; PC 98 → 100.
- **R3F scenes are lazy chunks mounted one per 160 ms** —
  `src/components/3d/lazy.tsx`. three/fiber/drei were in the main chunk.
- **Gated canvases are prewarmed** — `src/components/3d/prewarm.tsx` compiles and
  draws one hidden frame per gated canvas at mount (they compiled on their flag
  flip, mid-scroll). The homepage's five pass a `name` and report warm
  (`use-stage-warm.ts`); the phone loader waits for them (ADR-0041).
- **Scene flags are read at the leaf** — `src/hooks/use-scene-visibility.ts`
  (zustand); only the canvas/video that needs a flag reads it. When
  `HeroCard`/`SphereCard`/`Portfolio` read it, a flip re-rendered every
  per-letter binding (176 ms React freezes).
- **The hero gradient's buffer is held at full card size and stretched**
  (`src/components/3d/hero-gradient.tsx`, normalised shader — same picture). It
  used to follow the scroll-scrubbed card size: a resize every frame (102 ms at
  y=746; R3F `setSize` 227–235 ms).
- **The star-masked black panel is sized just to cover the star** (was 300vw ×
  300vh, rasterised on first open). No `will-change` on it (measured 225 ms).
- **Desktop 60 fps draw cap for aurora, sphere, star** — `src/components/3d/frame-cap.tsx`
  (`FrameCap`, priority-1 `useFrame`, draws at most every 12.5 ms on desktop,
  every tick on phones; mounted in `flame-background.tsx`, `particle-sphere.tsx`,
  `target-star.tsx`). Scene uniforms are clock-based, so speed is unchanged.
  Desktop warm worst 67–126 → 51–68 ms, phone warm 1.38 → 0.95 %.
- **Loader overlay at opacity 0.999, not 1** — `src/views/home/intro-loader.tsx`:
  an opaque overlay lets Chrome skip rasterising the stage under it, which then
  costs 175 ms at the lift (→ 75 ms).
- **Loops are gated on `useMotionOff()`** — `intro-loader.tsx` (known on the
  first render, not in an effect) and `marquee.tsx`. The live site hung under
  reduced motion.
- **Header/first-screen fades are drawn as a mask** (`src/utils/animation/fade-mask.ts`,
  used in `site-header.tsx`) — opacity stays 1, `none` at rest. axe sampled the
  header CTA mid-fade (#0e0e0e); people A11y 96 → 100, axe-sweep 6/1 → 0/0.
- **Robot form (D-016)** — `src/proxy.ts` → robot route rendering
  `src/views/robot-home.tsx` (`RobotHome`: hero card at rest with an 11 KB
  gradient still, stone image, headline, plus the marquee/Catalist/sphere/
  portfolio/CTA copy as sections) and `src/views/home/robot-release.tsx`
  (sets the loader store; header immediate). The served people HTML held only
  header + loader before. Same copy, no motion — never different content.
- **Bot list includes AI crawlers** (`src/utils/bot-ua.ts`, `86653e9`); **no
  `src/app/loading.tsx`** (`cbcd67e`); consent banner server-rendered
  (`src/components/common/Cookie/consent-flag.ts`); `/privacy-policy` exists
  (BP 96 → 100); D-019 origin in `src/env.ts`/`site.ts`; `CONTACT_ENDPOINT`
  empty → unset (`71e6198`, an empty value used to fail the build).

## Owner decisions that bind this project

- D-016 (2026-09-29) — robots get a static page, same content.
- D-017 (2026-09-29) — A11y/BP/SEO 100.
- D-018 / D-027 — pass branches pushed, merged to `main` when a pass closes.
- D-021 / D-022 (2026-09-30) — ai-studio deploys under its plain repo name;
  first of the nine `ready` projects to get pass 1.
- D-026 (2026-10-01) — keep it beautiful/immersive; no mobile 3D cut without
  asking.
- D-028 (2026-10-02) — mobile ≥ 90; people-run A11y must be 100 (mid-fade
  sampling is a defect).
- D-029 (2026-10-03) — ≥ 90 perf, 100 elsewhere, on production (met).
- D-031 (2026-10-05) — scroll ideal both devices (not reached).
- **D-032 (2026-10-06) — marked optimized with `--accept-scroll`**; the owner
  decides by hand whether it needs more work.

## History by pass

**Pass 1 — 2026-09-30, commit `ffdf831`.** Baseline hosted: PC 70 / mobile 64
(LCP 24.4 s), BP 96; robot 69/64; scroll PC janky (117–126 ms at the loader
lift), mobile smooth; live site hung under reduced motion.
- Font subsets → robot 85/75 → 100/99; people mobile 69 → 83.
- Grid tiles via optimizer WebP → page 11.4 → 0.8 MB.
- Loops on `useMotionOff()` → reduced motion responsive.
- Robot form → robot 100 across both devices.
- Banner SSR, `/privacy-policy`, origin, `math.ts` → BP 96 → 100.
- Lazy R3F scenes → people PC 70 → 98 (with fonts).
- Hero image `preload()` → mobile 83 → 95, PC 98 → 100.
- Scene flags in a store → PC frame unchanged (kept as the right shape).
- Loader at 0.999 → lift raster 175 → 75 ms.
- Hosted after: PC 99 / mobile 96, A11y 96 (mid-fade sampling), robot 100;
  PSI mobile 98. Scroll PC janky (108–166 ms at the lift), mobile smooth.
  Status `blocked`.

**Follow-ups:** `71e6198` (2026-10-01, CONTACT_ENDPOINT), `86653e9`
(2026-10-02, AI crawlers), `cbcd67e` (2026-10-03, empty `loading.tsx`).

**D-028 A11y — 2026-10-03, commit `d134b4f`.** Header fade → mask. Hosted
after: PC 98 / mobile 94, A11y 100 (was 96), robot 100/100, axe-sweep 0.
Scroll desktop janky (199–241 ms React render 5/5 at "Prompts that think
ahead").

**D-028 scroll wave — 2026-10-03, commit `d39010d`.** Gradient buffer fixed
size, flags at the leaf, `Prewarm`, smaller black panel. Local: PC cold worst
159 → 51 ms, dropped 5.2 → 1.8 % (janky → smooth); phone 59 → 43 ms. Hosted:
PC 99 / mobile 94; scroll cold ideal both, warm smooth (PC 1.77 %). Still
`blocked` on the warm pass.

**D-029 production sweep — 2026-10-04:** 98 / 94, robot 100 / 98.

**D-031 round — 2026-10-05, commit `bd5c069`.** Desktop 60 fps `FrameCap`.
Verification prod vs branch: desktop smooth 1.84 % (58 ms) → smooth 2.24 %
(max 42 ms); mobile smooth 2.4 → 1.61 %; Lighthouse 99/94.
**Production scroll sweep 2026-10-06:** desktop smooth 1.11 %, mobile janky
5.85 %. **D-032:** optimized with the owner's scroll exception.

## Tried and reverted / didn't help

- `<Image fill>` inside each grid tile — phone scroll 2 % → 50 % dropped.
- Re-encoding the portfolio clips (2900 px, 2.7 Mbps) at 1920 — came out
  *larger*; restored.
- `will-change` on the star panel (225 ms frame) and on the aurora wrapper.
- `KeepWarm` — one draw a second to keep paused canvases warm: `MakeCurrent`
  stalls unchanged (95/37 vs 108/41 ms).
- The 200 ms debounce on the gradient resize didn't stop the per-frame resize.

## Open items / leads

- **Scroll is short of ideal** (production 2026-10-06: desktop smooth, mobile
  janky 5.85 %, max 125 ms). The remaining frames are at "Prompts that think
  ahead" and the aurora/portfolio start (y≈3700): a 60–92 ms no-script frame,
  and the GPU process in `GLContextEGL::MakeCurrent` (56–140 ms) when a paused
  canvas resumes. **Lead:** four WebGL contexts on one page — share one
  renderer across the stage (one context, scissored views).
- The `pravatar.cc` avatars are third-party by design.
- Unconfirmed earlier lead: the ~100–140 ms React commit at the loader's
  `onRest` (`setRevealed` + `setPhase("done")`) — largely superseded by the
  D-028 scroll wave; re-profile if the lift frame returns.

## How to measure

Run from `getlayers-pipeline/optimization-pipeline`:

```sh
node tools/measure.mjs ai-studio --hosted --runs 5   # Lighthouse + scroll, PC + mobile
node tools/measure.mjs ai-studio --hosted --as-bot   # robot form
node tools/axe-sweep.mjs <url> --device both         # header fade sampling
node tools/profile.mjs ai-studio --scroll-to <px>    # the stage's flag flips (y≈730, ≈3610)
node tools/fps-probe.mjs <url> --desktop             # the FrameCap
node tools/check-motion.mjs ai-studio --url <url>    # reduced motion must not hang
```

Scroll records taken at machine load > ~10–15 are not readable (both arms
janky) — measure in a quiet window, interleaved against production.
