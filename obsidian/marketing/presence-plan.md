---
tags: [marketing, seo, plan]
updated: 2026-11-09
---

# Presence plan — SEO, content and off-site

The plan agreed 2026-11-09 for making Ivy Devs findable on Google and citable by
AI answer engines (ChatGPT, Perplexity, Google AI Overviews). On-site build:
[[frontend/content-pages]], [[seo-metadata]]. Writing rules: [[blog-playbook]].

Audiences: Boston/New England SMBs, US small businesses, startup founders.
Capacity: ~5 hrs/week.

## One-time setup (owner)

- [ ] **Google Search Console**: add `ivy-dev.com` as a *Domain* property, verify with the DNS TXT record, submit `https://ivy-dev.com/sitemap.xml`.
- [ ] **Bing Webmaster Tools**: import from Search Console (one click). Bing feeds ChatGPT search and Copilot.
- [ ] **Vercel**: Project → Analytics → enable Web Analytics; Speed Insights → enable. (The code is already in `layout.tsx`.)
- [ ] **Google Business Profile**: service-area business, Boston, address hidden. Category "Website designer" + "Software company". Link to ivy-dev.com; add the services and photos.
- [ ] Ask the four client founders for a **Google review** (Footy Up first).
- [ ] As each profile goes live, add its URL to `siteConfig.sameAs` in `src/lib/site.ts`.

## Directories & citations

Same name ("Ivy Devs"), URL and email everywhere:
Bing Places · Apple Business Connect · Clutch (ask clients for Clutch reviews too) · GoodFirms · DesignRush · Sortlist · Contra / Upwork agency profile · Babson alumni & venture directories · BBB (optional).

## Weekly rhythm (~5 hrs)

| Task | Time |
|------|------|
| Review the routine's draft PR: fact-check, add one real story, merge | 45 min |
| 3 LinkedIn posts from the PR's drafts (founder accounts + company page) | 1 hr |
| One outreach item: a directory, a review request, a guest-post or podcast pitch | 1.5 hr |
| Answer real questions (r/smallbusiness, r/startups, Indie Hackers) — no link spam | 1 hr |
| Search Console check (monthly: pick pages ranking 8–20 to refresh) | 30 min/wk avg |

## Weekly drafting routine

A scheduled Claude Code cloud routine (set up with `/schedule`, Mondays 09:00 ET)
on `ishandhodu/Ivy-New-website-test`. Its prompt:

> You are drafting this week's Ivy Devs blog post. Read `AGENTS.md`, `obsidian/marketing/blog-playbook.md`, `obsidian/marketing/content-calendar.md` and `obsidian/frontend/content-pages.md`. Take the first `queued` topic in the calendar. Research it on the web (current top results and "People also ask") so the post answers the question better than what ranks today. Write `src/content/blog/<slug>.mdx` from `src/content/blog/_template.mdx`, following every playbook rule (no prices, no invented client results, 2–4 internal links, takeaways, FAQs, `relatedService`), with `publishedAt` set to today. Mark the topic `drafted` in the calendar. Run `yarn lint && yarn build`; fix anything that fails. Create a branch `blog/<slug>`, commit, push, and open a pull request titled "Blog draft: <title>". In the PR description include: the target keyword, a 3-line summary, the places a founder should add a personal story (marked in the post as `{/* FOUNDER: … */}` comments), three LinkedIn post drafts and one X thread. Do not merge.

The founder review before merge is the quality gate. Never auto-merge.

> [!warning] Not scheduled yet (2026-11-09)
> Creating it failed with `repo_access_denied`: the Claude GitHub app isn't installed on `ishandhodu/Ivy-New-website-test`. Install it (via claude.ai/code → connect GitHub), then re-run `/schedule`.

## Backlinks & authority

- "Built by Ivy Devs" credit in client site footers (ask; link to the case study).
- Guest posts and podcasts: Babson, Boston startup newsletters, Venture Café Cambridge.
- Expert-quote requests (Qwoted, Featured) on AI/automation topics.
- One free interactive tool as a link magnet (e.g. an automation ROI calculator) — its own spec, later.
- Product Hunt / Indie Hackers launches for anything we ship publicly.

## 90-day targets (by 2027-02-09)

- 12+ posts published, one a week.
- GBP live with 4+ reviews; listed in 8+ directories.
- Search Console: impressions for service-page keywords; the blog indexed.
- First inbound lead whose "How did you hear about us?" answer is Google, AI or the blog.

## Measuring

- **Search Console:** queries, impressions, position per page.
- **Vercel Web Analytics:** visits per page and referrer.
- **Contact form:** the optional "How did you hear about us?" field appears on every Discord inquiry.
