/**
 * Service detail view (`/services/[slug]`) — the search-facing page for one
 * service (ADR-0048). A Server Component with no WebGL: breadcrumbs → one
 * `<h1>` + answer-first intro → facts → who it's for / what you get → the
 * shared process → related work → reading list → FAQ → other services → the
 * footer slab. Copy lives in `service-pages.ts`.
 */
import type { Metadata } from "next";
import Link from "next/link";

import { JsonLd } from "@/components/common/json-ld";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { FaqList } from "@/components/content/faq-list";
import { PageIntro } from "@/components/content/page-intro";
import { PostList } from "@/components/content/post-list";
import { ProjectCard } from "@/components/content/project-card";
import { projectBySlug, type Project } from "@/data/content/projects";
import { servicePageBySlug, servicePages, servicePagesIntro as t } from "@/data/content/service-pages";
import { processSteps, services } from "@/data/content/services";
import { contactLinks } from "@/data/content/site-links";
import { SubPageLayout } from "@/layouts/sub-page-layout";
import { getPostsForService } from "@/lib/content/posts";
import { generateMetadata } from "@/utils/seo/generate-page-metadata";
import { getServiceStructuredData } from "@/utils/seo/structured-data";

export const serviceDetailParams = () => servicePages.map((p) => ({ slug: p.slug }));

export function serviceDetailMetadata(slug: string): Metadata {
  const page = servicePageBySlug(slug);
  if (!page) return {};
  return generateMetadata({ title: page.seoTitle, description: page.metaDescription, url: `/services/${page.slug}` });
}

export interface ServiceDetailViewProps {
  slug: string;
}

export const ServiceDetailView = async ({ slug }: ServiceDetailViewProps) => {
  const page = servicePageBySlug(slug);
  const service = services.find((s) => s.id === page?.serviceId);
  if (!page || !service) return null;

  const path = `/services/${page.slug}`;
  const work = page.relatedProjects.map(projectBySlug).filter((p): p is Project => Boolean(p));
  const posts = await getPostsForService(page.slug);
  const others = servicePages.filter((p) => p.slug !== page.slug);
  const titleOf = (id: string) => services.find((s) => s.id === id)?.title ?? id;

  return (
    <SubPageLayout
      footer={{ heading: "Have a project in mind?", headingFaded: "Book a 30-minute call.", cta: { label: "Book a call", href: contactLinks.booking } }}
    >
      <JsonLd data={getServiceStructuredData({ name: service.title, description: page.metaDescription, path, serviceType: page.serviceType })} />

      <article aria-labelledby="service-heading" className="mx-auto w-full max-w-[90rem] px-[2.5rem] pb-[6rem] pt-[7.5rem] max-sm:px-[1.25rem] max-sm:pt-[6.5rem]">
        <PageIntro
          id="service-heading"
          eyebrow={t.eyebrow}
          heading={page.heading}
          headingFaded={page.headingFaded}
          before={
            <Breadcrumbs
              crumbs={[
                { name: "Home", path: "/" },
                { name: "Services", path: "/services" },
                { name: service.title, path },
              ]}
            />
          }
          lede={<p className="m-0">{service.lead}</p>}
        />

        <div className="mt-[3rem] grid grid-cols-12 gap-[2.5rem] max-md:grid-cols-1">
          <div className="col-span-7 flex flex-col gap-[1.25rem] text-[1.0625rem] leading-[1.75] text-paper/85 max-md:col-span-1">
            {page.intro.map((para) => (
              <p key={para} className="m-0">{para}</p>
            ))}
          </div>
          <dl className="col-span-4 col-start-9 m-0 flex flex-col gap-[1.25rem] self-start rounded-panel border border-line bg-surface p-[1.75rem] max-md:col-span-1 max-md:col-start-1">
            {[
              { label: t.timelineLabel, value: page.timeline },
              { label: t.ownershipLabel, value: t.ownershipValue },
              { label: t.teamLabel, value: t.teamValue },
            ].map((fact) => (
              <div key={fact.label} className="flex flex-col gap-[0.35rem]">
                <dt className="text-[0.75rem] uppercase tracking-[0.16em] text-ink-muted">{fact.label}</dt>
                <dd className="m-0 text-[1.0625rem]">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-[5rem] grid grid-cols-2 gap-[2.5rem] max-md:grid-cols-1">
          {[
            { id: "service-audiences", heading: t.audiencesHeading, items: page.audiences },
            { id: "service-deliverables", heading: t.deliverablesHeading, items: [...service.points, ...page.deliverables] },
          ].map((list) => (
            <section key={list.id} aria-labelledby={list.id} className="rounded-panel border border-line p-[2rem] max-sm:p-[1.5rem]">
              <h2 id={list.id} className="m-0 text-[1.5rem] font-normal tracking-[-0.02em]">{list.heading}</h2>
              <ul className="m-0 mt-[1.25rem] flex list-none flex-col gap-[0.75rem] p-0">
                {list.items.map((item) => (
                  <li key={item} className="flex gap-[0.75rem] leading-relaxed text-paper/85">
                    <span aria-hidden="true" className="mt-[0.6em] size-[0.375rem] shrink-0 rounded-full bg-accent" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <section aria-labelledby="service-process" className="mt-[5rem]">
          <h2 id="service-process" className="m-0 text-[clamp(1.75rem,3vw,2.5rem)] font-normal leading-[1.05] tracking-[-0.02em]">{t.processHeading}</h2>
          <ol className="m-0 mt-[1.5rem] grid list-none grid-cols-4 gap-[1rem] p-0 max-lg:grid-cols-2 max-sm:grid-cols-1">
            {processSteps.map((step) => (
              <li key={step.index} className="flex flex-col gap-[0.75rem] rounded-panel bg-surface p-[1.5rem]">
                <span className="text-[0.8125rem] text-ink-muted">{step.index}</span>
                <h3 className="m-0 text-[1.1875rem] font-medium">{step.title}</h3>
                <p className="m-0 text-[0.9375rem] leading-relaxed text-ink-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {work.length > 0 && (
          <section aria-labelledby="service-work" className="mt-[5rem]">
            <h2 id="service-work" className="m-0 text-[clamp(1.75rem,3vw,2.5rem)] font-normal leading-[1.05] tracking-[-0.02em]">{t.workHeading}</h2>
            <ul className="m-0 mt-[1.5rem] grid grid-cols-3 gap-[1.5rem] p-0 max-md:grid-cols-1">
              {work.map((p) => (
                <ProjectCard key={p.slug} project={p} />
              ))}
            </ul>
          </section>
        )}

        {posts.length > 0 && <PostList id="service-posts" heading={t.postsHeading} posts={posts} className="mt-[5rem]" />}

        <FaqList id="service-faq" heading={t.faqHeading} faqs={page.faqs} className="mt-[5rem] max-w-[56rem]" />

        <nav aria-labelledby="service-others" className="mt-[5rem]">
          <h2 id="service-others" className="m-0 text-[1.5rem] font-normal tracking-[-0.02em]">{t.otherHeading}</h2>
          <ul className="m-0 mt-[1.25rem] flex list-none flex-wrap gap-[0.75rem] p-0">
            {others.map((o) => (
              <li key={o.slug}>
                <Link
                  href={`/services/${o.slug}`}
                  className="inline-flex rounded-btn border border-line px-[1.25rem] py-[0.85rem] text-[0.9375rem] leading-none hover:border-paper/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {titleOf(o.serviceId)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </article>
    </SubPageLayout>
  );
};
