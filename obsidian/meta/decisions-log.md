---
tags: [meta, decision]
updated: 2026-12-02
---

# Decisions Log (ADRs)

Architecture Decision Records. Each entry captures a choice, its context, and its
consequences. Use [[templates/adr-note]] for new entries. Newest first.

---

## ADR-0052 — The alerts prompt sits on every desk page, not only in Settings

- **Status:** Accepted
- **Date:** 2026-12-02

**Context.** On iPhone, push only works from the Home Screen app, and the only switch
was under Settings → Alerts. Founders opened the desk on a phone, saw no way to turn
alerts on, and got none.

**Decision.** `AlertsPrompt` (in `DeskShell`, above each page) shows the one next step for
this device. On iPhone Safari it explains how to add the Home Screen app. In the Home Screen
app, or a browser with alerts off, it shows a **Turn on alerts** button (permission needs a
tap, so it can't be automatic). When alerts are blocked, it says where to allow them. It
hides once alerts are on, and "Not now" snoozes it for 7 days. The logic is shared with
Settings through `usePushAlerts`. `/admin` sets `viewport-fit=cover` (`deskViewport`), and
the phone header pads by `safe-area-inset-top`, so the Home Screen app's bar clears the
status bar.

**Consequences.** Each new device is asked once. The public site's viewport is unchanged.

---

## ADR-0051 — Desk migrations run in the Vercel production build

- **Status:** Accepted
- **Date:** 2026-12-02

**Context.** The Neon Marketplace integration stores `DATABASE_URL` as a *sensitive*
env var: `vercel env pull` returns it empty, so `yarn db:migrate` can't run from a laptop.

**Decision.** `package.json` gets a `vercel-build` script (Vercel prefers it over `build`):
`tsx scripts/migrate-desk.ts && next build`. The script applies `drizzle/` with the
neon-http migrator, preferring `DATABASE_URL_UNPOOLED`, and **only when
`VERCEL_ENV=production`**. Previews and local builds skip it, so a branch's
migration never reaches live data before merge.

**Consequences.** Merging a migration to `main` applies it on deploy, so keep migrations
additive ([[backend/crm]]). A failed migration fails the build, and the previous deploy
stays live. `yarn db:migrate` still works where `DATABASE_URL` is readable.

---

## ADR-0050 — Ivy Desk: an in-house CRM at `/admin` on Neon, with passkeys, push, Resend and cron

- **Status:** Accepted by the owner 2026-12-02 (plan `~/.claude/plans/you-know-how-we-agile-hamster.md`). Merged to `main` and deployed the same day (`/admin` live on www.ivy-dev.com); the desk stays in "not set up" until Neon and the `ADMIN_*` / `VAPID_*` / `CRON_SECRET` env vars are added in Vercel.
- **Date:** 2026-12-02
- **Context:** Leads only reached a Discord channel — the Supabase project behind ADR-0027/0044 no longer resolves. Nothing was searchable, there were no follow-ups and nothing reminded anyone. Goldiam's House Desk (another Ivy Devs build) had proven the pattern. The owner wanted a better one, **Vercel-only (no Supabase)**, one shared login, push + e-mail alerts, a pipeline kanban, two-way e-mail, tasks and ⌘K; no AI copilot; start with no imported history.
- **Decision:**
  - Neon Postgres via the Vercel Marketplace with drizzle (HTTP driver); every inquiry is stored before any alert goes out.
  - Auth: env-based shared account — a username (`ADMIN_USERNAME`, not an e-mail, per the owner) + scrypt password + HMAC cookie, ported from Goldiam — plus WebAuthn passkeys (SimpleWebAuthn), chosen over Clerk because Clerk's free plan has no MFA and needs DNS for production.
  - Alerts: Web Push (VAPID) and Resend; Discord kept only as an optional extra.
  - E-mail threads via a per-lead `Reply-To` plus-address and Resend's inbound webhook.
  - Vercel Cron every 15 min for reminders and a daily digest, deduped in Postgres.
  - BotID Basic on the contact form and sign-in.
  - Supabase code, env and migration removed.
- **Consequences:** New deps (see [[tech-stack]]); vitest + PGlite tests; the privacy policy now names Neon/Vercel and Resend. Owner must provision Neon and Resend DNS. Full detail: [[backend/crm]].

---

## ADR-0049 — Blog posts are drafted weekly by a Claude routine, merged by a founder

- **Status:** Approved by the owner 2026-11-09. Blocked: creating the routine returned 403 `repo_access_denied`. The Claude GitHub app must be installed on `ishandhodu/Ivy-New-website-test` (owner: Ishan) first; then create it with `/schedule` (Mondays `0 14 * * 1` UTC = 9:00 ET in winter, Sonnet 5.5, Default env).
- **Date:** 2026-11-09
- **Context:** The owner has about 5 hours a week for marketing and asked whether a CMS like Sanity could be connected "via API" so posts get produced automatically. The site's posts are MDX in the repo (ADR-0047).
- **Decision:** No CMS. A scheduled Claude Code cloud routine (Mondays) takes the next `queued` topic from `obsidian/marketing/content-calendar.md`, researches it, writes the MDX post by `blog-playbook.md`, runs lint and build, and opens a PR with LinkedIn/X drafts. Git is the API. A founder fact-checks, adds one real story and merges; Vercel publishes. The routine never merges. Prompt: [[marketing/presence-plan#Weekly drafting routine]].
- **Consequences:** No new service, cost or editor UI. Publishing needs a GitHub review, which is the quality gate against Google's scaled-content policy. If non-developers ever need to publish, swap `lib/content/posts.ts` for a CMS reader (ADR-0047's seam).

---

## ADR-0048 — Search-facing detail pages: services, case studies, about, Boston

- **Status:** Accepted
- **Date:** 2026-11-09
- **Context:** The site had five indexable pages. `/services` and `/work` are immersive single pages, so no URL targeted a buyer's search ("AI automation agency", "AI chatbot development", "Boston web agency"), there were no case studies and no page about the founders (E-E-A-T).
- **Decision:** Add static Server Component pages with no WebGL, generated from typed data:
  - `/services/[slug]` × 6 (`service-pages.ts`): answer-first intro, who it's for, deliverables, timeline, the shared process, related work, FAQs (`FAQPage`), reading list, `Service` + `BreadcrumbList` JSON-LD.
  - `/work/[slug]` × 4, **client builds only** (`case-studies.ts`): problem → build → result, the client's confirmed testimonial as a `Review`.
  - `/about`: story, founders (`Person` nodes with `@id`s that blog bylines point at), principles.
  - `/boston`: the single local landing page, no per-city pages.
  - The site JSON-LD becomes `ProfessionalService` with `areaServed`; `siteConfig` gains `sameAs`, `address`, `areaServed`.
  - Linking: a footer Services column and `companyLinks` (Blog, About, Boston), a `ServiceIndex` under the `/services` showcase, and "Read the case study" in the `/work` sheet. The header is unchanged, because it is shared with the home showreel.
  - Owner rules: **no prices** on the site (2026-11-09), timelines only. No invented results.
- **Consequences:** 13 new indexable URLs. Copy lives in data files; facts must stay true to the playbook and testimonials ([[marketing/blog-playbook#Facts we may use]]). The showreel, `/services` showcase and `/work` board are untouched apart from the added links.

---

## ADR-0047 — Blog on MDX in the repo, behind one content loader

- **Status:** Accepted
- **Date:** 2026-11-09
- **Context:** The owner wants to build presence and SEO themselves with a blog, authored as files in the repo (owner's choice over a headless CMS), with room to automate drafting.
- **Decision:**
  - `@next/mdx` (pinned to `next`'s version) with `remark-gfm` + `rehype-slug` named by string (Turbopack can't take plugin functions).
  - Posts are `src/content/blog/<slug>.mdx`, each exporting `meta`, validated by zod at build (`lib/content/schema.ts`).
  - `lib/content/posts.ts` is the only module that knows the storage, which is the seam for a CMS later. Drafts build in dev only.
  - Routes `/blog`, `/blog/[slug]` (+ per-post `opengraph-image` via `next/og`), `/blog/feed.xml` (RSS) and `/llms.txt`, all static.
  - The post template is answer-first (key takeaways), with a table of contents, a service CTA, FAQs and an author box.
  - The sitemap is now generated from data.
  - Also fixed in the metadata helper: sub-pages had no `og:image`, because a page's `openGraph` replaces the root's, and share titles had no brand suffix.
  - Added `@vercel/analytics` + `@vercel/speed-insights`, which are cookieless.
- **Consequences:**
  - New dependencies: [[tech-stack]].
  - A malformed post fails the build with its file name.
  - The analytics scripts 404 off Vercel, which is expected.
  - Prose styles are hand-mapped in `components/blog/mdx-elements.tsx` with no typography plugin.
  - Re-measure Lighthouse on the new pages ([[optimization-history]]).

---

## ADR-0046 — "Scroll down" cue on the homepage hero

- **Status:** Accepted (extends ADR-0030)
- **Date:** 2026-11-08
- **Context:** Visitors landed on the hero and clicked "See the work" or "Book a call" straight away. They never learned that scrolling drives the showreel. The hello note is small, handwritten, at the side, and shown once per browser. The owner asked for a prominent animated cue that can be clicked.
- **Decision:** `views/home/scroll-cue.tsx`, a fixed overlay at the stage root next to the tour notes. It is a small frosted-glass pill with a mouse, the label, chevrons, a faint green halo, a sheen and a magnetic hover. Every loop is a react-spring loop gated on `useMotionOff`. A click or tap nudges 25 vh through `lenis.scrollTo` (the owner chose a short nudge), which starts the hero's turn and fades the pill (`scrollCueFade`). The hello note stays as it is (owner's choice).
- **Revision, same day:** the first cut was a large capsule at the screen centre, desktop and tablet only. The owner found it too big and said it covered the leaf, so it became a pill placed from the hero's measured layout. On `xl` and up it sits on the buttons' row; narrower, it sits above the hero copy. It stays under the cookie banner. The owner then asked for it on phones too, after `/welcome`. It is an overlay only, and the phone showreel itself is untouched (ADR-0040 still holds). `hero-card.tsx` gained only two `data-` hooks.
- **Consequences:** the first screen has one more element, and on a first visit the hello note shows as well. Its position follows the hero's layout through the two `data-scroll-cue-*` attributes, so moving the hero copy or buttons moves the pill. Placement is measured only at the top, so a resize mid-scroll keeps the last spot. The button comes late in the tab order (it is rendered after the stage).

---

## ADR-0045 — Share card is a designed poster, committed as a JPG

- **Status:** Accepted (amends ADR-0020 for the share images only)
- **Date:** 2026-11-07
- **Context:** The link preview (WhatsApp, iMessage, Slack, X) showed a plain leaf + name + tagline card made by `next/og`. The owner wanted a preview that shows everything the studio offers: 3D websites, AI integrations, automations, CRMs and ERPs. `next/og` (Satori) has no blend modes, backdrop blur or 3D transforms, so it can't make that poster. Motion was ruled out: WhatsApp only shows a still image.
- **Decision:** The poster is authored as HTML in `design/share-card/share-card.html`. It uses the glass leaf render, the hero gradient and the site fonts, with floating glass cards for each service. It is rendered with headless Chrome at 2× and downscaled to a 1200×630 JPEG (about 129 KB, under WhatsApp's roughly 300 KB limit). The JPEG ships as `src/app/opengraph-image.jpg` and `twitter-image.jpg`, with `.alt.txt` files beside them. `opengraph-image.tsx` and `twitter-image.tsx` are removed. Favicon and Apple icon stay generated.
- **Legibility rule:** chat apps show the card about 590 px wide (half size), so keep it to a few elements and no text under about 40 px at 1200 px wide, except the one subtitle line. Check new versions by pasting them into a real WhatsApp screenshot before pushing.
- **Re-render:** from the repo root: `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --force-device-scale-factor=2 --window-size=1200,630 --virtual-time-budget=3000 --screenshot=/tmp/og.png "file://$PWD/design/share-card/share-card.html"`, then `node -e "require('sharp')('/tmp/og.png').resize(1200,630).jpeg({quality:88,mozjpeg:true,chromaSubsampling:'4:4:4'}).toFile('src/app/opengraph-image.jpg')"`, then copy it to `twitter-image.jpg`.
- **Consequences:** The poster no longer follows changes to `siteConfig` or `brand.ts`; copy and colour changes mean editing the HTML and re-rendering. The card's figures (3 calls booked, +38% pipeline) are illustrative UI, not client claims. Scrapers cache previews, so WhatsApp may keep showing the old card for a while (a `?v=2` on the shared link forces a fresh one). No new dependency (sharp was already installed).

---

## ADR-0044 — Contact form: Discord is the inbox, Supabase optional

- **Status:** Accepted (amends ADR-0027)
- **Date:** 2026-11-07
- **Context:** The Supabase project died (NXDOMAIN). Under ADR-0027 the Supabase insert had to succeed before Discord was pinged, so every submission failed with "We couldn't send your message" and Discord never heard about it. The owner only needs the Discord notification.
- **Decision:** `/api/contact` posts to every configured destination in parallel (Discord webhook, Supabase if both of its env vars are set). It returns success if any one accepts the message; 502 if every configured one failed; 503 in production if none is configured (dev logs the submission). The Discord timeout is now 8 s (was 4 s), since it is no longer best-effort.
- **Consequences:** Supabase is optional, and a dead or misconfigured project no longer blocks a lead. With Discord as the only destination, the Discord channel is the only record: deleting a message there loses it. No new dependency.

---

## ADR-0043 — Desktop intro film waits for the scene before it plays

- **Status:** Accepted
- **Date:** 2026-11-06
- **Context:** The owner saw the desktop film skip ahead to the logo on other people's laptops (first visits), while a refresh played it in full. Three causes, all on a cold cache:
  - The film's timeline started at mount. Its first frames are shader compiles and uploads, and the timeline ran through them, so the first frame a visitor saw could already be near the logo.
  - The 1.5 s fallback to the neon sign counted from mount, so a cold chunk download tripped it.
  - That timer, due during a long first-frame freeze, fired straight after it and replaced a film that was about to play (seen: a 1.8 s freeze, then the neon sign).
  - Measured (production build, cold cache, Fast 4G, Apple M5 Metal): the old code fell back to the sign at 6× CPU throttle and ran the film's first ~1.4 s through janky frames at 4×.
- **Decision:**
  - `studio-reveal.tsx`: the timeline holds on the dark opening frame until 4 consecutive frames under 50 ms (or 3 s after the first frame), and until the tab is visible.
  - `intro-loader.tsx`: the fallback is 4 s, counted only while the tab is visible, and never fires once the film's canvas exists (only a missing chunk falls back; a WebGL failure still goes through `FilmBoundary`). The 9 s hard cap restarts at the film's first frame, so a slow download can't cut the film's ending.
- **Consequences:** On a slow first load the opening black holds a little longer (the film starts from black anyway). After the fix, every run (1×, 4×, 6× CPU) played the whole film, with the handoff 3.3–3.6 s after the frames settled. Phones (neon sign) and the click/key skip are unchanged.

## ADR-0042 — Phones enter through a welcome screen (`/welcome`)

- **Status:** Accepted
- **Date:** 2026-10-28
- **Context:** After ADR-0041 the owner still saw the homepage glitch on a fresh phone load, while arriving from inside the site (`/work`, then the logo) played smoothly. The code difference between the two paths:
  - `IntroLoader` plays only on a hard load of `/`. An in-site arrival skips it, because `useLoaderStore.revealed` was already set by `LoaderRelease` on the sub-page.
  - By then the sub-page has also loaded the site's code and the 3D engine (the `/work` hero runs the Demilune gradient).

  The owner asked for a phone-only welcome page that buys about 5 s and then hands off to the homepage: a big Enter option, a distinct arrow pointing at the logo, an auto-"tap" when the timer ends, not in the nav, and users never come back to it.
- **Decision:**
  - (1) **Entry.** `src/proxy.ts` sends a phone's fresh open of `/` to `/welcome`: a 307 that keeps the query, with `cache-control: private, no-store`.
    - *Phone* is `isPhoneUserAgent` (`/Mobi/i`, `utils/phone-ua.ts`).
    - *Fresh open* is `Sec-Fetch-Dest: document`. Next 16 hides its `rsc` / `next-router-prefetch` headers from the proxy (bundled `proxy.md`, "RSC requests and rewrites"), so without Fetch Metadata the welcome page's own in-app navigation to `/` would bounce straight back. A browser that doesn't send the header (Safari < 16.4) is never redirected.
    - *From the welcome page itself* (`Sec-Fetch-Site: same-origin` and a `Referer` path of `/welcome`) goes through: a tap on its real links before hydration, or Next's hard-navigation fallback.
    - Bots keep the robot rewrite (D-016) and are checked first. Desktop and tablets are never redirected.
  - (2) **The page.** `noindex` (new `noIndex` on `generateMetadata`), and not in `primaryNav`, `footerLinks` or `sitemap.ts`. The path is `welcomePath` in `site-links.ts`. The shell is `LoaderRelease` + `SiteHeader replace` + one `h-svh` screen.
    - The design follows the owner's GetLayers picks: the template's `ai-studio-cta` skeleton (two-line heading with the second line dimmed, one line of copy, a pill), and the homepage tour's handwritten note with a `ScribbleArrow` drawn up to the logo (`[data-home-logo]`, measured like `tour-handoff.tsx`).
    - The background is the **Cynosure** gradient (`cynosure-gradient.tsx`, roll 001, palette re-tinted to the logo green and blue), aimed at the logo.
    - The Enter pill's fill is the 5-second timer.
  - (3) **Warm-up.** While it counts down, `warmHome` (`views/welcome/warm-home.ts`) does three things:
    - prefetches `/`
    - runs the homepage scenes' own `import()`s (`preloadShowreelScenes()` in `components/3d/lazy.tsx`, the same loaders and the same chunks)
    - decodes the homepage's first-screen images at the exact URLs it will request: `getImageProps` with the components' `sizes`, the glass leaf's texture in CORS mode, and the phone tiles
  - (4) **Hand-off.** At 5 s the logo gets an auto-tap ripple and the page calls `router.replace("/")`. If the downloads are still in flight, the timer parks just short of full (GetLayers' "holding ceiling") and goes when they land, with a 10 s cap. A tap on the logo or Enter goes at once. Every link replaces history, so the back button never lands on `/welcome`.
- **Consequences:**
  - **Same path as the owner's test.** A phone reaches the homepage the way that path did: the same document, no intro curtain, and the scene chunks and first-screen images already cached. WebKit re-requested nothing after the hand-off. Chromium sent only 304 revalidations: 4.2 KB of headers for 587 KB of images.
  - **Measured** in the same emulation (CPU ×4 + Fast 4G), swiping straight after arriving: the welcome hand-off froze 533–676 ms in total; the owner's `/work` → logo path froze 744 ms. No black frames in either.
  - **The phone neon-sign loader is mostly bypassed now.** It remains the fallback for fresh loads the proxy lets through (old Safari, links from `/welcome` before hydration). The homepage itself is unchanged.
  - **A refresh of `/` on a phone** goes through the welcome page again, since that is a fresh open.
  - **SE-class phones (≈548 px tall):** on a first visit the cookie banner covers the Enter pill. The logo, the arrow and the auto hand-off still work.
  - **To remove:** drop the proxy branch. **Contingency:** the owner's test also scrolled `/work` first, so if a fresh load still glitches after the hand-off, the next step is "swipe up to enter" on the same page.

## ADR-0041 — Phone homepage loads ready: static phone tiles, ready-gated loader

- **Status:** Accepted
- **Date:** 2026-10-28
- **Context:** On iPhone Safari the homepage showed a black screen and lagged if you scrolled straight away, and played properly only after ~30 s. Measured on local production builds (Chrome at phone-class CPU + 4G, WebKit, cold vs warm image cache):
  - The neon-sign loader lifted on a timer (≈2.6–4 s), not when the stage was ready. On a cold cache, scroll unlocked at 4.2 s while 4 of the 5 WebGL scenes only existed from 6.3–6.9 s.
  - The 14 flight tiles used `getImageProps(...).props.src`, which is the srcset's largest candidate: `w=2560` of 2160×1350 sources. That meant ~160 MB of decoded images on a phone, and each was a 2–5 s AVIF encode on a cold optimizer cache. Freezes recurred for ~28 s after unlock.
- **Decision:**
  - (1) Portrait phones load static 1280-px WebP tiles (`public/assets/work/tiles/`, 496 KB total, `gridImagesPhone` in `home.ts`). Desktop and tablet keep the optimizer URL.
  - (2) A `use-stage-warm.ts` store: each homepage scene's `<Prewarm name>` reports after its compile and first frame (or failure), and the stage reports `tiles` after decoding them.
  - (3) In neon-sign mode only (phones, reduced motion), `IntroLoader` lifts once the minimum and the flicker are done, every part is warm, and 15 consecutive frames are under 40 ms (or 2.5 s after warm). There's a 15 s hard cap, and a neon hairline fills meanwhile.
- **Consequences:**
  - The phone loader can stay up longer on a slow first load, by design, instead of opening onto a stage that is still loading.
  - Cold-cache phone run: all scenes up before unlock, 0 ms of freezes after it. A swipe at unlock went from 490 ms frozen to 0.
  - Desktop: film loader, tile URLs and layout are unchanged.
  - Not addressed: five WebGL contexts on one page (the standing lead in [[optimization-history]]).

## ADR-0040 — Homepage showreel excluded from the phone layer

- **Status:** Accepted
- **Date:** 2026-10-27
- **Context:** After ADR-0039 shipped (commit `81c78b3`, pushed), the owner reported that on his iPhone the homepage had "completely lost the animation": scrolling just went to a black screen. Chrome's iPhone emulation (scripted scrolls and real touch-swipe gestures) and Playwright WebKit both played the pushed build end to end, with no errors and no lost WebGL contexts, so no single defect was found. What did change inside the showreel on phones: the fly-through tiles (smaller, square, so the flight read emptier), the portfolio cards and their phone clips, the card-face text, the sphere copy, the final leaf and CTA placement, and a header that slid away mid-showreel.
- **Decision:** Every showreel file returns to its `e5b9b08` state: `showreel-stage`, `portfolio`, `catalist-card`, `sphere-card`, `cta-block`, `tour-handoff`, `target-star`, `geometry.ts`, `timeline.ts`, `home.ts`. The phone portfolio clips are deleted. Kept, because they sit outside the scroll animation: the inline nav bar (ADR-0039 follow-up), now **not** hiding on `/`; the hero headline offset and hello note position, so the wider bar doesn't cover the headline; and the aurora canvas's `pointerEvents: "none"` (a hero-tap fix made in `81c78b3`).
- **Consequences:** The homepage on phones matches `e5b9b08` frame for frame in Chrome and WebKit, apart from the header bar and the headline's starting offset. Desktop layout dumps are identical. Rule going forward: phone work never reaches inside the showreel unless the owner asks for that specific change.

## ADR-0039 — Phone-only layout layer (desktop untouched, motion untouched)

- **Status:** Accepted
- **Date:** 2026-10-27
- **Context:** On an iPhone the site read as vertical, cramped and long. The header pill covered headings, the homepage camera flight showed sliver-shaped tiles, the portfolio cropped desktop recordings into strips, and the final leaf sat off-screen. `/services` was ~18 screens of stacked chapters and `/work` had a 10-row chip wall. The owner's brief: the desktop is the reference and must not change; on phones **every animation, effect, scene and timing stays**, only the layout changes; keep all copy. Choices made with the owner: services keep the pinned scroll on phones (not a swipe deck), the portfolio gets phone-size recordings, and the header hides on scroll down. Follow-up the same day: the phone menu toggle and dropdown are gone, the bar shows Work / Services / Contact inline (people didn't know to tap the icon). The tour's menu-button branch and its `phone` copy went with it.
- **Decision:** A phone layer that desktop can never reach. Every change sits behind one of: `max-sm:` / `max-md:` / `max-lg:` classes; the showreel's `mobile` geo entry (new fields `gridTileHScale` / `gridTileAspect`, `null` / 1 elsewhere, plus a narrower sphere body); or a server-false `useMediaQuery` (`PHONE_QUERY` = `max-sm`, and the services showcase's `(max-width: 63.99rem)`). The services showcase runs its desktop logic below `lg` (`pinned = staged || compact`), with the portrait layout applied as JS-conditional classes. The server still serves the stacked chapters, so desktop's served HTML is unchanged. New: `use-hide-on-scroll.ts`, `portfolio-<slug>-mobile.{mp4,jpg}`. Not changed on phones: `trackVh`, phase timings and the target reveal, the services hero dive and chapter length, the process pin spacing, board drift, DPRs and shaders, and the hint labels.
- **Consequences:** Desktop parity checked at 1440×900 and 1280×800 against a HEAD build: an offset-metric layout dump of every element was identical on all four pages, and screenshots differ only in animated scene frames. Phone length: `/work` 5 → 4 screens, `/contact` 6 → 4.5, `/services` 18 → 15 (chapters keep desktop's 90lvh). The services phone stage now holds the desktop's one live visual at rest; the stacked layout could hold two. Two bugs were fixed along the way: the contact plate kept its sticky `top` after becoming `relative` below `md`, and Chrome mis-simplifies `calc(a - 1 * (b + c))`, so the header transform uses flat terms. Known and not done: iOS toolbar collapse shifts the showreel's `p` slightly (`innerHeight` read per frame in the protected `hooks/animation/`).

## ADR-0038 — Intro loader: the studio film on desktop

- **Status:** Accepted
- **Date:** 2026-10-26
- **Context:** The owner wanted a "really cool" logo reveal for the intro, built from the contact page's Studio Scene: the coder typing, then the Ivy Devs logo revealed on their screen. Choices made with the owner: a ~4 s cut on every hard load (skippable), ending by flying into the screen, and phones keep the neon sign (mobile ≥ 90, D-028/D-029).
- **Decision:** The Studio Scene's geometry and monitor drawing move to `components/3d/studio/` (`build-studio.ts`, `screen.ts`), shared by `studio-desk.tsx` (unchanged behaviour) and a new `studio-reveal.tsx`. The film's beats are standalone `SpringValue`s read in `useFrame`. Timed steps use duration configs, like the neon flicker; the chair spin and the fly-in are physical springs. The monitor canvas is 1280 × 800 and is redrawn only when its frame changes. Before the logo switches on, the film maps the loader's DOM logo rects onto the monitor canvas at the end camera pose, so the handoff to the crisp DOM logo is pixel-aligned. `IntroLoader` picks `film` or `flicker` after mount. Film mode skips on click or any key, falls back to the neon sign if no frame has drawn within 1.5 s, and a `FilmBoundary` catches a failed chunk.
- **Consequences:** Desktop holds a third WebGL context during the loader (with the hero gradient and glass leaf). R3F forces its context loss when the loader unmounts. The curtain cap is 9 s (was 7 s). The neon sign path (ADR-0033) is intact for phones, reduced motion and fallbacks. Desktop Lighthouse and scroll are not yet re-measured.

## ADR-0037 — Contact plate: the "Studio Scene" desk replaces Pixel Glass

- **Status:** Accepted
- **Date:** 2026-10-26
- **Context:** The owner wanted the contact plate to be the standalone Three.js "Studio Scene" (a hooded developer typing at a desk) instead of Pixel Glass (a glass leaf over the IVY DEVS wordmark). The source is a 16:9 page, and its HUD uses CSS keyframes and a CSS transition.
- **Decision:** Port it to R3F as `components/3d/studio-desk.tsx` (lazy `StudioDesk`, `FrameCap` + `Prewarm`, paused off-screen, still under reduced motion). Keep the source's geometry, warm amber palette and motion. Portrait frames dolly the camera back to fit the desk and stack the floating panels above and below it. The HUD is spring-driven DOM in `views/contact/contact-scene.tsx` (ADR-0002): looping pulse and cursor gated on `useMotionOff`, a `<Handle>` ticker and a nudge that dims on the first pointer move. Copy lives in `contactContent.studio`, colours in the `--studio-*` tokens.
- **Consequences:** The plate breaks from the sub-page violet with its own amber. `pixel-glass.tsx` stays in the tree and in `lazy.tsx`, so reverting is a one-line import change. Not yet measured with the optimization pipeline.

## ADR-0036 — The neon logo's leaf replaces the rounded placeholder everywhere

- **Status:** Accepted
- **Date:** 2026-10-25
- **Context:** Only the loader and hero used the owner's logo; the header, footer, sphere reveal, chrome end-leaf, favicon and share images still used a rounded placeholder leaf.
- **Decision:** Re-point the shared brand geometry (`LEAF_PATH`, `LEAF_VIEWBOX`, `LEAF_VEIN_POINTS`) at the neon logo's traced outline (`NEON_LEAF.path`) with its Y veins cut out, stopping short of the cusp so the lobes stay joined (one hole, as before). Everything derived from it follows: the two SVGs, `leaf-geometry.ts`, the icon routes. The logo's stem below the cusp is not part of the flat mark (it would not extrude as one solid); the loader and hero keep the full raster/neon art.
- **Consequences:** The flat mark is wider than tall (464 × 416), so it reads smaller at a given box size — header image enlarged. One source for the logo geometry still.

## ADR-0035 — Homepage palette: the logo's green over blue

- **Status:** Accepted
- **Date:** 2026-10-25
- **Context:** The homepage was violet and blue but the Ivy Devs logo is neon green, so the glass leaf read as foreign; its dark card also sat over the headline ("is" was cut off) and showed as a box against the gradient. The owner asked for green and blue, homepage only, "blended in, not too much".
- **Decision:** Retune every homepage scene's colours (no maths changes) to navy → ocean blue → teal with the logo's green rationed to glows: hero gradient, glass leaf backdrop and lights, final-block backdrop, aurora, particle sphere, sphere card face (`--card-ivy`). The leaf card rests right of the headline on landscape layouts (`GEO.heroLeafXVw` = 16vw; 0 on portrait) and has feathered edges (`heroSliderMask`) over a backdrop matched to the gradient behind it (ACES-inverted), both easing out during phase 1 so the flip is unchanged. The offset is passed as a number, not `var(--sr-hero-leaf-x)`: react-spring resolves a `var()` in an animated string once, from the stylesheet default, so phones got the desktop offset at rest.
- **Consequences:** Sub-pages keep the violet `--accent` until the owner decides; the site now has two palettes. Poster renamed `glass-leaf-v2.jpg` so cached optimizer output can't serve the violet still. One scroll-dependent `mask-image` on the hero card during early phase 1 (see [[optimization-history]]).

## ADR-0034 — Draw-on neon loader; GetLayers Opaline in the hero

- **Status:** Reverted (2026-10-25, owner) — ADR-0033's flicker loader and glass leaf are back; `opaline.tsx` and the draw-on strokes were removed. Kept for the record: the WebGL2 portability notes below apply if Opaline is ever ported again.
- **Date:** 2026-10-25
- **Context:** The owner rejected ADR-0033's flicker ("let it illuminate and draw around the outline") and the logo-leaf hero ("something else, something cool").
- **Decision:** Loader: the leaf as SVG strokes traced from the logo's tube centreline (`NEON_LEAF`), drawn by one spring (outline halves from the tip, then midrib/stem, then veins) with a blur glow filter, then the owner's wordmark pixels illuminate. Hero: GetLayers **Opaline** (materialized with `ai-studio-style`, default roll's film ramp, void/flames/motes recoloured to the hero violet through CONFIG) ported to R3F in `opaline.tsx`. WebGL2 portability fixes that do not change the look: `pow` base clamped at 0 in the backdrop (NaN pixels showed as specks through the blob), reversed `smoothstep` rewritten, `patch` renamed, opaque canvas.
- **Consequences:** The hero holds two contexts above the fold (gradient + Opaline). Opaline is a "heavy" scene: a 200-segment sphere (128 on phones) with six perlin4d per vertex; mounted a stagger slot after the gradient, paused by the `hero` flag, 60 fps desktop cap, fixed-size canvas, its appear tied to the loader's exit. `glass-leaf.tsx`, `logo-neon-leaf.png` and `glass-leaf.jpg` removed; `opaline.jpg` is the LCP / robot image.

## ADR-0033 — Neon logo loader and a glass ivy leaf in the hero

- **Status:** Accepted (restored after ADR-0034 was reverted)
- **Date:** 2026-10-25
- **Context:** The owner supplied the new neon Ivy Devs logo (raster only, `~/Downloads/IVY DEVS logo.png`) and wanted it as the loader; the hero's stone image read as random.
- **Decision:** Loader: the logo cropped into leaf + wordmark (`public/assets/brand/logo-neon-*.png`, keyed from black to alpha with feathered edges so no box shows) switches on like a neon sign — chosen over a redrawn draw-on so the art stays 1:1. Hero: `GlassLeaf` (`components/3d/glass-leaf.tsx`) — the neon logo's traced outline (`NEON_LEAF.path`) extruded per the GetLayers SVG-to-3D recipe, in Pixel Glass's transmission glass, refracting the neon leaf on an additive plane behind it, with bloom; chosen over GetLayers Opaline and Aether Flux. The tool's own SVG-to-3D spec pins three r158, so only its geometry recipe is used (as in `leaf-geometry.ts`).
- **Consequences:** The hero holds a second WebGL context above the fold (gradient + leaf), mounted a stagger slot after the gradient, paused by the `hero` flag, desktop-capped at 60 fps, its canvas at a fixed size (no resize while the card is scrubbed). `glass-leaf.jpg` (a still of the leaf's rest pose) replaces `stone.jpg` as the LCP image / robot image. The header mark, favicon, OG images and the final chrome leaf still use the older rounded leaf (`LEAF_PATH`).

## ADR-0032 — `/work`: an endless, draggable wall instead of the ring

- **Status:** Accepted
- **Date:** 2026-10-25
- **Context:** The owner wanted the projects to look like a large body of work and be more interactive than the Carousel Spotlight ring, and the hero's metric grid gone.
- **Decision:** GetLayers Image Motion `rf-motif-board` ("Endless Board"), chosen by the owner over Glass Globe, Drum Wall and Mirror Hall, framed by composition `stride-works`. The engine is ported verbatim (Canvas 2D) with three marked additions — a pan offset, hit-testing that repeats `paintBoard`'s layout maths, and a lifted-tile draw — the same "ours on top" approach as the `/services` tunnel. Click/chip/hash open a native `<dialog>` sheet. Because the canvas is decorative, a visible chip row of all 20 builds is the keyboard / screen-reader path.
- **Consequences:** One canvas, on the shared ticker, paused off-screen; 20 ~640 px WebPs. `featured-ring*` deleted. Hero metrics removed. `/work#<slug>` deep links (testimonials) now open the sheet.

## ADR-0031 — `/work` shows every build on one ring; services reordered

- **Status:** Accepted
- **Date:** 2026-10-25
- **Context:** The archive's "Client projects 4 / Concept sites 16" split made the studio look new. Owner wants more work shown and the archive gone; services reordered to Automations, AI agents, 3D websites, SaaS & AI, Web apps, Quotes & lead capture.
- **Decision:** Removed `ArchiveGrid`; the featured ring now takes all 20 builds (clients first), badge shows category. No copy claims concepts are client work or counts "clients". Services array reordered (`services.ts`), titles "3D websites" and "Quotes & lead capture".
- **Consequences:** The concept/client distinction survives only in the data (`kind`). Revisit if copy ever needs to state client counts.

## ADR-0030 — Homepage tour: hello once, handoff always

- **Status:** Accepted
- **Date:** 2026-10-25
- **Context:** The homepage is a 20-screen scroll ending on the CTA with no footer; visitors don't learn Work / Services / Contact are separate pages.
- **Decision:** Two handwritten beats (see [[home-page]]): a first-visit hello, and arrows to the header links every time the final block is reached. The handoff flag lives in a store (`use-tour.ts`) read only by its leaf and is written from the existing `ProgressTrigger`, so the stage never re-renders (the 140-160 ms hitch in [[optimization-history]]). Overlays are fixed at the stage root. Arrows aim at measured `[data-tour-target]`s so they follow the real bar. Caveat is a self-hosted 18 KB subset, not preloaded.
- **Consequences:** Nothing blocks the page or needs dismissing. One new font file, lazily fetched on `/` only.

## ADR-0029 — `/services`: pinned service showcase, one live visual at a time

- **Status:** Accepted
- **Date:** 2026-10-25

**Context.** The owner liked `/services` but wanted the disciplines to go
further: a new order (Websites & 3D first, Instant quotes last) and, for each
service, its own coded interactive visual built from GetLayers — with a real
interactive 3D scroll experience for Websites. Six live visuals on one page,
three of them WebGL, would mean six GPU contexts and certain jank.

**Decision.** The Colonnade strip is replaced by a **pinned showcase**
(`views/services/service-showcase.tsx`): a tall track with a sticky stage —
rail + chapter copy left, a panel right that mounts **only the open chapter's
visual** (plus the outgoing one during a 600 ms cross-fade). Visuals are lazy
chunks; the next one is preloaded, not mounted. Three of the six are DOM or
Canvas 2D (tunnel, workflow window, dashboard), three are WebGL (orb, Blocky
Grid, particle portal), so at rest the stage holds at most one WebGL context.
Phones stack the chapters and mount each visual only while its panel is on
screen. One copy DOM serves both layouts. Each visual follows its GetLayers
build spec (Image Motion `rf-tunnel` and Particle Forms `portal` engines
verbatim; Orb Studio via the pinned `orbloom` package; Relay hero / signals /
pricing re-skinned violet; Blocky Grid roll 008 + style tint). Deviations are
recorded in `getlayers.json`; the notable ones: orbloom's stylesheet is not
imported (its `@keyframes` break the springs-only rule — the float is a
spring), Blocky Grid gets a ghost cursor so the field is never a dead black
panel, and the particle count is trimmed (160k desktop / 80k touch).

**Consequences.** `/services` keeps one-scene-at-a-time GPU cost however far
you scroll; WebGL contexts are created and destroyed as chapters change (each
prewarms / gathers in on mount). New dependency `orbloom@0.1.0`
([[tech-stack]]); new token `--accent-light`; new hook `useMediaQuery`. The
old Colonnade files stay in the tree unused — they were never committed.
See [[services-page]], [[optimization-history]].

---

## ADR-0028 — Real content lives in `src/data/content/`, not `mocks/`

- **Status:** Accepted
- **Date:** 2026-10-25

**Context.** The starter kept page copy in `src/data/mocks/` as placeholders.
With the Ivy Devs rebrand ([[#ADR-0025 — Ivy Devs rebrand on the AI Studio showreel (leaf mark, same look)|ADR-0025]])
every string is real, shared across pages (nav, contact details, the project
archive feeds the home grid, `/work` and JSON-LD) and validated server-side
(contact project types).

**Decision.** `src/data/mocks/{home,legal}.ts` moved to `src/data/content/`,
joined by `site-links.ts` (nav, header CTA, founders, booking/LinkedIn),
`projects.ts` (the 20-build archive), `services.ts`, `testimonials.ts` and
`contact.ts`. Components still receive content via props; no asset path or
string is hardcoded in a component (image paths moved into content too).
`mocks/` stays the convention for genuine placeholder data on future pages.

**Consequences.** One place to edit any copy; the home showreel's parallax grid,
the `/work` archive and its JSON-LD can never disagree. See [[folder-structure]].

---

## ADR-0027 — Contact pipeline: `/api/contact` → Supabase REST + Discord

- **Status:** Accepted
- **Date:** 2026-10-25

**Context.** The template had a contact route but no form. ivy-dev.com already
collects inquiries into Supabase (`ivdevs_contact_inquiries`, RLS: anon may
INSERT only) and pings Discord — but from the browser, with the anon key
hard-coded in a public JS file.

**Decision.** The `/contact` form (client leaf) posts to same-origin
`/api/contact`. The route validates with zod (project type enum shared with the
form in `data/content/contact.ts`, message 10–600 chars, honeypot `company`),
inserts over Supabase's REST API (`fetch`, `Prefer: return=minimal`, no client
library) and then posts a Discord embed best-effort (4 s timeout; a failure
never loses the lead). Secrets are server-only env (`SUPABASE_URL`,
`SUPABASE_ANON_KEY`, `DISCORD_WEBHOOK_URL`, read via `src/env.ts`). Without
Supabase configured the route logs in dev and returns 503 in production. The
response is the `{ data: { ref } }` envelope (`NOC-XXXXXX` reference).

**Consequences.** No new dependency; keys never reach the browser; the old
`CONTACT_ENDPOINT` variable is gone. See [[api-architecture]],
[[environment-variables]].

---

## ADR-0026 — Sub-pages built from GetLayers sections + scenes on one Style

- **Status:** Accepted
- **Date:** 2026-10-25

**Context.** The owner wanted the showreel home plus `/work`, `/services` and
`/contact`, "as 3D and amazing as possible", built with the GetLayers library.

**Decision.**
1. **One Style:** `ai-studio-style` (the template's own — black, warm off-white
   ink, one rationed violet). Every `getlayers_materialize` call passes it;
   state is recorded in `getlayers.json` at the repo root.
2. **Every hand-built section starts from a GetLayers composition:**
   `gring-x-hero` (/work hero), `vexon-showcase` (/work archive),
   `negantropy-void` (/services hero), `artist-hero` mirrored (/contact),
   `lumora-footer` (shared footer slab).
3. **Library assets, ported to house rules:** scenes "Spiral Network"
   (/services hero, scroll dive), "Pixel Glass" (/contact — the glyph became a
   pixel ivy leaf, the wordmark IVY DEVS) and gradient "Demilune" (/work hero)
   as R3F leaves under `components/3d/` with lazy chunks, `Prewarm`, a 60 fps
   desktop cap and off-screen pausing; sections "Carousel Spotlight", "Slider
   Spectra", "Colonnade" and "Cards Almanac" re-implemented with
   `@react-spring/web` (their CSS/JS motion translated, never copied).
4. **Tint through CONFIG only.** Where the raw tint map produced black-on-black
   (rims / glows mapped to the near-black `secondary` role), the value moved to
   the style's violet family instead — recorded per scene in `getlayers.json`.
5. **At most one scene above the fold per page.**

**Consequences.** Three WebGL contexts at most per sub-page, each paused
off-screen. Pages cohere because they share the Style, not a source. See
[[work-page]], [[services-page]], [[contact-page]].

---

## ADR-0025 — Ivy Devs rebrand on the AI Studio showreel (leaf mark, same look)

- **Status:** Accepted
- **Date:** 2026-10-25

**Context.** The project was the GetLayers "AI Studio" template, branded
"Superconscious" in the app. It becomes the Ivy Devs site (ivy-dev.com, legal
entity Ivy Dev, LLC). The owner chose to keep the template's look (white → dark
showreel, violet, Zen Kaku) and swap the content.

**Decision.**
- **Copy:** "The internet is / being rebuilt." hero; product cards = ApplyWise
  + Outfittr; sphere reveal = "Software with a pulse"; portfolio = the four
  client builds as recorded scroll-throughs of their live sites; the parallax
  grid flies through 14 project screenshots. ASCII-safe for the font subset.
- **Mark:** the Superconscious star → the Ivy leaf (outline from ivy-dev.com's
  favicon) in `lib/brand.ts` (`LEAF_PATH`, `LEAF_VEIN_POINTS`), `leaf.svg`
  (veins cut out — logo, loader, sphere logo) and `leaf-solid.svg` (sphere
  reveal mask, so the veins don't cut bands through the reveal). The loader
  leaf turns on Y (a leaf spun in-plane rolls upside down). The final chrome
  object is an extruded, bevelled leaf (`components/3d/leaf-geometry.ts`, after
  the GetLayers SVG-to-3D recipe) in the template's unchanged chrome material.
- **Honesty:** only four builds are labelled client work; testimonials are the
  five the owner confirmed; hero metrics are counted from the data.
- **Behaviour fixes:** dead `#` links → routes; dead hero buttons → links;
  cookie "Accept all" grants all; Grammarly hydration warning suppressed on
  `<body>`; the intro plays on a hard load of `/` only (client-side returns skip
  it — `LoaderRelease`).

**Consequences.** All optimization invariants kept (see
[[optimization-history]]). ~17 MB of template media deleted. See [[home-page]].

---

## ADR-0024 — Responsive Showreel geometry (one table, CSS-var + numeric-`geo` delivery)

- **Status:** Accepted
- **Date:** 2026-06-29

**Context.** The Showreel is sized in `vmin` (= `min(vw, vh)`). On landscape
desktop `vmin` tracks height and the layout fills the screen; on a **portrait
phone** `vmin` collapses to the narrow width, so the carousel cards float tiny,
the sphere headings overflow, and the fixed-px content blocks (hero bottom block,
header) don't fit. Mobile was a known follow-up (see [[home-page]]). Targets:
portrait phones (~390–430px) and tablets (portrait + landscape); desktop must not
regress.

**Decision.**
1. **One geometry source.** `utils/showreel/geometry.ts` exports a `GEO[layout]`
   table (`mobile`/`tablet`/`desktop`, + `DESKTOP_GEO`) of the few constants that
   read wrong in portrait — carousel card size, radius, fly-back, sphere heading
   scales + body size, and the physical `trackVh`. **`PERSP` stays constant
   across layouts** (it is baked into the JS counter-scale math, the grid depth
   scale, AND the `[perspective:1500px]` CSS — one number, never threaded). The
   camera-flight, grid, and target block are viewport-relative already and are
   left untouched.
2. **Two delivery mechanisms, no mirrored sources.** (a) **CSS custom properties**
   (`--sr-*`) for the JSX-baked sizes and the timeline's pure-string builders
   (`card1Width`, `carouselTransform`, …): the values live in `globals.css :root`
   as the desktop/SSR default and are overridden on `document.documentElement` by
   `useShowreelLayout`. Driving geometry through CSS vars keeps the `p.to(...)`
   selectors **referentially stable** (the browser swaps the value live — no
   react-spring detach/reattach, so no one-frame "teleport"). (b) A numeric `geo`
   param (default `DESKTOP_GEO`) for the two JS-math islands that compute a
   *unitless* counter-scale from a live `vmin`-in-px (`blackScreenTransform`,
   `sphereSceneScale`), which CSS `calc` cannot express. Both mechanisms read the
   one table, so the card CSS and the sphere counter-scale can never desync.
3. **Layout signal.** `hooks/use-showreel-layout.ts` (modelled on
   `use-window-size.ts`: shared debounced store + `useSyncExternalStore`, SSR-safe)
   buckets by orientation + width (landscape → `desktop`; portrait < 640 →
   `mobile`; portrait ≤ 1024 → `tablet`) and writes the `--sr-*` vars.
4. **Content blocks** (not part of the timeline) restack with plain responsive
   utilities: the hero bottom block stacks its buttons and drops the social-proof
   row on `max-sm`; the CTA copy widens; the header collapses its link row behind
   a spring-animated menu toggle on phones.
5. **Shorter track on touch.** `trackVh` drops to 1300 (mobile) / 1700 (tablet) so
   the experience isn't a ~20-screen swipe marathon. `p` is normalised over the
   track by `ProgressTrigger`, so this changes only how much swiping traverses the
   **unchanged** timeline.

**Consequences.** Desktop output is byte-identical (every `geo` defaults to
desktop, every `--sr-*` defaults to the prior literal). Portrait gets genuinely
larger cards, fitting headings, and a usable header. The sphere scene's
corner-heading framing during its mid-rotation is the same on mobile and desktop
(inherent to the timeline, not a portrait bug). New per-layout values live in one
table — keep `globals.css :root` `--sr-*` in sync with `geometry.ts` `DESKTOP`.
See [[home-page]], [[design-system]], [[hooks]], [[utils]].

---

## ADR-0023 — Lenis runs on the shared ticker (one rAF), not its own loop

- **Status:** Accepted
- **Date:** 2026-06-29

**Context.** Smooth-scrolled, scroll-driven scenes (the portfolio horizontal pan,
the camera-flight grid) flickered/jittered on scroll. Root cause: **two competing
`requestAnimationFrame` loops.** Lenis advanced scroll on its *own* rAF
(`ScrollLayout`), while the `ProgressTrigger` that reads scroll
(`getBoundingClientRect`) and scrubs the `p` spring runs on the shared
[[animation-system|ticker]]'s rAF. Their per-frame order is undefined, so the
transforms landed a frame off from the scroll position — and the offset flipped
frame to frame, which reads as jitter. Compounded on 120Hz/ProMotion displays by
`ProgressTrigger`'s default `frameInterval={10}` (progress updated ~60fps while
Lenis scrolled at 120fps).

**Decision.**
1. **One loop.** `ticker.ts` gained `subscribeToTickerDriver(cb)` — a per-frame
   "driver" slot that runs **before** all (throttled) subscribers, unthrottled.
   `ScrollLayout` drives `lenis.raf(time)` through it instead of a private rAF.
   Order each frame is now deterministic: **Lenis advances → subscribers read the
   fresh scroll → transforms update**, all in the same tick.
2. The Showreel's `ProgressTrigger` uses **`frameInterval={0}`** so progress
   tracks scroll 1:1 on high-refresh displays.

**Consequences.** Scroll and the transforms it drives are frame-synced — no
jitter. The ticker no longer fully idles (Lenis is a permanent driver), the same
as before when Lenis ran its own always-on rAF — net one loop instead of two.
`ticker.ts` remains the supported extension point (not #do-not-modify). Note: a
residual single-frame gap from react-spring's own flush loop is *consistent* (not
jitter); revisit `Globals.frameLoop='demand'` only if that ever surfaces.

---

## ADR-0022 — The Showreel stage mounts client-only

- **Status:** Accepted
- **Date:** 2026-06-28

**Context.** `ShowreelStage` is a wall of react-spring `animated.div`s whose
`style` carries interpolated transforms/opacities. react-spring's SSR output for
those values does not match the client's first frame (e.g. `opacity:"0"` vs `0`,
full-precision vs rounded transforms), so React reported a **hydration mismatch**
and **discarded the entire server tree to re-render on the client** — a visible
flash, plus instability that surfaced as scroll flicker. The stage is also fully
hidden behind the intro loader at first paint, so its SSR HTML is never seen.

**Decision.** Mount the stage **client-only**: `ShowreelStage` keeps a `mounted`
flag (`useState(false)` + `useEffect(() => setMounted(true), [])`) and returns
`null` until mounted. SSR and the first client render both emit an empty
`<main>` (they match → no hydration mismatch); the effect then renders the live
stage on the next tick — still during the loader, so warm-up is unaffected.

**Consequences.** No hydration mismatch, no whole-tree client regeneration. The
loader (`IntroLoader`) and `SiteHeader` still SSR normally. Trade-off: the
showreel's headings aren't in the SSR HTML — acceptable for a heavy interactive
WebGL experience (brand/title/description are carried by the metadata + JSON-LD,
and Google renders client JS). If a future page needs SSR'd hero copy, render
that copy outside the spring-animated subtree. See [[home-page]].

---

## ADR-0021 — Stable spring interpolations across visibility re-renders

- **Status:** Accepted
- **Date:** 2026-06-28

**Context.** `ShowreelStage` scrubs one spring `p` and also keeps a small
`SceneVisibility` React state that flips a handful of times per scroll (to gate
each canvas's `frameloop`). Every `setVis` re-render re-ran the inline
`p.to(selector)` calls in the JSX, creating **fresh** `Interpolation` instances.
react-spring detaches the old value and attaches the new one, and for one frame
the element falls back to its base style — so the whole **camera-rig** (and every
parallax grid image under it) visibly "teleported" and snapped back on each
scroll-through. The same pattern caused the marquee to jump and added needless
work during the loader-exit reveal.

**Decision.** Interpolations must be **identity-stable** across re-renders:
- In `ShowreelStage`, all `p.to(...)` selectors are built once in a
  `useMemo(… , [p])` (the `s` object) and the JSX references those.
- `Portfolio` memoises its two `p.to(...)` transforms (`[p, maxPan]`).
- Child scenes that own springs (`HeroCard`, `SphereCard`, `CtaBlock`, `Marquee`)
  are wrapped in `React.memo` so a stage visibility flip doesn't re-render them
  and re-create their springs.

**Consequences.** No more teleport/jump on scroll; fewer re-renders during the
intro reveal (smoother). New rule of thumb: **never create `p.to(...)` inline in
a component that also holds re-rendering state** — memoise it or isolate it
behind `memo`. See [[home-page]] · [[animation-system]].

---

## ADR-0020 — Brand-derived generated icons & share images

- **Status:** Accepted
- **Date:** 2026-06-28

**Context.** The favicon, Apple icon, and OG/Twitter images were a static set of
PNGs (`favicon-*`, `android-icon-*`, `apple-icon-180x180.png`, `open-graph.png`)
left over from a previous project, wired by hand in `generate-page-metadata.ts`
and `manifest.json`. They no longer matched the brand ("Superconscious") and had
to be regenerated by hand whenever copy changed.

**Decision.** Generate every brand image from a single source of truth — the
8-point star geometry in `src/lib/brand.ts` plus `siteConfig` copy — via Next's
metadata **file conventions** rendered with `next/og`:
`app/icon.tsx`, `app/apple-icon.tsx`, `app/opengraph-image.tsx`,
`app/twitter-image.tsx` (re-exports OG), and `app/manifest.ts`.
`generate-page-metadata.ts` no longer hand-wires `icons` / `openGraph.images` /
`twitter.images` — Next injects them from the file conventions. The static PNG
set and `manifest.json` were deleted.

**Consequences.** Brand imagery updates automatically with the star or the copy;
no binary assets to maintain. Trade-off: images render on demand via `next/og`
(cached) instead of being plain static files, and `/favicon.ico` is no longer
served (modern browsers use the `<link rel="icon">` PNG from `app/icon.tsx`). See
[[seo-metadata]].

---

## ADR-0019 — React 19 JSX `children: never` fix in the animation engine

- **Status:** Accepted
- **Date:** 2026-06-28

**Context.** Under React 19's stricter JSX types, rendering the dynamic
`const Tag = animated[tag] as ElementType` proxy as `<Tag>{children}</Tag>` makes
TypeScript intersect `children` across the `ElementType` union down to `never`,
so `yarn build` failed type-checking in five `springs/` files
(`animated-var-text-tag`, `spring`, `spring-trigger`, `hover`, `progress-trigger`).
`spring.tsx` additionally typed `tag?: keyof Tags` (wrong — `Tags` is a string
union) behind a `@ts-expect-error`. `components/3d/**` also failed lint because
the `react-hooks/immutability` override documented in ADR-0016 was missing from
`eslint.config.mjs`.

**Decision.** Render those sites with `createElement(Tag, props, children)`
instead of JSX — byte-identical output, but it avoids the union-children
inference. Fixed `spring.tsx`'s `tag` type to `Tags` and dropped the stale
`@ts-expect-error`. Added the missing `react-hooks/immutability: off` override
for `src/components/3d/**`. The `springs/` engine is normally #do-not-modify;
this was an explicitly authorised, **type-only, behaviour-preserving** change to
unblock the build.

**Consequences.** `yarn build` + `yarn lint` pass on React 19.2 / Next 16.2. No
runtime behaviour change. Future engine edits remain gated on sign-off.

---

## ADR-0018 — Hero recomposition + one pinned aurora for sphere & portfolio

- **Status:** Accepted
- **Date:** 2026-06-27

**Context.** A round of art-direction fixes on the showreel: the hero headline
sat top-left and overflowed; its shader jittered while the card rotated (a
side-effect of ADR-0017's layout-box sizing — the hero card's width/height are
spring-animated, so the buffer reallocated every frame); the scroll text was
hard-clipped; the hero image didn't fully cover the card; and the sphere and
portfolio showed two *different* backgrounds (a flame shader vs. a fly-in
aurora) instead of one continuous backdrop.

**Decision.**
1. **One pinned aurora background.** The portfolio's own fly-in aurora is
   removed and the `Portfolio` section dropped its background, so both blocks
   scroll over one stationary shader driven by `auroraOpacity(p)`.
   > **Amended (same day).** The first cut used a full-screen `HeroGradient`
   > mesh at `z-[-1]` with a *transparent* sphere panel. That broke the reveal
   > (no black under the sphere, the green card-4 face showed through) and the
   > shader read as a centre-bright wash, not corners. Corrected: the sphere
   > panel stays **`bg-black`** (the dark backdrop + it hides the green card);
   > the shared shader is **`FlameBackground` restyled to an aurora**
   > (violet — `iAuroraDeep`/`iAuroraBright`, dark centre, glow at the corners;
   > recoloured from the initial green/teal). It renders as an
   > **alpha overlay** (`transparent` material, clear centre) mounted
   > `fixed … z-30` — above the black sphere panel so the corners paint over it,
   > below the portfolio (`z-40`) and nav (`z-100`). `HeroGradient` is back to
   > hero-only; `FlameBackground` is **not** retired.
2. **Centre the hero.** The headline moved from an absolutely-positioned
   top-left block to a centred flex layer; its size/tracking now match the
   marquee (`text-[7vw] tracking-[-0.03em]`). The image slider is centred and
   grows to slightly exceed the card so it fully covers it (no shader edge) in
   the carousel state.
3. **Soft text reveal.** `ScrollLetters` dropped the per-letter `overflow-hidden`
   (the hard guillotine on scroll) — the existing per-letter blur + opacity give
   a soft exit/entrance. The hero's diagonal `TITLE_MASK` was removed too.
4. **Stabilise the hero shader.** The hero `HeroGradient` adds
   `resize={{ … debounce: { resize: 200 } }}` so its buffer holds during the
   spring-animated card shrink instead of reallocating each frame (kills the
   jitter from ADR-0017 on the one canvas whose *layout* animates).

**Consequences.** Continuous background across the sphere → portfolio stretch;
a cleaner, centred hero. The particle sphere's bloom was also boosted and the
cursor parallax strengthened (tuning, not architecture). Dead timeline exports
(`flameOpacity`, `pfAuroraTransform`) and the `portfolio` visibility flag were
removed. The additive sphere particles now composite over the aurora rather than
black — watch for wash-out on the aurora's bright hotspot.

---

## ADR-0017 — Showreel WebGL performance: layout-box buffers + render-loop gating

- **Status:** Accepted
- **Date:** 2026-06-27

**Context.** The showreel (ADR-0016) mounts **five** R3F canvases at once
(flame bg, hero gradient, particle sphere, target star, portfolio aurora) and
zooms them via CSS 3D transforms. Two pathologies made scrolling — especially
the camera-flight into the final chrome-star block — freeze, and the page lag
generally:

1. **Ballooning drawing buffers.** R3F sizes each canvas from
   `react-use-measure`, which (by default) reads `getBoundingClientRect()` — a
   *transform-aware* rect. As the carousel/flight scales a canvas to several
   screens, its buffer grew to match (the hero gradient hit **10726×5005 ≈
   53 MP**), and R3F re-measured on every scroll event (Lenis fires these
   continuously), reallocating the framebuffer each frame → the scroll freeze.
2. **All five canvases rendering every frame.** Each scene runs its own
   `useFrame` loop continuously even while off-screen (incl. the 34k-particle
   sphere and the chrome GLB + env map), so any given scroll position paid for
   ~5× the GPU work actually visible.

**Decision.**
1. **Size buffers from the layout box, not the transformed rect.** Every
   `<Canvas>` gets `resize={{ offsetSize: true, scroll: false }}`. `offsetSize`
   makes react-use-measure use `offsetWidth/offsetHeight` (transform-independent);
   `scroll: false` drops the per-scroll-event re-measure. Buffers are now
   constant through the transform-only flight → no per-frame reallocation, and
   the final star is *crisper* (full layout resolution instead of the shrunk
   projected rect).
2. **Gate each render loop by scroll position.** `timeline.ts` exports
   `sceneVisibility(p)` → one boolean per canvas, derived from the same
   thresholds as the transforms. `ShowreelStage` recomputes it in the
   `ProgressTrigger` `onChange` and commits to state *only when a flag flips*
   (a handful of re-renders per full scroll, not per frame). Each flag threads to
   its component as `active`, toggling `frameloop={active ? "always" : "never"}`.
   Off-screen scenes stop rendering; a paused scene resumes correctly when it
   re-enters view (verified: the target star mounts paused and renders on
   approach).

**Why not.** IntersectionObserver was rejected — the scenes are positioned by 3D
transforms (and the flame bg is `fixed inset-0`), so IO visibility is unreliable
here; the scroll progress `p` is the deterministic signal. Sharing one WebGL
context across scenes would be a larger rewrite and is out of scope.

**Consequences.** Smooth scroll through the flight; far less GPU work per frame.
`active` defaults to `true`, so the 3D components remain usable standalone. The
hero gradient still resizes during its phase-1 layout shrink (bounded, brief).
Also fixed in the same pass: the target-star wrapper's inline
`position: relative` overrode its `absolute inset-0`, collapsing the canvas to a
0-px-tall buffer (the block rendered blank) — see [[changelog]].

---

## ADR-0016 — Showreel rebuild: theme swap, R3F scenes, single-spring timeline

- **Status:** Accepted
- **Date:** 2026-06-26

**Context.** The brief was to rebuild a vanilla, scroll-driven WebGL showreel
("Prompts that think ahead") 1:1 on this starter's conventions. The source is a
single 2200vh scroll experience: a morphing hero, a 3D CSS carousel of 4 cards,
a 34k-particle Three.js sphere behind an expanding star mask, a fixed portfolio
with horizontal video scroll, and a camera-rig flight through a parallax grid to
a chrome-star GLB — plus four WebGL shaders and a marquee. It conflicts with the
existing light "Laurin" home and several conventions.

**Decision.**
1. **Replace the home page + global theme.** `views/home.tsx` becomes the
   Showreel; all `views/home/*` Laurin sections and `components/3d/scroll-logo*`
   were deleted. `globals.css` tokens were rewritten dark; fonts swapped to **Zen
   Kaku Gothic New** + **Marck Script**. (Chosen over a separate `/showreel`
   route — the brief was to rebuild *this* project.)
2. **WebGL via React Three Fiber, not raw canvas.** `three` + `@react-three/fiber`
   + `@react-three/drei` are in the stack, so each shader/3D scene is an R3F
   component in `components/3d/` driving uniforms in `useFrame`. This keeps DOM
   motion spring-only (ADR-0002 intact) — canvas rendering is orthogonal.
3. **One spring drives the whole timeline.** `utils/showreel/timeline.ts` ports
   the original `updateScroll()` as pure functions of a single normalised scroll
   progress `p` (0→1). A single `ProgressTrigger` off the tall track scrubs `p`
   (imperative `useSpring`, `immediate`); every element reads `p.to(selector)`.
   This is the "one spring, many `.to()`" recipe from [[home-page]] scaled up,
   and sidesteps the `utils/math.ts` single-transform `interpolate` limitation.
4. **Pinned-text exception.** The hero title and the "Beyond all limits" block
   heading are scroll-scrubbed while their card is pinned, where the
   viewport-triggered `TextEngine` cannot advance. They use a small
   `ScrollLetters` helper driven by the global `p` spring instead. This is a
   deliberate, documented exception to the "all text via spring-text-engine"
   rule (the rule still holds for normal-flow reveals). The marquee replaces the
   source's CSS `@keyframes` with a react-spring loop.
5. **Tooling workarounds.** (a) `eslint.config.mjs` disables
   `react-hooks/immutability` for `components/3d/**` — R3F *requires* mutating
   live three.js objects (uniforms, `scene.environment`, transforms) every frame.
   (b) `next.config.ts` sets `typescript.ignoreBuildErrors` to get past a
   **pre-existing** `@types/react` 19 "children expects never" error in the
   `#do-not-modify` spring engine (`animated-var-text-tag.tsx` et al.). App code
   stays `tsc --noEmit`-clean; this masks only the protected engine.

**Consequences.** The project is dark-themed and Showreel-only; re-adding a light
theme means restoring the token block + fonts. GPU cost is real (four canvases) —
DPR is capped `[1,2]` and particle count is a prop (default 34k). **Follow-ups:**
remove `ignoreBuildErrors` once the engine types are fixed with sign-off
(per ADR-0009 the engine is protected); compress the portfolio videos (large).

Post-build fixes (same day): grid + target block moved out of the `carousel` into
the `camera-rig` frame (they were inheriting the carousel rotation — the flight
sat wrong); the sphere card gained the green-gradient face (it was an invisible
4th card during the flip); hero-gradient parallax switched from R3F pointer
events to a window `pointermove` listener (the clip-space quad never raycast-hit);
and `SphereCard` gates its `vmin` counter-scales behind a mount flag to fix a
hydration mismatch.

---

## ADR-0015 — Home page scroll choreography (loader, pinned scene, scrub fix)

- **Status:** Accepted
- **Date:** 2026-06-20

**Context.** The home page needed a premium motion layer: a gated intro loader,
blur-based reveals, hero parallax, card hovers, and a pinned scroll scene where
the dark interlude reveals text word-by-word and a circle wipes into the next
section — all on the project's spring stack (no GSAP/Framer).

**Decision.**
1. **Loader-gated entrance.** A Zustand flag (`use-loader`) is the single source
   of "intro done". The `Appear` primitive wraps gated content and plays a blur +
   opacity reveal keyed off that flag (via the `Spring` component's `enabled`),
   so above-the-fold content waits for the loader instead of viewport entry.
   Below-the-fold content keeps using `Inview` (viewport-triggered).
2. **Pinned scenes use a tall track + `trigger` ref.** A sticky child pins while
   a tall parent scrolls. Driving `SpringTrigger`/`TextEngine` off the *track*
   ref (`start="top top"`, `end="bottom bottom"`) makes progress advance *during*
   the pin (a sticky element's own rect doesn't move). This is the reusable
   recipe for any pin-and-scrub section.
3. **Circle-wipe handoff.** The expanding white circle ends on the white next
   section placed immediately after the track, so the wipe is seamless without
   compositing the next section into the sticky panel.
4. **`interpolate()` bug fix.** `src/utils/math.ts` rebuilt transform functions
   malformed, so `SpringTrigger` scrub never animated transforms. Fixed (a util,
   not a `#do-not-modify` engine file; only the scrub hook consumes it). Keep
   scrub transforms single-function; compose multiple via nested elements.
5. **No string-color springs on SSR'd nodes.** Animating `boxShadow`
   (`rgba(...,0)`) *or* `backgroundColor` on a server-rendered animated element
   throws react-spring's *"arity of each output must be equal"* and/or mismatches
   SSR hydration (react-spring re-serialises colours client-side). For a hover
   colour shift, animate a **number** instead — an opacity-animated tint overlay
   (see `proof-card.tsx`) — or keep it transform-only.

**Consequences.** Reusable patterns: `Appear` for entrance, the track+trigger
recipe for pinned scrub. Verification must use real wall-clock CDP (Chrome
`--virtual-time-budget` freezes react-spring's rAF loop) — captured in
[[home-page]].

---

## ADR-0014 — Home page build: token system, font substitution, light-only body

- **Status:** Accepted
- **Date:** 2026-06-20

**Context.** The first real page (Figma "Concept 2", node 231:177) had to be
implemented faithfully on the empty starter. Three decisions had project-wide
reach beyond a single section.

**Decision.**
1. **Design-token layer first.** Every Figma value maps to a token in
   `globals.css` (`@theme inline`) before use — brand colours, a `--text-*`
   type scale, `--radius-*`, and `--container-content` — and layout spacing uses
   Tailwind's rem-based numeric scale so it tracks the AdaptiveGrid root scaling.
   No raw hex/px in `className` (hard rule #4). One-off non-token values (a
   capsule `rounded-[7rem]`, card aspect ratios) use rem/ratio arbitrary values,
   never px.
2. **Font substitution.** The design specifies **Neue Plak** (display) and
   **Google Sans Flex** (UI) — both commercial, neither on Google Fonts. They are
   substituted with the project's existing **Onest** for all sans roles; the
   exact **Playfair Display** italic is loaded via `next/font/google` for the
   accent face (`--font-serif`). Flagged for design review — swap Onest for the
   licensed faces (or self-hosted `next/font/local`) when available without
   touching components, which only reference `--font-sans` / `--font-serif`.
3. **Light-only page.** The starter's `prefers-color-scheme: dark` override was
   removed and the `body` rule changed from flex-centred/`100vh` to normal flow.
   The brand page is a fixed light design; auto-inverting it looked broken, and
   the centring rule was scaffolding for the empty view.

**Consequences.** Adding a section means composing tokens + spring primitives;
the type/colour system is reusable for future pages. Re-introducing dark mode
later means restoring a token override block, not rewriting components. Headless
verification note: react-spring's rAF loop freezes under Chrome's
`--virtual-time-budget`, so reveal end-states must be confirmed with real
wall-clock time (CDP) or `prefers-reduced-motion` — captured in [[home-page]].

---

## ADR-0013 — `<Inview>` self-observe fix; spring components honour resize

- **Status:** Accepted
- **Date:** 2026-06-07

**Context.** `<Inview>` only animated when an external `trigger` ref was passed.
Without one it never revealed. Root cause: `useDynamicInView` returns its target
attachment as a **callback ref** (`setNode`) in the first tuple slot, but
`in-view.tsx` destructured it as `inViewRef` and wrote `inViewRef.current = node`
in the JSX `ref` callback — assigning `.current` to a function instead of calling
it. `setNode` never ran, the observed `node` stayed `null`, and with no `trigger`
the observer had nothing to watch (`trigger?.current ?? node` → `null`). With a
`trigger` it worked only because `trigger.current` bypassed the dead `node` path.
TypeScript flagged this at build time (`Property 'current' does not exist on type
'TargetRefCallback'`), so the build was already failing.

Separately, `<Inview>`, `<Spring>`, and `<Hover>` tracked `width`
(`useWindowWidth()`) as a `useMemo`/`useEffect` dependency to re-evaluate mobile
gating on resize, but never passed it to `isMobileDisabled()` — so the value was
genuinely unused (ESLint `react-hooks/exhaustive-deps` warning) **and** resize
re-evaluation silently did nothing; the check always read `window.innerWidth` at
call time.

**Decision.** This is the second authorized edit to the `#do-not-modify` engine
(after ADR-0009). Two corrections:
1. In `in-view.tsx`, call the callback ref — `setInViewNode(node)` — instead of
   assigning `.current`, so the component observes itself when no `trigger` is
   given.
2. Pass the React-tracked `width` into every `isMobileDisabled(value, width)`
   call across `in-view.tsx`, `spring.tsx`, and `hover.tsx`. This is the
   documented second parameter of `isMobileDisabled` and makes the `width`
   dependency meaningful, fixing resize re-evaluation and clearing the lint
   warnings.

**Consequences.** `<Inview>` now works standalone (the common case). `yarn build`
and `yarn lint` are both clean (0 errors, 0 warnings). The springs folder remains
`#do-not-modify` by default — these were explicitly signed-off bug fixes.

---

## ADR-0012 — Styling lives in utilities and components, not `globals.css`

- **Status:** Accepted
- **Date:** 2026-05-22

**Context.** ADR-0004 made design tokens the styling currency and ruled that
"new values must be added to `globals.css` first." Combined with the
design-system guidance to *"extract repeated multi-class patterns to
`@layer components`"*, the path of least resistance for any repeated visual
pattern became a named class in `globals.css`. On an animation-heavy,
multi-section marketing site that grows the file without bound — a single
global stylesheet accumulating hundreds of component-specific classes that are
never deleted when their component is. The fix is a placement rule, not a
file-splitting trick: splitting `globals.css` into many files only spreads the
same bloat.

**Decision.** Styling follows a strict placement order; `globals.css` stays
bounded by design.

- One-off styling → **Tailwind utilities** in `className`. Nothing enters CSS.
- A repeated pattern with markup/structure/props → a **React component**
  (`components/ui/`), *not* a CSS class. This is the default answer to "this
  looks repeated" — e.g. an eyebrow label with a `::before` dot is an
  `<Eyebrow>` component, not a `.label-eyebrow` class.
- A repeated pure-utility combo with no structure → a Tailwind v4 `@utility`.
- `@layer components` is reserved **strictly** for what utilities and
  components genuinely cannot express: pseudo-elements (`::before`/`::after`),
  third-party DOM overrides (`!important` on library markup), complex
  descendant/state selectors.
- `globals.css` only ever holds: `@import`, tokens (`:root` + `@theme`), base
  element resets (`@layer base`), and the narrow `@layer components`
  exceptions above. If it grows past that, something was misplaced.
- CSS Modules were considered and **rejected** — a second styling mechanism
  for the rare bespoke-CSS case is not worth the extra mental model when
  motion is spring-based (no keyframes — ADR-0002) and utilities + components
  cover everything else.

**Consequences.** `globals.css` stays a few-hundred-line file indefinitely.
"Repeated thing" pressure now pushes toward React components — which the
project wants anyway. This **amends ADR-0004**: design *tokens* still go in
`globals.css` first, but component-specific *classes* no longer do.
[[design-system]] and [[component-conventions]] updated to match.

---

## ADR-0011 — API layer: `app/api` route handlers, secrets server-side

- **Status:** Accepted
- **Date:** 2026-05-22

**Context.** The starter had no API layer. It needs a convention for reaching
external services that keeps secret keys off the client and gives endpoints a
consistent shape.

**Decision.** External calls go through Next.js Route Handlers —
`src/app/api/<resource>/route.ts`:
- **The handler owns the work** — business logic, multiple upstream calls,
  filtering, and reading secret env vars all live in `route.ts`. No mandatory
  passthrough service layer; extract shared code only when genuinely reused.
- Secrets are safe in handlers because `route.ts` is never bundled to the
  browser. Secret env vars are **unprefixed**; `NEXT_PUBLIC_` only for
  browser-safe values.
- Every endpoint: validates input with `zod`, returns the `{ data }` /
  `{ error }` envelope via the shared `handle()` wrapper (`src/lib/api/`), runs
  on the Node runtime (not Edge).
- `src/env.ts` validates env with zod — `publicEnv` vs `getServerEnv()`.
- Client Components fetch via `apiFetch` (`src/lib/api-client.ts`), same-origin
  only. Render-time data is read in Server Components.
- Added `zod`. The example endpoint is `app/api/contact/route.ts`.
- Codified as **AGENTS.md hard rule #9**.

**Consequences.** A clear, secret-safe API convention (full note:
[[api-architecture]]). Server Actions were considered for mutations but
deferred — for now everything goes through `app/api`. The choice can be
revisited if forms need progressive enhancement. First server dependency
(`zod`) and first server-only env var (`CONTACT_ENDPOINT`) now exist.

---

## ADR-0010 — SEO & performance hardening

- **Status:** Accepted
- **Date:** 2026-05-21

**Context.** A review found gaps that would hurt a production marketing site:
`metadataBase` defaulted to `null` (relative OG/canonical URLs never resolved to
absolute — broken social previews); `themeColor` sat on the deprecated metadata
field; there was no `robots.txt`, `sitemap.xml`, or structured data; the
`next.config.ts` was empty; `ScrollLayout` leaked a `requestAnimationFrame`
loop; the home view was a top-level `"use client"` (violating hard rule #6);
and the animation-heavy starter ignored `prefers-reduced-motion`.

**Decision.**
- **Site config.** `src/lib/site.ts` (`siteConfig`) is the single source of
  truth for SEO, fed by `NEXT_PUBLIC_SITE_URL` (fallback `http://localhost:3000`).
- **Metadata.** `metadataBase` is always set; `themeColor` moved to a
  `generateViewport()` / `viewport` export; dead `keywords` / `other` tags
  dropped; OG dimensions corrected to match the asset.
- **Crawlability.** Added `app/robots.ts`, `app/sitemap.ts`, and a JSON-LD
  `Organization`+`WebSite` helper rendered once in the root layout.
- **App Router files.** Added `loading.tsx` (enables streaming), `error.tsx`,
  `not-found.tsx`.
- **Rendering.** `HomeView` is a Server Component; client-only animation moved
  to the `HomeShowcase` leaf — models hard rule #6 instead of breaking it.
- **Reduced motion.** `<ReducedMotion>` calls react-spring's `useReducedMotion`,
  toggling the global `skipAnimation` — one app-root mount covers every spring
  and `spring-text-engine`. Chosen over per-component handling for its reach.
- **Build config.** `next.config.ts` now sets `removeConsole` (prod),
  AVIF/WebP, `next/image` breakpoints aligned to the adaptive-grid widths, and
  `poweredByHeader: false`. React Compiler is left as a documented opt-in (needs
  `babel-plugin-react-compiler`).
- Fixed the `ScrollLayout` Lenis rAF leak (cancel on unmount).

**Consequences.** Social/SEO metadata is correct in production once
`NEXT_PUBLIC_SITE_URL` is set. The first project env var now exists (see
[[environment-variables]]). `isBot()` stays available but is discouraged — it
opts routes out of static rendering; reduced-motion is the preferred lever (see
[[seo-metadata]]). React Compiler remains opt-in pending a dependency install.

---

## ADR-0009 — Shared animation ticker; authorized engine performance refactor

- **Status:** Accepted
- **Date:** 2026-05-21

**Context.** A performance review of the animation engine found load issues that
scale with the number of animated components on a page:
- `useLoop` started a **private `requestAnimationFrame` loop per hook instance** —
  N scroll-driven components meant N rAF loops, none of which ever stopped.
- `useWindowWidth` attached a **separate debounced `resize` listener per call** —
  one per spring component.
- `useDynamicInView` re-created its `IntersectionObserver` **on every render**
  (effect keyed on an unstable `options` object), and a dead `Proxy` branch
  created observers that were never disconnected.
- `useLoop`'s mount-only effect captured a **stale `onRender`**, so prop changes
  after mount were ignored.
All of this lives under `src/hooks/animation/` and `src/components/animation/springs/`
— `#do-not-modify` (ADR-0002).

**Decision.** With explicit user sign-off, apply a one-time performance refactor
to the protected engine, and introduce a shared, unprotected loop primitive:
- New `src/lib/animation/ticker.ts` — a single app-wide, reference-counted rAF
  loop (`subscribeToTicker`). It starts on the first subscriber, stops on the
  last, and throttles each subscriber independently. **Not** `#do-not-modify` —
  it is the supported extension point.
- `useLoop` now subscribes to the ticker and reads `onRender` / `framerate`
  through refs (fixes the stale-closure bug). Public signature unchanged.
- `useDynamicInView` rewritten without the `Proxy`: one observer, re-created only
  when the observed element or options actually change; exposes a callback ref.
- `use-window-size.ts` (not protected) now serves all three hooks from one
  debounced `resize` listener via `useSyncExternalStore`. The unused
  `debounceDelay` parameter was dropped.
- `mode="forward"` `scroll` listeners in `<Spring>` / `<Inview>` made `passive`.
- Hard rule #2 amended: the engine stays protected by default; changes require
  explicit sign-off.

**Consequences.** A page with N animated components now runs **one** rAF loop and
**one** resize listener instead of N of each, with no observer churn. Public
hook/component APIs are unchanged except `useWindowWidth`/`Height`/`Size`, which
no longer take a `debounceDelay` argument (no caller passed one). This **amends
ADR-0002's** do-not-modify scope.

A follow-up pass then cleared all 13 pre-existing ESLint problems in the engine
(also authorized): `isMobileDisabled` gained an optional `viewportWidth`
argument, missing `disableOnMobile` effect deps were added, a
`trigger.current`-in-cleanup hazard in `<Hover>` was fixed, `<Handle>`'s
transition effects were ref-stabilised, and `useProgressTrigger` now returns
`progress` as a `RefObject<number>` (no consumer affected).

---

## ADR-0008 — Adaptive scaling grid via root font-size

- **Status:** Accepted
- **Date:** 2026-05-21

**Context.** An adaptive scaling system was dropped into `src/components/common/`
to keep a rem-based design proportional across viewports. It shipped as a
`styled-components` implementation (`createGlobalStyle`, a `css` `media` helper,
`rm`/`em` helpers, plus `colors.ts` / `fonts.ts` / `utils.ts`). `styled-components`
is not a project dependency, and global CSS belongs in `globals.css` per ADR-0004.

**Decision.** Keep only the scaling behaviour; rebuild it to the project stack.
- **Scale down** (viewport ≤ largest breakpoint) — `vw`-based `html { font-size }`
  media queries in `globals.css`, inside `@layer base`.
- **Scale up** (viewport > largest breakpoint) — a `<AdaptiveGrid>` client
  component (`useAdaptiveGrid` hook) sets an inline `html` font-size at runtime,
  reusing the existing `useResizeLoop` render loop.
- Breakpoints live in `grid.config.ts` as typed config; the `globals.css` media
  queries mirror them and must be kept in sync (formula in both files).
- The dropped `styled-components` files were deleted, not committed.

**Consequences.** A rem-based layout now scales as one unit on every viewport.
`styled-components` stays out of the dependency tree. The breakpoint set is
duplicated across `grid.config.ts` and `globals.css` by design — the CSS-only
config rule (ADR-0004) forbids generating the media queries from JS.

---

## ADR-0007 — Automate the vault workflow with Claude Code hooks

- **Status:** Accepted
- **Date:** 2026-05-21

**Context.** The "read the vault first, follow the relevant guide, update the docs
after every change" workflow depended on the user reminding the agent each time.
Documentation drifts the moment it relies on memory.

**Decision.** Encode the workflow as Claude Code hooks in `.claude/settings.json`
(committed, team-wide):
- `SessionStart` — injects a pointer to read the vault first.
- `UserPromptSubmit` — on every request, reminds the agent to consult the relevant
  guide and to update docs for any change made.
- `Stop` — at the end of every turn, blocks **once** to confirm the vault was
  updated. A `${TMPDIR}` marker keyed by session id guarantees it blocks at most
  once per turn (no infinite loop).

**Consequences.** The documentation workflow is enforced without user prompting.
`.claude/settings.json` is now a tracked project file. Hooks are reviewable and
disableable via `/hooks`. New hooks take effect on the next session start (or after
opening `/hooks`). See [[ai-agent-guide]].

---

## ADR-0006 — The vault is the single source of truth

- **Status:** Accepted
- **Date:** 2026-05-21

**Context.** ADR-0001 left dense spec files (`project-specs.md`, `text-engine-docs.md`)
at the repo root alongside the vault, creating duplication — the same conventions
existed both as terse specs and as expanded vault notes, which would drift.

**Decision.** The vault is the **only** documentation source.
- `project-specs.md` — deleted; its content was already decomposed into the
  `architecture/` and `frontend/` notes (and `environment-variables.md`).
- `text-engine-docs.md` — moved into the vault as [[text-engine-reference]].
- `generic-layout-prompt.md` — moved into the vault (see ADR via [[changelog]]).
- Root keeps only thin shims: `AGENTS.md` carries the breaking-change warning and
  hard rules and points into the vault; `CLAUDE.md` and `.cursorrules` both
  `@`-import `AGENTS.md`.

**Consequences.** No documentation duplication. Agents bootstrap from `AGENTS.md`
and read vault notes on demand. This **amends ADR-0001** — root files no longer
hold canonical spec content.

---

## ADR-0005 — Use standard `next/link` for navigation

- **Status:** Accepted
- **Date:** 2026-05-21

**Context.** Two conflicting conventions existed: `project-specs.md` specified
standard `next/link` / `useRouter`, while `generic-layout-prompt.md` specified
custom `<AnimLink>` / `useAnimRouter()` wrappers. The custom wrappers were never
built.

**Decision.** Use standard Next.js navigation — `<Link>` from `next/link` and
`useRouter` from `next/navigation`. The `AnimLink` / `useAnimRouter` convention is
dropped. See [[routing]].

**Consequences.** `generic-layout-prompt.md` §5 updated to match. No animated-route-
transition layer exists; if one is needed later, revisit with a new ADR.

---

## ADR-0001 — Adopt an Obsidian vault as the project brain

- **Status:** Accepted — amended by ADR-0006
- **Date:** 2026-05-21

**Context.** Project knowledge was scattered across root markdown files
(`project-specs.md`, `text-engine-docs.md`, `AGENTS.md`). New contributors and AI
agents had no structured map of the system.

**Decision.** Introduce `obsidian/` as an Obsidian vault — a linked, navigable
second brain. Root spec files remain as machine-read sources; the vault expands on
them. See [[ai-agent-guide]].

**Consequences.** Docs must now be maintained alongside code. The vault is the
canonical place to *understand* the project; root files stay canonical for *tooling*.

---

## ADR-0002 — All motion is spring-based (`@react-spring/web`)

- **Status:** Accepted (inherited from starter)
- **Date:** Project baseline

**Context.** Marketing sites need rich, interruptible, physically natural motion.
CSS transitions and keyframes are rigid; competing libraries add weight.

**Decision.** Use `@react-spring/web` for every animation. A custom component layer
(`src/components/animation/springs/`) wraps it. CSS transitions, CSS keyframes, and
`framer-motion` are **banned**.

**Consequences.** All animation goes through the [[animation-system]]. The springs
folder is `#do-not-modify`. Text animation is delegated to [[text-engine]].

---

## ADR-0003 — Routes delegate to Views

- **Status:** Accepted (inherited from starter)
- **Date:** Project baseline

**Context.** Mixing routing concerns with page UI makes `app/` files heavy and hard
to test.

**Decision.** `app/**/page.tsx` files only import and render a component from
`src/views/`. All layout/UI logic lives in the view. See [[routing]].

**Consequences.** Every route is a 3-line file. Views are the real page components.

---

## ADR-0004 — Tailwind v4 with CSS-based config

- **Status:** Accepted (inherited from starter)
- **Date:** Project baseline

**Context.** Tailwind v4 removes `tailwind.config.js` in favour of CSS-native config.

**Decision.** All theme tokens live in `globals.css` under `:root` and `@theme inline`.
No JS config file. Raw values in class names are banned. See [[design-system]].

**Consequences.** Design tokens are the only styling currency. New values must be
added to `globals.css` first.
