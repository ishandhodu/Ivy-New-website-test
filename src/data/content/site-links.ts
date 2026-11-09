/**
 * Shared navigation + contact details — read by the header, the footer, the
 * contact page and the structured data, so a link or address changes in one
 * place. Sourced from ivy-dev.com.
 */

export interface NavLink {
  label: string;
  href: string;
}

export interface Founder {
  /** Anchor on `/about` and the post `author` key. */
  slug: "viraj" | "ishan";
  name: string;
  role: string;
  focus: string;
  email: string;
  /** Two or three sentences for `/about` and post bylines. */
  bio: string;
  /** Looping portrait clip + its poster frame. */
  video: string;
  poster: string;
}

export const primaryNav: NavLink[] = [
  { label: "Work", href: "/work" },
  { label: "Services", href: "/services" },
  { label: "Contact", href: "/contact" },
];

/** Black call-to-action pinned to the right of the header bar. */
export const headerCta: NavLink = { label: "Book a call", href: "/contact" };

/**
 * The phone welcome screen (ADR-0042) — a page of its own, deliberately left
 * out of `primaryNav`, `footerLinks` and the sitemap. The proxy sends a phone's
 * fresh open of `/` there, and every way out of it replaces it in history.
 */
export const welcomePath = "/welcome";

export const contactLinks = {
  /** Thirty-minute intro call (Ishan's Calendly, as linked from ivy-dev.com). */
  booking: "https://calendly.com/ishan-ivy-dev/30min",
  linkedin: "https://www.linkedin.com/company/ivy-devs/",
  location: "Boston, MA",
  replyPromise: "We reply inside 24 hours, usually the same day.",
} as const;

export const founders: Founder[] = [
  {
    slug: "viraj",
    name: "Viraj Shah",
    role: "Co-founder",
    focus: "Strategy, design and front-end",
    email: "viraj@ivy-dev.com",
    bio: "Viraj runs strategy, design and the front-end at Ivy Devs and is the first call for every new client. A Babson College entrepreneurship student, Viraj starts every build from what will win the business customers, not just what looks good.",
    video: "/assets/founders/viraj.mp4",
    poster: "/assets/founders/viraj.jpg",
  },
  {
    slug: "ishan",
    name: "Ishan Dhodapkar",
    role: "Co-founder",
    focus: "Back-end, AI and automations",
    email: "ishan@ivy-dev.com",
    bio: "Ishan builds the back-end, the AI agents and the automations at Ivy Devs — the systems that keep running after launch. A Babson College student, Ishan owns every integration from the first API call to the hand-off docs.",
    video: "/assets/founders/ishan.mp4",
    poster: "/assets/founders/ishan.jpg",
  },
];

/**
 * Content pages linked from the footer but kept out of the header (ADR-0048):
 * the header is shared with the home showreel, whose layout stays fixed.
 */
export const companyLinks: NavLink[] = [
  { label: "Blog", href: "/blog" },
  { label: "About", href: "/about" },
  { label: "Boston studio", href: "/boston" },
];

export const footerLinks: NavLink[] = [
  ...primaryNav,
  { label: "Privacy", href: "/privacy-policy" },
];
