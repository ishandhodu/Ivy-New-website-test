/**
 * Blog post view (`/blog/[slug]`) — ADR-0047. Server Component, no WebGL:
 * breadcrumbs → one `<h1>` + byline → key takeaways (answer-first, the part
 * search and LLM answers quote) → table of contents beside the MDX body →
 * service CTA → FAQ → author → related posts → footer slab.
 */
import type { Metadata } from "next";
import Link from "next/link";

import { JsonLd } from "@/components/common/json-ld";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { FaqList } from "@/components/content/faq-list";
import { PageIntro } from "@/components/content/page-intro";
import { PostList } from "@/components/content/post-list";
import { PillLink } from "@/components/ui/pill-link";
import { blogContent as c } from "@/data/content/blog";
import { servicePageBySlug } from "@/data/content/service-pages";
import { services } from "@/data/content/services";
import { contactLinks, founders } from "@/data/content/site-links";
import { SubPageLayout } from "@/layouts/sub-page-layout";
import { formatDate } from "@/lib/content/format";
import { getAllPosts, getPost, getRelatedPosts } from "@/lib/content/posts";
import { PILLARS } from "@/lib/content/schema";
import { generateMetadata } from "@/utils/seo/generate-page-metadata";
import { getBlogPostingStructuredData } from "@/utils/seo/structured-data";

export const blogPostParams = async () => (await getAllPosts()).map((p) => ({ slug: p.slug }));

export async function blogPostMetadata(slug: string): Promise<Metadata> {
  const found = await getPost(slug);
  if (!found) return {};
  const { post } = found;
  const author = founders.find((f) => f.slug === post.author);
  return generateMetadata({
    title: post.title,
    description: post.description,
    url: post.path,
    author: author?.name,
    image: { url: `${post.path}/opengraph-image`, width: 1200, height: 630, alt: post.title },
    article: {
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: author ? [author.name] : [],
      tags: post.tags,
    },
  });
}

export interface BlogPostViewProps {
  slug: string;
}

export const BlogPostView = async ({ slug }: BlogPostViewProps) => {
  const found = await getPost(slug);
  if (!found) return null;
  const { post, Content } = found;
  const author = founders.find((f) => f.slug === post.author);
  const servicePage = post.relatedService ? servicePageBySlug(post.relatedService) : undefined;
  const service = servicePage ? services.find((s) => s.id === servicePage.serviceId) : undefined;
  const related = await getRelatedPosts(post);

  return (
    <SubPageLayout footer={{ heading: c.footer.heading, headingFaded: c.footer.headingFaded, cta: { label: c.footer.cta, href: contactLinks.booking } }}>
      <JsonLd
        data={getBlogPostingStructuredData({
          title: post.title,
          description: post.description,
          path: post.path,
          image: `${post.path}/opengraph-image`,
          publishedAt: post.publishedAt,
          updatedAt: post.updatedAt,
          authorSlug: post.author,
          authorName: author?.name ?? "Ivy Devs",
          tags: post.tags,
        })}
      />

      <article aria-labelledby="post-heading" className="mx-auto w-full max-w-[90rem] px-[2.5rem] pb-[6rem] pt-[7.5rem] max-sm:px-[1.25rem] max-sm:pt-[6.5rem]">
        <PageIntro
          id="post-heading"
          eyebrow={PILLARS[post.pillar]}
          heading={post.title}
          before={
            <Breadcrumbs
              crumbs={[
                { name: "Home", path: "/" },
                { name: "Blog", path: "/blog" },
                { name: post.title, path: post.path },
              ]}
            />
          }
          lede={<p className="m-0">{post.description}</p>}
          after={
            <p className="m-0 flex flex-wrap gap-x-[0.6em] gap-y-[0.25rem] text-[0.875rem] text-ink-muted">
              {author && (
                <span>
                  {c.byLabel}{" "}
                  <Link href={`/about#${author.slug}`} rel="author" className="text-paper underline-offset-4 hover:underline">
                    {author.name}
                  </Link>
                </span>
              )}
              <span aria-hidden="true">·</span>
              <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
              {post.updatedAt && post.updatedAt !== post.publishedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {c.updatedLabel} <time dateTime={post.updatedAt}>{formatDate(post.updatedAt)}</time>
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{post.readingMinutes} min read</span>
            </p>
          }
        />

        <div className="mt-[3.5rem] grid grid-cols-12 gap-[2.5rem] max-lg:grid-cols-1">
          {post.toc.length > 1 && (
            <nav aria-labelledby="post-toc" className="col-span-3 self-start lg:sticky lg:top-[7rem] max-lg:col-span-1">
              <h2 id="post-toc" className="m-0 text-[0.75rem] font-medium uppercase tracking-[0.16em] text-ink-muted">{c.tocLabel}</h2>
              <ol className="m-0 mt-[1rem] flex list-none flex-col gap-[0.625rem] border-l border-line p-0 pl-[1rem] text-[0.9375rem]">
                {post.toc.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="text-ink-muted hover:text-paper focus-visible:text-paper">{h.text}</a>
                  </li>
                ))}
              </ol>
            </nav>
          )}

          <div className={`max-w-[44rem] text-[1.0625rem] ${post.toc.length > 1 ? "col-span-8 col-start-5" : "col-span-8 col-start-3"} max-lg:col-span-1 max-lg:col-start-1`}>
            <aside aria-labelledby="post-takeaways" className="rounded-panel border border-line bg-surface p-[1.75rem] max-sm:p-[1.5rem]">
              <h2 id="post-takeaways" className="m-0 text-[0.75rem] font-medium uppercase tracking-[0.16em] text-accent">{c.takeawaysLabel}</h2>
              <ul className="m-0 mt-[1rem] flex list-none flex-col gap-[0.75rem] p-0">
                {post.takeaways.map((t) => (
                  <li key={t} className="flex gap-[0.75rem] leading-relaxed text-paper/90">
                    <span aria-hidden="true" className="mt-[0.6em] size-[0.375rem] shrink-0 rounded-full bg-accent" />
                    {t}
                  </li>
                ))}
              </ul>
            </aside>

            <div className="mt-[1rem]">
              <Content />
            </div>

            {servicePage && service && (
              <aside aria-labelledby="post-service" className="mt-[3.5rem] flex items-center justify-between gap-[1.5rem] rounded-panel bg-paper p-[2rem] text-ink max-sm:flex-col max-sm:items-start max-sm:p-[1.5rem]">
                <div className="flex flex-col gap-[0.5rem]">
                  <p className="m-0 text-[0.75rem] font-medium uppercase tracking-[0.16em] text-black/65">{c.serviceCta.eyebrow}</p>
                  <h2 id="post-service" className="m-0 text-[1.5rem] font-normal tracking-[-0.02em]">{service.title}</h2>
                  <p className="m-0 max-w-[40ch] text-[0.9375rem] leading-relaxed text-black/65">{service.lead}</p>
                </div>
                <PillLink href={`/services/${servicePage.slug}`} variant="ink" className="shrink-0 px-[1.5rem] py-[0.95rem] text-[0.9375rem]">
                  {c.serviceCta.label}
                </PillLink>
              </aside>
            )}

            {post.faqs.length > 0 && <FaqList id="post-faq" heading={c.faqHeading} faqs={post.faqs} className="mt-[3.5rem]" />}

            {author && (
              <section aria-labelledby="post-author" className="mt-[3.5rem] border-t border-line pt-[2rem]">
                <h2 id="post-author" className="m-0 text-[0.75rem] font-medium uppercase tracking-[0.16em] text-ink-muted">{c.aboutAuthorLabel}</h2>
                <p className="m-0 mt-[0.75rem] text-[1.125rem]">
                  <Link href={`/about#${author.slug}`} className="underline-offset-4 hover:underline">{author.name}</Link>
                  <span className="text-ink-muted"> · {author.role}, {author.focus}</span>
                </p>
                <p className="m-0 mt-[0.5rem] leading-relaxed text-ink-muted">{author.bio}</p>
              </section>
            )}
          </div>
        </div>

        {related.length > 0 && <PostList id="post-related" heading={c.relatedHeading} posts={related} className="mt-[5rem]" />}
      </article>
    </SubPageLayout>
  );
};
