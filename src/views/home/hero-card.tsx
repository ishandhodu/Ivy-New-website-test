"use client";

import Image from "next/image";
import { memo, useEffect } from "react";
import { animated, useSpring, to, type SpringValue } from "@react-spring/web";
import { GlassLeaf, HeroGradient } from "@/components/3d/lazy";
import { PillLink } from "@/components/ui/pill-link";
import type { ShowreelContent } from "@/data/content/home";
import { useSceneFlag } from "@/hooks/use-scene-visibility";
import type { ShowreelGeo } from "@/utils/showreel/geometry";
import { ScrollLetters } from "@/views/home/scroll-letters";
import {
  heroLetterStyle,
  heroSlidePan,
  templatesLetterStyle,
  heroSliderWidth,
  heroSliderHeight,
  heroSliderMask,
  heroTiltFade,
  heroContentFade,
  card1Width,
  card1Height,
} from "@/utils/showreel/timeline";

/**
 * The hero's gradient, the only thing that subscribes to the `hero` flag (a
 * flip no longer re-renders the card and rebuilds its letters' interpolations).
 * The card's width/height are scrubbed through phase 1, so the gradient's
 * buffer is held at the card's size at rest — its largest — and drawn over the
 * live card (`bufferSize`).
 */
const HERO_BUFFER = { width: card1Width(0), height: card1Height(0) };
const HeroCanvas = () => (
  <HeroGradient className="absolute inset-0 z-[1]" active={useSceneFlag("hero")} bufferSize={HERO_BUFFER} />
);

/**
 * The glass ivy leaf in the image card (it replaced the stone still). Its own
 * subscriber to the `hero` flag, like the gradient. The canvas is held at a
 * FIXED size — the larger of the card's rest and flipped boxes — and centred,
 * so the card's scroll-scrubbed resize only crops it; a canvas that followed
 * the card would re-allocate its buffers every frame of the flip.
 */
const HeroLeaf = () => (
  <GlassLeaf
    className="absolute left-1/2 top-1/2 h-[max(62vh,46vmin)] w-[max(min(90vw,46vh),66vmin)] -translate-x-1/2 -translate-y-1/2"
    active={useSceneFlag("hero")}
  />
);

type HeroContent = ShowreelContent["hero"];

export interface HeroCardProps {
  p: SpringValue<number>;
  lines: HeroContent["lines"];
  templatesTitle: HeroContent["templatesTitle"];
  /** `front`: the image card's still (the glass leaf's poster); `rotated`: its face once flipped into the carousel. */
  images: HeroContent["images"];
  bottomBlock?: HeroContent["bottomBlock"];
  /** Active responsive geometry — the leaf card's rest offset (`heroLeafXVw`). */
  geo: ShowreelGeo;
}

/**
 * Hero card (carousel slot 1). Mesh-gradient shader background, a headline that
 * descends + blurs out on scroll, and a paired image card that floats **over**
 * the headline with a cursor-reactive 3D perspective tilt — then pans + grows to
 * cover the card as it flips into the carousel. All scroll motion is driven by
 * the global spring `p`; the tilt is its own pointer-driven spring.
 */
// `memo` so the stage's visibility re-renders (when an unrelated scene flag
// flips) don't re-render the hero and re-create its springs.
export const HeroCard = memo(({ p, lines, templatesTitle, images, bottomBlock, geo }: HeroCardProps) => {
  // Cursor-reactive tilt: a spring eased toward the pointer position (mapped
  // from the window). Faded out by `heroTiltFade(p)` as the card flips away.
  const [tilt, tiltApi] = useSpring(() => ({
    rx: 0,
    ry: 0,
    config: { tension: 120, friction: 20 },
  }));

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1; // -1 … 1
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      tiltApi.start({ rx: -ny * 9, ry: nx * 12 });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [tiltApi]);

  const mask = p.to(heroSliderMask);

  return (
    <div className="relative size-full overflow-hidden rounded-card bg-black">
      <HeroCanvas />

      {/* Headline — top-left, sized + tracked to match the marquee. Letters
          descend + blur out on scroll (soft, no hard clip); the whole block also
          fades on scroll so the hero copy clears cleanly (no layout shift — it's
          absolutely positioned). Sits BELOW the image card. */}
      <animated.header
        className="pointer-events-none absolute inset-0 z-[3] flex p-[40px] max-sm:p-5 max-sm:pt-[3.5rem]"
        style={{ opacity: p.to(heroContentFade) }}
      >
        <h1 className="flex flex-col items-start text-left text-[7vw] font-normal leading-[0.95] tracking-[-0.03em] text-white">
          {lines.map((line, i) => (
            <span key={i} className={i === 1 ? "opacity-40" : undefined}>
              <ScrollLetters text={line} p={p} styleFn={heroLetterStyle} />
            </span>
          ))}
        </h1>
      </animated.header>

      {/* "See what we've built" — centred + counter-rotated so it reads upright
          once the card flips 90°. Animates in late in phase 1. Sits ABOVE the
          image card (z-[7] > z-[6]) so it stays legible over the green carousel
          face; a drop shadow keeps it readable on the bright image. */}
      <div className="pointer-events-none absolute inset-0 z-[7] flex items-center justify-center">
        <h2 className="text-center text-[3.6vmin] font-normal leading-tight text-white drop-shadow-lg [transform:rotate(-90deg)]">
          <ScrollLetters text={templatesTitle} p={p} styleFn={(prog, i) => templatesLetterStyle(prog, i)} />
        </h2>
      </div>

      {/* Image card — sits right of the headline at rest (`heroLeafXVw`,
          desktop) with a cursor-driven 3D tilt (perspective parent) and
          feathered edges that melt into the gradient. Eases back to centre,
          hardens, pans left + grows to fully cover the card so the hero shader
          is hidden in the final (carousel) state. */}
      <div className="pointer-events-none absolute inset-0 z-[6] [perspective:1400px]">
        <animated.div
          className="absolute left-1/2 top-1/2 overflow-hidden rounded-slider will-change-transform"
          style={{
            width: p.to(heroSliderWidth),
            height: p.to(heroSliderHeight),
            transform: to([p, tilt.rx, tilt.ry], (pv, rx, ry) => {
              const f = heroTiltFade(pv);
              // A number, not `var(--sr-hero-leaf-x)`: react-spring resolves a
              // var() in an animated string once, from the stylesheet default.
              return `translate(calc(-50% + ${geo.heroLeafXVw * f}vw), -50%) rotateX(${rx * f}deg) rotateY(${ry * f}deg)`;
            }),
            maskImage: mask,
            WebkitMaskImage: mask,
            maskComposite: "intersect",
            WebkitMaskComposite: "source-in",
          }}
        >
          <animated.div
            className="absolute inset-0"
            style={{ transform: p.to((v) => `translateX(${heroSlidePan(v)}%)`) }}
          >
            {/* A still of the leaf: the LCP image (preloaded by the view), shown
                until the canvas draws its first frame over it. */}
            <Image src={images.front} alt="" fill sizes="64vmin" className="object-cover" priority />
            <HeroLeaf />
          </animated.div>
          <animated.div
            className="absolute left-full top-0 size-full overflow-hidden"
            style={{ transform: p.to((v) => `translateX(${heroSlidePan(v)}%)`) }}
          >
            {/* The card flips 90°, so this image is counter-rotated to read
                upright; scale(1.65) > the card's aspect ratio guarantees it
                covers the rotated frame with no shader/black gap at the edges. */}
            <Image
              src={images.rotated}
              alt=""
              fill
              sizes="66vmin"
              className="object-cover [transform:rotate(-90deg)_scale(1.65)]"
            />
          </animated.div>
        </animated.div>
      </div>

      {/* Bottom Content Block — fades out on scroll with the rest of the hero
          copy (absolutely positioned → no layout shift). */}
      {bottomBlock && (
        <animated.div
          className="pointer-events-none absolute bottom-0 left-0 w-full p-[40px] max-sm:p-5 z-[6] flex flex-col gap-6 max-sm:gap-4 text-white font-light"
          style={{ opacity: p.to(heroContentFade) }}
        >
          <div className="flex flex-col gap-6 max-sm:gap-4 max-w-md pointer-events-auto">
            <p data-scroll-cue-copy className="opacity-90 leading-relaxed text-[16px] max-sm:text-[14px]">
              {bottomBlock.leftText}
            </p>
            <div data-scroll-cue-anchor className="flex items-center gap-4 max-sm:flex-col max-sm:items-stretch max-sm:gap-3">
              {bottomBlock.links.map((link) => (
                <PillLink
                  key={link.href}
                  href={link.href}
                  variant={link.variant}
                  className={`px-8 py-3.5 text-[17px] max-sm:px-5 max-sm:py-3 max-sm:text-[15px] ${link.variant === "solid" ? "font-medium" : ""}`}
                >
                  {link.label}
                </PillLink>
              ))}
            </div>
          </div>

          {/* Divider + social-proof row — desktop/tablet only. On a phone the card
              is too narrow for this second row, so it's dropped to keep the hero
              copy + buttons clean (they fade out on scroll anyway). */}
          <div className="w-full h-[1px] bg-white/30 my-2 max-sm:hidden" />

          <div className="flex justify-between items-end w-full max-sm:hidden">
            <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md border border-white/20 rounded-full py-1.5 pl-2 pr-4 pointer-events-auto">
              {/* Initials chips — local, no third-party avatar service. */}
              <ul className="flex -space-x-2">
                {bottomBlock.avatars.map((a) => (
                  <li
                    key={a.initials}
                    title={a.label}
                    className="flex size-8 items-center justify-center rounded-full border border-white/20 bg-ink text-[11px] font-medium tracking-[0.04em] text-paper"
                  >
                    <span aria-hidden="true">{a.initials}</span>
                    <span className="sr-only">{a.label}</span>
                  </li>
                ))}
              </ul>
              <span className="text-[14px] font-medium opacity-90 pr-2">{bottomBlock.trustLine}</span>
            </div>
            <p className="max-w-lg opacity-90 leading-relaxed text-right text-[15px] pointer-events-auto">
              {bottomBlock.rightText}
            </p>
          </div>
        </animated.div>
      )}
    </div>
  );
});
HeroCard.displayName = "HeroCard";
