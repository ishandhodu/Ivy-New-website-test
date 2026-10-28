/**
 * Welcome view (`/welcome`, ADR-0042) — the phone welcome screen. The proxy
 * sends a phone's fresh open of `/` here first: it counts down while the
 * homepage's code and images download, then hands off in-site, the way a
 * visit from another page arrives (that visit always played smoothly; a cold
 * open did not). Not in the nav, the footer or the sitemap, and `noindex`.
 *
 * A Server Component: the sub-page shell without the footer — `LoaderRelease`
 * (so the homepage skips its intro on arrival), the shared header with every
 * link replacing history, and one screen of `<main>`. Motion and the hand-off
 * live in the client leaf.
 */
import type { Metadata } from "next";
import { getImageProps } from "next/image";

import { LoaderRelease } from "@/components/common/loader-release";
import { SiteHeader } from "@/components/common/site-header";
import { homeContent } from "@/data/content/home";
import { headerCta, primaryNav, welcomePath } from "@/data/content/site-links";
import { welcomeContent } from "@/data/content/welcome";
import { NEON_LEAF } from "@/lib/brand";
import { optimisedSrc } from "@/utils/media/load-image";
import { generateMetadata } from "@/utils/seo/generate-page-metadata";
import type { WarmImage } from "@/views/welcome/warm-home";
import { WelcomeStage } from "@/views/welcome/welcome-stage";

export const welcomeMetadata: Metadata = generateMetadata({
  title: welcomeContent.meta.title,
  description: welcomeContent.meta.description,
  url: welcomePath,
  noIndex: true,
});

/** The hero glass leaf's neon texture width — keep in step with `NEON_TEXTURE_WIDTH` in `components/3d/glass-leaf.tsx`. */
const LEAF_TEXTURE_WIDTH = 520;

/**
 * The homepage's first-screen images, with the exact `sizes` its components
 * give `next/image` — keep in step with `views/home/hero-card.tsx` (front
 * 64vmin, rotated 66vmin) and `views/home/catalist-card.tsx` (42vmin) — so
 * the browser picks, and caches, the very candidates the homepage will ask
 * for. Then the glass leaf's texture (as three requests it) and the flight
 * tiles, which a phone loads as plain URLs.
 */
const warmImages = (): WarmImage[] => {
  const sized = (src: string, sizes: string): WarmImage => {
    const { props } = getImageProps({ src, alt: "", fill: true, sizes });
    return { src: props.src, srcSet: props.srcSet ?? "", sizes: props.sizes ?? sizes };
  };
  return [
    sized(homeContent.hero.images.front, "64vmin"),
    sized(homeContent.hero.images.rotated, "66vmin"),
    { src: optimisedSrc(NEON_LEAF.leaf, LEAF_TEXTURE_WIDTH), srcSet: "", sizes: "", crossOrigin: "anonymous" },
    sized(homeContent.catalistDark.image, "42vmin"),
    sized(homeContent.catalistLight.image, "42vmin"),
    ...homeContent.gridImagesPhone.map((src) => ({ src, srcSet: "", sizes: "" })),
  ];
};

export const WelcomeView = () => (
  <>
    <LoaderRelease />
    <SiteHeader nav={primaryNav} cta={headerCta} replace />
    <main className="relative h-svh overflow-hidden bg-background text-paper">
      <WelcomeStage content={welcomeContent} warmImages={warmImages()} />
    </main>
  </>
);
