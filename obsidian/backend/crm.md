---
tags: [backend, crm, stable]
updated: 2026-12-02
---

# Ivy Desk — the CRM at `/admin`

Every contact-form inquiry becomes a **lead** in Postgres; the founders work it
through a pipeline at `ivy-dev.com/admin`. Ported from Goldiam's "House Desk"
(`~/Downloads/lumi-re`) and extended. Decision: [[decisions-log]] ADR-0050.

## Stack (Vercel only — no Supabase)

| Concern | Choice | Cost |
|---|---|---|
| Database | Neon Postgres via Vercel Marketplace, `drizzle-orm` + `@neondatabase/serverless` (HTTP driver) | Neon free plan |
| Sign-in | One shared **username** + password from env (`ADMIN_USERNAME`, scrypt hash, HMAC cookie) **plus passkeys** (`@simplewebauthn`) | free |
| Bot shield | Vercel BotID Basic on `/api/contact` and `/api/admin/session` | free |
| Alerts | Web Push (`web-push`, VAPID) + Resend e-mail; Discord optional | free tiers |
| E-mail threads | Resend send + inbound (`email.received` webhook) | Resend free (3k/mo) |
| Reminders | Vercel Cron `*/15 * * * *` → `/api/cron/reminders` | Pro plan |

## Data model — `src/lib/desk/db/schema.ts`

`contacts` (unique e-mail) ← `leads` (ref `NOC-XXXXXX`, stage, value, next step,
handled/seen) ← `activities` (timeline), `emails` (thread), `tasks`. Plumbing:
`reply_templates` (4 seeded), `passkeys`, `push_subscriptions`,
`admin_login_attempts`, `desk_notifications` (reminder dedupe).
Stages live in `src/lib/desk/stages.ts`: new → contacted → discovery → proposal → won / lost.

Migrations: `yarn db:generate` (writes `drizzle/`). Production applies them on every deploy (`vercel-build` → `scripts/migrate-desk.ts`, ADR-0051). `yarn db:migrate` works only where `DATABASE_URL` is readable; the Marketplace marks it sensitive. Keep them additive.

## Flows

- **Intake** — `POST /api/contact`: BotID → honeypot → zod → `saveLead()` (idempotent
  on the form's `key`, contact matched by e-mail) → `after()` → `alertNewLead()`
  (push + e-mail + Discord).
- **Reads** — Server Components call `src/lib/desk/queries.ts` after `requireAdmin()`.
- **Writes** — `/api/admin/*` routes call `assertAdmin()` then `src/lib/desk/mutations.ts`;
  every meaningful change is logged on the timeline.
- **E-mail** — sent with `Reply-To: lead+<leadId>@DESK_REPLY_DOMAIN`; replies arrive at
  `POST /api/webhooks/resend` (signature-verified), are matched to the lead and pushed.
- **Reminders** — the cron sends: unanswered > 2 h, tasks due, next steps reached,
  proposals cold > 7 days, and an 08:30 Boston digest e-mail. `?dryRun=1` plans without sending.

## Code map

- `src/lib/admin/` — auth, password, session, throttle, passkeys, paths
- `src/lib/desk/` — db, queries, mutations, save-lead, alerts, push, mail, threading, reminders, csv, insights
- `src/app/admin/**` → `src/views/admin/*` → `src/components/admin/*`
- `public/admin-sw.js` (alerts only, no cache), `public/admin.webmanifest`
- Tests: `yarn test` (vitest + PGlite, real migrations) — 34+ tests incl. route tests for `/api/contact`, cron and the Resend webhook

## Owner setup checklist

1. `vercel link` this repo to the ivy-dev.com project, then **you** run
   `vercel integration add neon` (an agent can't accept Marketplace terms).
   Migrations then run on the next production deploy (ADR-0051). For local work, use `yarn db:local`.
   ✅ Done 2026-12-02: project `ivy-new-website-test`, team `ishandh8-8391s-projects`.
2. Username is `ivydevs` (owner, 2026-12-02). `yarn admin:hash-password` → set `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`,
   `ADMIN_SESSION_SECRET` in Vercel (Production).
3. `npx web-push generate-vapid-keys` → `VAPID_*`. `CRON_SECRET` (32+ chars).
4. Resend: verify `ivy-dev.com` (SPF/DKIM), enable receiving on
   `reply.ivy-dev.com` (MX), add a webhook for `email.received` →
   `https://ivy-dev.com/api/webhooks/resend`, set `RESEND_*`, `DESK_*`.
5. Sign in on each phone → Settings → enable alerts (iPhone: Add to Home Screen first)
   and add a passkey.

## Local development (no Neon needed)

`yarn db:local` creates `./.desk-db` (PGlite — real Postgres in-process), then set
`DATABASE_URL=pglite:./.desk-db` in `.env.local`. Works for `next dev` and for
`next build && next start` on a laptop; refused on Vercel (`process.env.VERCEL`).
It's a server-external package (`next.config.ts`) loaded with a runtime
`require`, and cached on `globalThis` — hot reload opening a second engine on the
same folder corrupts it (if that happens: delete `.desk-db`, rerun `yarn db:local`).
Only one server may use the folder at a time.

## Limits / gotchas

- Reminder windows: the digest sends once between 08:30 and 12:00 Boston; "unanswered" looks back 72 h and overdue tasks 7 days, so a first deploy doesn't flood. "Cold" repeats weekly (keyed to the week's Monday).
- CSV-imported leads are marked handled + read (no reminders). Inbound webhook returns 502 when it can't fetch the mail, so Resend retries.
- `resend.webhooks.verify` takes `{ id, timestamp, signature }` mapped from the `svix-*` headers.
- drizzle drops table names when a query has one table in FROM, so correlated subqueries are written with explicit aliases (`queries.ts` `listContacts`).
- `getServerEnv()` caches — env-dependent tests need `vi.resetModules()`.

- One account; no roles. Password reset = new hash in Vercel + redeploy.
- Neon HTTP has no interactive transactions — writes are ordered to be retry-safe.
- iOS push needs the Home Screen app (iOS 16.4+), signed in there separately.
- A new VAPID key pair invalidates every saved device.
- BotID fails open outside Vercel (`next start` locally).
- Headless Playwright's default UA is treated as a bot — use a desktop Chrome UA.

## Related
- [[api-architecture]] · [[environment-variables]] · [[tech-stack]]
