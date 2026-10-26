import { TextReveal } from "@/components/ui/text-reveal";

export interface SectionHeadingProps {
  /** Id for the `<h2>` — pass it to the section's `aria-labelledby`. */
  id: string;
  eyebrow: string;
  heading: string;
  /** Optional second line at 40 % — the site's two-tone heading. */
  headingFaded?: string;
  lede?: string;
  className?: string;
}

/**
 * Sub-page section heading: a small-caps eyebrow with a short lead rule, a
 * two-tone display heading (second line faded, as on the showreel), and an
 * optional lede. Each heading line reveals word-by-word through the text
 * engine (`TextReveal`, `once`).
 */
export const SectionHeading = ({ id, eyebrow, heading, headingFaded, lede, className = "" }: SectionHeadingProps) => (
  <header className={`flex flex-col gap-[1.25rem] ${className}`}>
    <p className="m-0 flex items-center gap-[0.75rem] text-[0.75rem] font-medium uppercase tracking-[0.18em] text-ink-subtle">
      <span aria-hidden="true" className="h-px w-[1.5rem] bg-accent" />
      {eyebrow}
    </p>
    <h2 id={id} className="m-0 flex flex-col text-[clamp(2.25rem,4.6vw,4.75rem)] font-normal leading-[0.95] tracking-[-0.03em]">
      <TextReveal tag="span" className="block">{heading}</TextReveal>
      {headingFaded && (
        <TextReveal tag="span" className="block opacity-40" delayIn={120}>
          {headingFaded}
        </TextReveal>
      )}
    </h2>
    {lede && <p className="m-0 max-w-[46ch] text-[1.0625rem] leading-relaxed text-ink-muted">{lede}</p>}
  </header>
);
