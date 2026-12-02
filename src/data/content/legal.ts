/**
 * Copy for the privacy policy the cookie banner, its preferences modal and the
 * footer link to.
 *
 * ⚠️ This is a plain-language starting point, not legal advice. Have counsel
 * review it before launch, and keep `LEGAL_UPDATED` honest whenever the
 * data flows below change (e.g. a new form, analytics, or processor).
 */
import type { LegalSection } from "@/views/legal/legal-document";

export const LEGAL_UPDATED = "Last updated 2 December 2026";

export const privacyPolicy: {
  title: string;
  intro: string;
  sections: readonly LegalSection[];
} = {
  title: "Privacy Policy",
  intro:
    "This policy explains what Ivy Dev, LLC (\"Ivy Devs\", \"we\") collects when you use ivy-dev.com, why we collect it, and the choices you have.",
  sections: [
    {
      heading: "What we collect",
      body: [
        "When you send a message through the contact form we receive the name, email address, project type and message you choose to give us.",
        "Like most websites, our hosting provider records standard technical information with each request — IP address, browser and device type, and the pages requested. This is used to keep the site running and secure.",
      ],
    },
    {
      heading: "Who processes it",
      body: [
        "Contact form messages are stored in our private customer database (Neon Postgres, provisioned through Vercel), and we use Resend to send and receive e-mail about your inquiry. The site is hosted on Vercel. These providers process data on our behalf and only as needed to run these services.",
      ],
    },
    {
      heading: "Cookies and analytics",
      body: [
        "The site sets only the cookies needed to remember your cookie choices. Any analytics or marketing cookies are off until you accept them, and you can change your decision at any time through the cookie preferences on this site.",
      ],
    },
    {
      heading: "How we use it",
      body: [
        "We use what you send us to answer your enquiry and, if we work together, to run the project. We do not sell your information, and we do not use it for unrelated marketing without asking first.",
      ],
    },
    {
      heading: "How long we keep it",
      body: [
        "We keep what you send us for as long as we need it to answer you and to meet our legal obligations, then delete it.",
      ],
    },
    {
      heading: "Your rights",
      body: [
        "You can ask us for a copy of what we hold about you, ask us to correct it, or ask us to delete it. Email viraj@ivy-dev.com or ishan@ivy-dev.com and we will respond.",
      ],
    },
  ],
};
