/**
 * Content for the Ivy Devs home showreel ("The internet is being rebuilt").
 * Fed to the view via props so no string or asset path is hardcoded in a
 * component. Copy is ASCII-safe for the self-hosted Zen Kaku subset (plain
 * apostrophes; only — → · ° − outside ASCII).
 */
import { projectBySlug } from "@/data/content/projects";
import { headerCta, primaryNav, type NavLink } from "@/data/content/site-links";

export type { NavLink };

export interface CatalistContent {
  url: string;
  /** Full-bleed card image (portrait screenshot of the product). */
  image: string;
  /** Headline / subhead split into plain + emphasised (bold) runs. */
  lead: string;
  leadStrong: string;
  /** Dark card: pill label + title. Light card: search query text. */
  pillLabel?: string;
  pillTitle?: string;
  searchText?: string;
}

export interface PortfolioItem {
  /** One-word case title shown at the section-H1 scale. */
  title: string;
  client: string;
  discipline: string;
  /** Calendar days from kickoff to launch. */
  days: number;
  /** Scroll-through recording of the live site (poster-only when absent). */
  video?: string;
  /** First frame, shown until (or instead of) the video. */
  poster: string;
  href: string;
}

export interface HeroLink extends NavLink {
  /** Visual weight: translucent glass, or solid white. */
  variant: "ghost" | "solid";
}

export interface TrustAvatar {
  initials: string;
  /** Accessible name — who the chip stands for. */
  label: string;
}

/** One handwritten tour note — a lead line and a follow-up line. */
export interface TourNote {
  lead: string;
  follow: string;
}

export interface ShowreelContent {
  logo: string;
  /** Solid silhouette of the mark — the sphere card's reveal mask. */
  mask: string;
  nav: NavLink[];
  /** Black CTA pinned to the right of the header bar. */
  headerCta: NavLink;
  marquee: string[];
  hero: {
    lines: string[];
    templatesTitle: string;
    images: { front: string; rotated: string };
    bottomBlock?: {
      leftText: string;
      rightText: string;
      links: HeroLink[];
      avatars: TrustAvatar[];
      trustLine: string;
    };
  };
  catalistDark: CatalistContent;
  catalistLight: CatalistContent;
  /** CTA pinned under the 4-card carousel (the second block). */
  carouselCta: NavLink;
  /** Screenshots for the 14 parallax-grid tiles of the camera flight. */
  gridImages: string[];
  /** The same tiles as static 1280-px WebPs (`public/assets/work/tiles/`) for
   *  portrait phones: a fraction of the decode memory, and nothing for the
   *  image optimizer to generate on a cold cache. */
  gridImagesPhone: string[];
  sphere: {
    headingTop: string;
    headingBottom: string[];
    /** Supporting paragraphs shown in the open sphere scene. */
    body: string[];
    /** Carousel-face chrome (slot-4 card preview). */
    cardLabel: string;
    cardUrl: string;
    cardHeading: string;
  };
  portfolio: {
    /** Visually hidden heading for the fixed section (robots + screen readers). */
    heading: string;
    items: PortfolioItem[];
  };
  cta: {
    heading: string;
    /** Second heading line, rendered semi-transparent (like the hero subtitle). */
    headingFaded: string;
    sub: string;
    button: string;
    href: string;
  };
  /** First-visit guide — handwritten notes (`views/home/tour-*.tsx`). */
  tour: {
    /** Beat 1, on arrival — first visit only. */
    hello: TourNote;
    /** The centred "scroll down" capsule on the hero — every visit, desktop
     *  and tablet only (`views/home/scroll-cue.tsx`). */
    cue: { label: string };
    /** Beat 2, at the final block — arrows up to the nav links (or, on a
     *  phone, to the menu button that hides them). */
    handoff: { desktop: TourNote; phone: TourNote };
  };
}

const A = "/assets/showreel";

/** Fourteen of the twenty builds for the camera-flight tiles, ordered so
 *  neighbouring tiles differ. */
const GRID_SLUGS = [
  "footyup", "napoli", "student-prince", "medspa", "eastwick", "theodores", "outfittr",
  "dental", "real-estate", "tattoo", "farmers", "law", "napoli-bar", "fitness",
];

export const homeContent: ShowreelContent = {
  logo: "/assets/brand/leaf.svg",
  mask: "/assets/brand/leaf-solid.svg",
  nav: primaryNav,
  headerCta,
  marquee: [
    "Websites that sell",
    "AI agents with a pulse",
    "Automations that run themselves",
    "Shipped in days, not months",
  ],
  hero: {
    lines: ["The internet is", "being rebuilt."],
    templatesTitle: "See what\nwe've built",
    images: { front: `${A}/glass-leaf-v2.jpg`, rotated: `${A}/hero-image-2.png` },
    bottomBlock: {
      leftText:
        "Most agencies send proposals. We send your new website. Already built.",
      rightText:
        "Websites, AI agents and automations from two founders in Boston. If it still needs a human clicking buttons, we didn't build it right.",
      links: [
        { label: "See the work", href: "/work", variant: "ghost" },
        { label: "Book a call", href: "/contact", variant: "solid" },
      ],
      avatars: [
        { initials: "AR", label: "Alexander Rapo, Footy Up" },
        { initials: "PI", label: "Priya Iyer, Loop AI" },
        { initials: "SA", label: "Sofia Alvarez, Plate" },
        { initials: "KB", label: "Kayla Bloom, Bloom Flowers Co." },
        { initials: "HS", label: "Henry Shelton, Crystal Clear Window Co." },
      ],
      trustLine: "Trusted by founders at Footy Up, Loop AI and Plate",
    },
  },
  catalistDark: {
    url: "footyup.net",
    image: `${A}/card-footyup.jpg`,
    pillLabel: "Footy Up",
    pillTitle: "Book summer camp",
    lead: "Camps, coaching and sign-ups — ",
    leadStrong: "so parents register without ten phone calls.",
  },
  catalistLight: {
    url: "outfittrs.com",
    image: `${A}/card-outfittr.jpg`,
    searchText: "Vintage denim jacket, size M",
    lead: "Rewear, resell, repeat — ",
    leadStrong: "a full marketplace with payments and messaging.",
  },
  carouselCta: { label: "See all 20 builds", href: "/work" },
  gridImages: GRID_SLUGS.map((slug) => projectBySlug(slug)?.image ?? ""),
  gridImagesPhone: GRID_SLUGS.map((slug) => `/assets/work/tiles/${slug}.webp`),
  sphere: {
    headingTop: "Software",
    headingBottom: ["with a", "pulse"],
    body: [
      "Most software is about to be obsolete. The dashboards and SaaS tools you pay for monthly are being replaced by systems that think, decide and act on their own.",
      "We build what comes next: AI agents, automations and software with a pulse. If it still needs a human clicking buttons, we didn't build it right.",
    ],
    cardLabel: "AI Automations",
    cardUrl: "ivy-dev.com",
    cardHeading: "Systems that work while you sleep",
  },
  portfolio: {
    heading: "Selected client work",
    items: [
      {
        title: "Footy Up",
        client: "Footy Up Football Camp",
        discipline: "Web app · Registrations",
        days: 21,
        video: `${A}/portfolio-footyup.mp4`,
        poster: `${A}/portfolio-footyup.jpg`,
        href: "https://www.footyup.net/",
      },
      {
        title: "Eastwick",
        client: "Eastwick External Services",
        discipline: "Website · Instant estimates",
        days: 14,
        video: `${A}/portfolio-eastwick.mp4`,
        poster: `${A}/portfolio-eastwick.jpg`,
        href: "https://eastwickexternalservices.org/",
      },
      {
        title: "Outfittr",
        client: "Outfittr",
        discipline: "Marketplace · Payments",
        days: 18,
        video: `${A}/portfolio-outfittr.mp4`,
        poster: `${A}/portfolio-outfittr.jpg`,
        href: "https://outfittrs.com/",
      },
    ],
  },
  cta: {
    heading: "Ready to build",
    headingFaded: "what comes next?",
    sub: "Tell us the idea. We'll reply inside 24 hours with a plan, a price and a start date.",
    button: "Book a call",
    href: "/contact",
  },
  tour: {
    hello: { lead: "hi! welcome to Ivy Devs", follow: "scroll through, we'll show you around" },
    cue: { label: "Scroll down to continue" },
    handoff: {
      desktop: { lead: "that was the tour!", follow: "now go see Work, Services & Contact" },
      phone: { lead: "that was the tour!", follow: "tap here for Work, Services & Contact" },
    },
  },
};
