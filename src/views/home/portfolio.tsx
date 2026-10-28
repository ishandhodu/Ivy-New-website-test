"use client";

import { animated, type SpringValue } from "@react-spring/web";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import type { PortfolioItem } from "@/data/content/home";
import { PHONE_QUERY, useMediaQuery } from "@/hooks/use-media-query";
import { useSceneFlag } from "@/hooks/use-scene-visibility";
import { portfolioTransform, pfTrackTransform } from "@/utils/showreel/timeline";

export interface PortfolioProps {
  p: SpringValue<number>;
  /** Visually hidden section heading (outline + screen readers). */
  heading: string;
  items: PortfolioItem[];
}

/**
 * A card's clip, the only thing that subscribes to the `portfolio` flag — a
 * flip mounts the videos without re-rendering the section around them. A card
 * without a recording shows its poster still instead. Phones get the phone-size
 * recording of the same site (it fills the portrait card); the query is read
 * only once the flag has mounted the clip, so desktop never fetches it.
 */
const PfVideo = ({ item }: { item: PortfolioItem }) => {
  const live = useSceneFlag("portfolio");
  const phone = useMediaQuery(PHONE_QUERY);
  if (!live) return null;
  const src = phone && item.videoMobile ? item.videoMobile : item.video;
  const poster = phone && item.posterMobile ? item.posterMobile : item.poster;
  const media = "absolute inset-0 z-0 size-full object-cover object-top [backface-visibility:hidden] [transform:translateZ(0)]";
  return src ? (
    <video className={media} src={src} poster={poster} autoPlay loop muted playsInline preload="auto" aria-hidden="true" />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element -- flag-gated still in a GPU-pinned card; next/image's wrapper adds a layer per card
    <img className={media} src={poster} alt="" aria-hidden="true" />
  );
};

const PfCard = ({ item }: { item: PortfolioItem }) => (
  // `translateZ(0)` + `backface-visibility:hidden` keep each card (and its video)
  // on a stable GPU layer so the horizontal track-pan is a pure composite — no
  // per-frame re-raster flicker as the cards slide.
  // Phones: a wider card at the phone recording's own 360:779 shape, centred in
  // the section, so the clip fills it instead of a sliver of a desktop capture.
  <article className="relative flex h-full w-[62vw] shrink-0 flex-col justify-between overflow-hidden rounded-pf bg-pf-card p-[3.5vmin] text-white [backface-visibility:hidden] [transform:translateZ(0)] max-sm:aspect-[360/779] max-sm:h-auto max-sm:max-h-full max-sm:w-[78vw] max-sm:p-[4.5vmin]">
    {/* Each clip is multi-MB; only mount it (so the browser fetches + autoplays)
        once the section is near, keeping it out of the initial page load. */}
    <PfVideo item={item} />
    {/* Scrim: keeps the tag line + title legible over any screen recording. */}
    <div aria-hidden="true" className="absolute inset-0 z-[1] bg-linear-to-b from-black/55 via-transparent to-black/65" />
    {/* All tags on one line: client · discipline · build time. */}
    <div className="relative z-[2] flex flex-wrap items-center gap-[1.4vmin] text-[1.7vmin] opacity-90 max-sm:gap-x-[1.8vmin] max-sm:gap-y-[0.6vmin] max-sm:text-[3vmin]">
      <span>{item.client}</span>
      <span aria-hidden="true" className="opacity-50">·</span>
      <span>{item.discipline}</span>
      <span aria-hidden="true" className="opacity-50">·</span>
      <span>Built in {item.days} days</span>
    </div>
    <div className="relative z-[2] flex items-end justify-between gap-[3vmin]">
      {/* Case title — same scale as the section H1s (hero / final block). */}
      <h3 className="m-0 max-w-[80%] text-[7vw] font-normal leading-[0.95] tracking-[-0.03em]">
        {item.title}
      </h3>
      <a
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        className="shrink-0 rounded-btn border border-hairline px-[2.4vmin] py-[1.4vmin] text-[1.8vmin] leading-none max-sm:px-[3.8vmin] max-sm:py-[3.8vmin] max-sm:text-[3.4vmin]"
      >
        Visit site <span aria-hidden="true">→</span>
        <span className="sr-only"> ({item.title}, opens in a new tab)</span>
      </a>
    </div>
  </article>
);

/**
 * Fixed portfolio section. Flies up from below, scrolls its client video cards
 * horizontally, then exits left with a scale-down — all scrubbed by the global
 * scroll spring. The aurora background counter-translates so it stays put while
 * the cards slide over it. Max horizontal pan is measured from the track.
 */
// `memo` so the stage's visibility re-renders don't re-render the portfolio
// (and reconcile its videos) when only an unrelated scene flag flips.
export const Portfolio = memo(({ p, heading, items }: PortfolioProps) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [maxPan, setMaxPan] = useState(0);

  // Stable interpolations — recreating them on the `maxPan` re-renders
  // would re-attach the transforms and flash the section for a frame.
  const sectionTransform = useMemo(() => p.to(portfolioTransform), [p]);
  const trackTransform = useMemo(
    () => p.to((v) => pfTrackTransform(v, maxPan)),
    [p, maxPan],
  );

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const update = () => {
      const vp = el.parentElement;
      if (!vp) return;
      const rightGap = (3 * Math.min(window.innerWidth, window.innerHeight)) / 100;
      const next = Math.max(0, el.scrollWidth - vp.clientWidth + rightGap);
      setMaxPan((prev) => (prev === next ? prev : next));
    };
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener("resize", update);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <animated.section
      className="fixed inset-0 z-40 flex flex-col overflow-hidden pb-[8vmin] pt-[9vmin] text-paper-alt will-change-transform"
      style={{ transform: sectionTransform }}
    >
      {/* No own background: the section sits on the shared pinned aurora behind
          the sticky stage (ADR-0018). No visible header — just the horizontally
          scrolling cards; the heading is for the outline + screen readers. */}
      <h2 className="sr-only">{heading}</h2>
      <div className="relative z-[1] min-h-0 flex-1 overflow-hidden">
        <animated.div
          ref={trackRef}
          className="flex h-full gap-[3vmin] pl-[3vmin] will-change-transform max-sm:items-center"
          style={{ transform: trackTransform }}
        >
          {items.map((item) => (
            <PfCard key={item.title} item={item} />
          ))}
        </animated.div>
      </div>
    </animated.section>
  );
});
Portfolio.displayName = "Portfolio";
