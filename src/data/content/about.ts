/**
 * `/about` — the founders and the story (ADR-0048). The page search engines
 * and LLMs use to judge who is behind the work (E-E-A-T), and the target of
 * every blog byline. Story and principles from the Master Playbook.
 */
export const aboutContent = {
  metaTitle: "About Ivy Devs: Two Founders Building AI & Web in Boston",
  metaDescription:
    "Ivy Devs is an AI-native studio in Boston run by co-founders Viraj Shah and Ishan Dhodapkar. Websites, AI agents and automations, built by the founders.",
  eyebrow: "About",
  heading: "Two founders.",
  headingFaded: "No handoffs.",
  lede: "Ivy Devs is an AI-native studio in Boston. We design and build websites, AI agents and automations, and the two people you meet on the first call are the two people who build it.",
  storyHeading: "Why we started",
  story: [
    "We kept seeing the same problem: talented people and great businesses that were invisible online. Either they had no web presence at all, or they had a site built years ago that made them look worse than they are.",
    "The best companies present themselves with immersive sites, scroll-driven 3D and AI built into the product. We built that capability and bring it to every client, whatever the budget. Then we added the systems behind the site, AI agents and automations, so it keeps working after launch.",
  ],
  foundersHeading: "The team",
  principlesHeading: "How we work",
  principles: [
    { title: "The founders build it", body: "Every project is handled by Viraj and Ishan personally. No junior hand-off, no account manager in the middle." },
    { title: "Business first, code second", body: "We study entrepreneurship at Babson College. We think about what wins you customers, not just what looks good." },
    { title: "Zero to launch", body: "We scope, design, build, test and deploy, then hand over the full codebase with documentation." },
    { title: "You own everything", body: "No platform lock-in and no licence fees. What we build is yours." },
    { title: "Fast, without cutting corners", body: "A landing page in about a week, an immersive site in about three, a web app in four to eight." },
  ],
  workHeading: "Client work",
} as const;
