import type { ReactNode } from "react";

import { LoaderRelease } from "@/components/common/loader-release";
import { SiteFooter, type SiteFooterProps } from "@/components/common/site-footer";
import { SiteHeader } from "@/components/common/site-header";
import { headerCta, primaryNav } from "@/data/content/site-links";

export interface SubPageLayoutProps {
  children: ReactNode;
  footer: SiteFooterProps;
}

/**
 * Shell for every page that isn't the home showreel: the shared segmented
 * header, a `<main>` on the black page, and the inverted footer slab. No intro
 * loader here — `LoaderRelease` flips the loader store so the header (and the
 * loader-gated `Appear` reveals) play on arrival, and a later visit to `/`
 * skips its intro.
 */
export const SubPageLayout = ({ children, footer }: SubPageLayoutProps) => (
  <>
    <LoaderRelease />
    <SiteHeader nav={primaryNav} logo="/assets/brand/leaf.svg" cta={headerCta} />
    <main className="relative bg-background text-paper">{children}</main>
    <SiteFooter {...footer} />
  </>
);
