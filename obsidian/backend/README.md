---
tags: [backend, stable]
updated: 2026-12-02
---

# Backend

`next16-claude-starter` is frontend-first, but it now has a server **API
layer**: Next.js Route Handlers under `src/app/api/`, plus **Ivy Desk** — a
Neon Postgres database and a signed-in CRM at `/admin` ([[backend/crm]], ADR-0050).

## What exists

- **API endpoints** — `app/api/**/route.ts` Route Handlers. Convention and
  rules: [[api-architecture]].
- **Env validation** — `src/env.ts` (zod), public vs server-only split.
- **Shared API helpers** — `src/lib/api/` (`handle`, `ApiError`) and the
  client-side `src/lib/api-client.ts`.

## What does not exist yet

- Multi-user accounts / roles (the desk has one shared login + passkeys)
- Server Actions (the project default for mutations is still TBD — currently
  everything goes through `app/api`)

## When more backend is added

- `database-schema.md` — tables, relations, migrations
- `auth.md` — authentication flow & session handling

Also: add deps to [[tech-stack]], record an ADR in [[decisions-log]], update
[[data-flow]], add a [[changelog]] entry.

> [!tip] Deployment target
> The repo targets **Vercel**. Route handlers run on Fluid Compute (Node.js) —
> do not use the Edge runtime. Prefer Vercel-native options (Marketplace
> databases like Neon Postgres, Clerk for auth).

## Related

[[api-architecture]] · [[system-overview]] · [[tech-stack]] · [[environment-variables]]
