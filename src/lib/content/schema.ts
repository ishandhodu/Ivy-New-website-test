/**
 * The shape of a blog post's `meta` export, validated at build time — a post
 * with a missing or malformed field fails the build with a clear zod error
 * instead of shipping broken metadata (ADR-0047).
 */
import { z } from "zod";

import { servicePages } from "@/data/content/service-pages";

export const PILLARS = {
  automation: "Automation",
  "ai-agents": "AI agents",
  websites: "Websites",
  products: "SaaS & products",
  growth: "Growth",
} as const;

export type Pillar = keyof typeof PILLARS;

const serviceSlugs = servicePages.map((p) => p.slug) as [string, ...string[]];

export const postMetaSchema = z.object({
  /** The `<h1>` and share title. ≤ 70 chars keeps it whole in search results. */
  title: z.string().min(10).max(90),
  /** Meta description + the post's lede. */
  description: z.string().min(70).max(200),
  /** `YYYY-MM-DD`. */
  publishedAt: z.iso.date(),
  /** `YYYY-MM-DD` — set on every substantive edit; drives the sitemap. */
  updatedAt: z.iso.date().optional(),
  author: z.enum(["viraj", "ishan"]),
  pillar: z.enum(Object.keys(PILLARS) as [Pillar, ...Pillar[]]),
  tags: z.array(z.string()).max(8).default([]),
  /** The search phrase this post is written to rank for. Not rendered. */
  targetKeyword: z.string().min(3),
  /** Slug in `service-pages.ts` — the CTA card and the service page's reading list. */
  relatedService: z.enum(serviceSlugs).optional(),
  /** The answer-first summary box at the top of the post. */
  takeaways: z.array(z.string()).min(2).max(5),
  /** Shown at the end and marked up as `FAQPage`. */
  faqs: z.array(z.object({ question: z.string(), answer: z.string() })).default([]),
  /** Drafts build in development only. */
  draft: z.boolean().default(false),
});

export type PostMeta = z.infer<typeof postMetaSchema>;
