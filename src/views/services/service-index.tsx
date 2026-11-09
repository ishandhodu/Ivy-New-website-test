import Link from "next/link";

import type { ServicePage } from "@/data/content/service-pages";
import type { Service } from "@/data/content/services";

export interface ServiceIndexProps {
  eyebrow: string;
  heading: string;
  pages: readonly ServicePage[];
  services: readonly Service[];
}

/**
 * "Go deeper" — one plain link per service detail page, under the showcase
 * (ADR-0048). The pinned showcase is the experience; this is the crawlable,
 * keyboard-simple way into each service's full page. Same ruled header as the
 * automations index above it. No motion.
 */
export const ServiceIndex = ({ eyebrow, heading, pages, services }: ServiceIndexProps) => (
  <nav aria-labelledby="service-index-heading" className="mx-auto w-full max-w-[90rem] px-[2.5rem] pb-[7rem] max-sm:px-[1.25rem] max-sm:pb-[4.5rem]">
    <div className="grid grid-cols-12 gap-[2rem] border-b border-line pb-[3rem] max-md:grid-cols-1 max-sm:gap-[1rem] max-sm:pb-[2rem]">
      <p className="col-span-4 m-0 flex items-center gap-[0.75rem] text-[0.75rem] font-medium uppercase tracking-[0.18em] text-ink-muted max-md:col-span-1">
        <span aria-hidden="true" className="h-px w-[1.5rem] bg-accent" />
        {eyebrow}
      </p>
      <h2 id="service-index-heading" className="col-span-8 m-0 max-w-[22ch] text-[clamp(2rem,3.6vw,3.5rem)] font-normal leading-[1] tracking-[-0.03em] max-md:col-span-1">
        {heading}
      </h2>
    </div>
    <ul className="m-0 grid list-none grid-cols-3 gap-[1rem] p-0 pt-[3rem] max-lg:grid-cols-2 max-sm:grid-cols-1 max-sm:pt-[2rem]">
      {pages.map((p) => {
        const s = services.find((x) => x.id === p.serviceId);
        if (!s) return null;
        return (
          <li key={p.slug}>
            <Link
              href={`/services/${p.slug}`}
              className="flex h-full flex-col gap-[0.5rem] rounded-panel border border-line p-[1.5rem] hover:border-paper/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span className="text-[0.75rem] tabular-nums text-accent">{s.index}</span>
              <span className="text-[1.1875rem] font-medium">{s.title}</span>
              <span className="text-[0.9375rem] leading-relaxed text-ink-muted">{s.lead}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  </nav>
);
