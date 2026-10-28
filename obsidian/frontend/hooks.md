---
tags: [frontend, stable]
updated: 2026-10-25
---

# Catalog — Hooks

Custom hooks in `src/hooks/`, grouped by domain.

## `hooks/animation/` — `#do-not-modify`

The hooks powering the [[animation-system]]. Consume them through the spring
components — don't call them directly unless extending the engine.

| Hook | File | Role |
|------|------|------|
| `useInViewRef` | `use-in-view-ref.ts` | IntersectionObserver ref for viewport detection |
| `useDynamicInView` | `use-dynamic-in-view.ts` | in-view detection with dynamic targets |
| `useLoopInView` | `use-loop-in-view.ts` | in-view tied to a render loop |
| `useProgressTrigger` | `use-progress-trigger.ts` | scroll → 0–1 progress (powers `<SpringTrigger>` / `<ProgressTrigger>`); returns `progress` as a `RefObject<number>` — read `.current` |
| `useSpringTrigger` | `use-spring-trigger.ts` | scroll-driven spring logic |
| `useLoop` | `use-render-loop.ts` | subscribes a callback to the shared rAF ticker (`src/lib/animation/ticker.ts`) |
| `useResizeLoop` | `user-resize-loop.ts` | runs a callback when window width changes (via `useLoop`) |

## `hooks/smooth-scroll/`

| Hook | File | Role |
|------|------|------|
| `useScroll` | `use-scroll.ts` | Zustand store for Lenis + scroll state — see [[smooth-scroll]] |

## `hooks/` (root)

| Hook | File | Role |
|------|------|------|
| `useWindowWidth` / `useWindowHeight` / `useWindowSize` | `use-window-size.ts` | SSR-safe window dimensions — all three share **one** debounced (300 ms) `resize` listener via a `useSyncExternalStore` store |
| `useShowreelLayout` | `use-showreel-layout.ts` | SSR-safe Showreel responsive layout signal — buckets by orientation + width (`mobile`/`tablet`/`desktop`), returns `{ layout, geo }` (the `GEO` set from `utils/showreel/geometry.ts`) and writes the `--sr-*` CSS vars onto the document root. Shared debounced `useSyncExternalStore` store like `useWindowSize`. Call from one consumer (the stage); everything else inherits the vars. See [[home-page]], ADR-0024 |
| `useMediaQuery` / `PHONE_QUERY` | `use-media-query.ts` | Live `matchMedia(query).matches` via `useSyncExternalStore`; `false` on the server and the hydrating render — so markup must be right for `false` (style the other case with CSS breakpoints) and the hook only decides what JS mounts. `PHONE_QUERY` = `(max-width: 39.99rem)`, Tailwind's `max-sm`, so phone-only JS agrees with the `max-sm:` classes beside it (ADR-0039). Used by the `/services` showcase (`(min-width: 64rem)` pinned stage, `(max-width: 63.99rem)` portrait stage), the header, the portfolio clips and the process stack. |
| `useHideOnScroll` | `use-hide-on-scroll.ts` | `true` while the visitor scrolls down past the top 64 px, `false` on any scroll up (8 px threshold); always `false` when its `enabled` arg is off. Passive native `scroll` listener (Lenis leaves touch scrolling native). Drives the phone header's slide-away on sub-pages (ADR-0039; off on `/`, ADR-0040); callers gate it on `PHONE_QUERY`. |
| `useAdaptiveGrid` | `use-adaptive-grid.ts` | Scales the root `<html>` font-size up while the viewport exceeds `baseWidth` — powers `<AdaptiveGrid>`, see [[components/common]] |

| `useStageWarm` / `markStageWarm` / `useStageWarmCount` | `use-stage-warm.ts` | Zustand record of which homepage stage parts are warm (`STAGE_PARTS`: the five scenes, each via its `<Prewarm name>`, plus `tiles`, which the stage reports after decoding the phone tiles). The neon-sign intro loader waits for all of them before it lifts (ADR-0041). Same shape as `use-scene-visibility.ts`. See [[home-page]] |
| `useTour` / `updateTourHandoff` | `use-tour.ts` | Zustand flag `handoff` (the visitor reached the final block), written from the stage's scroll frame, committed only on a flip; only `TourHandoff` reads it. Same shape as `use-scene-visibility.ts`. See [[home-page]] |

> [!note] Shared render loop
> Loop-based hooks (`useLoop`, `useResizeLoop`, `useLoopInView`, the trigger
> hooks) all subscribe to the single app-wide ticker in `src/lib/animation/ticker.ts`
> rather than each starting their own `requestAnimationFrame`. See
> [[animation-system]]. The ticker is **not** `#do-not-modify`.

## Adding a hook

Place it under `hooks/<domain>/`. Data-fetching logic belongs in hooks, not in
presentational components. Use [[templates/hook-note]] to document it here.

## Related

[[animation-system]] · [[smooth-scroll]] · [[utils]]
