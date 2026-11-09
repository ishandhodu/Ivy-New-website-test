/**
 * `/work/[slug]` case studies — client builds only (the four `kind: "client"`
 * projects). Concepts never get a case study: they're spec sites, and a case
 * study reads as client work (ADR-0048).
 *
 * Facts come from `projects.ts`, the Master Playbook and the confirmed-real
 * testimonials. No invented metrics: the only result figures are the ones a
 * client said in their own testimonial.
 */

export interface CaseStudy {
  /** Slug in `projects.ts`. */
  slug: string;
  seoTitle: string;
  metaDescription: string;
  /** Who the client is and where. */
  client: string;
  /** Slugs in `service-pages.ts`. */
  services: string[];
  challenge: string[];
  built: string[];
  outcome: string[];
  /** Index into `testimonials.ts`, by project slug — only when confirmed real. */
  testimonialProject?: string;
}

export const caseStudiesIntro = {
  eyebrow: "Case study",
  challengeHeading: "The problem",
  builtHeading: "What we built",
  outcomeHeading: "The result",
  servicesLabel: "Services",
  timelineLabel: "Kickoff to launch",
  stackLabel: "Stack",
  liveLabel: "Visit the live site",
  moreHeading: "More client work",
} as const;

export const caseStudies: CaseStudy[] = [
  {
    slug: "footyup",
    seoTitle: "Footy Up Case Study: Youth Soccer Registration Website",
    metaDescription:
      "How Ivy Devs built Footy Up, a youth soccer camp website with online registration, in 21 days, and doubled sign-ups the week it launched.",
    client: "A youth soccer camp and training program in Boston, MA",
    services: ["web-app-development", "3d-websites"],
    challenge: [
      "Footy Up runs camps and training for young players around Boston. Signing a child up took phone calls, and every registration had to be handled by hand.",
      "The founder needed a site that answered those questions up front and let a parent register a child without a single call.",
    ],
    built: [
      "Camp and training pages that put dates, ages, locations and what's included in front of parents",
      "Online registration with the details the program needs, stored in a Supabase database",
      "A mobile-first build, since most parents sign up from their phones",
      "Deployed on Next.js and handed over with the full codebase",
    ],
    outcome: [
      "The site went live 21 days after kickoff. In the founder's words, registrations doubled the week it launched, without ten phone calls per sign-up.",
    ],
    testimonialProject: "footyup",
  },
  {
    slug: "eastwick",
    seoTitle: "Eastwick Case Study: Instant Quote Website for a Cleaning Company",
    metaDescription:
      "Ivy Devs built Eastwick, a window cleaning and pressure washing site in Raleigh, NC, with an instant estimate flow that answers in under a minute.",
    client: "A window cleaning and pressure washing company in Raleigh, NC",
    services: ["lead-capture-quotes", "3d-websites"],
    challenge: [
      "Eastwick's customers wanted a price before they'd book, and every estimate meant a callback. In home services, a callback in three days usually means the customer has already hired someone else.",
    ],
    built: [
      "A quote flow that turns the job details into an estimate in under a minute",
      "Clear service pages for window cleaning and pressure washing",
      "Every estimate request captured with the job details attached",
      "A fast, mobile-first Next.js build, live 14 days after kickoff",
    ],
    outcome: [
      "Customers get a number while they're still on the page, instead of waiting days for a callback, and the owner gets a qualified lead with the job spec already filled in.",
    ],
  },
  {
    slug: "applywise",
    seoTitle: "ApplyWise Case Study: Building an AI College Advising Platform",
    metaDescription:
      "How Ivy Devs built ApplyWise, an AI college advising platform built on real data from successful applicants, from first commit to launch in 24 days.",
    client: "An AI-powered college advising startup",
    services: ["saas-ai-products", "ai-chatbots-agents"],
    challenge: [
      "Private college consultants can cost $10,000, which puts expert guidance out of reach for most students. ApplyWise set out to give every student that guidance using real data from successful applicants.",
    ],
    built: [
      "An AI advising experience grounded in real applicant data, not generic advice",
      "A Supabase back-end, a Next.js front-end and the AI layer between them",
      "The full product, from first commit to launch in 24 days",
    ],
    outcome: [
      "ApplyWise launched as a working AI product, our proof that we build AI at the core of a product, not as a bolt-on chat box.",
    ],
  },
  {
    slug: "outfittr",
    seoTitle: "Outfittr Case Study: Building a Secondhand Fashion Marketplace",
    metaDescription:
      "How Ivy Devs built Outfittr, a secondhand fashion marketplace with listings, search, payments and buyer–seller messaging, in 18 days.",
    client: "A secondhand fashion marketplace startup",
    services: ["web-app-development", "saas-ai-products"],
    challenge: [
      "Outfittr's idea was simple (rewear, resell, repeat), but a marketplace is two products at once: one for sellers listing clothes and one for buyers finding and paying for them, with trust between strangers in the middle.",
    ],
    built: [
      "Seller listings with photos, and search for buyers",
      "Payments between buyers and sellers",
      "In-app messaging so buyers and sellers can talk before a sale",
      "A Next.js and TypeScript build, live in 18 days",
    ],
    outcome: [
      "Outfittr launched as a complete marketplace, with listing, search, payment and messaging all working end to end, ready for real buyers and sellers.",
    ],
  },
];

export const caseStudyBySlug = (slug: string) => caseStudies.find((c) => c.slug === slug);
