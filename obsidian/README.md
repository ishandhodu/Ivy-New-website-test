---
tags: [moc, home]
updated: 2026-11-09
---

# 🧠 Ivy Devs site — Project Brain

This vault is the **single source of truth** for the Ivy Devs website (package
`ivy-devs-site`, built on the `next16-claude-starter` + the GetLayers "AI Studio" template). It documents
how the project is built, why decisions were made, and how to extend it — for both
humans and AI agents (Claude Code, Cursor).

> [!info] What is this project?
> The website of **Ivy Devs** (Ivy Dev, LLC — ivy-dev.com), an AI-native studio in
> Boston: a scroll-driven WebGL showreel home plus `/work`, `/services` and
> `/contact`, built on Textura's Next.js 16 starter and the GetLayers library.
> Every motion is spring-based. The backend is `/api/contact` feeding **Ivy Desk**,
> the CRM at `/admin` (Neon on Vercel; [[backend/crm]], ADR-0050). Rebrand ADRs: [[decisions-log]] ADR-0025 → ADR-0028.

## 🗺️ Map of Content

### 00 — Meta
- [[meta/README|Meta overview]] — how to use and maintain this vault
- [[changelog]] — chronological log of notable project changes
- [[decisions-log]] — Architecture Decision Records (ADRs)
- [[optimization-history]] — what the optimization pipeline changed, why, and what must not be undone

### 01 — Architecture
- [[system-overview]] — the big picture, request lifecycle, mental model
- [[tech-stack]] — every dependency and why it is here
- [[folder-structure]] — where everything lives and what belongs where
- [[data-flow]] — how state, scroll, and animation data move through the app
- [[environment-variables]] — config & secrets handling

### 02 — Frontend
- [[routing]] — App Router conventions, route → view delegation
- [[design-system]] — Tailwind v4 tokens, CSS layers, styling rules
- [[animation-system]] — the spring component library (the core of this starter)
- [[text-engine]] — `spring-text-engine` usage summary & project rules
- [[text-engine-reference]] — full `spring-text-engine` API reference
- [[smooth-scroll]] — Lenis integration + scroll store
- [[component-conventions]] — how to write & place components
- [[home-page]] — the `/` landing page (the **Showreel** scroll experience) build & structure
- [[work-page]] — `/work`: client ring, filterable 20-build archive, testimonials
- [[services-page]] — `/services`: Spiral Network hero, disciplines, process, automations
- [[contact-page]] — `/contact`: Pixel Glass plate, the contact form, founders
- [[welcome-page]] — `/welcome`: the phone welcome screen a fresh open of `/` passes through (ADR-0042)
- [[html-semantics]] — semantic, accessible, SEO-correct markup rules
- [[seo-metadata]] — metadata, structured data, sitemap/RSS/llms.txt, analytics, bot detection
- [[desk-pages]] — `/admin`: the Ivy Desk CRM screens (ADR-0050)
- [[content-pages]] — the search-facing pages: service detail, case studies, blog, about, Boston
- [[components/animation-springs|Spring components catalog]]
- [[components/common|Common components catalog]]
- [[components/ui|UI primitives catalog]]
- [[hooks]] — custom hooks catalog
- [[utils]] — utility functions catalog

### 02b — Marketing
- [[marketing/presence-plan]] — SEO + content + off-site plan, weekly rhythm, the drafting routine
- [[marketing/blog-playbook]] — how every blog post is written
- [[marketing/content-calendar]] — the topic queue

### 03 — Backend
- [[backend/README|Backend overview]] — API layer + Ivy Desk
- [[backend/crm]] — Ivy Desk CRM: data model, flows, owner setup
- [[api-architecture]] — `app/api` route-handler convention & secret handling

### 04 — Workflows
- [[new-page]] — playbook for implementing a new page/section
- [[generic-layout-prompt]] — fill-in prompt template for a new page/section
- [[ivy-desk-guide]] — how the founders use the Ivy Desk CRM day to day
- [[ai-agent-guide]] — rules of engagement for AI agents working in this repo

### Templates
- [[templates/component-note|Component note template]]
- [[templates/hook-note|Hook note template]]
- [[templates/adr-note|ADR template]]

## 🏷️ Tag legend

| Tag | Meaning |
|-----|---------|
| `#stable` | Documented and reliable — safe to depend on |
| `#wip` | Work in progress / partially documented |
| `#todo` | Needs attention or is unfinished |
| `#decision` | Records or relates to an architectural decision |
| `#do-not-modify` | Code that must not be edited (animation engine) |

## 🔌 Obsidian setup

Open this folder (`obsidian/`) as an Obsidian vault. Recommended:
- **Graph view** — see how specs, components, and hooks connect
- **Dataview plugin** — query notes (e.g. list all `#wip` pages)
- **Templates core plugin** — point it at the `templates/` folder
