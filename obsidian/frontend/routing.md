---
tags: [frontend, stable]
updated: 2026-10-28
---

# Routing

Next.js 16 App Router. The defining convention: **routes delegate to views**.

> [!warning]
> Per `AGENTS.md`, this version of Next.js may differ from older knowledge. Heed
> deprecation notices before writing routing code.

## Route → View delegation

`app/**/page.tsx` files contain **no UI logic**. They import a component from
`src/views/` and render it. ADR: [[decisions-log]] ADR-0003.

```tsx
// src/app/page.tsx
import { HomeView } from "@/views/home";

export default function Home() {
  return <HomeView />;
}
```

All layout and UI logic lives in `src/views/home.tsx` (`HomeView`). The view is
a **Server Component**; isolate any client-only animation in a leaf component —
see [[component-conventions]] hard rule #6.

## Current routes

| Route | File | View |
|-------|------|------|
| `/` | `src/app/page.tsx` | `views/home.tsx` → `HomeView` (the Ivy Devs showreel — [[home-page]]) |
| `/robot-view` | `src/app/robot-view/page.tsx` | `HomeView robot` — what crawlers get for `/` (rewritten by `src/proxy.ts`) |
| `/work` | `src/app/work/page.tsx` | `views/work.tsx` → `WorkView` ([[work-page]]) |
| `/services` | `src/app/services/page.tsx` | `views/services.tsx` → `ServicesView` ([[services-page]]) |
| `/contact` | `src/app/contact/page.tsx` | `views/contact.tsx` → `ContactView` ([[contact-page]]) |
| `/privacy-policy` | `src/app/privacy-policy/page.tsx` | `views/legal` → `PrivacyPolicyView` |
| `/services/[slug]` | `src/app/services/[slug]/page.tsx` | `views/service-detail.tsx` → `ServiceDetailView` — 6 static pages ([[content-pages]]) |
| `/work/[slug]` | `src/app/work/[slug]/page.tsx` | `views/case-study.tsx` → `CaseStudyView` — 4 client case studies |
| `/blog` | `src/app/blog/page.tsx` | `views/blog.tsx` → `BlogView` |
| `/blog/[slug]` | `src/app/blog/[slug]/page.tsx` | `views/blog-post.tsx` → `BlogPostView` (+ `opengraph-image.tsx` per post) |
| `/blog/feed.xml` | `src/app/blog/feed.xml/route.ts` | Route Handler — RSS |
| `/llms.txt` | `src/app/llms.txt/route.ts` | Route Handler — LLM site map |
| `/about` | `src/app/about/page.tsx` | `views/about.tsx` → `AboutView` |
| `/boston` | `src/app/boston/page.tsx` | `views/boston.tsx` → `BostonView` |
| `/welcome` | `src/app/welcome/page.tsx` | `views/welcome.tsx` → `WelcomeView` — the phone welcome screen; `noindex`, unlinked ([[welcome-page]]) |
| `POST /api/contact` | `src/app/api/contact/route.ts` | Route Handler — contact form → Supabase + Discord ([[api-architecture]]) |

Every route except `/` and `/welcome` renders inside `layouts/sub-page-layout.tsx`
(`SubPageLayout`: `LoaderRelease` + the shared `SiteHeader` + `<main>` +
`SiteFooter`). `/welcome` is the same shell without the footer, its header
links replacing history. Per-page metadata comes from `generateMetadata({ title, url })`
— the root template appends " — Ivy Devs".

**`src/proxy.ts`** (matcher `/`, `/robot-view`) runs before the CDN cache:
- A bot asking for `/` is rewritten to `/robot-view` (D-016).
- **A phone's fresh open of `/` is redirected (307) to `/welcome`** (ADR-0042, [[welcome-page]]). A fresh open means a phone UA (`utils/phone-ua.ts`) plus `Sec-Fetch-Dest: document`, not coming from `/welcome` itself.
  - Next hides its own `rsc` / `next-router-prefetch` headers from the proxy, so the browser's Fetch Metadata is what keeps in-app navigations and prefetches of `/` from being redirected.
  - Never redirect `/` on anything that an in-app navigation also sends.
- A person on `/robot-view` is sent to `/`.

## Special files

`src/app/` carries the App Router special files:

| File | Role |
|------|------|
| `layout.tsx` | Root layout — provider tree, font, `metadata` + `viewport`, JSON-LD |
| `loading.tsx` | Suspense fallback — its presence enables streaming |
| `error.tsx` | Route-segment error boundary (Client Component) |
| `not-found.tsx` | 404 page — served with a 404 status |
| `robots.ts` / `sitemap.ts` | Generate `/robots.txt` and `/sitemap.xml` — see [[seo-metadata]] |
| `api/<resource>/route.ts` | API endpoints (Route Handlers) — see [[api-architecture]] |

## Adding a route

1. Create `src/app/<route>/page.tsx` — keep it ~3 lines, delegate to a view.
2. Create `src/views/<route>.tsx` — the actual page component.
3. Use route groups `app/(feature)/` to scope feature pages without affecting the URL.
4. Follow the [[new-page]] playbook.

## Layouts

- `src/app/layout.tsx` — the **root layout**. Holds the provider tree
  (`ScrollLayout` → `AdaptiveGrid` / `ReducedMotion` / `Cookie` → children),
  loads the Onest font and `globals.css`, exports `metadata` + `viewport`, and
  renders the JSON-LD script. See [[data-flow]].
- Reusable layout *wrappers* (not route layouts) live in `src/layouts/` —
  e.g. [[smooth-scroll|ScrollLayout]].

## Navigation

Use **standard Next.js navigation** — `<Link>` from `next/link` and `useRouter`
from `next/navigation`. ADR: [[decisions-log]] ADR-0005.

```tsx
import Link from 'next/link';
import { useRouter } from 'next/navigation';
```

> [!note]
> Earlier drafts of `generic-layout-prompt.md` referenced `<AnimLink>` /
> `useAnimRouter()`. Those were never built and the convention is dropped — use
> `next/link` directly.

## SEO per route

Each route exports `metadata` via the shared generator — see [[seo-metadata]].

## Related

[[system-overview]] · [[component-conventions]] · [[new-page]]
