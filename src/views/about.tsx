/**
 * About view (`/about`) — the story, the founders (each an `id` anchor that
 * blog bylines and the `Person` JSON-LD point at), how we work, and the client
 * builds (ADR-0048). Server Component, no WebGL.
 */
import type { Metadata } from "next";
import Image from "next/image";

import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { PageIntro } from "@/components/content/page-intro";
import { ProjectCard } from "@/components/content/project-card";
import { aboutContent as c } from "@/data/content/about";
import { clientProjects } from "@/data/content/projects";
import { contactLinks, founders } from "@/data/content/site-links";
import { SubPageLayout } from "@/layouts/sub-page-layout";
import { generateMetadata } from "@/utils/seo/generate-page-metadata";

export const aboutMetadata: Metadata = generateMetadata({ title: c.metaTitle, description: c.metaDescription, url: "/about" });

const h2 = "m-0 text-[clamp(1.75rem,3vw,2.5rem)] font-normal leading-[1.05] tracking-[-0.02em]";

export const AboutView = () => (
  <SubPageLayout footer={{ heading: "Talk to the founders.", headingFaded: "Book a 30-minute call.", cta: { label: "Book a call", href: contactLinks.booking } }}>
    <article aria-labelledby="about-heading" className="mx-auto w-full max-w-[90rem] px-[2.5rem] pb-[6rem] pt-[7.5rem] max-sm:px-[1.25rem] max-sm:pt-[6.5rem]">
      <PageIntro
        id="about-heading"
        eyebrow={c.eyebrow}
        heading={c.heading}
        headingFaded={c.headingFaded}
        before={<Breadcrumbs crumbs={[{ name: "Home", path: "/" }, { name: "About", path: "/about" }]} />}
        lede={<p className="m-0">{c.lede}</p>}
      />

      <section aria-labelledby="about-story" className="mt-[4.5rem] grid grid-cols-12 gap-[2.5rem] max-md:grid-cols-1">
        <h2 id="about-story" className={`${h2} col-span-4 max-md:col-span-1`}>{c.storyHeading}</h2>
        <div className="col-span-7 col-start-6 flex flex-col gap-[1.25rem] text-[1.0625rem] leading-[1.75] text-paper/85 max-md:col-span-1 max-md:col-start-1">
          {c.story.map((p) => (
            <p key={p} className="m-0">{p}</p>
          ))}
        </div>
      </section>

      <section aria-labelledby="about-team" className="mt-[5rem]">
        <h2 id="about-team" className={h2}>{c.foundersHeading}</h2>
        <ul className="m-0 mt-[1.5rem] grid list-none grid-cols-2 gap-[1.5rem] p-0 max-md:grid-cols-1">
          {founders.map((f) => (
            <li key={f.slug} id={f.slug} className="flex scroll-mt-[7rem] gap-[1.5rem] rounded-panel border border-line bg-surface p-[1.75rem] max-sm:flex-col max-sm:p-[1.5rem]">
              <span className="relative block aspect-[4/5] w-[9rem] shrink-0 overflow-hidden rounded-[1rem] bg-surface-raised max-sm:w-[7rem]">
                <Image src={f.poster} alt={`${f.name}, ${f.role} of Ivy Devs`} fill sizes="9rem" className="object-cover" />
              </span>
              <div className="flex flex-col gap-[0.5rem]">
                <h3 className="m-0 text-[1.5rem] font-normal">{f.name}</h3>
                <p className="m-0 text-[0.875rem] text-ink-muted">{f.role} · {f.focus}</p>
                <p className="m-0 mt-[0.5rem] leading-relaxed text-ink-muted">{f.bio}</p>
                <a href={`mailto:${f.email}`} className="mt-auto pt-[0.5rem] text-[0.9375rem] underline decoration-accent underline-offset-4">{f.email}</a>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="about-principles" className="mt-[5rem]">
        <h2 id="about-principles" className={h2}>{c.principlesHeading}</h2>
        <ul className="m-0 mt-[1.5rem] grid list-none grid-cols-3 gap-[1rem] p-0 max-lg:grid-cols-2 max-sm:grid-cols-1">
          {c.principles.map((p) => (
            <li key={p.title} className="flex flex-col gap-[0.75rem] rounded-panel bg-surface p-[1.5rem]">
              <h3 className="m-0 text-[1.1875rem] font-medium">{p.title}</h3>
              <p className="m-0 text-[0.9375rem] leading-relaxed text-ink-muted">{p.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="about-work" className="mt-[5rem]">
        <h2 id="about-work" className={h2}>{c.workHeading}</h2>
        <ul className="m-0 mt-[1.5rem] grid grid-cols-4 gap-[1.5rem] p-0 max-lg:grid-cols-2 max-sm:grid-cols-1">
          {clientProjects.map((p) => (
            <ProjectCard key={p.slug} project={p} sizes="(max-width: 768px) 100vw, 25vw" />
          ))}
        </ul>
      </section>
    </article>
  </SubPageLayout>
);
