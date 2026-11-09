/**
 * Case study view (`/work/[slug]`) — one client build, told problem → build →
 * result, with the client's own words where a confirmed testimonial exists
 * (ADR-0048). Client builds only; concepts have no case study. Server
 * Component, no WebGL.
 */
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { JsonLd } from "@/components/common/json-ld";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { PageIntro } from "@/components/content/page-intro";
import { ProjectCard } from "@/components/content/project-card";
import { IconArrow } from "@/components/ui/icon-arrow";
import { PillLink } from "@/components/ui/pill-link";
import { caseStudies, caseStudiesIntro as t, caseStudyBySlug } from "@/data/content/case-studies";
import { projectBySlug, type Project } from "@/data/content/projects";
import { servicePageBySlug } from "@/data/content/service-pages";
import { services } from "@/data/content/services";
import { contactLinks } from "@/data/content/site-links";
import { testimonials } from "@/data/content/testimonials";
import { SubPageLayout } from "@/layouts/sub-page-layout";
import { generateMetadata } from "@/utils/seo/generate-page-metadata";
import { getCaseStudyStructuredData } from "@/utils/seo/structured-data";

export const caseStudyParams = () => caseStudies.map((c) => ({ slug: c.slug }));

export function caseStudyMetadata(slug: string): Metadata {
  const study = caseStudyBySlug(slug);
  const project = projectBySlug(slug);
  if (!study || !project) return {};
  return generateMetadata({ title: study.seoTitle, description: study.metaDescription, url: `/work/${slug}` });
}

export interface CaseStudyViewProps {
  slug: string;
}

export const CaseStudyView = ({ slug }: CaseStudyViewProps) => {
  const study = caseStudyBySlug(slug);
  const project = projectBySlug(slug);
  if (!study || !project) return null;

  const path = `/work/${slug}`;
  const testimonial = study.testimonialProject ? testimonials.find((q) => q.project === study.testimonialProject) : undefined;
  const serviceLinks = study.services
    .map(servicePageBySlug)
    .flatMap((p) => {
      const s = p && services.find((x) => x.id === p.serviceId);
      return p && s ? [{ href: `/services/${p.slug}`, label: s.title }] : [];
    });
  const more = caseStudies
    .filter((c) => c.slug !== slug)
    .map((c) => projectBySlug(c.slug))
    .filter((p): p is Project => Boolean(p));

  const sections = [
    { id: "study-challenge", heading: t.challengeHeading, paras: study.challenge },
    { id: "study-outcome", heading: t.outcomeHeading, paras: study.outcome },
  ];

  return (
    <SubPageLayout footer={{ heading: "Want results like these?", headingFaded: "Book a 30-minute call.", cta: { label: "Book a call", href: contactLinks.booking } }}>
      <JsonLd
        data={getCaseStudyStructuredData({
          name: project.name,
          description: study.metaDescription,
          path,
          image: project.image,
          liveUrl: project.offline ? undefined : project.url,
          review: testimonial && { quote: testimonial.quote, author: testimonial.name, role: testimonial.role, company: testimonial.company },
        })}
      />

      <article aria-labelledby="study-heading" className="mx-auto w-full max-w-[90rem] px-[2.5rem] pb-[6rem] pt-[7.5rem] max-sm:px-[1.25rem] max-sm:pt-[6.5rem]">
        <PageIntro
          id="study-heading"
          eyebrow={t.eyebrow}
          heading={project.name}
          headingFaded={project.tag}
          before={
            <Breadcrumbs
              crumbs={[
                { name: "Home", path: "/" },
                { name: "Work", path: "/work" },
                { name: project.name, path },
              ]}
            />
          }
          lede={<p className="m-0">{study.client}.</p>}
        />

        <figure className="mx-0 mb-0 mt-[3rem]">
          <span className="relative block aspect-[16/10] overflow-hidden rounded-panel bg-surface-raised">
            <Image src={project.image} alt={`${project.name} website — ${project.tag}`} fill priority sizes="(max-width: 1440px) 100vw, 85rem" className="object-cover object-top" />
          </span>
        </figure>

        <dl className="m-0 mt-[2rem] grid grid-cols-4 gap-[1.5rem] border-b border-line pb-[2rem] max-md:grid-cols-2 max-sm:grid-cols-1">
          <div className="flex flex-col gap-[0.35rem]">
            <dt className="text-[0.75rem] uppercase tracking-[0.16em] text-ink-muted">{t.timelineLabel}</dt>
            <dd className="m-0 text-[1.0625rem]">{project.days} days</dd>
          </div>
          <div className="flex flex-col gap-[0.35rem]">
            <dt className="text-[0.75rem] uppercase tracking-[0.16em] text-ink-muted">{t.stackLabel}</dt>
            <dd className="m-0 text-[1.0625rem]">{project.stack}</dd>
          </div>
          <div className="col-span-2 flex flex-col gap-[0.35rem] max-sm:col-span-1">
            <dt className="text-[0.75rem] uppercase tracking-[0.16em] text-ink-muted">{t.servicesLabel}</dt>
            <dd className="m-0 flex flex-wrap gap-x-[1rem] gap-y-[0.25rem] text-[1.0625rem]">
              {serviceLinks.map((l) => (
                <Link key={l.href} href={l.href} className="underline decoration-accent underline-offset-4">{l.label}</Link>
              ))}
            </dd>
          </div>
        </dl>

        <div className="mt-[3.5rem] grid max-w-[56rem] gap-[3.5rem]">
          <section aria-labelledby={sections[0].id}>
            <h2 id={sections[0].id} className="m-0 text-[clamp(1.75rem,3vw,2.5rem)] font-normal leading-[1.05] tracking-[-0.02em]">{sections[0].heading}</h2>
            {sections[0].paras.map((p) => (
              <p key={p} className="mb-0 mt-[1.25rem] text-[1.0625rem] leading-[1.75] text-paper/85">{p}</p>
            ))}
          </section>

          <section aria-labelledby="study-built">
            <h2 id="study-built" className="m-0 text-[clamp(1.75rem,3vw,2.5rem)] font-normal leading-[1.05] tracking-[-0.02em]">{t.builtHeading}</h2>
            <ul className="m-0 mt-[1.25rem] flex list-none flex-col gap-[0.75rem] p-0">
              {study.built.map((item) => (
                <li key={item} className="flex gap-[0.75rem] text-[1.0625rem] leading-relaxed text-paper/85">
                  <span aria-hidden="true" className="mt-[0.6em] size-[0.375rem] shrink-0 rounded-full bg-accent" />
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby={sections[1].id}>
            <h2 id={sections[1].id} className="m-0 text-[clamp(1.75rem,3vw,2.5rem)] font-normal leading-[1.05] tracking-[-0.02em]">{sections[1].heading}</h2>
            {sections[1].paras.map((p) => (
              <p key={p} className="mb-0 mt-[1.25rem] text-[1.0625rem] leading-[1.75] text-paper/85">{p}</p>
            ))}
            {testimonial && (
              <figure className="mx-0 mb-0 mt-[2rem] rounded-panel border border-line bg-surface p-[2rem] max-sm:p-[1.5rem]">
                <blockquote className="m-0 text-[1.375rem] leading-[1.4] tracking-[-0.01em]">“{testimonial.quote}”</blockquote>
                <figcaption className="mt-[1.25rem] text-[0.9375rem] text-ink-muted">
                  {testimonial.name}, {testimonial.role}, {testimonial.company}
                </figcaption>
              </figure>
            )}
          </section>

          {!project.offline && (
            <p className="m-0">
              <PillLink href={project.url} external variant="paper" className="px-[1.5rem] py-[0.95rem] text-[0.9375rem] font-medium">
                <span className="inline-flex items-center gap-[0.5rem]">
                  {t.liveLabel}
                  <IconArrow className="size-[1em]" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </span>
              </PillLink>
            </p>
          )}
        </div>

        <section aria-labelledby="study-more" className="mt-[5rem]">
          <h2 id="study-more" className="m-0 text-[clamp(1.75rem,3vw,2.5rem)] font-normal leading-[1.05] tracking-[-0.02em]">{t.moreHeading}</h2>
          <ul className="m-0 mt-[1.5rem] grid grid-cols-3 gap-[1.5rem] p-0 max-md:grid-cols-1">
            {more.map((p) => (
              <ProjectCard key={p.slug} project={p} />
            ))}
          </ul>
        </section>
      </article>
    </SubPageLayout>
  );
};
