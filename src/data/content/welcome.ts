/**
 * Copy for the phone welcome screen (`/welcome`, ADR-0042): where a phone's
 * fresh open of the homepage waits a few seconds while the homepage loads.
 */

export interface WelcomeContent {
  /** `<title>` + meta description (the page itself is `noindex`). */
  meta: { title: string; description: string };
  /** Two-line display heading; the second line is dimmed. */
  heading: string;
  headingFaded: string;
  body: string;
  /** Handwritten note beside the arrow to the logo; the countdown digit follows `follow`. */
  note: { label: string; lead: string; follow: string };
  enter: {
    label: string;
    /** Accessible name for the pill. */
    ariaLabel: string;
    /** Screen-reader line: the page moves on by itself. */
    hint: string;
  };
}

export const welcomeContent: WelcomeContent = {
  meta: {
    title: "Welcome",
    description: "Welcome to Ivy Devs — taking you to the homepage.",
  },
  heading: "Welcome to",
  headingFaded: "Ivy Devs.",
  body: "Check out our main page, and be sure to see our work, our services, and book a free 30-minute consultation for your business.",
  note: { label: "How to enter", lead: "tap the logo to enter", follow: "…or wait" },
  enter: {
    label: "Enter",
    ariaLabel: "Enter the Ivy Devs homepage",
    hint: "You'll be taken to the homepage in a few seconds.",
  },
};
