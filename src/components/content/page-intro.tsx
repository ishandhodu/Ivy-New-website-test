import type { ReactNode } from "react";

import { Appear } from "@/components/ui/appear";
import { TextReveal } from "@/components/ui/text-reveal";

export interface PageIntroProps {
  /** Id for the `<h1>` — the section's `aria-labelledby`. */
  id: string;
  eyebrow: string;
  heading: string;
  /** Second heading line at 40 %, the site's two-tone heading. */
  headingFaded?: string;
  lede?: ReactNode;
  /** Breadcrumbs, meta row etc. above the eyebrow. */
  before?: ReactNode;
  /** Pills, facts etc. under the lede. */
  after?: ReactNode;
}

/**
 * The opening block of a content page (service detail, case study, post,
 * about): eyebrow → the page's one `<h1>` → lede. Same type scale and reveal as
 * the `/contact` header, so the new pages read as part of the same site, except
 * the lede renders still (it is the LCP element).
 */
export const PageIntro = ({ id, eyebrow, heading, headingFaded, lede, before, after }: PageIntroProps) => (
  <header className="flex flex-col gap-[1.25rem]">
    {before}
    <Appear delay={80} y={16} blur={8}>
      <p className="m-0 flex items-center gap-[0.75rem] text-[0.75rem] font-medium uppercase tracking-[0.18em] text-ink-muted">
        <span aria-hidden="true" className="h-px w-[1.5rem] bg-accent" />
        {eyebrow}
      </p>
    </Appear>
    <h1 id={id} className="m-0 flex max-w-[22ch] flex-col text-[clamp(2.5rem,5.4vw,5.25rem)] font-normal leading-[0.95] tracking-[-0.03em]">
      <TextReveal tag="span" className="block" delayIn={150}>{heading}</TextReveal>
      {headingFaded && (
        <TextReveal tag="span" className="block opacity-40" delayIn={320}>{headingFaded}</TextReveal>
      )}
    </h1>
    {/* Not faded in: the lede is these pages' LCP element, and an `Appear`
        holds it at opacity 0 until hydration (LCP 3–5 s on mobile). */}
    {lede && <div className="m-0 max-w-[60ch] text-[1.125rem] leading-relaxed text-ink-muted">{lede}</div>}
    {after}
  </header>
);
