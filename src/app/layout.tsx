import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import {
  generateMetadata,
  generateViewport,
} from "@/utils/seo/generate-page-metadata";
import { getSiteStructuredData } from "@/utils/seo/structured-data";

import { LazyCookie } from "@/components/common/Cookie";
import { CONSENT_FLAG_SCRIPT } from "@/components/common/Cookie/consent-flag";
import { AdaptiveGrid } from "@/components/common/grid";
import { ReducedMotion } from "@/components/common/reduced-motion";
import { ScrollLayout } from "@/layouts/scroll-layout";

import "@/app/globals.css";

// Primary geometric sans for all UI/headings (original Showreel font).
//
// Self-hosted Latin subsets rather than `next/font/google`: Zen Kaku Gothic
// New is a CJK family that Google serves as ~80 unicode-range slices per
// weight, and the page fetched all 240 of them — 2.8 MB of fonts on every
// visit, the phone's LCP at 16–24 s. The site renders Latin only (checked:
// only —, →, ·, °, − outside ASCII, all in the subset). 3 × 13 KB now.
const zenKaku = localFont({
  variable: "--font-zen",
  display: "swap",
  src: [
    { path: "./fonts/ZenKakuGothicNew-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/ZenKakuGothicNew-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/ZenKakuGothicNew-Bold.woff2", weight: "700", style: "normal" },
  ],
});

// Handwriting face for the homepage tour notes only (`font-hand`). A Basic Latin
// subset of Caveat SemiBold (18 KB). Not preloaded: the @font-face is fetched
// only when a tour note renders, after the intro loader, so it never competes
// with the LCP and other pages never download it.
const caveat = localFont({
  variable: "--font-caveat",
  display: "swap",
  preload: false,
  src: [{ path: "./fonts/Caveat-SemiBold.woff2", weight: "600", style: "normal" }],
});

export const metadata: Metadata = generateMetadata();
export const viewport: Viewport = generateViewport();

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // `data-consent` is set on <html> by CONSENT_FLAG_SCRIPT before hydration.
    <html suppressHydrationWarning lang="en">
      {/* `suppressHydrationWarning` on <body> too: extensions (Grammarly etc.)
          inject attributes into it before React hydrates. */}
      <body suppressHydrationWarning className={`${zenKaku.variable} ${caveat.variable}`}>
        {/* Before anything is parsed: marks a returning visitor's choice so the
            server-rendered consent banner is hidden before its first paint. */}
        <script dangerouslySetInnerHTML={{ __html: CONSENT_FLAG_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(getSiteStructuredData()),
          }}
        />
        <ScrollLayout>
          <AdaptiveGrid />
          <ReducedMotion />
          <LazyCookie />
          {children}
        </ScrollLayout>
        {/* Cookieless page-view + Core Web Vitals beacons (Vercel Web Analytics
            / Speed Insights) — no consent needed, ~1 KB each, loaded after
            hydration so they never touch the LCP. */}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
