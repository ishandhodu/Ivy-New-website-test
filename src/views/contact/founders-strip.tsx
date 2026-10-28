"use client";

import { Inview } from "@/components/animation/springs/in-view";
import type { Founder } from "@/data/content/site-links";
import { useMotionOff } from "@/hooks/animation/use-motion-off";

export interface FoundersStripProps {
  founders: Founder[];
  heading: string;
  lede: string;
}

/**
 * "Who you'll talk to" — the two founders' looping portrait clips (from
 * ivy-dev.com) with name, role, focus and a direct email. Under reduced motion
 * the clips don't autoplay; the poster frame stands in.
 */
export const FoundersStrip = ({ founders, heading, lede }: FoundersStripProps) => {
  const still = useMotionOff();
  return (
    <section aria-labelledby="founders-heading" className="mx-auto grid w-full max-w-[90rem] grid-cols-12 gap-[2rem] px-[2.5rem] py-[7rem] max-md:grid-cols-1 max-sm:px-[1.25rem] max-sm:py-[4.5rem]">
      <div className="col-span-4 flex flex-col gap-[1rem] max-md:col-span-1">
        <h2 id="founders-heading" className="m-0 text-[clamp(2rem,3.6vw,3.5rem)] font-normal leading-[0.95] tracking-[-0.03em]">
          {heading}
        </h2>
        <p className="m-0 max-w-[34ch] text-[1.0625rem] leading-relaxed text-ink-muted">{lede}</p>
      </div>
      <ul className="col-span-8 m-0 grid list-none grid-cols-2 gap-[1.5rem] p-0 max-md:col-span-1 max-sm:gap-[0.75rem]">
        {founders.map((f, i) => (
          <Inview
            key={f.email}
            tag="li"
            mode="once"
            from={{ opacity: 0, transform: "translateY(32px)" }}
            to={{ opacity: 1, transform: "translateY(0px)" }}
            delayIn={i * 120}
            className="flex flex-col overflow-hidden rounded-panel border border-line bg-surface"
          >
            <div className="relative aspect-[4/5] w-full overflow-hidden bg-ink max-sm:aspect-[3/4]">
              <video
                className="absolute inset-0 size-full object-cover object-top"
                src={f.video}
                poster={f.poster}
                autoPlay={!still}
                loop
                muted
                playsInline
                preload="metadata"
                aria-label={`${f.name}, ${f.role}`}
              />
              <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-transparent" />
            </div>
            <div className="flex flex-col gap-[0.35rem] p-[1.5rem] max-sm:gap-[0.25rem] max-sm:p-[0.875rem]">
              <h3 className="m-0 text-[1.375rem] font-normal tracking-[-0.01em] max-sm:text-[1.0625rem]">{f.name}</h3>
              <p className="m-0 text-[0.875rem] uppercase tracking-[0.14em] text-ink-subtle max-sm:text-[0.625rem]">{f.role}</p>
              <p className="m-0 text-[0.9375rem] text-ink-muted max-sm:text-[0.8125rem] max-sm:leading-[1.35]">{f.focus}</p>
              <a href={`mailto:${f.email}`} className="mt-[0.75rem] self-start text-[0.9375rem] underline underline-offset-4 max-sm:mt-[0.5rem] max-sm:break-all max-sm:text-[0.75rem]">
                {f.email}
              </a>
            </div>
          </Inview>
        ))}
      </ul>
    </section>
  );
};
