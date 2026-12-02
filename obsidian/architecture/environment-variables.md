---
tags: [architecture, config, stable]
updated: 2026-12-02
---

# Environment Variables

Rules for handling configuration and secrets.

## Rules

- Store all secrets in **`.env.local`** — never commit it (it is git-ignored).
- Document every required variable in **`.env.example`** (committed, no real values).
- Reference variables in code via `process.env.VARIABLE_NAME`.
- Prefix with **`NEXT_PUBLIC_`** only if the value is safe to expose to the browser.
  Unprefixed variables are server-only.

## Current variables

| Name | Scope | Purpose |
|------|-------|---------|
| `NEXT_PUBLIC_SITE_URL` | public | Site origin (no trailing slash). Drives canonical URLs, OG/Twitter tags, `robots.txt`, `sitemap.xml`, JSON-LD. Falls back to `http://localhost:3000` when unset — **set it in production**. See [[seo-metadata]]. |
| `VERCEL_PROJECT_PRODUCTION_URL` | server-only (Vercel system) | Fallback origin when `NEXT_PUBLIC_SITE_URL` is unset; final fallback `https://ivy-dev.com`. |
| `DISCORD_WEBHOOK_URL` | server-only | Optional: also post each new lead to Discord (ADR-0044, ADR-0050). |
| `DATABASE_URL` | server-only | Neon Postgres (Vercel Marketplace) — Ivy Desk's database. Unset: leads go only to alert channels. |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD_HASH` / `ADMIN_SESSION_SECRET` | server-only | The shared `/admin` sign-in. Hash via `yarn admin:hash-password`; secret 32+ chars. |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT` | server-only | Web Push alerts. The public key is served to the desk by `/api/admin/push`. |
| `RESEND_API_KEY` / `RESEND_WEBHOOK_SECRET` | server-only | Resend send + inbound webhook verification. |
| `DESK_FROM_EMAIL` / `DESK_REPLY_DOMAIN` / `DESK_ALERT_EMAILS` | server-only | Sender, inbound reply domain, founder inboxes (comma-separated). |
| `CRON_SECRET` | server-only | Vercel Cron bearer for `/api/cron/reminders` (32+ chars). |

With no database **and** no alert channel, dev logs the submission and production returns 503. Full setup: [[backend/crm]].

`CONTACT_ENDPOINT` was removed in the rebrand (ADR-0027). An empty `KEY=` in a
copied `.env.example` is treated as unset (an empty URL would fail the build).
Local values live in the git-ignored `.env.local`; on Vercel set them under
Project Settings → Environment Variables.

Documented in `.env.example` (committed). Validated by `src/env.ts` (zod):
`publicEnv` for `NEXT_PUBLIC_*` (safe anywhere), `getServerEnv()` for
server-only secrets (route handlers only) — see [[api-architecture]]. Read env
through `src/env.ts`, never `process.env` directly.

> [!important] Secret handling
> Secret keys are **unprefixed** — `NEXT_PUBLIC_` is only for values safe in the
> browser. Secrets are read in server code (`app/api/**`); the browser never
> holds one. See [[api-architecture]].

When the next variable is introduced:
1. Add it to `.env.example` with a comment describing it.
2. Add a row to the table above (name, scope, purpose).
3. Add a [[changelog]] entry.

## Related

[[tech-stack]] · [[seo-metadata]] · [[backend/README]]
