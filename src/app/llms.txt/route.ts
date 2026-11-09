import { caseStudies } from "@/data/content/case-studies";
import { projectBySlug } from "@/data/content/projects";
import { servicePages } from "@/data/content/service-pages";
import { services } from "@/data/content/services";
import { contactLinks, founders } from "@/data/content/site-links";
import { getAllPosts } from "@/lib/content/posts";
import { siteConfig } from "@/lib/site";

// `/llms.txt` (llmstxt.org) — a plain-Markdown map of the site for LLM answer
// engines: who we are, what we do, and the pages worth reading. Generated from
// the same data as the pages, so it never drifts. Built at build time.
export const dynamic = "force-static";

export async function GET() {
  const url = (path: string) => `${siteConfig.url}${path}`;
  const posts = await getAllPosts();
  const lines = [
    `# ${siteConfig.name}`,
    "",
    `> ${siteConfig.description}`,
    "",
    `${siteConfig.name} (${siteConfig.legalName}) is run by co-founders ${founders.map((f) => `${f.name} (${f.focus})`).join(" and ")}. Based in ${contactLinks.location}; works with small businesses and startups across the United States. Every project is scoped on a free 30-minute call and quoted at a fixed price; clients own the full codebase.`,
    "",
    "## Services",
    "",
    ...servicePages.map((p) => {
      const s = services.find((x) => x.id === p.serviceId);
      return `- [${s?.title ?? p.heading}](${url(`/services/${p.slug}`)}): ${p.metaDescription} Typical timeline: ${p.timeline}.`;
    }),
    "",
    "## Client case studies",
    "",
    ...caseStudies.map((c) => {
      const p = projectBySlug(c.slug);
      return `- [${p?.name ?? c.slug}](${url(`/work/${c.slug}`)}): ${c.metaDescription}`;
    }),
    "",
    ...(posts.length
      ? ["## Blog", "", ...posts.map((p) => `- [${p.title}](${url(p.path)}): ${p.description}`), ""]
      : []),
    "## Company",
    "",
    `- [About the founders](${url("/about")})`,
    `- [Boston studio](${url("/boston")})`,
    `- [All work](${url("/work")})`,
    `- [Contact](${url("/contact")}): ${founders.map((f) => f.email).join(", ")}; book a call at ${contactLinks.booking}`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
