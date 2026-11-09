/**
 * `/boston` — the one local landing page (ADR-0048). A single, substantive
 * page for "AI / web agency in Boston" searches, deliberately not a set of
 * thin per-city pages (Google treats those as doorway pages).
 */
import type { FaqEntry } from "@/utils/seo/structured-data";

export const bostonContent = {
  metaTitle: "AI & Web Development Agency in Boston, MA",
  metaDescription:
    "Ivy Devs is a Boston AI agency building websites, AI chatbots and business automations for local businesses and startups. Meet the founders in person.",
  eyebrow: "Boston, MA",
  heading: "Boston's AI-native",
  headingFaded: "web & automation studio.",
  lede: "We're two founders based in Boston, building websites, AI agents and automations for local businesses and startups across Greater Boston and New England, and for clients across the US.",
  whyHeading: "Why work with a local studio",
  why: [
    { title: "Meet in person", body: "Kickoffs and reviews can happen in person around Greater Boston, not only on a video call." },
    { title: "We know the market", body: "We work with Boston-area businesses like Footy Up, a youth soccer program, and we're plugged into the Babson and Boston startup community." },
    { title: "Same time zone, same day", body: "We reply inside 24 hours, usually the same day, and you'll always talk to a founder." },
  ],
  servicesHeading: "What we build for Boston businesses",
  workHeading: "Recent client work",
  faqHeading: "Questions from Boston businesses",
  faqs: [
    {
      question: "Do you only work with Boston businesses?",
      answer:
        "No. We work with clients across the US, but we're based in Boston and happy to meet local clients in person anywhere in Greater Boston.",
    },
    {
      question: "What kinds of Boston businesses do you work with?",
      answer:
        "Local service businesses (home services, clinics, salons, trainers), professional firms, and startups. If you need to be found online, answer leads faster or automate busywork, we can help.",
    },
    {
      question: "Can you help my business show up on Google in Boston?",
      answer:
        "Yes. Every site we build is set up for search from day one: fast pages, local structured data, clear service pages and a set-up you can connect to your Google Business Profile.",
    },
    {
      question: "How do we start?",
      answer:
        "Book a free 30-minute call. We'll ask about the business and the goal, then send a first look and a fixed-price scope.",
    },
  ] satisfies FaqEntry[],
} as const;
