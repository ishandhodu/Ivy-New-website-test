# Ivy Devs — ivy-dev.com

The website of **Ivy Devs** (Ivy Dev, LLC), an AI-native studio in Boston:
websites, AI agents and automations.

- **`/`** — a scroll-driven WebGL showreel ("The internet is being rebuilt"):
  intro loader → 3D card carousel (ApplyWise, Outfittr) → particle sphere seen
  through the ivy leaf → client-work reel → a camera flight through the build
  archive → the chrome ivy leaf and the closing CTA.
- **`/work`** — the four client builds on a 3D ring, the filterable 20-build
  archive (client work and concepts, always labelled), testimonials.
- **`/services`** — six disciplines over the "Spiral Network" scene, the
  process, the automations menu.
- **`/contact`** — the contact form (→ Supabase + Discord) beside the "Pixel
  Glass" scene, and the founders.

Built on Textura's [next16-claude-starter](https://github.com/textura-agency/next16-claude-starter)
and the [GetLayers](https://getlayers.ai) "AI Studio" template, with library
sections and scenes re-skinned to one Style (`getlayers.json`).

## Run it

```bash
yarn install
cp .env.example .env.local   # fill in Supabase (+ Discord) for the contact form
yarn dev                     # http://localhost:3000
```

| Script | Purpose |
|--------|---------|
| `yarn dev` | Development server |
| `yarn build` | Production build |
| `yarn start` | Serve the production build |
| `yarn lint` | ESLint |

### Environment

| Variable | Scope | Purpose |
|----------|-------|---------|
| `NEXT_PUBLIC_SITE_URL` | public | Canonical origin (falls back to the Vercel production domain, then `https://ivy-dev.com`) |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | server | Contact form → table `ivdevs_contact_inquiries` |
| `DISCORD_WEBHOOK_URL` | server | One Discord message per inquiry (optional) |

Without Supabase set, the contact route logs submissions in development and
returns 503 in production.

## Where things live

| What | Where |
|------|-------|
| All copy, links, projects, services, testimonials | `src/data/content/` |
| Pages (routes delegate to views) | `src/app/**/page.tsx` → `src/views/` |
| 3D scenes (R3F) | `src/components/3d/` |
| Brand mark (ivy leaf geometry) | `src/lib/brand.ts`, `public/assets/brand/` |
| Design tokens | `src/app/globals.css` |
| Project screenshots / portfolio clips / founder clips | `public/assets/work/`, `public/assets/showreel/`, `public/assets/founders/` |

To add a project: append it to `src/data/content/projects.ts` and drop a
landscape screenshot at `public/assets/work/<slug>.jpg`. It appears on `/work`
(and in the JSON-LD) automatically.

## Documentation — read before changing code

Everything about how this is built lives in the **`obsidian/`** vault (open it
in Obsidian, or read the Markdown). Start at [`obsidian/README.md`](./obsidian/README.md).
The hard rules (spring-only motion, tokens, semantic HTML, routes → views, no
`any`) are in [`AGENTS.md`](./AGENTS.md); performance invariants that must not
be undone are in [`obsidian/meta/optimization-history.md`](./obsidian/meta/optimization-history.md).

Claude Code hooks in `.claude/settings.json` point AI agents at the vault on
every session and ask them to keep it updated.

## Deploy

Next.js on Vercel — import the repo, set the environment variables above,
deploy. No `vercel.json` needed.
