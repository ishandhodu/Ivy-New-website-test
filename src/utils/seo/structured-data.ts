/**
 * @fileoverview JSON-LD structured data helpers.
 *
 * Structured data lets search engines (and LLM answer engines) understand the
 * site as entities — the studio, its founders, services, case studies and
 * posts — rather than just text. Render the output with `<JsonLd>` (or inside
 * a `<script type="application/ld+json">` tag). JSON-LD only, never microdata
 * (`html-semantics.md`).
 */

import { contactLinks, founders } from "@/data/content/site-links";
import { siteConfig } from "@/lib/site";

const ORG_ID = `${siteConfig.url}/#organization`;
const WEBSITE_ID = `${siteConfig.url}/#website`;

/** Absolute URL for a root-relative path. */
export const absoluteUrl = (path: string) => (path.startsWith("http") ? path : `${siteConfig.url}${path}`);

/** Stable `@id` for a founder — posts and the about page point at it. */
export const personId = (slug: string) => `${siteConfig.url}/about#${slug}`;

/**
 * Organization + WebSite + founders for the site root. Emit once, in the root
 * layout. Nodes are linked by `@id` so crawlers treat them as one entity.
 * `ProfessionalService` (an Organization *and* LocalBusiness subtype) carries
 * the Boston locality and service area for local search.
 */
export function getSiteStructuredData() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfessionalService",
        "@id": ORG_ID,
        name: siteConfig.name,
        legalName: siteConfig.legalName,
        url: siteConfig.url,
        logo: `${siteConfig.url}/icon`,
        image: `${siteConfig.url}/opengraph-image.jpg`,
        description: siteConfig.description,
        email: founders[0].email,
        sameAs: [contactLinks.linkedin, ...siteConfig.sameAs],
        address: {
          "@type": "PostalAddress",
          addressLocality: siteConfig.address.locality,
          addressRegion: siteConfig.address.region,
          addressCountry: siteConfig.address.country,
        },
        areaServed: siteConfig.areaServed,
        founder: founders.map((f) => ({ "@id": personId(f.slug) })),
      },
      ...founders.map((f) => ({
        "@type": "Person",
        "@id": personId(f.slug),
        name: f.name,
        jobTitle: f.role,
        description: f.focus,
        email: f.email,
        url: `${siteConfig.url}/about#${f.slug}`,
        worksFor: { "@id": ORG_ID },
        affiliation: { "@type": "CollegeOrUniversity", name: "Babson College" },
      })),
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        name: siteConfig.name,
        description: siteConfig.description,
        url: siteConfig.url,
        publisher: { "@id": ORG_ID },
      },
    ],
  };
}

export interface Crumb {
  name: string;
  /** Root-relative path. */
  path: string;
}

/** `BreadcrumbList` — pair with the visible `<Breadcrumbs>` nav. */
export function getBreadcrumbStructuredData(crumbs: readonly Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };
}

export interface FaqEntry {
  question: string;
  answer: string;
}

/** `FAQPage` — only for FAQs that are visible on the page. */
export function getFaqStructuredData(faqs: readonly FaqEntry[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

/** One `Service` offered by the studio, on its own detail page. */
export function getServiceStructuredData(service: { name: string; description: string; path: string; serviceType: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    serviceType: service.serviceType,
    description: service.description,
    url: absoluteUrl(service.path),
    provider: { "@id": ORG_ID },
    areaServed: siteConfig.areaServed,
  };
}

/** A client case study — the build as a `CreativeWork`, with its review. */
export function getCaseStudyStructuredData(study: {
  name: string;
  description: string;
  path: string;
  image: string;
  liveUrl?: string;
  review?: { quote: string; author: string; role: string; company: string };
}) {
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: study.name,
    description: study.description,
    url: absoluteUrl(study.path),
    image: absoluteUrl(study.image),
    ...(study.liveUrl ? { sameAs: study.liveUrl } : {}),
    creator: { "@id": ORG_ID },
    ...(study.review
      ? {
          review: {
            "@type": "Review",
            reviewBody: study.review.quote,
            author: {
              "@type": "Person",
              name: study.review.author,
              jobTitle: study.review.role,
              worksFor: { "@type": "Organization", name: study.review.company },
            },
          },
        }
      : {}),
  };
}

/** `BlogPosting` for one post. */
export function getBlogPostingStructuredData(post: {
  title: string;
  description: string;
  path: string;
  image: string;
  publishedAt: string;
  updatedAt?: string;
  authorSlug: string;
  authorName: string;
  tags: readonly string[];
}) {
  const url = absoluteUrl(post.path);
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    url,
    mainEntityOfPage: url,
    image: absoluteUrl(post.image),
    datePublished: post.publishedAt,
    dateModified: post.updatedAt ?? post.publishedAt,
    author: { "@type": "Person", "@id": personId(post.authorSlug), name: post.authorName },
    publisher: { "@id": ORG_ID },
    isPartOf: { "@id": WEBSITE_ID },
    keywords: post.tags.join(", "),
    inLanguage: "en-US",
  };
}
