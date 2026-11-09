/**
 * Contact page + form copy, and the project types the form offers. The type
 * values are the ones stored in Supabase `ivdevs_contact_inquiries.project_type`
 * (shared with the old ivy-dev.com form), so they're validated server-side.
 */

export const PROJECT_TYPES = [
  { value: "automation", label: "AI agent / automation", sub: "chatbots · workflows · lead capture" },
  { value: "landing", label: "Landing page", sub: "single page · conversion focused" },
  { value: "website", label: "Website", sub: "multi-page · editorial" },
  { value: "webapp", label: "Web app", sub: "full-stack · auth · dashboards" },
  { value: "saas", label: "SaaS & AI product", sub: "billing · AI · product flows" },
  { value: "threed", label: "3D experience", sub: "WebGL · scroll · wow" },
  { value: "portfolio", label: "Portfolio", sub: "editorial · case studies" },
] as const;

export type ProjectType = (typeof PROJECT_TYPES)[number]["value"];

export const PROJECT_TYPE_VALUES = PROJECT_TYPES.map((t) => t.value) as [ProjectType, ...ProjectType[]];

/**
 * "How did you hear about us?" — optional, so we can see which channels bring
 * leads (organic search, LinkedIn, referrals…). Validated server-side; goes to
 * the Discord inbox only (the Supabase table has no column for it).
 */
export const LEAD_SOURCES = [
  { value: "google", label: "Google / search" },
  { value: "ai", label: "ChatGPT / AI assistant" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "referral", label: "Referral / word of mouth" },
  { value: "blog", label: "Your blog" },
  { value: "directory", label: "Clutch / a directory" },
  { value: "other", label: "Somewhere else" },
] as const;

export type LeadSource = (typeof LEAD_SOURCES)[number]["value"];

export const LEAD_SOURCE_VALUES = LEAD_SOURCES.map((s) => s.value) as [LeadSource, ...LeadSource[]];

/** Message length bounds — shared by the form counter and the API schema. */
export const MESSAGE_MIN = 10;
export const MESSAGE_MAX = 600;

export const contactContent = {
  eyebrow: "Contact",
  heading: "Tell us the idea.",
  headingFaded: "We'll reply inside 24 hours.",
  lede: "Drop a quick brief. We'll read every word and come back with a plan, a price and a start date — not a sales deck.",
  form: {
    title: "Send us a message",
    typeLabel: "What are you looking to build?",
    nameLabel: "Your name",
    namePlaceholder: "Alex Morgan",
    emailLabel: "Email",
    emailPlaceholder: "you@company.com",
    sourceLabel: "How did you hear about us? (optional)",
    sourcePlaceholder: "Choose one",
    messageLabel: "Your message",
    messagePlaceholder: "Tell us what you need — website, automation, or both. What's the goal, and when do you need it live?",
    tips: ["Links, Figmas, Notion docs — paste away", "No NDA needed for the first reply"],
    submit: "Send message",
    sending: "Sending...",
    policy: "Private. Never shared. Reply in 24 h.",
    error: "We couldn't send your message. Check your connection and try again, or email us directly.",
  },
  success: {
    title: "Message landed.",
    body: "We'll read it and reply to {email}, usually within the day.",
    refLabel: "Reference",
    again: "Send another",
  },
  /** The 3D plate's HUD (decorative — `aria-hidden`). */
  studio: {
    live: "Live from the studio",
    url: "your-idea.studio",
    statLabel: "Shipping now",
    nudge: "Move your mouse",
    phrases: [
      "building hero…",
      "wiring auth flow…",
      "tightening the type…",
      "training the agent…",
      "deploying preview…",
      "polishing the dark mode…",
      "compressing the assets…",
      "tuning the springs…",
      "rendering the cinematic…",
    ],
  },
  foundersHeading: "Who you'll talk to",
  foundersLede: "Two founders, no account managers, no handoffs. The people you brief are the people who build it.",
  directHeading: "Rather skip the form?",
  bookingLabel: "Book a 30-minute call",
} as const;
