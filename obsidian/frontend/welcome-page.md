---
tags: [frontend, page, stable]
updated: 2026-10-28
---

# Welcome Page — `/welcome` (phones)

A one-screen stop that a **phone's fresh open of the homepage** passes through first. It counts down about 5 s while the homepage's code, scenes and first-screen images download, then hands off to `/` **in-site**. That is the way a visit from another page arrives, which always played smoothly on an iPhone; a cold open of `/` did not. ADR: [[decisions-log]] ADR-0042.

It isn't in the nav, the footer or the sitemap, and it is `noindex`. Every way out replaces it in history, so the back button never returns to it. Desktop, tablets and robots never see it.

## Flow

1. **Proxy** (`src/proxy.ts`, see [[routing]]): `GET /` from a phone UA (`isPhoneUserAgent`, `/Mobi/i`) with `Sec-Fetch-Dest: document` returns `307 → /welcome` (query kept, `private, no-store`). Not redirected:
   - in-app navigations and prefetches of `/` (`Sec-Fetch-Dest: empty`; Next hides its own `rsc` headers from the proxy, so this is the only safe signal)
   - a document request coming from `/welcome` itself (`Sec-Fetch-Site: same-origin` + `Referer` path `/welcome`)
   - browsers without Fetch Metadata (Safari < 16.4)
   - bots, which are checked first and keep the robot rewrite (D-016, [[seo-metadata]])
2. **Page.** `WelcomeView` (`src/views/welcome.tsx`, a Server Component) renders `LoaderRelease`, so the homepage skips its intro on arrival, plus `SiteHeader replace` (every bar link replaces history) and one `h-svh` `<main>`. It builds the warm-up image list on the server (below).
3. **Stage** (`views/welcome/welcome-stage.tsx`, client):
   - It starts `warmHome` after the first paint.
   - It runs the clock: whole seconds for the digit, the 5 s mark, and a 10 s cap.
   - It hands off once `(5 s && warm) || cap`. The pill presses, a ring blooms off the logo (`TAP_MS` 380), then `router.replace("/" + search + hash)`.
   - A tap on the logo or the Enter pill goes at once (both are real links with `replace`).
4. **Warm-up** (`views/welcome/warm-home.ts`):
   - `router.prefetch("/")`
   - `preloadShowreelScenes()` (`components/3d/lazy.tsx`: the homepage scenes' own `import()` loaders, so the same chunks get evaluated now)
   - `Image().decode()` of the homepage's first-screen images, at the exact URLs it will request
   - It never rejects.

## Layout

The template's own `ai-studio-cta` skeleton plus the homepage tour's note language, in one left column under the header, top-padded `clamp(5.5rem, 14svh, 9rem)`:

| Piece | Implementation |
|-------|----------------|
| Background | `CynosureGradient` (`components/3d/cynosure-gradient.tsx`, lazy, slot 0). Every streak points at `aim`, the measured logo centre. It starts at the centre, so the first swing is its entrance. A touch re-aims it, and it swings back on release. |
| Note + arrow | `font-hand` + `TextEngine mode="once"` (as `tour-hello.tsx`): "tap the logo to enter" / "…or wait N". The digit is a `Tick` that remounts each second and fades in after the line writes. A `ScribbleArrow` (`bend -0.3`) is drawn from the note's leading edge to the logo's bottom-centre, after the header's 700 ms entrance (`NOTE_DELAY` 900). The logo is `[data-home-logo]` on `SiteHeader`, re-measured on resize. |
| Heading | One `<h1>`, two `TextReveal` lines, the second at `opacity-40`, `clamp(3rem,7.4vw,8.75rem)` (phones `12.5vw`). |
| Body | `Appear`, `text-paper/70`. Copy in `src/data/content/welcome.ts` ("…a free 30-minute consultation", matching the contact page and Calendly). |
| Enter pill | `PillLink variant="paper" replace`. An `animated.span` `scaleX` fill (`bg-neon/60`) is the timer: a constant-rate sweep landing on 1 at 5 s. While downloads are in flight it parks at `CEILING` 0.92, GetLayers' "holding ceiling". Reduced motion steps it once a second. |

On a typical phone (390×664 and up) the pill clears a first visit's cookie banner (fixed, about the bottom 180 px). On an SE-class phone (≈548 px tall) the banner covers it; the logo, the arrow and the auto hand-off still work.

## Cynosure port notes

GetLayers gradient **Cynosure** (getlayers.ai/?layer=cynosure), materialized with `ai-studio-style`, ported to R3F on the Demilune pattern ([[work-page]]): one plane, CONFIG → uniforms (`bgColor` → `uBg`, as the source names it), `dpr [1, 1]` (the source's soft, dithered ceiling), `FrameCap`, `<Prewarm />`, an `active` flag, a `useMotionOff` still frame, and a 1.1 s spring cover fade.
- **Shader:** verbatim in `cynosure-shader.ts`, apart from the GLSL header lines three needs.
- **Motion is preserved.** The roll is 001 (long streaks, small core); the two-pole follower is lead 0.105 / body 0.043.
- **Skin is ours: the palette only.**
  - It uses the logo's ramp, not the mechanical violet tint: `--card-ivy` navy `#0a2550` base, ocean `#1c6fa6` lows, `--neon` `#7dff9c` brights and mint `#d4fbe4` core, on `#000`.
  - The tone stays at the roll's values. A brighter midpoint and glow put the logo's core behind the heading at about 2.3:1. At these values the heading stays ≥ 4.3:1 and the body ≥ 11:1 (background-only screenshots, 2026-10-28).
- **Aim:** the burst's centre is `iMouse × pointerFollow`, so the aim is divided by `pointerFollow` to land the centre *on* the logo.

## Keep in step

- The warm-up's `sizes` in `views/welcome.tsx` must match the homepage components': `hero-card.tsx` front `64vmin`, rotated `66vmin`; `catalist-card.tsx` `42vmin`. `LEAF_TEXTURE_WIDTH` must match `NEON_TEXTURE_WIDTH` in `glass-leaf.tsx`. Otherwise the welcome screen warms URLs the homepage never asks for.
- A new homepage scene goes in both its `lazy(...)` definition and `preloadShowreelScenes`, through one named loader.

## Tuning and removal

- **Tuning:** `COUNTDOWN_MS` 5000, `HOLD_CAP_MS` 10000 and `CEILING` 0.92 are in `welcome-stage.tsx`.
- **To switch the page off:** remove the phone branch in `src/proxy.ts`. The route can stay, since nothing links to it.
- **Before removing or weakening it,** re-test a fresh load on a real iPhone ([[optimization-history]]).

## Related

[[home-page]] · [[routing]] · [[seo-metadata]] · [[components/common|Common components]] · [[decisions-log]]
