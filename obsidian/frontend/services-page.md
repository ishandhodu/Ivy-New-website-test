---
tags: [frontend, page, stable]
updated: 2026-11-09
---

# Services Page — `/services`

`ServicesView` (`src/views/services.tsx`, Server Component) inside
`SubPageLayout`. Content: `src/data/content/services.ts`. GetLayers build state:
`getlayers.json`. ADRs: [[decisions-log]] ADR-0026, ADR-0029 (the showcase).

| Section | File | GetLayers source | Notes |
|---------|------|------------------|-------|
| Hero | `views/services/services-hero.tsx` (client) | composition `negantropy-void` + scene **Spiral Network** (`components/3d/spiral-network.tsx`) | 220lvh track, sticky `h-lvh` stage. A `ProgressTrigger` (track top→bottom, `frameInterval={0}`) writes 0→1 into a ref the scene reads per frame — the camera dives into the web. `<h1>` bottom-left (two-tone, `TextReveal` per line), bracketed eyebrow, index "( 06 ) disciplines" + lede + ghost `PillLink` bottom-right, scroll cue. Two scrims keep the copy legible over the dive. Canvas paused when the stage leaves the viewport (`useInView`). |
| Disciplines | `views/services/service-showcase.tsx` + `service-showcase-mobile.tsx` + `visuals/*` | **pinned service showcase** (replaced Colonnade 2026-10-25; the GetLayers `colonnade` conveyor is kept for the copy swap) | `lg` up: a track of `100lvh + 6 × 90lvh` with a sticky `h-lvh` stage on a 12-col grid. Left 5 cols: a 01–06 rail (`<nav>` of buttons, `aria-current="step"`, a hairline meter fills with chapter progress; a click scrolls Lenis to the chapter) over the chapter copy (index, `<h2>` title, lead, points). Right 7 cols: a `bg-surface` panel with corner ticks + caption strip hosting the open chapter's **visual**. A `ProgressTrigger` (`frameInterval={0}`) sets `active = floor(progress × 6)` and writes progress-within-chapter to a ref the visual reads per frame. Copy swaps on standalone `SpringValue`s (enters from the scroll direction, `fadeMask`, 700 ms); visuals cross-fade 600 ms and the outgoing one unmounts. The stage follows the copy only where scrolling settles: a chapter's visual mounts after it has held 160 ms, and a rail jump mounts nothing until its glide lands (Lenis `onComplete`, with a timeout fallback if the glide is interrupted). **Below `lg` (phones, tablets — ADR-0039) it is the same pinned stage**, with the same track (`100lvh + 6 × 90lvh`), chapter maths, conveyor, cross-fade, settle gate and one visual at rest, laid out for portrait: a sticky `h-lvh` stage whose content fills the top `svh` (nothing under Safari's toolbars), with the 01–06 rail (buttons stretch to the width), then the visual panel (`flex-1`, min 30svh), then the chapter copy grid-stacked in one cell (so the panel never resizes between chapters; points as small wrapped chips, tighter type, all copy kept). `compact = useMediaQuery("(max-width: 63.99rem)") && !robot`; `pinned = staged \|\| compact` drives behaviour, `compact` only the classes, so desktop never takes a phone branch. Before hydration and for robots the `<ol>` stacks, each chapter with a 70svh `MobileVisual` panel mounted only while on screen. **One copy DOM for both layouts** — robots and screen readers get all six services once, in order. |
| Process | `views/services/process-stack.tsx` + `process-card.tsx` | section **Cards Almanac** | Sticky cards that pile (peek offsets in rem), buried cards recline/shrink/dim — the source's per-frame maths on the shared ticker via `ProgressTrigger tag="ol"`. Copy reveals via `fadeMask` (A11y audits read resting colours). Robots and reduced motion get the copy revealed. Phones: a slimmer 16:6 cover band (numeral 4rem), and the pins re-measure on width changes only (`pinKey`) — iOS toolbar height changes used to re-pin the pile mid-scroll. |
| Automations | `views/services/automation-catalog.tsx` | — (ruled index) | The playbook's four automation groups; dense after two airy sections. Two columns on phones (all 16 items visible). |
| Service index | `views/services/service-index.tsx` | — (ruled index) | "Every service, in detail.": one plain link card per `/services/[slug]` detail page (ADR-0048) — the crawlable way into each service. No motion. |
| Footer | `components/common/site-footer.tsx` | composition `lumora-footer` | "Have something to automate? / Tell us the idea." |

JSON-LD: an `ItemList` of `Service` entries (provider → the Organization `@id`).

### Showcase visuals (`views/services/visuals/`)

Order (owner, 2026-10-25, revised): Automations → AI agents → 3D websites →
SaaS & AI products → Web apps → Quotes & lead capture. Each service's `visual` in
`services.ts` names its demo and carries the demo copy (chat lines, node
labels, quote options). Every visual is a client leaf with props
`{ visual, active, progress, still }` (`visuals/types.ts`), registered as a
lazy chunk in `visuals/index.tsx` (`ServiceVisualView` switches on `kind`;
`preloadVisual` fetches the next chapter's chunk without mounting it).

| # | Visual | File | GetLayers source | Tech | Interaction |
|---|--------|------|------------------|------|-------------|
| 1 | Site tunnel | `site-tunnel.tsx` + `tunnel-engine.ts` (verbatim engine) | Image Motion tool, preset `rf-tunnel` | Canvas 2D | 16 wall slots = 13 work screenshots (optimizer WebP) + the three portfolio recordings (load only while mounted; posters fill the slot until a frame). Chapter scroll pushes the flight, drag scrubs (mouse: both axes; touch: sideways only, `touch-pan-y`), flick inertia, pointer steers a spring tilt + vanishing-point pan. |
| 2 | Workflow window | `workflow-window.tsx` | template Relay `hero/*` | DOM/SVG + springs | Load sequence (grid wave → nodes → connectors draw → first packet), packet loop with eased trip + port flashes (written to the DOM on the shared ticker), each finished trip logs a "last run" (Relay `Shift`), pointer tilt + depth layers. Re-laid for a 4-step chain. |
| 3 | Agent orb + chat | `agent-orb.tsx`, `components/3d/agent-orb.tsx` | Orb Studio `nebula-violet-01` (`orbloom@0.1.0`) | WebGL (orbloom) | Chat lines type out on `SpringValue`s; the orb follows listening → thinking → speaking (synthetic syllable level) and loops; leans toward the pointer. |
| 4 | Product dashboard | `product-dashboard.tsx` | template Relay `signals/*` | DOM/SVG + springs, CSS 3D | Glass panes at depth (MRR + drifting curves, ring gauge, week heatmap, face stack → initials, AI insight typing); the pointer tilts the group and spreads the panes along z. Relay's play → hold → reset loops. |
| 5 | Blocky Grid | `blocky-grid.tsx`, `components/3d/blocky-grid.tsx` | scene `blocky-grid`, roll 008 + style tint | WebGL (R3F) | Tiles rise through the black plane under the pointer, click = ripple; a ghost cursor wanders between visits, one ripple on entry. |
| 6 | Instant quote | `instant-quote.tsx`, `components/3d/quote-particles.tsx` + `components/3d/particle-forms/*` | Relay `pricing/run-meter` + `price-roll`; Particle Forms `portal` | DOM + WebGL (raw three + bloom) | Real radio chips + a native range under a drawn meter; odometer price; a re-quote implodes/re-forms the particle portal and flashes its bloom; the missed-call toast slides in on a cycle. `aria-live` price, `aria-valuetext`. |

WebGL leaves release their context on unmount (`WEBGL_lose_context`) — the
orb and the particle engine don't on their own, and chapter churn would hit
Chrome's ~16-context cap and blank the hero's scene. The tunnel's recordings
load only while it is active and swap into their slots whichever of the
posters or the first frame arrives first.

Rules every visual keeps: decoration is `aria-hidden` (only #6's form is
exposed); springs only (Relay's CSS transitions became `@react-spring/web`);
loops ride the shared ticker and stop when `active` is false; `still`
(reduced motion / robot) renders a still frame — the tunnel at t = 0.12, the
grid's ghost parked (and it draws on demand, snapping to the pointer), the
particles settle then stop, chat fully typed. Robots get no visuals at all.

**Scene port notes (Spiral Network).** One canvas instead of the source's three
EffectComposers; the bloom is approximated by full soft discs + a faint glow,
points ×1.15, brightness 1.15 (contract: ≤ 1.5). Tint: bg/inner/flame from the
`ai-studio-style` tint map; the rim (`outerColor`) and atmosphere moved from
the near-black `secondary` role to the violet family so the web reads on black.
Materials are instances passed by reference (R3F copies JSX `uniforms`).
Reduced motion freezes time (no spin/drift) but still renders.

Phone sizing (ADR-0039, layout only): `workflow-window` and `product-dashboard`
fill more of a narrow panel (`@max-[30rem]` container query: 98cqw / 94cqh
instead of 88/84 — their interior is em-based off width/45, so widening is the
only legibility lever; the dashboard's box moved to a `--dash-box` custom
property for this). `instant-quote` on a short panel (`@container (max-height:
22rem)`) tightens the card and hides the decorative toast so they don't collide.

The old Colonnade (`service-colonnade.tsx`, `colonnade-column.tsx`) is kept in
the tree, unused — it was never committed, so deleting it would lose it.

## Related
[[home-page]] · [[work-page]] · [[contact-page]] · [[design-system]] · [[animation-system]]
