/**
 * The `/services/[slug]` detail pages — one search-facing page per service in
 * `services.ts` (keyed by `serviceId`). The `/services` showcase stays the
 * experience; these pages carry the depth search engines and buyers read:
 * who it's for, what's delivered, timelines and FAQs (ADR-0048).
 *
 * Copy comes from the Ivy Devs Master Playbook. No prices — the owner's rule is
 * "scope first, then price" (2026-11-09) — but real timelines. Related work
 * names client builds first; a concept is only ever shown labelled as one.
 */
import type { FaqEntry } from "@/utils/seo/structured-data";

export interface ServicePage {
  slug: string;
  /** `id` of the matching entry in `services.ts`. */
  serviceId: string;
  /** `<title>` (the template adds " — Ivy Devs"). Leads with the search phrase. */
  seoTitle: string;
  /** Meta description, ~150 characters. */
  metaDescription: string;
  /** The `<h1>`, two-tone like every heading on the site. */
  heading: string;
  headingFaded: string;
  /** schema.org `serviceType`. */
  serviceType: string;
  /** Opening paragraphs, answer-first. */
  intro: string[];
  /** Who this is for — one line each. */
  audiences: string[];
  /** What's delivered, beyond the showcase's four points. */
  deliverables: string[];
  /** Typical kickoff-to-launch time. */
  timeline: string;
  /** Slugs in `projects.ts`. */
  relatedProjects: string[];
  faqs: FaqEntry[];
}

export const servicePagesIntro = {
  /** The link index under the `/services` showcase. */
  indexEyebrow: "Go deeper",
  indexHeading: "Every service, in detail.",
  eyebrow: "Service",
  audiencesHeading: "Who it's for",
  deliverablesHeading: "What you get",
  processHeading: "How it works",
  workHeading: "Related work",
  faqHeading: "Questions, answered",
  otherHeading: "Other services",
  postsHeading: "Further reading",
  timelineLabel: "Typical timeline",
  ownershipLabel: "Ownership",
  ownershipValue: "You own all the code",
  teamLabel: "Team",
  teamValue: "Two founders, no handoffs",
} as const;

export const servicePages: ServicePage[] = [
  {
    slug: "ai-automation",
    serviceId: "automations",
    seoTitle: "AI Automation Agency for Small Businesses",
    metaDescription:
      "Ivy Devs builds AI automations that take the busywork out of a small business: invoices, reports, CRM follow-ups and missed-call text-backs, from Boston.",
    heading: "AI automations",
    headingFaded: "that run the busywork.",
    serviceType: "Business process automation",
    intro: [
      "An automation is a workflow that runs on its own. A missed call gets a text back in seconds, an invoice lands in your books without anyone typing it, and Monday's report is in your inbox before you are. We connect the tools you already use and add AI where judgement is needed: reading a document, qualifying a lead, writing the follow-up.",
      "Each automation is scoped as its own small project, so you can start with the one that hurts most and add more as they pay for themselves. They can stand alone or ship alongside a new website.",
    ],
    audiences: [
      "Local service businesses losing leads to slow replies",
      "Teams re-typing the same data into three different tools",
      "Owners who build the weekly report by hand every Friday",
      "Sales teams whose follow-ups go cold in the CRM",
    ],
    deliverables: [
      "A map of the workflow before we build anything",
      "The automation, connected to your existing tools (CRM, email, phone, spreadsheets, accounting)",
      "AI steps for reading, sorting and writing, with guardrails",
      "Alerts when something needs a human",
      "A run log so you can see every job it did",
      "Written hand-off docs and the full source",
    ],
    timeline: "About 1–2 weeks per automation",
    relatedProjects: ["eastwick", "footyup", "electricians"],
    faqs: [
      {
        question: "What can be automated in a small business?",
        answer:
          "Anything repetitive that follows rules: replying to missed calls and new enquiries, logging invoices, chasing unpaid bills, CRM follow-ups, booking and reminders, weekly reports and meeting notes. If someone on your team does it the same way every week, it is a candidate.",
      },
      {
        question: "Do I need to change the software I use?",
        answer:
          "Usually not. We connect the tools you already have, like your CRM, inbox, phone system, spreadsheets and accounting software. We only suggest a switch when a tool can't be connected at all.",
      },
      {
        question: "How is this different from setting up Zapier myself?",
        answer:
          "Zapier is great for simple one-step hand-offs. We build the multi-step workflows that need judgement, such as reading a document, deciding what kind of lead it is, or writing a personal reply. We also handle errors and keep a log, so nothing fails silently.",
      },
      {
        question: "What happens if an automation breaks?",
        answer:
          "Every automation alerts a person when a step fails and logs what it tried. You get the docs and the code, and we can keep watch on it after launch if you'd like.",
      },
      {
        question: "How much does an automation cost?",
        answer:
          "It depends on how many tools are involved and how much AI judgement the workflow needs. We scope it on a free 30-minute call and send a fixed price, so there are no surprise invoices.",
      },
    ],
  },
  {
    slug: "ai-chatbots-agents",
    serviceId: "agents",
    seoTitle: "AI Chatbot & AI Agent Development",
    metaDescription:
      "Custom AI chatbots and agents trained on your business. They answer customer questions, capture leads and book calls around the clock, on your site or WhatsApp.",
    heading: "AI agents & chatbots",
    headingFaded: "trained on your business.",
    serviceType: "AI chatbot development",
    intro: [
      "A custom AI chatbot answers your customers the way your best employee would, at 3 a.m. too. We train it on your services, prices, policies and past questions, so it gives real answers instead of a generic \"please contact us\". When someone is ready to buy, it collects their details, books the call and passes the conversation to your team.",
      "An AI agent goes a step further and takes actions: checking availability, updating your CRM, drafting a quote. We decide together where it should act on its own and where a human signs off.",
    ],
    audiences: [
      "Businesses answering the same ten questions every day",
      "Clinics, salons and consultants who book by appointment",
      "Teams that lose after-hours leads",
      "Companies that want a WhatsApp or SMS channel that replies instantly",
    ],
    deliverables: [
      "An assistant trained on your own content and FAQs",
      "Lead capture (name, email, phone) straight into your CRM or inbox",
      "Booking against your real calendar",
      "Hand-off to a human with the full conversation attached",
      "Website widget, WhatsApp or SMS, whichever your customers use",
      "A transcript dashboard so you see what people ask",
    ],
    timeline: "About 2–3 weeks",
    relatedProjects: ["applywise", "medspa", "dental"],
    faqs: [
      {
        question: "Will the chatbot make things up?",
        answer:
          "We limit it to your own approved content and tell it to say \"I'll get a person for that\" when it doesn't know. We test it against real questions from your customers before it goes live.",
      },
      {
        question: "What's the difference between an AI chatbot and an AI agent?",
        answer:
          "A chatbot answers questions and collects details. An agent can also act: book the slot, update the CRM, send the quote. Most businesses start with a chatbot and add actions once they trust it.",
      },
      {
        question: "Can it work on WhatsApp or text messages?",
        answer:
          "Yes. The same assistant can answer on your website, WhatsApp and SMS, and every conversation lands in one place.",
      },
      {
        question: "Which AI models do you use?",
        answer:
          "We pick per job, typically Claude or OpenAI models, and keep your data out of model training. You aren't locked to one provider.",
      },
      {
        question: "How long until it's live?",
        answer:
          "Most assistants take about two to three weeks: a week to gather your content and set up the integrations, then testing with real questions before launch.",
      },
    ],
  },
  {
    slug: "3d-websites",
    serviceId: "sites",
    seoTitle: "3D Website Design & Development Agency",
    metaDescription:
      "Immersive 3D websites and fast, conversion-focused landing pages, built in Boston by Ivy Devs. Scroll-driven scenes that stay quick, accessible and SEO-friendly.",
    heading: "3D websites",
    headingFaded: "people screenshot.",
    serviceType: "Website design and development",
    intro: [
      "We build two kinds of website. Clean, fast landing pages that turn visitors into enquiries, and immersive 3D sites with scroll-driven scenes, real-time graphics and motion that make a brand feel ahead of its market. Both are built to load fast, rank and convert, not just to look good in a portfolio.",
      "Every 3D scene we ship has a lightweight fallback for search engines and slower phones, so the experience never costs you Google rankings or mobile visitors.",
    ],
    audiences: [
      "Startups whose website undersells the product",
      "Premium service firms that need to look the part",
      "Local businesses that can't be found online",
      "Brands launching something people should talk about",
    ],
    deliverables: [
      "Custom design, with no templates",
      "Mobile-first responsive build",
      "3D scenes and scroll animation where they earn their place",
      "SEO set-up: metadata, structured data, sitemap, fast Core Web Vitals",
      "Contact forms, booking and analytics wired in",
      "Deployment, domain set-up and the full codebase",
    ],
    timeline: "1–2 weeks for a landing page, 2–3 weeks for an immersive site",
    relatedProjects: ["eastwick", "footyup", "theodores"],
    faqs: [
      {
        question: "Do 3D websites hurt SEO or page speed?",
        answer:
          "They can if they're built carelessly. We load 3D scenes after the page content, serve search engines a static version with the same copy, and hold our builds to a Lighthouse score of 90 or more.",
      },
      {
        question: "Will it work on phones?",
        answer:
          "Yes. Every site is designed mobile-first, and the 3D scenes are tuned and tested on real iPhones and Android phones.",
      },
      {
        question: "Can I edit the site myself after launch?",
        answer:
          "Yes. You get the full codebase, and for content you change often we can add a simple editing workflow. Or we can make updates for you.",
      },
      {
        question: "Do you use templates or Wix/Squarespace?",
        answer:
          "No. Every site is custom-designed and hand-built in modern code (Next.js and React), which is why it can do things a template can't.",
      },
      {
        question: "How long does a website take?",
        answer:
          "A clean landing page usually takes one to two weeks. An immersive 3D site usually takes two to three weeks from approved scope to launch.",
      },
    ],
  },
  {
    slug: "saas-ai-products",
    serviceId: "saas",
    seoTitle: "SaaS & AI Product Development for Founders",
    metaDescription:
      "From idea to a live SaaS or AI product: auth, subscriptions, dashboards and AI features. MVPs for founders, built in weeks by Ivy Devs.",
    heading: "SaaS & AI products",
    headingFaded: "from idea to live.",
    serviceType: "Software product development",
    intro: [
      "We take a product idea to a live product people can pay for. That means user accounts, subscription billing, the core feature, an admin dashboard and a landing page that sells it. When AI is the product, we build that part properly too: grounded in your data, streamed in real time, and with usage you can measure and bill for.",
      "We scope MVPs tightly, with one core job done really well, so you get to real users before you second-guess the idea, then build the next phase from what they actually do.",
    ],
    audiences: [
      "Founders with a validated idea and no technical co-founder",
      "Startups that need an MVP for users or investors",
      "Businesses turning an internal tool into a product",
      "Teams adding AI features to an existing product",
    ],
    deliverables: [
      "Product scoping workshop and a written MVP spec",
      "Auth, user accounts and roles",
      "Stripe subscriptions or usage-based billing",
      "The core feature, plus an admin and analytics dashboard",
      "AI integration (Claude or OpenAI) with evaluation and monitoring",
      "Marketing landing page and the full codebase",
    ],
    timeline: "4–5 weeks for an MVP, 6–10 weeks for an AI-powered platform",
    relatedProjects: ["applywise", "outfittr"],
    faqs: [
      {
        question: "How long does it take to build an MVP?",
        answer:
          "A focused SaaS MVP usually takes four to five weeks. Products with AI at the core usually take six to ten weeks, depending on the data and integrations involved.",
      },
      {
        question: "Do I own the code and the IP?",
        answer:
          "Yes. You get the full codebase and all assets when the project is done, with no licence fees and no lock-in.",
      },
      {
        question: "Can you help decide what goes in the MVP?",
        answer:
          "That's the first step. We run a scoping session to find the one job the product must do well, and park everything else for phase two.",
      },
      {
        question: "Which tech stack do you use?",
        answer:
          "Usually Next.js and React with Supabase or Postgres, Stripe for billing, and Claude or OpenAI for AI features. It's mainstream, well-documented tech any future hire can pick up.",
      },
    ],
  },
  {
    slug: "web-app-development",
    serviceId: "web-apps",
    seoTitle: "Custom Web App Development in Boston",
    metaDescription:
      "Custom web apps that replace spreadsheets and manual work: booking systems, dashboards, portals and marketplaces. Built in Boston by Ivy Devs.",
    heading: "Custom web apps",
    headingFaded: "that replace the spreadsheet.",
    serviceType: "Web application development",
    intro: [
      "If your team does something by hand today, or across three spreadsheets, a custom web app can do it in one place. We build internal tools and customer-facing apps: booking systems, client portals, inventory dashboards, registrations and full marketplaces with payments and messaging.",
      "They're real, production-grade software, with logins and roles, fast search, exports and live updates, built so your team actually wants to use them.",
    ],
    audiences: [
      "Businesses running operations on spreadsheets",
      "Programs that take registrations or bookings",
      "Companies that need a client or partner portal",
      "Founders building a marketplace",
    ],
    deliverables: [
      "User accounts with role-based access",
      "Admin dashboard with search, filters and export",
      "Database design (Supabase or Postgres)",
      "Payments, notifications (email, SMS, WhatsApp) and integrations",
      "Responsive on desktop and phone",
      "Deployment, documentation and the full codebase",
    ],
    timeline: "3–4 weeks for a business app, 4–8 weeks for a full platform",
    relatedProjects: ["footyup", "outfittr", "applywise"],
    faqs: [
      {
        question: "Custom web app or no-code tool, which do I need?",
        answer:
          "No-code is fine for a prototype or a simple internal form. A custom app is worth it when you need your own logic, payments, roles, scale or a polished customer-facing experience, or when no-code fees keep climbing.",
      },
      {
        question: "Can it connect to the tools we already use?",
        answer:
          "Yes. We regularly integrate payments, calendars, CRMs, email and SMS, accounting and any service with an API.",
      },
      {
        question: "Who hosts and maintains it?",
        answer:
          "We deploy it to modern cloud hosting under your account, so you own it. We can maintain it after launch, or hand it over with docs to your own team.",
      },
      {
        question: "How long does a web app take?",
        answer:
          "A focused business app usually takes three to four weeks. Multi-user platforms with payments and real-time features usually take four to eight weeks.",
      },
    ],
  },
  {
    slug: "lead-capture-quotes",
    serviceId: "quotes",
    seoTitle: "Instant Quote Calculators & Lead Capture Systems",
    metaDescription:
      "Instant online quotes, missed-call text-back and lead capture that answers customers in seconds, for local service businesses that lose leads to slow replies.",
    heading: "Quotes & lead capture",
    headingFaded: "in seconds, not days.",
    serviceType: "Lead generation system",
    intro: [
      "Most local customers hire whoever answers first. We build the systems that make that you: an instant quote calculator on your site that prices the job in under a minute, a missed-call text-back that replies in seconds, and lead capture that sends every enquiry straight to your phone and CRM.",
      "It's the fastest return we build. The leads are already arriving, they just aren't getting answered in time.",
    ],
    audiences: [
      "Home services: cleaners, electricians, plumbers, landscapers",
      "Businesses that quote every job by phone",
      "Owners who miss calls while on the job",
      "Anyone paying for ads whose leads go cold",
    ],
    deliverables: [
      "Instant quote calculator built on your real pricing rules",
      "Missed-call text-back and instant enquiry replies",
      "Lead routing to your phone, inbox and CRM",
      "Follow-up sequences for quotes that don't book",
      "Conversion tracking so you see what each lead source is worth",
      "The full source and hand-off docs",
    ],
    timeline: "About 1–2 weeks",
    relatedProjects: ["eastwick", "cleaning", "electricians"],
    faqs: [
      {
        question: "How does an instant quote calculator work?",
        answer:
          "We turn your pricing rules (size, service, extras, location) into a short form on your site. The customer gets a price straight away, and you get their details and the job spec.",
      },
      {
        question: "What is missed-call text-back?",
        answer:
          "When you can't pick up, the caller gets a text within seconds asking how you can help. The reply goes to your phone and CRM, so the lead doesn't call the next company on Google.",
      },
      {
        question: "Will it work with my current website?",
        answer:
          "Usually, yes. A quote calculator or chat widget can drop into most existing sites, or we can build it into a new one.",
      },
      {
        question: "How quickly does it pay for itself?",
        answer:
          "It depends on your job value and how many leads you currently miss. We work that out with you on the first call before you commit.",
      },
    ],
  },
];

export const servicePageBySlug = (slug: string) => servicePages.find((p) => p.slug === slug);

export const servicePageByServiceId = (id: string) => servicePages.find((p) => p.serviceId === id);
