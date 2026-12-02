---
tags: [architecture, stable]
updated: 2026-12-02
---

# Tech Stack

Every dependency in `package.json`, what it does, and why it is here.
Package name: `next16-claude-starter` · version `0.1.0` · private.

## Core framework

| Package | Version | Role |
|---------|---------|------|
| `next` | `16.2.0` | App Router framework. ⚠️ See warning below. |
| `react` / `react-dom` | `19.2.4` | UI runtime |
| `typescript` | `^5` | Type system — `any` is banned |

> [!warning] This is not the Next.js you may know
> `AGENTS.md` warns: APIs, conventions, and file structure may differ from older
> Next.js knowledge. Always check [[routing]] before writing routing code, and
> heed deprecation notices.

## Styling

| Package | Version | Role |
|---------|---------|------|
| `tailwindcss` | `^4` | Utility CSS — **no `tailwind.config.js`** |
| `@tailwindcss/postcss` | `^4` | PostCSS integration |

Tailwind v4 is configured entirely in `src/app/globals.css` via `@theme inline`.
See [[design-system]].

**Fonts** (via `next/font/google`, no package): **Zen Kaku Gothic New**
(`--font-sans`) and **Marck Script** (`--font-script`, the handwritten accent —
the italic "Works" in the portfolio title). Both loaded in `src/app/layout.tsx`.
(Swapped from Onest/Playfair for the Showreel rebuild — [[decisions-log]]
ADR-0016.)

## Animation (the heart of the starter)

| Package | Version | Role |
|---------|---------|------|
| `@react-spring/web` | `^10.0.3` | Spring physics — drives **all** motion |
| `spring-text-engine` | `^0.1.5` | Scroll-aware spring text animation |

No `framer-motion`, no CSS transitions/keyframes. See [[animation-system]] and
[[text-engine]]. ADR: [[decisions-log]] ADR-0002.

## 3D / WebGL

| Package | Version | Role |
|---------|---------|------|
| `three` | `^0.185.0` | WebGL engine — shaders, particles, GLB |
| `@types/three` | `^0.185.0` | three.js type definitions (dev) |
| `@react-three/fiber` | `^9.6.1` | React renderer for three.js (`<Canvas>`, `useFrame`) |
| `@react-three/drei` | `^10.7.7` | Helpers (`useGLTF`, env, …) |
| `orbloom` | `0.1.0` (pinned exact) | The GetLayers Orb Studio orb — one WebGL canvas, no deps. Used by `components/3d/agent-orb.tsx` on `/services`. Its `styles.css` is **not** imported (it ships `@keyframes`); the structure is styled in the component and the float runs on springs. ADR-0029. |

In **active use** by the [[home-page]] Showreel — five R3F scenes in
`src/components/3d/` (flame background, hero mesh-gradient, particle sphere,
and — since the Ivy Devs rebrand — a chrome **extruded ivy leaf** built in JS by
`leaf-geometry.ts`; the GLB star and `useGLTF` are gone), plus the hero card's
**glass ivy leaf** (`glass-leaf.tsx`, ADR-0033: the neon logo's outline
extruded per GetLayers SVG-to-3D, in Pixel Glass's transmission glass + bloom). The sub-pages add
three GetLayers ports (ADR-0026): `spiral-network.tsx` ([[services-page]]),
`pixel-glass.tsx` (formerly [[contact-page]], uses three's `EffectComposer` /
`UnrealBloomPass` / `OutputPass` / `ShaderPass` from `three/examples/jsm`;
replaced on the plate by `studio-desk.tsx`, ADR-0037; its geometry in `studio/` is
shared with the homepage intro film `studio-reveal.tsx`, ADR-0038) and
`demilune-gradient.tsx` ([[work-page]]), plus `cynosure-gradient.tsx` for the
phone welcome screen ([[welcome-page]], ADR-0042) — all lazy chunks via `lazy.tsx`, one
per page above the fold. The `/services` showcase (ADR-0029) adds three more
WebGL leaves, each inside a lazy visual chunk (`views/services/visuals/index.tsx`,
not `lazy.tsx`) and mounted only while its chapter is open: `blocky-grid.tsx`
(R3F, `FrameCap` + `Prewarm`), `agent-orb.tsx` (orbloom) and
`quote-particles.tsx` — the Particle Forms engine (`particle-forms/engine.ts`,
`generators.ts`, `worker.ts`, ported verbatim from the GetLayers tool: raw
three renderer + `EffectComposer`/`UnrealBloomPass`, generation in a module
Worker via `new Worker(new URL(...))`). Gotcha: pass `ShaderMaterial` instances by reference;
R3F copies a JSX `uniforms` prop (see [[animation-system]]). Each drives uniforms/transforms in `useFrame` (R3F's own loop)
with DPR capped `[1,2]` and `frameloop` gated by `sceneVisibility` so off-screen
scenes stop rendering. The **hero mesh-gradient** is tuned harder still — its
heavy per-pixel shader runs at **`dpr={1}`** (the smooth gradient hides the lower
resolution) under **`frameloop="demand"` throttled to ~36fps** (it breathes
slowly, so fewer draws look identical). Per-frame three.js mutation means
`react-hooks/immutability` is disabled for `components/3d/**` in
`eslint.config.mjs`. ADR-0016.

## Scroll & state

| Package | Version | Role |
|---------|---------|------|
| `lenis` | `^1.3.19` | Smooth scrolling |
| `zustand` | `^5.0.12` | Lightweight global state (scroll store) |
| `resize-observer-polyfill` | `^1.5.1` | ResizeObserver fallback for animation hooks |
| `zod` | `^4.4.3` | Schema validation — env (`src/env.ts`), API payloads, blog post `meta`. See [[api-architecture]] |

## Content & analytics (ADR-0047)

| Package | Version | Role |
|---------|---------|------|
| `@next/mdx` | `16.2.0` (pinned to `next`) | Compiles the blog's `.mdx` posts; config in `next.config.ts` |
| `@mdx-js/loader` / `@mdx-js/react` | `^3.1.1` | MDX compiler + provider used by `@next/mdx` |
| `@types/mdx` | `^2.0.14` | Types for `*.mdx` imports and `mdx-components.tsx` (dev) |
| `remark-gfm` | `^4.0.1` | Tables, task lists, autolinks in posts |
| `rehype-slug` | `^6.0.0` | `id`s on post headings (table of contents anchors) |
| `github-slugger` | `2.0.0` | Same slugger as `rehype-slug` — builds the TOC ids in `lib/content/posts.ts` |
| `@vercel/analytics` | `^2.0.1` | Cookieless page-view analytics (`<Analytics />`) |
| `@vercel/speed-insights` | `^2.1.0` | Real-user Core Web Vitals (`<SpeedInsights />`) |

See [[smooth-scroll]] and [[data-flow]].

## Ivy Desk — CRM backend (ADR-0050)

| Package | Version | Role |
|---|---|---|
| `drizzle-orm` | `0.45.4` | Typed SQL over Neon; schema in `src/lib/desk/db/schema.ts` |
| `@neondatabase/serverless` | `1.2.0` | Neon HTTP driver (no pool — right for Fluid Compute) |
| `web-push` | `3.6.7` | VAPID Web Push alerts |
| `botid` | `1.5.13` | Vercel BotID Basic on the contact form + sign-in |
| `resend` | `^6.41.0` | E-mail send, inbound receiving, webhook verification |
| `@simplewebauthn/server` / `@simplewebauthn/browser` | `^14` | Passkey sign-in |
| `@use-gesture/react` | `^10.3.1` | Kanban drag (motion still via react-spring) |
| dev: `drizzle-kit` `0.31.11`, `@electric-sql/pglite` `0.5.15`, `vitest` `^5.1.0`, `vite` `^8`, `tsx` `4.23.15`, `@types/web-push` | | Migrations, in-memory Postgres tests, password-hash script |

## Misc

No miscellaneous runtime dependencies. Cookie consent is an in-house component
(`src/components/common/Cookie/`) built on Zustand + `@react-spring/web` — the
former `react-cookie-consent` package was removed. See [[components/common]].

## Tooling

| Package | Role |
|---------|------|
| `eslint` `^9` + `eslint-config-next` | Linting — run `yarn lint` before commits |
| `@types/*` | Type definitions for node/react |

## Scripts

```bash
yarn dev      # next dev — local development
yarn build    # next build — production build
yarn start    # next start — serve production build
yarn lint     # eslint
```

Package manager: **Yarn** (`yarn.lock` is committed).

## Not yet in the stack

Auth, database/ORM, payments, i18n, data-fetching libraries. The original starter
spec listed these as "add as needed" placeholders. Document them here when adopted,
and add an ADR to [[decisions-log]].

## Related

[[system-overview]] · [[folder-structure]]
