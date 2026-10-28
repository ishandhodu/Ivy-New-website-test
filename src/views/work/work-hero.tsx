"use client";

import { useInView } from "@react-spring/web";

import { DemiluneGradient } from "@/components/3d/lazy";
import { Appear } from "@/components/ui/appear";
import { PillLink } from "@/components/ui/pill-link";
import { TextReveal } from "@/components/ui/text-reveal";

export interface WorkHeroProps {
  heading: string;
  headingFaded: string;
  body: string;
  cta: { label: string; href: string };
  secondary?: { label: string; href: string };
}

/**
 * `/work` hero — GetLayers composition `gring-x-hero` over the GetLayers
 * gradient "Demilune" (a violet light the cursor carries): headline high-left,
 * an open centre for the light, and a ruled bottom band — body + CTAs left.
 * (The band's metric grid was dropped 2026-10-25 at the owner's request.)
 */
export const WorkHero = ({ heading, headingFaded, body, cta, secondary }: WorkHeroProps) => {
  const [ref, inView] = useInView({ rootMargin: "0px" });
  return (
    <section ref={ref} aria-labelledby="work-heading" className="relative flex min-h-lvh flex-col justify-between overflow-hidden px-[2.5rem] pb-[2.5rem] pt-[8rem] max-sm:min-h-[78svh] max-sm:px-[1.25rem] max-sm:pb-[1.5rem] max-sm:pt-[6.5rem]">
      <DemiluneGradient className="absolute inset-0 -z-0" active={inView} />

      <h1 id="work-heading" className="relative z-[1] m-0 flex max-w-[14ch] flex-col text-[clamp(3rem,7.4vw,8.75rem)] font-normal leading-[0.9] tracking-[-0.04em]">
        <TextReveal tag="span" className="block" delayIn={120}>{heading}</TextReveal>
        <TextReveal tag="span" className="block opacity-40" delayIn={320}>{headingFaded}</TextReveal>
      </h1>

      <div className="relative z-[1] mt-[4rem] grid grid-cols-12 items-end gap-[2rem] border-t border-line pt-[2rem] max-md:grid-cols-1">
        <Appear delay={480} y={16} blur={8} className="col-span-6 flex flex-col gap-[1.5rem] max-md:col-span-1">
          <p className="m-0 max-w-[44ch] text-[1.0625rem] leading-relaxed text-ink-muted">{body}</p>
          <div className="flex flex-wrap items-center gap-[1.5rem]">
            <PillLink href={cta.href} variant="paper" className="px-[1.75rem] py-[1rem] text-[1rem] font-medium">
              {cta.label}
            </PillLink>
            {secondary && (
              <a href={secondary.href} className="text-[1rem] underline underline-offset-4">
                {secondary.label}
              </a>
            )}
          </div>
        </Appear>
      </div>
    </section>
  );
};
