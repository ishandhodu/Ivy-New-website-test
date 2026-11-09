import { JsonLd } from "@/components/common/json-ld";
import { getFaqStructuredData, type FaqEntry } from "@/utils/seo/structured-data";

export interface FaqListProps {
  /** Id for the `<h2>` — the section's `aria-labelledby`. */
  id: string;
  heading: string;
  faqs: readonly FaqEntry[];
  className?: string;
}

/**
 * Visible FAQ + matching `FAQPage` JSON-LD (Google only honours FAQ markup for
 * questions shown on the page). Native `<details>` — keyboard and screen-reader
 * support for free, no JS, no animation. Answers stay in the HTML when closed,
 * so crawlers and LLMs read them.
 */
export const FaqList = ({ id, heading, faqs, className = "" }: FaqListProps) => (
  <section aria-labelledby={id} className={className}>
    <JsonLd data={getFaqStructuredData(faqs)} />
    <h2 id={id} className="m-0 text-[clamp(1.75rem,3vw,2.5rem)] font-normal leading-[1.05] tracking-[-0.02em]">
      {heading}
    </h2>
    <div className="mt-[1.5rem] border-t border-line">
      {faqs.map((f) => (
        <details key={f.question} className="group border-b border-line">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-[1rem] py-[1.25rem] text-[1.0625rem] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
            <h3 className="m-0 text-[1.0625rem] font-medium">{f.question}</h3>
            <span aria-hidden="true" className="text-ink-muted group-open:rotate-45">+</span>
          </summary>
          <p className="m-0 max-w-[68ch] pb-[1.5rem] leading-relaxed text-ink-muted">{f.answer}</p>
        </details>
      ))}
    </div>
  </section>
);
