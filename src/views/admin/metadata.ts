import type { Metadata, Viewport } from "next";

import { DESK_NAME, adminManifest } from "@/lib/admin/paths";

/**
 * Every `/admin` page (ADR-0050): never indexed, never followed, its own
 * Home Screen manifest so the desk installs as an app (and gets alerts on iOS).
 */
export const deskMetadata: Metadata = {
  title: { default: DESK_NAME, template: `%s · ${DESK_NAME}` },
  description: "Ivy Devs' private CRM.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  manifest: adminManifest,
  appleWebApp: { capable: true, title: DESK_NAME, statusBarStyle: "black-translucent" },
  openGraph: null,
  twitter: null,
  alternates: null,
};

/**
 * The Home Screen app draws under the iPhone status bar (`black-translucent`), so the desk
 * opts into `viewport-fit=cover` and pads its bars with the safe-area insets (ADR-0052).
 */
export const deskViewport: Viewport = { viewportFit: "cover" };
