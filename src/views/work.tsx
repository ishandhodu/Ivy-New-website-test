/**
 * Work view (`/work`). Hero over the GetLayers "Demilune" gradient
 * (composition `gring-x-hero`), every build on an endless, draggable wall
 * (GetLayers Image Motion "Endless Board" in composition `stride-works`), the
 * testimonials on "Slider Spectra", then the footer slab. Server Component; motion lives in the client leaves.
 */
import type { Metadata } from "next";

import { projects } from "@/data/content/projects";
import { testimonials, testimonialsIntro } from "@/data/content/testimonials";
import { SubPageLayout } from "@/layouts/sub-page-layout";
import { siteConfig } from "@/lib/site";
import { generateMetadata } from "@/utils/seo/generate-page-metadata";
import { ProjectWall } from "@/views/work/project-wall";
import { TestimonialCoverflow } from "@/views/work/testimonial-coverflow";
import { WorkHero } from "@/views/work/work-hero";

const description =
  "Every build Ivy Devs has shipped — websites, AI products, booking apps and marketplaces, designed, built and launched in days.";

export const workMetadata: Metadata = generateMetadata({ title: "Work", description, url: "/work" });


const workJsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Ivy Devs builds",
  itemListElement: projects.map((p, i) => ({
    "@type": "ListItem",
    position: i + 1,
    item: {
      "@type": "CreativeWork",
      name: p.name,
      description: p.summary ?? p.tag,
      url: p.url,
      creator: { "@id": `${siteConfig.url}/#organization` },
    },
  })),
};

export const WorkView = () => (
  <SubPageLayout footer={{ heading: "Yours could be", headingFaded: "the next build.", cta: { label: "Book a call", href: "/contact" } }}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(workJsonLd) }} />
    <WorkHero
      heading="Everything"
      headingFaded="we've built."
      body="Websites, AI products, booking apps and marketplaces — each one designed, built and shipped by the two of us."
      cta={{ label: "Start a project", href: "/contact" }}
    />
    <ProjectWall
      projects={projects}
      eyebrow="Selected work"
      heading="Drag the wall."
      headingFaded="Open anything."
      lede="Websites, AI products, booking apps and marketplaces. Open any of them, then visit the live site."
      hint="Drag · Hover · Click"
    />
    <TestimonialCoverflow
      testimonials={testimonials}
      eyebrow={testimonialsIntro.eyebrow}
      heading={testimonialsIntro.heading}
      headingFaded={testimonialsIntro.headingFaded}
    />
  </SubPageLayout>
);
