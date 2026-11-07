---
tags: [architecture, config, stable]
updated: 2026-10-25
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
| `SUPABASE_URL` | server-only | Optional Supabase project the contact form also writes to (table `ivdevs_contact_inquiries`). ADR-0027, ADR-0044. |
| `SUPABASE_ANON_KEY` | server-only | The project's anon key (RLS allows anon INSERT only). Kept server-side even though it is "public" by Supabase's design — the browser never calls Supabase. |
| `DISCORD_WEBHOOK_URL` | server-only | Discord incoming webhook — the contact inbox, one embed per inquiry. Set this and/or Supabase; with neither, dev logs the submission and production returns 503 (ADR-0044). |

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
