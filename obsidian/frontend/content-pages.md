---
tags: [frontend, seo, content, stable]
updated: 2026-11-09
---

# Content pages — services, case studies, blog, about, Boston

The search-facing half of the site (ADR-0047, ADR-0048). The showreel, `/work`
board and `/services` showcase are the experience; these pages are what Google
and LLM answer engines read and rank. All are **Server Components with no
WebGL**, statically generated, and share one look: breadcrumbs → eyebrow → one
`<h1>` → answer-first lede → sections → the footer slab.

## Routes

| Route | View | Data |
|-------|------|------|
| `/services/[slug]` (6) | `views/service-detail.tsx` | `data/content/service-pages.ts` (+ `services.ts` points & process) |
| `/work/[slug]` (4, client builds only) | `views/case-study.tsx` | `data/content/case-studies.ts` (+ `projects.ts`, `testimonials.ts`) |
| `/blog` | `views/blog.tsx` | `lib/content/posts.ts` |
| `/blog/[slug]` | `views/blog-post.tsx` | `src/content/blog/<slug>.mdx` via `lib/content/posts.ts` |
| `/about` | `views/about.tsx` | `data/content/about.ts` + `founders` in `site-links.ts` |
| `/boston` | `views/boston.tsx` | `data/content/boston.ts` |

Dynamic segments export `dynamicParams = false`: unknown slugs 404.

Also generated: `/blog/[slug]/opengraph-image` (per-post share card, `next/og`),
`/blog/feed.xml` (RSS), `/llms.txt` (LLM site map) — see [[seo-metadata]].

## Rules

- **No prices on the site** (owner, 2026-11-09: "scope first, then price"). Timelines are fine.
- **Concepts are never case studies.** Only `kind: "client"` builds get `/work/[slug]`. `ProjectCard` labels every card "Client work" or "Concept"; concepts link out to the spec site.
- **No invented results.** The only metrics are ones a client said in a confirmed testimonial.
- **One local page.** `/boston` only — no per-city pages (doorway-page penalty).
- FAQ markup only for FAQs that are visible on the page (`FaqList` renders both).
- Founder copy avoids pronouns (none confirmed).
- Small labels use `text-ink-muted`, never `text-ink-subtle` (3.6:1 on black fails WCAG AA). On paper use `text-black/65`, not `/50`.

## Shared components — `src/components/content/`

| File | Export | Role |
|------|--------|------|
| `page-intro.tsx` | `PageIntro` | Eyebrow → `<h1>` (two-tone `TextReveal`) → lede; `before`/`after` slots for breadcrumbs and meta rows. The lede is **not** faded in: it is the LCP element, and an `Appear` held it at opacity 0 until hydration (mobile LCP 3–5 s → ~3 s, perf 75–89 → 90–94) |
| `breadcrumbs.tsx` | `Breadcrumbs` | `<nav aria-label="Breadcrumb"><ol>` + `BreadcrumbList` JSON-LD |
| `faq-list.tsx` | `FaqList` | Native `<details>` FAQ + `FAQPage` JSON-LD |
| `project-card.tsx` | `ProjectCard` | Build card: client → case study, concept → labelled external link, offline → no link |
| `post-list.tsx` | `PostList` | Post cards (pillar, title, description, `<time>`, reading time) |

Plus `components/common/json-ld.tsx` (`JsonLd`, escapes `<`) and
`components/blog/mdx-elements.tsx` (prose styles, `Figure`, `Callout`) — see [[components/common]].

## The blog (ADR-0047)

- Posts are `src/content/blog/<slug>.mdx`; the file name is the slug. Files starting with `_` are ignored (`_template.mdx`).
- Each post exports `meta`, validated by `lib/content/schema.ts` (zod) **at build** — a bad field fails the build with the file name.
- `lib/content/posts.ts` is the **only** module that knows posts are MDX: `getAllPosts`, `getPost`, `getPostsForService`, `getRelatedPosts`. To move to a CMS (Sanity etc.), rewrite this file only.
- `draft: true` posts build in dev, never in production.
- MDX config is in `next.config.ts` (`remark-gfm`, `rehype-slug`, by string name for Turbopack). Global element map: `src/mdx-components.tsx`. `#` in a post renders as `<h2>` (the title is the `<h1>`).
- The table of contents is built from the raw source's `##` headings with `github-slugger`, matching `rehype-slug`'s ids.
- A post with `relatedService` shows a CTA card for that service and appears in that service page's "Further reading".
- How to write one: [[marketing/blog-playbook]]. What to write next: [[marketing/content-calendar]].

## Linking

- Footer (every sub-page): Pages (+ Blog, About, Boston studio via `companyLinks`) and a Services column with all six detail pages.
- `/services` ends with `ServiceIndex` (`views/services/service-index.tsx`) linking each detail page.
- The `/work` project sheet shows "Read the case study" for client builds.
- The header is unchanged (it is shared with the home showreel).

## Related

[[seo-metadata]] · [[routing]] · [[html-semantics]] · [[marketing/presence-plan]] · [[decisions-log]]
