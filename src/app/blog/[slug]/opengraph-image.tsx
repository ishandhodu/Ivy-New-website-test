import { ImageResponse } from "next/og";

import { founders } from "@/data/content/site-links";
import { BRAND, LEAF_PATH, LEAF_VEIN_PATH, LEAF_VIEWBOX } from "@/lib/brand";
import { getAllPosts } from "@/lib/content/posts";
import { PILLARS } from "@/lib/content/schema";
import { siteConfig } from "@/lib/site";

// Per-post share card (ADR-0047): the post title large on the black page, the
// pillar above it, the author and brand leaf below — readable at chat-preview
// size like the site poster (ADR-0045). Built at build time, one per post.
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${siteConfig.name} blog post`;

export const generateStaticParams = async () => (await getAllPosts()).map((p) => ({ slug: p.slug }));

export default async function PostImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = (await getAllPosts()).find((p) => p.slug === slug);
  const author = founders.find((f) => f.slug === post?.author);

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: 72,
          color: BRAND.paper,
          background: `radial-gradient(70% 90% at 85% 110%, ${BRAND.blueDeep} 0%, ${BRAND.background} 70%)`,
        }}
      >
        <div style={{ display: "flex", fontSize: 28, letterSpacing: 4, textTransform: "uppercase", color: BRAND.neon }}>
          {post ? PILLARS[post.pillar] : "Blog"}
        </div>
        <div style={{ display: "flex", fontSize: post && post.title.length > 60 ? 64 : 76, lineHeight: 1.05, letterSpacing: -2, maxWidth: 1000 }}>
          {post?.title ?? siteConfig.name}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 28, opacity: 0.85 }}>
          <div style={{ display: "flex" }}>{author ? `${author.name} · ${siteConfig.name}` : siteConfig.name}</div>
          <svg width="64" height="58" viewBox={LEAF_VIEWBOX}>
            <path d={`${LEAF_PATH} ${LEAF_VEIN_PATH}`} fill={BRAND.neon} fillRule="evenodd" />
          </svg>
        </div>
      </div>
    ),
    { ...size },
  );
}
