---
tags: [frontend, page, stable]
updated: 2026-11-09
---

# Contact Page — `/contact`

`ContactView` (`src/views/contact.tsx`, Server Component) inside
`SubPageLayout`. Content: `src/data/content/contact.ts` + `site-links.ts`.
ADRs: [[decisions-log]] ADR-0026 (GetLayers), ADR-0027 (pipeline).

| Section | File | Notes |
|---------|------|-------|
| Hero (composition `artist-hero`, mirrored) | `views/contact.tsx` | 12-col: a tall plate (5 cols, sticky on desktop, 56vh below `md`) faces the copy column — eyebrow → `<h1>` "Tell us the idea. / We'll reply inside 24 hours." → lede → form → a three-cell `<dl>` ledger. Phones (ADR-0039): the copy column is `contents` and the items are ordered heading → plate (42svh) → form → ledger, so the page opens on the `<h1>`. Below `md` the plate is `relative` with `top: auto` (its desktop sticky `top` used to push it 112 px down over the next item). |
| 3D plate | `views/contact/contact-scene.tsx` → `components/3d/studio-desk.tsx` | **Studio Scene** (ADR-0037): a hooded developer typing at a desk. The monitor scrolls code on a CanvasTexture, with key flashes, mug steam, dust, three floating UI panels and pointer parallax. Warm amber palette, `FrameCap` 60 fps desktop cap, paused off-screen, still under reduced motion. Portrait frames dolly the camera back to fit the desk and stack the panels. HUD (DOM, `aria-hidden`, all springs): LIVE pulse, URL bar, a `<Handle>` "shipping now" ticker (`contactContent.studio.phrases`) and a pointer nudge. The scene's geometry and monitor drawing live in `components/3d/studio/` (`build-studio.ts`, `screen.ts`), shared with the homepage intro film (ADR-0038). Pixel Glass (`pixel-glass.tsx`) is the previous plate, still in `lazy.tsx`. |
| Form | `views/contact/contact-form.tsx` (client) | Radio-chip project type (`PROJECT_TYPES`), name, email, an optional "How did you hear about us?" select (`LEAD_SOURCES` in `data/content/contact.ts`; validated server-side, shown on the Discord embed only, not stored in Supabase), message 10–600 with a live count, hidden honeypot. Posts to `/api/contact` via `apiFetch`; success receipt ("Message landed.", `NOC-XXXXXX`) swaps in with `useTransition`; errors in a `role="alert"` line. Spring hovers only. |
| Founders | `views/contact/founders-strip.tsx` (client) | Viraj + Ishan looping portrait clips (`public/assets/founders/`), no autoplay under reduced motion (poster frame instead), `Inview` reveal, direct emails. Phones: the two cards stay side by side (3:4 clips, compact type). |
| Footer | `components/common/site-footer.tsx` | "Rather talk it through? / Book a 30-minute call." → Calendly (new tab). |

**Backend status.** `/api/contact` → Supabase + Discord is implemented, but
the original Supabase project no longer resolves; see the warning in
[[api-architecture]] and `supabase/migrations/0001_ivdevs_contact_inquiries.sql`.

## Related
[[home-page]] · [[work-page]] · [[services-page]] · [[api-architecture]] · [[environment-variables]]
