---
tags: [marketing, content, workflow, stable]
updated: 2026-11-09
---

# Blog playbook — how every post is written

Rules for anyone (human or the weekly Claude routine) writing an Ivy Devs post.
Technical details: [[frontend/content-pages]]. Topic queue: [[content-calendar]].

## Who we write for

1. **Local / regional SMBs** (Boston, New England): owners of service businesses, clinics, firms.
2. **US small businesses** searching "AI automation for X", "website for Y".
3. **Startup founders** who need an MVP, a landing page, AI features.

Write for a busy owner, not a developer. Explain any technical term in the sentence it appears.

## Every post

- **One target question**, the `targetKeyword` in `meta`. The title answers it or promises to.
- **Answer first.** `takeaways` (2–5 bullets) give the full answer; the body earns it. This is what Google snippets and AI answers quote.
- **1,200–2,000 words.** `##` for sections (they become the table of contents), `###` inside them. Never `#`.
- **Specific over generic.** Real numbers, real tools, real steps. Our own builds and this site are fair game; client results only as they appear in [[#Facts we may use]].
- **2–4 internal links**: the related service page (`/services/<slug>`), a case study (`/work/<slug>`) or an older post. Plain markdown links (`[text](/services/ai-automation)`).
- **`relatedService`** set whenever a service fits — it adds the CTA card.
- **3–5 `faqs`** that real people ask (check Google's "People also ask"). Short, direct answers.
- **One human touch.** Before merge, a founder adds a real anecdote, opinion or lesson. Non-negotiable: unreviewed AI posts at scale risk Google's "scaled content abuse" policy and sound like everyone else.

## Voice

- Plain, confident, a little opinionated. Short sentences. "We", not "Ivy Devs is proud to".
- No hype words: *revolutionize, unlock, leverage, seamless, game-changer, in today's fast-paced world, delve*.
- No prices (owner's rule). Talk about what drives cost; for market context, say "typically" and stay general.
- Never trash competitors or tools — say when the cheaper option is the right one.
- Founder pronouns are not confirmed: refer to Viraj and Ishan by name.

## Facts we may use

- Client builds (only these four): Footy Up (Boston youth soccer, 21 days, "registrations doubled the week it went live" — Alexander Rapo), Eastwick (Raleigh window cleaning, instant estimates, 14 days), ApplyWise (AI college advising, 24 days, currently offline), Outfittr (secondhand marketplace, 18 days).
- Everything else in `projects.ts` is a **concept** — call it one.
- Our site's own numbers: [[optimization-history]] (e.g. fonts 2.8 MB → 39 KB, LCP 24.4 s → ~2 s, Lighthouse 98/94 perf, 100 SEO).
- Timelines per service: `data/content/service-pages.ts`.

## MDX mechanics

Copy `src/content/blog/_template.mdx` to `<slug>.mdx` (lowercase, hyphens, the keyword). In prose, avoid bare `<` and `{` (MDX reads them as JSX). Available components without import: `<Callout title="…">…</Callout>`, `<Figure src alt width height caption />` (images in `public/assets/blog/<slug>/`). Run `yarn lint && yarn build` — the build validates `meta`.

## After it ships

Repurpose into 3 LinkedIn posts (one per section idea, a hook line first, the link in the first comment) and one X thread. The weekly routine drafts these in the PR description.
