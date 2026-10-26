import Link from "next/link";

import type { Testimonial } from "@/data/content/testimonials";

export interface TestimonialCardProps {
  testimonial: Testimonial;
}

/**
 * One coverflow card: the quote verbatim, then the attribution with a local
 * initials avatar (no image service) and — when the build is in the archive —
 * a link to it on `/work`. The figcaption is the figure's last child, as the
 * spec requires.
 */
export const TestimonialCard = ({ testimonial: t }: TestimonialCardProps) => (
  <figure className="relative m-0 flex h-full flex-col gap-[1.25rem] overflow-hidden rounded-panel bg-surface-raised p-[1.75rem] text-paper shadow-2xl shadow-black/80 ring-1 ring-white/10 max-sm:p-[1.25rem]">
    <svg viewBox="0 0 32 24" fill="currentColor" aria-hidden="true" focusable="false" className="h-[1.25rem] w-[1.75rem] shrink-0 text-accent">
      <path d="M0 24V14.4C0 6.6 4.2 1.6 12.6 0l1.2 3.1C9.4 4.4 7.3 7 7 10.6h6V24H0Zm18.2 0V14.4C18.2 6.6 22.4 1.6 30.8 0L32 3.1c-4.4 1.3-6.5 3.9-6.8 7.5h6V24H18.2Z" />
    </svg>
    <blockquote className="m-0 flex-1 text-[1.1875rem] leading-[1.45] tracking-[-0.005em] max-sm:text-[1.0625rem]">
      <p className="m-0">{t.quote}</p>
    </blockquote>
    <figcaption className="flex flex-wrap items-end justify-between gap-[0.75rem]">
      <span className="flex min-w-0 items-center gap-[0.875rem]">
        <span
          aria-hidden="true"
          className="grid size-[2.75rem] shrink-0 place-items-center rounded-full bg-accent-soft text-[0.875rem] font-medium tracking-[0.04em] ring-1 ring-accent/30"
        >
          {t.initials}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-[0.9375rem] font-medium">{t.name}</span>
          <span className="text-[0.8125rem] text-ink-muted">
            {t.role} · {t.company}
          </span>
        </span>
      </span>
      {t.project ? (
        <Link
          href={`/work#${t.project}`}
          draggable={false}
          className="shrink-0 whitespace-nowrap rounded-btn border border-hairline px-[0.75rem] py-[0.5rem] text-[0.75rem] leading-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          See the build <span aria-hidden="true">→</span>
          <span className="sr-only"> for {t.company}</span>
        </Link>
      ) : null}
    </figcaption>
  </figure>
);
