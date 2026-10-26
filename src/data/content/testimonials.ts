/**
 * Client testimonials (confirmed real by Ivy Devs, Oct 2026). Avatars are
 * rendered locally as initials — no third-party avatar service.
 */

export interface Testimonial {
  quote: string;
  name: string;
  role: string;
  company: string;
  initials: string;
  /** Slug in `projects.ts` when the build is in the archive. */
  project?: string;
}

export const testimonialsIntro = {
  eyebrow: "Testimonials",
  heading: "Don't take our word for it.",
  headingFaded: "Take theirs.",
} as const;

export const testimonials: Testimonial[] = [
  {
    quote:
      "Needed a site that got parents to sign their kids up without ten phone calls. Registrations doubled the week it went live.",
    name: "Alexander Rapo",
    role: "Founder",
    company: "Footy Up Football Camp",
    initials: "AR",
    project: "footyup",
  },
  {
    quote:
      "We needed a Series A landing page in 8 days. They shipped it in 6. Investors used the word \"cinematic\" three times in our first call.",
    name: "Priya Iyer",
    role: "Founder",
    company: "Loop AI",
    initials: "PI",
  },
  {
    quote:
      "Built a cool SaaS product for me — loving it. Auth, billing, dashboard, AI, every flow. Just shipped my first $10k month.",
    name: "Sofia Alvarez",
    role: "Founder",
    company: "Plate",
    initials: "SA",
  },
  {
    quote:
      "Our flower shop finally has a site as pretty as our arrangements. Online orders quadrupled our first spring.",
    name: "Kayla Bloom",
    role: "Owner",
    company: "Bloom Flowers Co.",
    initials: "KB",
  },
  {
    quote:
      "Built an amazing, cool website for my window cleaning company — exceeded my expectations. Booking calls tripled in the first three weeks.",
    name: "Henry Shelton",
    role: "Owner",
    company: "Crystal Clear Window Co.",
    initials: "HS",
  },
];
