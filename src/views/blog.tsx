/**
 * Blog index (`/blog`) — every published post, newest first (ADR-0047). A
 * Server Component with no WebGL; posts come from the content loader.
 */
import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { PageIntro } from "@/components/content/page-intro";
import { PostList } from "@/components/content/post-list";
import { blogContent as c } from "@/data/content/blog";
import { contactLinks } from "@/data/content/site-links";
import { SubPageLayout } from "@/layouts/sub-page-layout";
import { getAllPosts } from "@/lib/content/posts";
import { generateMetadata } from "@/utils/seo/generate-page-metadata";

export const blogMetadata: Metadata = generateMetadata({ title: c.metaTitle, description: c.metaDescription, url: "/blog" });

export const BlogView = async () => {
  const posts = await getAllPosts();
  return (
    <SubPageLayout footer={{ heading: c.footer.heading, headingFaded: c.footer.headingFaded, cta: { label: c.footer.cta, href: contactLinks.booking } }}>
      <section aria-labelledby="blog-heading" className="mx-auto w-full max-w-[90rem] px-[2.5rem] pb-[6rem] pt-[7.5rem] max-sm:px-[1.25rem] max-sm:pt-[6.5rem]">
        <PageIntro
          id="blog-heading"
          eyebrow={c.eyebrow}
          heading={c.heading}
          headingFaded={c.headingFaded}
          before={<Breadcrumbs crumbs={[{ name: "Home", path: "/" }, { name: "Blog", path: "/blog" }]} />}
          lede={<p className="m-0">{c.lede}</p>}
        />
        {posts.length > 0 ? (
          <PostList posts={posts} className="mt-[4rem]" />
        ) : (
          <p className="mt-[4rem] text-ink-muted">{c.empty}</p>
        )}
      </section>
    </SubPageLayout>
  );
};
