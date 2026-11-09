/**
 * Boston view (`/boston`) — the single local landing page (ADR-0048): why a
 * local studio, the services (each linking to its detail page), the client
 * work, and local FAQs. Server Component, no WebGL.
 */
import type { Metadata } from "next";
import Link from "next/link";

import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { FaqList } from "@/components/content/faq-list";
import { PageIntro } from "@/components/content/page-intro";
import { ProjectCard } from "@/components/content/project-card";
import { bostonContent as c } from "@/data/content/boston";
import { clientProjects } from "@/data/content/projects";
import { servicePages } from "@/data/content/service-pages";
import { services } from "@/data/content/services";
import { contactLinks } from "@/data/content/site-links";
import { SubPageLayout } from "@/layouts/sub-page-layout";
import { generateMetadata } from "@/utils/seo/generate-page-metadata";

export const bostonMetadata: Metadata = generateMetadata({ title: c.metaTitle, description: c.metaDescription, url: "/boston" });

const h2 = "m-0 text-[clamp(1.75rem,3vw,2.5rem)] font-normal leading-[1.05] tracking-[-0.02em]";

export const BostonView = () => (
  <SubPageLayout footer={{ heading: "Based in Boston?", headingFaded: "Let's meet.", cta: { label: "Book a call", href: contactLinks.booking } }}>
    <article aria-labelledby="boston-heading" className="mx-auto w-full max-w-[90rem] px-[2.5rem] pb-[6rem] pt-[7.5rem] max-sm:px-[1.25rem] max-sm:pt-[6.5rem]">
      <PageIntro
        id="boston-heading"
        eyebrow={c.eyebrow}
        heading={c.heading}
        headingFaded={c.headingFaded}
        before={<Breadcrumbs crumbs={[{ name: "Home", path: "/" }, { name: "Boston", path: "/boston" }]} />}
        lede={<p className="m-0">{c.lede}</p>}
      />

      <section aria-labelledby="boston-why" className="mt-[4.5rem]">
        <h2 id="boston-why" className={h2}>{c.whyHeading}</h2>
        <ul className="m-0 mt-[1.5rem] grid list-none grid-cols-3 gap-[1rem] p-0 max-md:grid-cols-1">
          {c.why.map((w) => (
            <li key={w.title} className="flex flex-col gap-[0.75rem] rounded-panel bg-surface p-[1.5rem]">
              <h3 className="m-0 text-[1.1875rem] font-medium">{w.title}</h3>
              <p className="m-0 text-[0.9375rem] leading-relaxed text-ink-muted">{w.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="boston-services" className="mt-[5rem]">
        <h2 id="boston-services" className={h2}>{c.servicesHeading}</h2>
        <ul className="m-0 mt-[1.5rem] grid list-none grid-cols-3 gap-[1rem] p-0 max-lg:grid-cols-2 max-sm:grid-cols-1">
          {servicePages.map((p) => {
            const s = services.find((x) => x.id === p.serviceId);
            if (!s) return null;
            return (
              <li key={p.slug}>
                <Link
                  href={`/services/${p.slug}`}
                  className="flex h-full flex-col gap-[0.5rem] rounded-panel border border-line p-[1.5rem] hover:border-paper/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <span className="text-[1.1875rem] font-medium">{s.title}</span>
                  <span className="text-[0.9375rem] leading-relaxed text-ink-muted">{s.lead}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="boston-work" className="mt-[5rem]">
        <h2 id="boston-work" className={h2}>{c.workHeading}</h2>
        <ul className="m-0 mt-[1.5rem] grid grid-cols-4 gap-[1.5rem] p-0 max-lg:grid-cols-2 max-sm:grid-cols-1">
          {clientProjects.map((p) => (
            <ProjectCard key={p.slug} project={p} sizes="(max-width: 768px) 100vw, 25vw" />
          ))}
        </ul>
      </section>

      <FaqList id="boston-faq" heading={c.faqHeading} faqs={c.faqs} className="mt-[5rem] max-w-[56rem]" />
    </article>
  </SubPageLayout>
);
