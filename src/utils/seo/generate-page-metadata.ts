/**
 * @fileoverview Standardised metadata + viewport generators for pages.
 *
 * `generateMetadata` builds a Next.js `Metadata` object — basic meta tags,
 * OpenGraph, Twitter cards, canonical URL, icons, robots. `metadataBase` is
 * always set (from `siteConfig`) so relative URLs (OG image, canonical)
 * resolve to absolute — required by social scrapers.
 *
 * `generateViewport` builds the `Viewport` export. `themeColor` lives here, not
 * in `Metadata` — Next deprecated it on the metadata object.
 */

import { Metadata, Viewport } from "next";

import { siteConfig } from "@/lib/site";

export interface ShareImage {
  /** Root-relative path or absolute URL. */
  url: string;
  width: number;
  height: number;
  alt: string;
}

/**
 * The site-wide share poster — `src/app/opengraph-image.jpg` (ADR-0045). A
 * page's own `openGraph`/`twitter` objects *replace* the root's, image and all,
 * so every page names an image explicitly; without this `/work`, `/services`
 * and `/contact` shipped no `og:image`. Keep `alt` in step with
 * `opengraph-image.alt.txt`.
 */
export const DEFAULT_SHARE_IMAGE: ShareImage = {
  url: "/opengraph-image.jpg",
  width: 1200,
  height: 630,
  alt: "Ivy Devs — 3D websites, AI integrations, automations, CRMs and ERPs",
};

/** Extra OpenGraph fields for a blog post (`og:type=article`). */
export interface ArticleMeta {
  publishedTime: string;
  modifiedTime?: string;
  authors: string[];
  tags?: string[];
}

interface MetadataProps {
  title?: string;
  description?: string;
  /** Canonical path (e.g. `/about`) or absolute URL for this page. */
  url?: string;
  twitterHandle?: string;
  author?: string;
  siteName?: string;
  /** Keep the page out of search results (`noindex`; links are still followed). */
  noIndex?: boolean;
  /** Share card; defaults to the site poster. */
  image?: ShareImage;
  /** Marks the page as an article (blog post) rather than a website page. */
  article?: ArticleMeta;
}

/**
 * Icons (`icon`/`apple-icon`) are generated from the brand mark by the matching
 * file conventions in `src/app/` — Next injects those tags automatically, so
 * they're intentionally absent here. Share images are named explicitly (see
 * `DEFAULT_SHARE_IMAGE`); a segment's own `opengraph-image` file still wins.
 */
export function generateMetadata({
  title,
  description = siteConfig.description,
  url = "/",
  twitterHandle = siteConfig.twitterHandle,
  author = siteConfig.author,
  siteName = siteConfig.name,
  noIndex = false,
  image = DEFAULT_SHARE_IMAGE,
  article,
}: MetadataProps = {}): Metadata {
  const pageTitle = title ?? `${siteConfig.name} — ${siteConfig.tagline}`;
  // `<title>` gets the brand suffix from the template below; share cards don't
  // use the template, so a sub-page's card title is suffixed here.
  const shareTitle = title ? `${title} — ${siteName}` : pageTitle;

  return {
    // Resolves every relative URL below to an absolute one.
    metadataBase: new URL(siteConfig.url),
    title: {
      default: pageTitle,
      template: `%s — ${siteConfig.name}`,
    },
    description,
    applicationName: siteConfig.name,
    authors: [{ name: author }],
    creator: author,
    publisher: siteConfig.name,
    alternates: {
      canonical: url,
      types: { "application/rss+xml": [{ url: "/blog/feed.xml", title: `${siteConfig.name} blog` }] },
    },
    openGraph: {
      title: shareTitle,
      description,
      url,
      siteName,
      locale: "en_US",
      images: [image],
      ...(article
        ? {
            type: "article",
            publishedTime: article.publishedTime,
            modifiedTime: article.modifiedTime,
            authors: article.authors,
            tags: article.tags,
          }
        : { type: "website" }),
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
      images: [image],
      site: twitterHandle,
      creator: twitterHandle,
    },
    manifest: "/manifest.webmanifest",
    robots: {
      index: !noIndex,
      follow: true,
    },
  };
}

export function generateViewport(): Viewport {
  return {
    themeColor: siteConfig.themeColor,
    width: "device-width",
    initialScale: 1,
  };
}
