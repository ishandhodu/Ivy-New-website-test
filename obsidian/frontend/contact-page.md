---
tags: [frontend, page, stable]
updated: 2026-10-25
---

# Contact Page — `/contact`

`ContactView` (`src/views/contact.tsx`, Server Component) inside
`SubPageLayout`. Content: `src/data/content/contact.ts` + `site-links.ts`.
ADRs: [[decisions-log]] ADR-0026 (GetLayers), ADR-0027 (pipeline).

| Section | File | Notes |
|---------|------|-------|
| Hero (composition `artist-hero`, mirrored) | `views/contact.tsx` | 12-col: a tall plate (5 cols, sticky on desktop, 56vh on phones) faces the copy column — eyebrow → `<h1>` "Tell us the idea. / We'll reply inside 24 hours." → lede → form → a three-cell `<dl>` ledger. |
| 3D plate | `views/contact/contact-scene.tsx` → `components/3d/pixel-glass.tsx` | GetLayers scene **Pixel Glass**: a transmission-glass **pixel ivy leaf** (vein = the hollow) bending the IVY DEVS wordmark, starfield, opaque far nebula plane, bloom + grain/glitch (EffectComposer in its own priority-1 frame, 60 fps desktop cap). Portrait frames stack the wordmark ("IVY / DEVS") and dolly the camera back so it fits. Paused off-screen. |
| Form | `views/contact/contact-form.tsx` (client) | Radio-chip project type (`PROJECT_TYPES`), name, email, message 10–600 with a live count, hidden honeypot. Posts to `/api/contact` via `apiFetch`; success receipt ("Message landed.", `NOC-XXXXXX`) swaps in with `useTransition`; errors in a `role="alert"` line. Spring hovers only. |
| Founders | `views/contact/founders-strip.tsx` (client) | Viraj + Ishan looping portrait clips (`public/assets/founders/`), no autoplay under reduced motion (poster frame instead), `Inview` reveal, direct emails. |
| Footer | `components/common/site-footer.tsx` | "Rather talk it through? / Book a 30-minute call." → Calendly (new tab). |

**Backend status.** `/api/contact` → Supabase + Discord is implemented, but
the original Supabase project no longer resolves; see the warning in
[[api-architecture]] and `supabase/migrations/0001_ivdevs_contact_inquiries.sql`.

## Related
[[home-page]] · [[work-page]] · [[services-page]] · [[api-architecture]] · [[environment-variables]]
