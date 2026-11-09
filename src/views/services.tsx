/**
 * Services view (`/services`). Hero over the GetLayers "Spiral Network" scene
 * (composition `negantropy-void`), the six disciplines as a pinned showcase
 * (one live visual per service, mounted one at a time), the process on "Cards
 * Almanac", the automations index, links to each service's detail page
 * (ADR-0048), then the footer slab. Server Component;
 * motion lives in the client leaves.
 */
import type { Metadata } from "next";

import {
  automationGroups,
  automationsIntro,
  processIntro,
  processSteps,
  services,
  servicesIntro,
} from "@/data/content/services";
import { servicePageByServiceId, servicePages, servicePagesIntro } from "@/data/content/service-pages";
import { SubPageLayout } from "@/layouts/sub-page-layout";
import { generateMetadata } from "@/utils/seo/generate-page-metadata";
import { siteConfig } from "@/lib/site";
import { AutomationCatalog } from "@/views/services/automation-catalog";
import { ProcessStack } from "@/views/services/process-stack";
import { ServiceIndex } from "@/views/services/service-index";
import { ServiceShowcase } from "@/views/services/service-showcase";
import { ServicesHero } from "@/views/services/services-hero";

export const servicesMetadata: Metadata = generateMetadata({
  title: "Services",
  description: servicesIntro.lede,
  url: "/services",
});

/** `Service` entries for search engines (JSON-LD, not microdata). */
const servicesJsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: services.map((s, i) => ({
    "@type": "ListItem",
    position: i + 1,
    item: {
      "@type": "Service",
      name: s.title,
      description: s.lead,
      url: `${siteConfig.url}/services/${servicePageByServiceId(s.id)?.slug ?? ""}`,
      provider: { "@id": `${siteConfig.url}/#organization` },
      areaServed: siteConfig.areaServed,
    },
  })),
};

export const ServicesView = () => (
  <SubPageLayout footer={{ heading: "Have something to automate?", headingFaded: "Tell us the idea.", cta: { label: "Book a call", href: "/contact" } }}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(servicesJsonLd) }} />
    <ServicesHero
      eyebrow={servicesIntro.eyebrow}
      heading={servicesIntro.heading}
      headingFaded={servicesIntro.headingFaded}
      lede={servicesIntro.lede}
      cta={{ label: "Start a project", href: "/contact" }}
      count={services.length}
    />
    <ServiceShowcase services={services} />
    <ProcessStack
      steps={processSteps}
      eyebrow={processIntro.eyebrow}
      heading={processIntro.heading}
      headingFaded={processIntro.headingFaded}
    />
    <AutomationCatalog eyebrow={automationsIntro.eyebrow} heading={automationsIntro.heading} groups={automationGroups} />
    <ServiceIndex eyebrow={servicePagesIntro.indexEyebrow} heading={servicePagesIntro.indexHeading} pages={servicePages} services={services} />
  </SubPageLayout>
);
