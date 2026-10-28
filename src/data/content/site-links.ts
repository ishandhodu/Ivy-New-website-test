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
  name: string;
  role: string;
  focus: string;
  email: string;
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
    name: "Viraj Shah",
    role: "Co-founder",
    focus: "Strategy, design and front-end",
    email: "viraj@ivy-dev.com",
    video: "/assets/founders/viraj.mp4",
    poster: "/assets/founders/viraj.jpg",
  },
  {
    name: "Ishan Dhodapkar",
    role: "Co-founder",
    focus: "Back-end, AI and automations",
    email: "ishan@ivy-dev.com",
    video: "/assets/founders/ishan.mp4",
    poster: "/assets/founders/ishan.jpg",
  },
];

export const footerLinks: NavLink[] = [
  ...primaryNav,
  { label: "Privacy", href: "/privacy-policy" },
];
