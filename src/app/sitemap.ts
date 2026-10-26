import type { MetadataRoute } from "next";

import { siteConfig } from "@/lib/site";

/**
 * Generates `/sitemap.xml` — one entry per public route.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const page = (
    path: string,
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"],
    priority: number,
  ) => ({ url: `${siteConfig.url}${path}`, lastModified: new Date(), changeFrequency, priority });

  return [
    page("", "monthly", 1),
    page("/work", "monthly", 0.9),
    page("/services", "monthly", 0.8),
    page("/contact", "yearly", 0.7),
    page("/privacy-policy", "yearly", 0.2),
  ];
}
