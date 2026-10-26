/**
 * The Ivy Devs build archive — every project shown on `/work`, the parallax
 * grid on the home showreel, and the home portfolio strip.
 *
 * Source: the `projects` array on ivy-dev.com. Only four builds are client
 * work; the rest are concepts (spec sites built to show what a vertical could
 * look like) and are always labelled as such. Tags were checked against each
 * live URL in Oct 2026 and corrected where the old archive had them wrong
 * (Footy Up, Outfittr, Student Prince, Fitness).
 */

export type ProjectKind = "client" | "concept";
export type ProjectCategory = "web-app" | "ai-saas" | "website";

export interface Project {
  slug: string;
  name: string;
  /** One-line description of what the build is. */
  tag: string;
  kind: ProjectKind;
  category: ProjectCategory;
  /** Calendar days from kickoff to launch. */
  days: number;
  stack: string;
  url: string;
  /** Landscape screenshot, `/assets/work/<slug>.jpg`. */
  image: string;
  /** Longer copy — client builds only. */
  summary?: string;
  /** The live site is down — show the build, but no dead link. */
  offline?: boolean;
  related: string[];
}

const img = (slug: string) => `/assets/work/${slug}.jpg`;

export const projects: Project[] = [
  {
    slug: "footyup",
    name: "Footy Up",
    tag: "Youth soccer camps + online registration",
    kind: "client",
    category: "web-app",
    days: 21,
    stack: "Next · Supabase",
    url: "https://www.footyup.net/",
    image: img("footyup"),
    summary:
      "Camps, training and sign-ups for a Boston youth soccer program — built so parents register without ten phone calls.",
    related: ["eastwick", "applywise", "student-prince"],
  },
  {
    slug: "eastwick",
    name: "Eastwick",
    tag: "Window cleaning + instant estimates",
    kind: "client",
    category: "website",
    days: 14,
    stack: "Next · TS",
    url: "https://eastwickexternalservices.org/",
    image: img("eastwick"),
    summary:
      "Window cleaning and pressure washing in Raleigh, NC — with a quote flow that answers in under a minute instead of a callback in three days.",
    related: ["footyup", "electricians", "cleaning", "real-estate"],
  },
  {
    slug: "applywise",
    name: "ApplyWise",
    tag: "AI college advising platform",
    kind: "client",
    category: "ai-saas",
    days: 24,
    stack: "Next · Supabase · AI",
    url: "https://www.apply-wise.site/",
    // Oct 2026: the domain's TLS certificate expired (1 Aug) and the Vercel
    // deployment is gone, so the card shows "Site offline" and the shot is
    // the archived 1024px capture. Flip back once redeployed.
    offline: true,
    image: img("applywise"),
    summary:
      "AI advising built on real data from successful applicants — guidance that replaces the $10,000 private consultant.",
    related: ["outfittr", "student-prince", "footyup"],
  },
  {
    slug: "outfittr",
    name: "Outfittr",
    tag: "Secondhand fashion marketplace",
    kind: "client",
    category: "ai-saas",
    days: 18,
    stack: "Next · TS · AI",
    url: "https://outfittrs.com/",
    image: img("outfittr"),
    summary:
      "Rewear, resell, repeat — a full marketplace with listings, search, payments and messaging between buyers and sellers.",
    related: ["applywise", "student-prince"],
  },
  { slug: "student-prince", name: "Student Prince", tag: "Historic restaurant site", kind: "concept", category: "website", days: 11, stack: "Next · Supabase", url: "https://studentprince.vercel.app/", image: img("student-prince"), related: ["memos", "napoli", "restaurant"] },
  { slug: "medspa", name: "Aura Med Spa", tag: "Modern med spa landing", kind: "concept", category: "website", days: 7, stack: "Next · TS", url: "https://medspa-self.vercel.app/", image: img("medspa"), related: ["dental", "law"] },
  { slug: "dental", name: "Lumina Dental", tag: "Dental clinic", kind: "concept", category: "website", days: 7, stack: "Next · TS", url: "https://dental-ten-pi.vercel.app/", image: img("dental"), related: ["medspa"] },
  { slug: "law", name: "Hargrove Law", tag: "Boutique law firm", kind: "concept", category: "website", days: 6, stack: "Next · TS", url: "https://law-zeta-lime.vercel.app/", image: img("law"), related: ["medspa"] },
  { slug: "tattoo", name: "Venom Tattoo", tag: "Ink studio + booking", kind: "concept", category: "web-app", days: 6, stack: "Next · TS", url: "https://tattoo-lyart.vercel.app/", image: img("tattoo"), related: ["barbershop", "theodores"] },
  { slug: "barbershop", name: "Ironside Barber", tag: "Barbershop + booking", kind: "concept", category: "web-app", days: 6, stack: "Next · TS", url: "https://barbershop-three-psi.vercel.app/", image: img("barbershop"), related: ["tattoo", "theodores"] },
  { slug: "theodores", name: "Theodore's", tag: "Booze + blues venue", kind: "concept", category: "website", days: 8, stack: "Next · TS", url: "https://multipage-site-lemon.vercel.app/", image: img("theodores"), related: ["tattoo", "barbershop", "napoli-bar"] },
  { slug: "memos", name: "Memo's", tag: "Restaurant landing", kind: "concept", category: "website", days: 7, stack: "Next · TS", url: "https://memos-brown.vercel.app/", image: img("memos"), related: ["napoli", "restaurant", "farmers"] },
  { slug: "napoli", name: "Napoli", tag: "Editorial restaurant", kind: "concept", category: "website", days: 8, stack: "Next · TS", url: "https://napoli-three.vercel.app/", image: img("napoli"), related: ["memos", "napoli-bar", "farmers"] },
  { slug: "napoli-bar", name: "Napoli Bar", tag: "Speakeasy bar", kind: "concept", category: "website", days: 6, stack: "Next · TS", url: "https://deadhorse-ten.vercel.app/", image: img("napoli-bar"), related: ["napoli", "theodores"] },
  { slug: "restaurant", name: "Osteria Verde", tag: "Restaurant marketing", kind: "concept", category: "website", days: 7, stack: "Next · TS", url: "https://restaurants-mockups.vercel.app/", image: img("restaurant"), related: ["memos", "napoli", "farmers"] },
  { slug: "farmers", name: "Farmer's House", tag: "Farm-to-table", kind: "concept", category: "website", days: 7, stack: "Next · TS", url: "https://farmershouse.vercel.app/", image: img("farmers"), related: ["memos", "napoli", "restaurant"] },
  { slug: "fitness", name: "Apex Training", tag: "Personal training site", kind: "concept", category: "web-app", days: 8, stack: "Next · TS", url: "https://fitness-snowy-pi.vercel.app/", image: img("fitness"), related: ["student-prince"] },
  { slug: "electricians", name: "Ironbound Electric", tag: "Electrician services", kind: "concept", category: "website", days: 5, stack: "Next · TS", url: "https://electricians-mu.vercel.app/", image: img("electricians"), related: ["cleaning", "eastwick"] },
  { slug: "cleaning", name: "Verdant Cleaning", tag: "Cleaning + landscaping", kind: "concept", category: "website", days: 5, stack: "Next · TS", url: "https://cleaning-eight-sable.vercel.app/", image: img("cleaning"), related: ["electricians", "eastwick"] },
  { slug: "real-estate", name: "Meridian Realty", tag: "Property showcase", kind: "concept", category: "website", days: 9, stack: "Next · TS", url: "https://real-estate-chi-gilt-79.vercel.app/", image: img("real-estate"), related: ["eastwick"] },
];

export const categoryLabels: Record<ProjectCategory, string> = {
  "web-app": "Web app",
  "ai-saas": "AI & SaaS",
  website: "Website",
};

export const clientProjects = projects.filter((p) => p.kind === "client");

export const projectBySlug = (slug: string) => projects.find((p) => p.slug === slug);

export const projectFilters: { id: "all" | ProjectKind | ProjectCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "client", label: "Client work" },
  { id: "concept", label: "Concepts" },
  { id: "ai-saas", label: "AI & SaaS" },
  { id: "web-app", label: "Web apps" },
];
