/**
 * What Ivy Devs builds — the `/services` page. Copy from ivy-dev.com's service
 * cards and the Ivy Devs playbook, in the owner's order (2026-10-25): automations
 * and agents first, then 3D websites, then the products and lead capture.
 *
 * Each service carries the demo its showcase visual plays (`visual`). The demo
 * copy is decoration — every visual is `aria-hidden` — so it may be invented
 * sample data, but it must never read as a real client's figures.
 */

/** One wall panel in the site tunnel: a scroll-through recording or a screenshot. */
export type TunnelMedia = { kind: "video"; src: string; poster: string } | { kind: "image"; src: string };

export interface WorkflowNode {
  title: string;
  /** Mono line under the title: the tool doing the step. */
  source: string;
}

export interface WorkflowRun {
  /** `hh:mm:ss`. */
  time: string;
  name: string;
  duration: string;
}

export interface ChatLine {
  from: "visitor" | "agent";
  text: string;
}

export interface QuoteOption {
  label: string;
  /** Price at the smallest size, dollars. */
  base: number;
  /** Dollars per size unit above the smallest. */
  rate: number;
  unit: string;
  min: number;
  max: number;
  step: number;
}

export type ServiceVisual =
  | { kind: "site-tunnel"; hint: string; media: TunnelMedia[] }
  | {
      kind: "workflow-window";
      hint: string;
      title: string;
      meta: string;
      status: string;
      /** Trigger → steps, in run order. */
      nodes: WorkflowNode[];
      runsLabel: string;
      runs: WorkflowRun[];
      /** Name / duration pairs the live feed cycles through. */
      pool: Omit<WorkflowRun, "time">[];
      /** Seconds between consecutive run timestamps, cycled. */
      gaps: number[];
    }
  | { kind: "agent-orb"; hint: string; agent: string; status: string; chat: ChatLine[] }
  | {
      kind: "product-dashboard";
      hint: string;
      mrr: { label: string; value: string; delta: string };
      gauge: { label: string; value: string };
      week: { label: string; days: string[]; today: string };
      users: { label: string; count: string; initials: string[] };
      insight: { label: string; text: string };
    }
  | { kind: "blocky-grid"; hint: string }
  | {
      kind: "instant-quote";
      hint: string;
      serviceLabel: string;
      sizeLabel: string;
      priceLabel: string;
      options: QuoteOption[];
      /** Size the meter opens on. */
      start: number;
      toast: { title: string; body: string };
    };

export type ServiceVisualId = ServiceVisual["kind"];

export interface Service {
  id: string;
  index: string;
  title: string;
  /** One sentence, the chapter's lead. */
  lead: string;
  /** Concrete deliverables. */
  points: string[];
  /** The interactive demo on the showcase stage. */
  visual: ServiceVisual;
}

export interface ProcessStep {
  index: string;
  title: string;
  body: string;
}

export interface AutomationGroup {
  title: string;
  items: string[];
}

export const servicesIntro = {
  eyebrow: "Services",
  heading: "Systems that work",
  headingFaded: "while you sleep.",
  lede:
    "Websites, AI agents and automations — scoped from a clean landing page to a full platform. Every build gets the same obsession over craft, and you own every line of it.",
} as const;

const shot = (slug: string): TunnelMedia => ({ kind: "image", src: `/assets/work/${slug}.jpg` });
const reel = (slug: string): TunnelMedia => ({
  kind: "video",
  src: `/assets/showreel/portfolio-${slug}.mp4`,
  poster: `/assets/showreel/portfolio-${slug}.jpg`,
});

export const services: Service[] = [
  {
    id: "automations",
    index: "01",
    title: "Automations",
    lead: "Workflows that run themselves. Wire your tools, kill the busywork, keep the output.",
    points: [
      "Invoice and document processing",
      "Weekly reports generated from your data",
      "CRM follow-ups that never go cold",
      "Meeting notes with action items, emailed",
    ],
    visual: {
      kind: "workflow-window",
      hint: "Live run",
      title: "Missed-call recovery",
      meta: "workflow · v4",
      status: "Running",
      nodes: [
        { title: "Missed call", source: "Phone · inbound" },
        { title: "AI qualifies", source: "Claude · intent + urgency" },
        { title: "CRM updated", source: "HubSpot · new deal" },
        { title: "Text sent", source: "SMS · 3 s" },
      ],
      runsLabel: "Last runs",
      runs: [
        { time: "09:41:07", name: "Missed call · boiler repair", duration: "3.1 s" },
        { time: "09:38:52", name: "Web form · deep clean", duration: "2.4 s" },
        { time: "09:33:16", name: "Missed call · roof leak", duration: "2.9 s" },
      ],
      pool: [
        { name: "Missed call · lawn care", duration: "2.7 s" },
        { name: "Invoice · scanned PDF", duration: "4.2 s" },
        { name: "Web form · window clean", duration: "2.2 s" },
        { name: "Missed call · new patient", duration: "3.4 s" },
        { name: "Booking · Fri 10:00", duration: "1.9 s" },
      ],
      gaps: [94, 141, 63, 118, 77],
    },
  },
  {
    id: "agents",
    index: "02",
    title: "AI agents & chatbots",
    lead: "Trained on your business. Answers questions, captures leads and books calls 24/7.",
    points: [
      "Website chat that hands hot leads to a human",
      "WhatsApp, SMS and email auto-responders",
      "Booking assistants with reminders",
      "Claude or OpenAI, wired to your own data",
    ],
    visual: {
      kind: "agent-orb",
      hint: "Live agent",
      agent: "Front desk assistant",
      status: "Online · replies in 2 s",
      chat: [
        { from: "visitor", text: "Can you quote a deep clean for Friday?" },
        { from: "agent", text: "Yes, $180, booked for 10am. Confirmation sent." },
        { from: "visitor", text: "Do you bring your own supplies?" },
        { from: "agent", text: "We do. Eco products, no extra charge." },
      ],
    },
  },
  {
    id: "sites",
    index: "03",
    title: "3D websites",
    lead: "Conversion-obsessed pages, and the scroll-driven 3D worlds people screenshot.",
    points: [
      "Landing pages and multi-page sites",
      "WebGL scenes and scroll cinema",
      "SEO, performance and accessibility built in",
      "Portfolios and editorial case studies",
    ],
    visual: {
      kind: "site-tunnel",
      hint: "Drag to fly",
      // 16 wall slots, in slot order: the three live recordings spread round
      // the rings, the archive's screenshots between them.
      media: [
        reel("footyup"),
        shot("student-prince"),
        shot("napoli"),
        shot("theodores"),
        shot("dental"),
        reel("eastwick"),
        shot("medspa"),
        shot("law"),
        shot("real-estate"),
        shot("restaurant"),
        reel("outfittr"),
        shot("barbershop"),
        shot("fitness"),
        shot("tattoo"),
        shot("farmers"),
        shot("electricians"),
      ],
    },
  },
  {
    id: "saas",
    index: "04",
    title: "SaaS & AI products",
    lead: "Full products with auth, billing, dashboards — and AI that actually helps the user.",
    points: [
      "MVP to production launch",
      "Stripe subscriptions and usage billing",
      "Streaming AI features",
      "Admin analytics",
    ],
    visual: {
      kind: "product-dashboard",
      hint: "Tilt to explore",
      mrr: { label: "MRR", value: "48200", delta: "+12.4%" },
      gauge: { label: "Activation", value: "82%" },
      week: { label: "Sessions this week", days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], today: "Thu" },
      users: { label: "active this hour", count: "128", initials: ["JM", "AR", "KT", "SL", "DP"] },
      insight: { label: "AI insight", text: "Churn risk is down 18% since the onboarding agent went live." },
    },
  },
  {
    id: "web-apps",
    index: "05",
    title: "Web apps",
    lead: "Real software in the browser. Fast, reactive, production-grade — no template energy.",
    points: [
      "Booking, loyalty and inventory systems",
      "Marketplaces and multi-role platforms",
      "Supabase or Postgres back-ends",
      "Real-time updates and notifications",
    ],
    visual: { kind: "blocky-grid", hint: "Move across the plane" },
  },
  {
    id: "quotes",
    index: "06",
    title: "Quotes & lead capture",
    lead: "A quote in under a minute, not a callback in three days. Every missed call gets a text back in seconds.",
    points: [
      "Live estimate calculators on your site",
      "Missed-call text-back",
      "Lead scoring and routing",
      "Built for trades, clinics and local services",
    ],
    visual: {
      kind: "instant-quote",
      hint: "Try it",
      serviceLabel: "Service",
      sizeLabel: "Home size",
      priceLabel: "Your quote",
      options: [
        { label: "Deep clean", base: 120, rate: 0.06, unit: "sq ft", min: 600, max: 4000, step: 50 },
        { label: "Window wash", base: 90, rate: 0.045, unit: "sq ft", min: 600, max: 4000, step: 50 },
        { label: "Lawn care", base: 45, rate: 0.012, unit: "sq ft", min: 600, max: 4000, step: 50 },
      ],
      start: 1600,
      toast: { title: "Missed call", body: "Texted back in 3 s" },
    },
  },
];

export const processIntro = {
  eyebrow: "How we work",
  heading: "A brief goes in.",
  headingFaded: "A product comes out.",
} as const;

export const processSteps: ProcessStep[] = [
  {
    index: "01",
    title: "Free mockup first",
    body: "Tell us the idea. Most agencies send a proposal — we send a first look at your site, already built, so you can judge the work before you spend anything.",
  },
  {
    index: "02",
    title: "Scope & approve",
    body: "One clear scope, a fixed price and a start date. No NDAs needed for the first reply, and no surprise invoices later.",
  },
  {
    index: "03",
    title: "Build & launch",
    body: "Two founders build it — no account managers, no handoffs. You see progress at every stage, and most projects ship in days, not months.",
  },
  {
    index: "04",
    title: "Run & improve",
    body: "We keep it fast, secure and up to date after launch. You own the full codebase, and you can move it to your own infrastructure any time.",
  },
];

export const automationsIntro = {
  eyebrow: "Automations we build",
  heading: "If your team does it by hand today, we can automate it.",
} as const;

export const automationGroups: AutomationGroup[] = [
  {
    title: "Customer-facing",
    items: ["AI website chatbot", "WhatsApp auto-responder", "AI booking assistant", "Recommendation engine"],
  },
  {
    title: "Internal operations",
    items: ["Invoice processing bot", "Auto-report generator", "Employee onboarding", "Meeting notes summarizer"],
  },
  {
    title: "Sales & marketing",
    items: ["Personalized email sequences", "Social content bot", "Lead scoring", "CRM follow-up reminders"],
  },
  {
    title: "Industry-specific",
    items: ["Real estate listing writer", "Restaurant WhatsApp ordering", "Clinic appointment system", "Contract summarizer"],
  },
];
