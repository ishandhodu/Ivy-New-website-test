---
tags: [frontend, stable]
updated: 2026-10-28
---

# Catalog — Common Components

Files in `src/components/common/` — shared infrastructure that may depend on
providers. Conventions: [[component-conventions]].

## Site chrome (shared by every page)

| File | Export | Role |
|------|--------|------|
| `site-header.tsx` | `SiteHeader` (client) | The segmented header bar (moved here from `views/home/` — now shared). `next/link` everywhere, `aria-current="page"` + bold on the active route, logo → `/` (a black tile with the green `NEON_MARK`; no `logo` prop since ADR-0036 follow-up). Reveals on `useLoaderStore.revealed` (mask fade). Links show at every width (no menu toggle or dropdown since ADR-0039; phone tiles are 58 px wide with 12 px type, the bar is 307 px). On phone sub-pages the bar also slides up out of the way on scroll down and back on scroll up (`useHideOnScroll` + a spring added to the entrance transform; pinned near the top). The homepage never hides it (ADR-0040), and neither does the welcome screen. Props `{ nav, cta, replace? }`. `replace` makes every link replace the history entry instead of pushing one; the phone welcome screen passes it, so the back button never returns there (ADR-0042). The logo link carries `data-home-logo` (an attribute only, no visual change), which the welcome screen's arrow, gradient and auto-tap ripple aim at ([[welcome-page]]). |
| `site-footer.tsx` | `SiteFooter` (server) | GetLayers composition `lumora-footer`: paper slab with rounded top, CTA row (two-tone heading + `PillLink`), brand + four link columns — Pages (incl. `companyLinks`: Blog, About, Boston), Services (every detail page), Talk to us, Elsewhere (from `data/content/site-links.ts` + `service-pages.ts`; five columns on desktop, three under `lg`, two under `md`), legal bar, giant cropped IVY DEVS wordmark. External CTA hrefs open in a new tab. Phones: the link bank is two columns (brand spans both). Props `{ heading, headingFaded, cta }`. |
| `json-ld.tsx` | `JsonLd` (server) | Renders one or more schema.org objects as `<script type="application/ld+json">`, escaping `<`. Use for all new structured data ([[seo-metadata]]). |
| `loader-release.tsx` | `LoaderRelease`, `releaseLoader` (client) | Flips `useLoaderStore` to ready + revealed for pages with no intro loader (sub-pages, robot view). Also makes a later client-side visit to `/` skip the intro. `views/home/robot-release.tsx` re-exports it as `RobotRelease`. |

Sub-pages compose these through `src/layouts/sub-page-layout.tsx`
(`SubPageLayout` — `LoaderRelease` + `SiteHeader` + `<main>` + `SiteFooter`).

## Cookie — `Cookie/`

Self-contained cookie consent system — a bottom-right **banner** plus a full
category **preferences modal**. No third-party library (the old
`react-cookie-consent` dependency was removed). Lives in `src/components/common/Cookie/`.

| File | Role |
|------|------|
| `Cookie.tsx` | Mount component — hydrates the store, renders banner + modal |
| `LazyCookie.tsx` | `next/dynamic` `ssr:false` wrapper — keeps cookie JS out of first-load |
| `CookieBanner.tsx` | Bottom-right consent banner (phones: tighter padding/type and one button row, same copy — it is the phone LCP element) |
| `CookiePreferencesModal.tsx` | Category preferences dialog with per-category toggles |
| `CookieButton.tsx` | Local button primitive — `primary` / `secondary` variants |
| `cookieStore.ts` | Zustand store + `localStorage` persistence. "Accept all" grants analytics + marketing (it used to save the reject values — fixed 2026-10-25). |
| `index.ts` | Barrel exports — `Cookie`, `LazyCookie`, `useCookieStore`, `CookieConsent` |

**Mounting** — the root layout renders `<LazyCookie />` inside `ScrollLayout`:
```tsx
import { LazyCookie } from "@/components/common/Cookie";
```

**State** — `useCookieStore` (Zustand). `consent` is `null` until the user decides;
the banner shows only after hydration confirms `consent === null`. Persisted to
`localStorage` under key `cookie-consent-v1`. Three categories: `necessary`
(always on), `analytics`, `marketing`.

**Styling & motion** — ported to the project stack: Tailwind v4 with the
`background` / `foreground` design tokens (dark-mode adaptive, no hardcoded hex),
and `@react-spring/web` for all motion — `useTransition` drives the banner and
modal mount/unmount, `useSpring` drives the toggle knob. No CSS transitions.
The modal locks scroll through the Lenis [[smooth-scroll|scroll store]]
(`useScroll.stop()`), not `body` overflow.

> [!note] `#todo`
> The privacy-policy link points to `/privacy-policy` — that route does not exist
> yet. Placeholder consent copy should be reviewed before launch.

## Grid — adaptive scaling (`grid/`)

The **adaptive scaling grid** keeps a rem-based layout proportional across every
viewport by scaling the root (`<html>`) font-size. Design in `rem` once, and the
whole UI scales as one unit. Lives in `src/components/common/grid/`.

| File | Role |
|------|------|
| `grid.config.ts` | Breakpoints + `FONT_BASE` — the single source of truth for the grid |
| `adaptive-grid.tsx` | `<AdaptiveGrid>` client component — drives the scale-up, renders `null` |
| `index.ts` | Barrel exports — `AdaptiveGrid`, `GRID_BREAKPOINTS`, … |

**How it works** — two halves cover the whole viewport range:

- **Scale down** (viewport ≤ 1920px) — `vw`-based `html { font-size }` media
  queries in `globals.css`. At each breakpoint's design base width the root
  font-size resolves to 16px; between breakpoints it tracks the viewport.
- **Scale up** (viewport > 1920px) — the `<AdaptiveGrid>` component sets an
  inline `html` font-size at runtime via [[hooks|`useAdaptiveGrid`]], so the
  design keeps growing (damped by `coef`) on large displays.

The `globals.css` media queries and `grid.config.ts` describe the same
breakpoints — **keep them in sync** (formula: `font-size = 16 * 100 / baseWidth vw`).

**Mounting** — the root layout renders `<AdaptiveGrid />` inside `ScrollLayout`:
```tsx
import { AdaptiveGrid } from "@/components/common/grid";
```
Mount it once. Props: `baseWidth` (defaults to the largest breakpoint) and
`coef` (0–1 scale-up damping, default `0.6666`).

> [!note]
> This replaced a `styled-components`-based scaling system that was dropped into
> `common/` — see [[decisions-log]] ADR-0008. `styled-components` is **not** a
> project dependency; the scale-down CSS lives in `globals.css` per [[design-system]].

## ReducedMotion — `reduced-motion.tsx`

`<ReducedMotion>` — a client leaf that calls react-spring's `useReducedMotion()`.
It watches the `prefers-reduced-motion` media query and toggles react-spring's
global `skipAnimation`, so every spring — and `spring-text-engine` — jumps to its
end state instead of animating. Renders `null`; mounted once in the root layout.
See [[animation-system]] and [[seo-metadata]].

## Skeleton loaders

Three skeleton components for `loading` states of async-data components — every
async component must mirror its final layout with one of these
(see [[component-conventions]]).

| Component | File | For |
|-----------|------|-----|
| `<SkeletonImage>` | `skeleton-image.tsx` | image placeholders |
| `<SkeletonLoader>` | `skeleton-loader.tsx` | generic block placeholders |
| `<SkeletonVideo>` | `skeleton-video.tsx` | video placeholders |

> [!note]
> `components/ui/` (design-system primitives) does not exist yet — create it when
> the first primitive is added. See [[folder-structure]].

## Related

[[component-conventions]] · [[components/animation-springs]]
