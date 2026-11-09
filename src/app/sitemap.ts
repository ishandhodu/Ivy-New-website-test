import type { MetadataRoute } from "next";

import { caseStudies } from "@/data/content/case-studies";
import { servicePages } from "@/data/content/service-pages";
import { getAllPosts } from "@/lib/content/posts";
import { siteConfig } from "@/lib/site";

/**
 * Generates `/sitemap.xml` — every public route, built from the same data as
 * the pages (static routes, service pages, case studies, posts). Posts carry
 * their real `updatedAt`/`publishedAt`; pages without a content date omit
 * `lastModified` rather than claiming "changed at every build".
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  type Entry = MetadataRoute.Sitemap[number];
  const page = (path: string, changeFrequency: Entry["changeFrequency"], priority: number, lastModified?: string): Entry => ({
    url: `${siteConfig.url}${path}`,
    ...(lastModified ? { lastModified } : {}),
    changeFrequency,
    priority,
  });

  const posts = await getAllPosts();
  const latestPost = posts[0] && (posts[0].updatedAt ?? posts[0].publishedAt);

  return [
    page("", "monthly", 1),
    page("/services", "monthly", 0.9),
    ...servicePages.map((p) => page(`/services/${p.slug}`, "monthly", 0.9)),
    page("/work", "monthly", 0.8),
    ...caseStudies.map((c) => page(`/work/${c.slug}`, "yearly", 0.7)),
    page("/blog", "weekly", 0.8, latestPost),
    ...posts.map((p) => page(p.path, "monthly", 0.7, p.updatedAt ?? p.publishedAt)),
    page("/about", "yearly", 0.6),
    page("/boston", "yearly", 0.7),
    page("/contact", "yearly", 0.7),
    page("/privacy-policy", "yearly", 0.2),
  ];
}
