"use client";

import { useInView } from "@react-spring/web";
import { useCallback, useRef } from "react";

import { SpiralNetwork } from "@/components/3d/lazy";
import { ProgressTrigger } from "@/components/animation/springs/progress-trigger";
import { PillLink } from "@/components/ui/pill-link";
import { Appear } from "@/components/ui/appear";
import { TextReveal } from "@/components/ui/text-reveal";

export interface ServicesHeroProps {
  eyebrow: string;
  heading: string;
  headingFaded: string;
  lede: string;
  cta: { label: string; href: string };
  /** How many services follow — the index numeral, e.g. "06". */
  count: number;
}

/**
 * `/services` hero — GetLayers composition `negantropy-void` over the GetLayers
 * scene "Spiral Network": the scene owns a pinned viewport while the track
 * scrolls (the camera dives into the web), the oversized `<h1>` anchors
 * bottom-left with its eyebrow, an index + lede + outlined CTA anchor
 * bottom-right, and a scroll cue sits bottom-centre.
 */
export const ServicesHero = ({ eyebrow, heading, headingFaded, lede, cta, count }: ServicesHeroProps) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const getProgress = useCallback(() => progress.current, []);
  const [viewRef, inView] = useInView({ rootMargin: "0px" });

  return (
    <section aria-labelledby="services-heading" ref={trackRef} className="relative h-[220lvh]">
      <div ref={viewRef} className="sticky top-0 h-lvh overflow-hidden">
        <SpiralNetwork className="absolute inset-0" progress={getProgress} active={inView} />
        {/* Scrim: the copy sits in the bottom corners, over the scene. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/90 via-black/20 to-black/30" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-linear-to-t from-black/85 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 grid grid-cols-12 items-end gap-[2rem] px-[2.5rem] pb-[2.5rem] max-md:grid-cols-1 max-sm:px-[1.25rem] max-sm:pb-[1.5rem]">
          <div className="col-span-8 flex flex-col gap-[1.25rem] max-md:col-span-1">
            <h1 id="services-heading" className="m-0 flex flex-col text-[clamp(3rem,7vw,8.5rem)] font-normal leading-[0.9] tracking-[-0.04em]">
              <TextReveal tag="span" className="block" delayIn={120}>{heading}</TextReveal>
              <TextReveal tag="span" className="block opacity-40" delayIn={320}>{headingFaded}</TextReveal>
            </h1>
            <Appear delay={500} y={12} blur={6}>
              <p className="m-0 flex items-center gap-[0.75rem] text-[0.75rem] font-medium uppercase tracking-[0.2em] text-ink-subtle">
                <span aria-hidden="true">[</span>
                <span aria-hidden="true" className="h-px w-[2rem] bg-accent" />
                {eyebrow}
                <span aria-hidden="true">]</span>
              </p>
            </Appear>
          </div>

          <Appear delay={620} y={16} blur={8} className="col-span-4 flex flex-col items-end gap-[1.25rem] text-right max-md:col-span-1 max-md:items-start max-md:text-left">
            <p className="m-0 flex items-center gap-[0.75rem] text-[0.75rem] uppercase tracking-[0.2em] text-ink-subtle">
              <span>( {String(count).padStart(2, "0")} )</span>
              <span aria-hidden="true" className="h-px w-[3rem] bg-line" />
              <span>disciplines</span>
            </p>
            <p className="m-0 max-w-[36ch] text-[1.0625rem] leading-relaxed text-ink-muted">{lede}</p>
            <PillLink href={cta.href} variant="ghost" className="px-[1.75rem] py-[0.95rem] text-[1rem]">
              {cta.label}
            </PillLink>
          </Appear>
        </div>

        <div aria-hidden="true" className="absolute bottom-[2.5rem] left-1/2 flex -translate-x-1/2 flex-col items-center gap-[0.5rem] text-[0.6875rem] uppercase tracking-[0.2em] text-ink-subtle max-md:hidden">
          <span className="h-[2.5rem] w-px bg-line" />
          scroll
        </div>
      </div>

      {/* The track's 0 → 1 progress drives the camera dive (read per frame). */}
      <ProgressTrigger
        tag="span"
        trigger={trackRef as React.RefObject<HTMLElement>}
        start="top top"
        end="bottom bottom"
        className="hidden"
        frameInterval={0}
        onChange={({ progress: p }: { progress: number }) => {
          progress.current = p;
        }}
      />
    </section>
  );
};
