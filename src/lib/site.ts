/**
 * Site-wide configuration — the single source of truth for SEO.
 *
 * Consumed by the metadata generator, `robots.ts`, `sitemap.ts`, and the
 * JSON-LD structured-data helper.
 */
import { getServerEnv, publicEnv } from "@/env";

/**
 * Vercel's production domain, read at build time — the fallback when a deploy
 * doesn't set `NEXT_PUBLIC_SITE_URL` (none did: the live canonical said
 * localhost). Server-only: every consumer of `siteConfig` renders on the server.
 */
const vercelProduction = getServerEnv().VERCEL_PROJECT_PRODUCTION_URL;

export const siteConfig = {
  /** Public brand. Contracts and the privacy policy use `legalName`. */
  name: "Ivy Devs",
  legalName: "Ivy Dev, LLC",
  /** Used as the homepage `<title>` suffix and the default share title. */
  tagline: "Websites. Automations. Systems.",
  description:
    "Ivy Devs is an AI-native studio in Boston. We build websites, AI agents and automations that make a business impossible to ignore — and keep working while you sleep.",
  /**
   * Public origin, no trailing slash. Drives canonical URLs, OG tags, the
   * sitemap, and JSON-LD. Set `NEXT_PUBLIC_SITE_URL` in production.
   */
  url:
    publicEnv.NEXT_PUBLIC_SITE_URL ??
    (vercelProduction ? `https://${vercelProduction}` : "https://ivy-dev.com"),
  /** No X/Twitter account yet — the twitter card omits `site`/`creator`. */
  twitterHandle: undefined as string | undefined,
  /**
   * Public profiles beyond LinkedIn (`contactLinks.linkedin`) — the JSON-LD
   * `sameAs` list that ties the brand's entity together for search engines and
   * LLMs. Add Clutch, Google Business Profile, Instagram, X etc. as they go live.
   */
  sameAs: [] as readonly string[],
  /** Studio location — locality only (a service-area business, no street). */
  address: { locality: "Boston", region: "MA", country: "US" },
  /** Where we take clients, most local first — `areaServed` in the JSON-LD. */
  areaServed: ["Boston, MA", "Massachusetts", "United States"] as readonly string[],
  author: "Ivy Devs",
  /** Browser theme-color (address bar / PWA) — matches the page backdrop. */
  themeColor: "#000000",
} as const;
