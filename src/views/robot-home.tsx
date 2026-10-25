import Image from "next/image";

import { RobotProvider, RobotView } from "@/components/common/robot-view";
import { homeContent } from "@/data/mocks/home";
import { RobotRelease } from "@/views/home/robot-release";
import { SiteHeader } from "@/views/home/site-header";

const A = "/assets/showreel";
/** The hero card's gradient at rest, captured from the running shader. */
const GRADIENT = { desktop: "/assets/robot/hero-gradient-desktop.webp", mobile: "/assets/robot/hero-gradient-mobile.webp" };

/**
 * The home page as a robot gets it (D-016): the showreel's words at rest, in
 * the server HTML — no intro loader, no scroll stage, no WebGL.
 *
 * People's stage mounts only after hydration (`ShowreelStage`'s `mounted`
 * gate), so nothing below the header was ever in the document a crawler
 * reads. Here the hero card stands as it does when the loader lifts — the
 * gradient as a still, the stone image, the headline and the bottom block —
 * and every later act (marquee, Catalist cards, the sphere copy, the
 * portfolio, the closing CTA) is a plain section in the design's faces.
 */
export const RobotHome = () => {
  const c = homeContent;
  const bottom = c.hero.bottomBlock;
  return (
    <RobotProvider robot>
      <RobotView />
      <RobotRelease />
      <SiteHeader nav={c.nav} logo={c.logo} cta={c.headerCta} />
      <main>
        {/* The first screen: the hero card at rest. */}
        <section className="relative h-lvh w-full">
          <div className="absolute inset-[36px] overflow-hidden rounded-card bg-black text-white max-sm:inset-4">
            <picture>
              <source media="(min-width: 640px)" srcSet={GRADIENT.desktop} />
              <img src={GRADIENT.mobile} alt="" fetchPriority="high" decoding="sync" className="absolute inset-0 size-full object-cover" />
            </picture>
            <header className="absolute inset-0 z-[3] flex p-[40px] max-sm:p-5">
              <h1 className="flex flex-col items-start text-left text-[7vw] font-normal leading-[0.95] tracking-[-0.03em] text-white">
                {c.hero.lines.map((line, i) => (
                  <span key={i} className={i === 1 ? "opacity-40" : undefined}>{line}</span>
                ))}
              </h1>
            </header>
            <div className="absolute left-1/2 top-1/2 z-[6] h-[62vh] w-[min(90vw,46vh)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-slider shadow-2xl">
              <Image src={`${A}/stone.jpg`} alt="" fill sizes="64vmin" className="object-cover" priority />
            </div>
            {bottom && (
            <div className="absolute bottom-0 left-0 z-[6] flex w-full flex-col gap-6 p-[40px] font-light text-white max-sm:gap-4 max-sm:p-5">
              <div className="flex max-w-md flex-col gap-6 max-sm:gap-4">
                <p className="text-[16px] leading-relaxed opacity-90 max-sm:text-[14px]">{bottom.leftText}</p>
                <div className="flex items-center gap-4 max-sm:flex-col max-sm:items-stretch max-sm:gap-3">
                  <span className="inline-flex items-center justify-center rounded-btn border border-white/20 bg-white/10 px-8 py-3.5 text-[17px] leading-none max-sm:px-5 max-sm:py-3 max-sm:text-[15px]">See Pricing</span>
                  <span className="inline-flex items-center justify-center rounded-btn bg-white px-8 py-3.5 text-[17px] font-medium leading-none text-black max-sm:px-5 max-sm:py-3 max-sm:text-[15px]">Start Journey</span>
                </div>
              </div>
              <div className="my-2 h-[1px] w-full bg-white/30 max-sm:hidden" />
              <div className="flex w-full items-end justify-between max-sm:hidden">
                <span className="text-[14px] font-medium opacity-90">Trusted by 4000+ creatives</span>
                <p className="max-w-lg text-right text-[15px] leading-relaxed opacity-90">{bottom.rightText}</p>
              </div>
            </div>
            )}
          </div>
        </section>

        {/* The body is ink; the acts below the hero read on paper, as their panels do. */}
        <div className="bg-paper text-ink">
        <div className="mx-auto flex w-full max-w-[72rem] flex-col gap-24 px-6 py-24">
          <p className="flex flex-wrap gap-x-6 gap-y-2 text-[clamp(1.5rem,4vw,3rem)] leading-none tracking-[-0.03em]">
            {c.marquee.map((m) => <span key={m}>{m}</span>)}
          </p>

          <section aria-label="Catalist" className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-card bg-black p-8 text-white">
              <p className="text-sm opacity-70">{c.catalistDark.url}</p>
              <p className="mt-6 text-sm opacity-70">{c.catalistDark.pillLabel}</p>
              <p className="text-lg">{c.catalistDark.pillTitle}</p>
              <h2 className="mt-8 text-[2rem] leading-[1.05] tracking-[-0.03em]">
                {c.catalistDark.lead}<strong className="font-normal">{c.catalistDark.leadStrong}</strong>
              </h2>
            </div>
            <div className="rounded-card border border-black/10 p-8">
              <p className="text-sm opacity-80">{c.catalistLight.url}</p>
              <p className="mt-6 text-lg">{c.catalistLight.searchText}</p>
              <h2 className="mt-8 text-[2rem] leading-[1.05] tracking-[-0.03em]">
                {c.catalistLight.lead}<strong className="font-normal">{c.catalistLight.leadStrong}</strong>
              </h2>
            </div>
          </section>

          <section aria-labelledby="robot-sphere">
            <h2 id="robot-sphere" className="text-[clamp(2.5rem,7vw,6rem)] leading-[0.95] tracking-[-0.03em]">
              {c.sphere.headingTop} {c.sphere.headingBottom.join(" ")}
            </h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              {c.sphere.body.map((t) => <p key={t} className="text-lg leading-relaxed opacity-80">{t}</p>)}
            </div>
            <div className="mt-8 inline-block rounded-card bg-black p-8 text-white">
              <p className="text-sm opacity-70">{c.sphere.cardLabel} · {c.sphere.cardUrl}</p>
              <h3 className="mt-4 text-2xl">{c.sphere.cardHeading}</h3>
            </div>
          </section>

          <section aria-labelledby="robot-work">
            <h2 id="robot-work" className="sr-only">Selected work</h2>
            <ul className="grid gap-6 sm:grid-cols-3">
              {c.portfolio.items.map((item) => (
                <li key={item.title} className="rounded-card bg-black p-8 text-white">
                  <p className="text-sm opacity-70">{item.client} · {item.year}</p>
                  <h3 className="mt-4 text-[2.5rem] capitalize leading-[0.95] tracking-[-0.03em]">{item.title}</h3>
                  <p className="mt-3 text-sm opacity-80">{item.discipline}</p>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="robot-cta" className="rounded-card bg-black p-10 text-white">
            <h2 id="robot-cta" className="flex flex-col text-[clamp(2.5rem,7vw,6rem)] leading-[0.95] tracking-[-0.03em]">
              <span>{c.cta.heading}</span>
              <span className="opacity-40">{c.cta.headingFaded}</span>
            </h2>
            <p className="mt-6 max-w-md text-lg opacity-80">{c.cta.sub}</p>
            <a href={c.cta.href} className="mt-8 inline-flex rounded-btn bg-white px-8 py-3.5 text-[17px] font-medium text-black">{c.cta.button}</a>
          </section>
        </div>
        </div>
      </main>
    </RobotProvider>
  );
};
