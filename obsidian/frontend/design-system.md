---
tags: [frontend, design-system, stable]
updated: 2026-10-25
---

# Design System — Tailwind v4

Styling uses **Tailwind CSS v4**, configured entirely in CSS. There is **no
`tailwind.config.js`**. ADR: [[decisions-log]] ADR-0004.

## Where config lives

`src/app/globals.css` is the single config file:

```css
@import "tailwindcss";

:root {
  --background: #000000; /* dark Showreel theme */
  --foreground: #f5f1ec;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --font-sans: var(--font-zen);
  --font-script: var(--font-marck);
}
```

Extra CSS layers can be split into `src/style/index.css` and imported.

## Design tokens

All colours, spacing, font sizes, radii, and shadows are **tokens** declared under
`:root` (raw values) and `@theme inline` (Tailwind bindings).

Once a token is in `@theme`, it becomes a utility automatically:

| Token | Generated utilities |
|-------|--------------------|
| `--color-brand` | `bg-brand`, `text-brand`, `border-brand` |
| `--radius-card` | `rounded-card` |
| `--spacing-section` | `pt-section`, `mt-section`, … |

> [!important] The token rule
> **Never** hardcode hex values, pixel spacing, or named colours in `className` or
> inline styles. If a value doesn't exist as a token, **add it to `globals.css`
> first** — with a comment noting where it came from (e.g. a Figma frame).

## CSS layers

Every custom style goes inside a layer — never outside one:

```css
@layer base {        /* element resets & defaults: h1, p, a … */ }
@layer components {  /* pseudo-elements & 3rd-party overrides only — see below */ }
@layer utilities {   /* single-purpose helpers: .scrollbar-none … */ }
```

## Where a style goes (ADR-0012)

`globals.css` is **not** a place to park component styles — it holds tokens and
base resets and stays a few hundred lines forever. Follow this order; the first
match wins:

| Situation | Goes where |
|-----------|-----------|
| One-off styling | Tailwind utilities in `className` — nothing in CSS |
| Repeated pattern with markup / structure / props | a **React component** in `components/ui/` |
| Repeated *pure-utility* combo, no structure | a Tailwind v4 `@utility` |
| Pseudo-elements, 3rd-party DOM overrides, complex selectors | `@layer components` — the genuine exceptions |
| A new colour / spacing / radius value | a **token** in `:root` + `@theme` |

> [!important] The default answer to "this looks repeated" is a **React
> component**, not a CSS class. An eyebrow label with a `::before` dot is an
> `<Eyebrow>` component — not a `.label-eyebrow` global class. `@layer
> components` is for what utilities and components genuinely *cannot* express.

There are currently **no `@layer components` entries** (the Laurin `.card-glass`
was removed with the home rebuild — ADR-0016). The Showreel's genuine effects are
expressed inline where they're dynamic: the star-SVG `mask-image` + animated
`mask-size` on the sphere panel, and the hero title's diagonal gradient
`mask-image` — both spring/scroll-driven, so they live on the component's
`style`, not in CSS.

There are **no CSS Modules** in this project — utilities + components cover
every case (motion is spring-based, so there are no keyframes to co-locate).

## Current theme state

The theme was rewritten **dark** for the Showreel rebuild (ADR-0016, replacing
the Laurin light theme of ADR-0014). Tokens now cover:

- **Colours** — `--background` (`#000`) / `--foreground` (`#f5f1ec`) plus
  Showreel surfaces/ink: `--ink` (target block), `--pf-card`, `--cc-search`,
  `--paper`/`--paper-alt`, `--nav-ink`, `--cc-light-ink`/`--cc-light-muted`. The
  **header** is an opaque segmented bar in **neutral greys**: `--nav-surface`
  (base/1px-gap), `--nav-item` (link tiles, **white**), `--nav-logo` (logo tile,
  slightly darker grey), `--nav-cta` / `--nav-cta-ink` (black CTA). Translucent layers `--nav-border`/`--glass-dark`/
  `--glass-border`/`--hairline`/`--watermark` → utilities `bg-ink`,
  `text-paper`, `border-glass-border`, … One non-colour token stays raw on
  `:root` for inline use: `--card-ivy` (slot-4 sphere card face gradient — mint →
  logo green → ocean blue, ADR-0035; was `--card-violet`; the unused
  `--loader-glow` was removed with it),
  and `--neon` (also `bg-neon` / `text-neon` via `--color-neon`: the header, footer and sphere logo marks) / `--neon-glow` (the neon logo's tube colour and bloom — the
  intro loader). The final block's white margin band is a plain
  `4vmin border-white` (no token).
- **Radii** — viewport-proportional: `--radius-card` (`3vmin`), `--radius-pf`
  (`2.5vmin`), `--radius-slider` (`1.6vmin`), `--radius-grid`, `--radius-target`
  → `rounded-card`, `rounded-pf`, … plus a fixed `--radius-btn` (`8px`,
  `rounded-btn`) shared by every button/pill + the header.
- **No type-scale tokens** — the Showreel's type is bespoke per element and
  viewport-unit based (`text-[18vmin]`, `text-[5.5vmin]`, …) via arbitrary
  utilities, so the `--text-*` scale was dropped.

Sizing/spacing is viewport-unit based (`vmin`/`vw`/`vh`) to match the original's
proportional layout, used through arbitrary utilities. The AdaptiveGrid root
font-scaling remains (harmless — the layout is vmin-driven, not rem-driven).
No `prefers-color-scheme` block (the design is a fixed dark experience).

### Sub-page tokens (Ivy Devs, 2026-10-25)

`/work`, `/services` and `/contact` are **rem-based** (the AdaptiveGrid root
font-size scales them with the viewport) on the black page, skinned with the
GetLayers `ai-studio-style` (ADR-0026). Added tokens → utilities:

| Token | Utility | Use |
|-------|---------|-----|
| `--accent` `#9a73f0` | `text-accent`, `bg-accent`, `border-accent`, `outline-accent` | THE one accent — focus rings, active filter, eyebrow rule, CLIENT badge. Ration it. |
| `--accent-soft` | `bg-accent-soft` | wash behind an active chip |
| `--accent-light` `#ddd6fe` | `bg-accent-light`, `text-accent-light`, `fill-accent-light`, `to-accent-light` | lavender — the accent's highlight: packets, glints, gradient ends in the `/services` showcase visuals |
| `--surface` / `--surface-raised` | `bg-surface`, `bg-surface-raised` | panels on the page / fields and cards inside a panel |
| `--line` | `border-line`, `bg-line` | hairlines and dividers |
| `--ink-muted` / `--ink-subtle` | `text-ink-muted`, `text-ink-subtle` | secondary copy / captions + meta (both pass AA on black at their sizes) |
| `--radius-panel` `1.5rem` | `rounded-panel` | sub-page panels and cards |
| `--studio-amber` `#ffb547` (+ `-glow`, `-line`) | `bg-studio-amber`, `text-studio-amber`, `border-studio-amber-line` | `/contact` studio plate HUD only — pulse, cursor, ticker (ADR-0037) |
| `--studio-hud` | `bg-studio-hud` | studio HUD pill glass |
| `--studio-dot-red` / `-amber` / `-green` | `bg-studio-dot-*` | studio URL-bar traffic lights |
| `--studio-backdrop`, `--studio-grid-line` | `bg-[image:var(--studio-backdrop)]`, `.studio-floor` | studio plate backdrop gradients and its perspective grid floor |

The footer slab inverts the page (`bg-paper text-ink`, black-alpha hairlines).
Headings use the showreel's two-tone pattern: first line full, second at
`opacity-40`.

### Responsive geometry tokens (`--sr-*`)

Because `vmin` collapses to the narrow width in portrait, the Showreel's
proportional geometry is **responsive** (ADR-0024). The handful of constants that
read wrong on phones/tablets — carousel card size/radius/fly-back, sphere heading +
body scales — are declared as `--sr-*` custom properties under `:root` (the
**desktop / SSR default**) and overridden on `document.documentElement` per layout
by `useShowreelLayout`. The single source of truth is `utils/showreel/geometry.ts`
(`GEO[mobile|tablet|desktop]`); the CSS `:root` defaults must stay in sync with its
`DESKTOP` set. JSX/`timeline.ts` read `var(--sr-*)`; the two sphere counter-scales
(JS math) read a numeric `geo` from the same table. This keeps tokens, not literals,
on the proportional geometry — and keeps the spring selectors stable (the browser
swaps the value live). See [[home-page]], [[utils]], [[hooks]].

> [!warning] react-spring resolves `var()` in an animated string
> When a `p.to(...)` selector first returns a string containing `var(--x)`,
> react-spring substitutes the value it reads from `:root` **at that moment**
> (the stylesheet's desktop default, before `useShowreelLayout` has run) and
> keeps it until `p` changes. A value that differs per layout *at rest* must
> therefore come from the numeric `geo`, not the CSS var — as the hero leaf
> card's offset does (`geo.heroLeafXVw`; `--sr-hero-leaf-x` only serves the
> robot view, ADR-0035).

## Typography

One face, bound in `@theme inline`:
- **Caveat SemiBold** — `font-hand` (`--font-hand`), homepage tour notes only.
  18 KB Basic Latin subset (`fonts/Caveat-SemiBold.woff2`), `preload: false`, so
  it is fetched only when a note renders; other pages never load it.
- **Zen Kaku Gothic New** — self-hosted Latin WOFF2 subsets
  (`src/app/fonts/`, `next/font/local`, 400/500/700) → `--font-zen` →
  `--font-sans` — all UI and headings. The subset covers ASCII plus
  `— → · ° −`: write copy with straight apostrophes/quotes (curly ones fall
  back to another face). See [[optimization-history]].

Marck Script was loaded but unused; it was removed on 2026-10-25 (one fewer
font request). The canvas wordmark inside the Pixel Glass scene uses
Helvetica/Arial (canvas text can't use the hashed `next/font` family).

## Styling rules

- Use utilities in JSX `className`; keep class strings short and readable.
- Extract a repeated pattern to a **React component** — not a `@layer
  components` class. See *Where a style goes* above (ADR-0012).
- Mobile-first responsive: `sm:` / `md:` / `lg:` / `xl:` prefixes.
- Dark mode: `dark:` prefix or token overrides in a `prefers-color-scheme` block.
- No inline `style` except for dynamic values (e.g. spring-animated values).

## Related

[[component-conventions]] · [[animation-system]] · [[new-page]]
