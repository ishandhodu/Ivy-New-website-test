import { founders } from "@/data/content/site-links";
import { getAllPosts } from "@/lib/content/posts";
import { siteConfig } from "@/lib/site";

// RSS 2.0 feed of every post (ADR-0047) — for feed readers, newsletter tools
// and the crawlers that discover new URLs through feeds. Built at build time.
export const dynamic = "force-static";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET() {
  const posts = await getAllPosts();
  const items = posts
    .map((p) => {
      const url = `${siteConfig.url}${p.path}`;
      const author = founders.find((f) => f.slug === p.author);
      return `    <item>
      <title>${esc(p.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${esc(p.description)}</description>
      <pubDate>${new Date(`${p.publishedAt}T12:00:00Z`).toUTCString()}</pubDate>
${author ? `      <author>${author.email} (${esc(author.name)})</author>\n` : ""}${p.tags.map((t) => `      <category>${esc(t)}</category>`).join("\n")}
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(siteConfig.name)} blog</title>
    <link>${siteConfig.url}/blog</link>
    <description>${esc(siteConfig.description)}</description>
    <language>en-us</language>
    <atom:link href="${siteConfig.url}/blog/feed.xml" rel="self" type="application/rss+xml" />
${posts[0] ? `    <lastBuildDate>${new Date(`${posts[0].updatedAt ?? posts[0].publishedAt}T12:00:00Z`).toUTCString()}</lastBuildDate>\n` : ""}${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
