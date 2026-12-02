---
tags: [frontend, page, crm]
updated: 2026-12-02
---

# Ivy Desk pages — `/admin` (CRM UI)

The signed-in CRM. Never linked from the site, `noindex`, its own PWA manifest.
Backend, data model and setup: [[backend/crm]]. ADR: [[decisions-log]] ADR-0050.

## Routes → views

`app/admin/**/page.tsx` import only from `src/views/admin/*` (ADR-0003).

| Route | View | Notes |
|---|---|---|
| `/admin/login` | `views/admin/login.tsx` | Username + password, or passkey (`login-form`), BotID started on mount |
| `/admin` | `today.tsx` | KPI tiles (`todaySummary`), due/overdue tasks, latest leads, going cold |
| `/admin/inbox` | `inbox.tsx` | Filters as searchParams, unread dots, 30 s `router.refresh()` |
| `/admin/leads/[id]` | `lead.tsx` | Deal controls, e-mail thread + composer + templates, tasks, notes, timeline; marks read |
| `/admin/pipeline` | `pipeline.tsx` | Kanban (`components/admin/kanban/`) |
| `/admin/contacts`, `/[id]` | `contacts.tsx`, `contact.tsx` | Search; editable profile |
| `/admin/tasks` | `tasks.tsx` | Overdue / Today / Upcoming / No date / Done |
| `/admin/calendar` | `calendar.tsx` | Month grid, agenda on phones |
| `/admin/insights` | `insights.tsx` | Server SVG charts from `lib/desk/insights.ts` |
| `/admin/settings` | `settings.tsx` | Alerts, passkeys, templates, CSV, config checklist |

`(desk)/layout.tsx` renders `DeskFrame` (`views/admin/shell.tsx`: `requireAdmin()` + unread count).
Shared view helpers: `views/admin/parts.tsx` (PageHeader, Panel, Empty, NotConnected), `serialize.ts`, `metadata.ts`.

## Components — `src/components/admin/`

- **Shell:** `desk-nav` (sidebar / phone tab bar), `desk-backdrop`, `desk-overlays`, `desk-ui-store` (zustand: palette + dialogs open).
- **Overlays:** `command-palette` (⌘K, native `<dialog>`, debounced `/api/admin/search`), `desk-dialog`, `new-lead-dialog`.
- **Lead page:** `lead-controls`, `email-composer`, `email-thread`, `note-form`, `timeline`, `delete-lead-button`.
- **Shared:** `lead-row`, `task-list`, `task-add-form`, `kpi-tile` (spring count-up), `stage-pill`, `icons`, `styles.ts` (class constants).
- **Alerts:** `alerts-prompt` — the panel above every desk page (`DeskShell`): on iPhone Safari it explains Add to Home Screen; in the Home Screen app or a desktop browser with alerts off it shows **Turn on alerts**; when blocked it says where to allow them. "Not now" snoozes it for 7 days (`localStorage`); it hides once alerts are on (ADR-0052). It shares `usePushAlerts` with the Settings panel.
- **Settings / insights:** `push-alerts` (`PushAlerts` + `usePushAlerts`, registers `/admin-sw.js`), `passkey-manager`, `template-editor`, `csv-tools`, `contact-profile-form`, `insight-charts`.
- **Kanban:** `@use-gesture/react` drag on a grip (`touch-none`), react-spring follow + tilt, optimistic move with rollback, sparse positions (`lib/desk/positions.ts`), Lost-reason prompt, stage `<select>` as the keyboard/phone alternative.

- **Design layer:** `login-scene` (Cynosure field aimed at the card + GlassLeaf, feathered and screen-blended; phones get the field only), `login-headline` (spring-text-engine), `desk-backdrop` / `desk-backdrop-scene` (dimmed Cynosure, desktop only, off on Today), `desk-pulse` / `desk-pulse-orb` (ivy orbloom orb on Today, desktop), `pipeline-flow` (stage nodes; `STAGES[].short` on phones), `stage-stepper` (clickable on the lead page), `motion.tsx` (staggered panel entrance).
- **Fallbacks:** reduced motion, no WebGL2, low memory or phone width → token CSS poster; scenes pause when the tab is hidden. One WebGL context per page.
- **Gotchas:** imperative `useSpring(() => …)` resets on every re-render (it hid ⌘K mid-typing) — use the declarative form; a blurred `::backdrop` on `<dialog>` made Chromium skip painting the panel.

## Styling

Tokens in `src/style/desk.css` (`--desk-*`, bound via `@theme inline`), imported
once from `globals.css`; selectors are desk-scoped (`[data-desk]`). The desk root
carries `data-lenis-prevent`; the site's consent banner is hidden on desk pages.
All motion is react-spring and respects `useMotionOff`.

## Related
[[backend/crm]] · [[design-system]] · [[animation-system]]
