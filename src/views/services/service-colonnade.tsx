"use client";

import { animated, easings, SpringValue } from "@react-spring/web";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

import type { Service } from "@/data/content/services";
import { useMotionOff } from "@/hooks/animation/use-motion-off";
import { fadeMask } from "@/utils/animation/fade-mask";
import { ColonnadeColumn, GROW, slideY } from "@/views/services/colonnade-column";

export interface ServiceColonnadeProps {
  services: Service[];
  /** Level of each service title: `h2` straight under the page `<h1>` (default), `h3` inside a titled section. */
  titleTag?: "h2" | "h3";
}

/** The source's `--slide` (900 ms) on `cubic-bezier(.76,0,.18,1)` — a heavy ease-in-out. */
const SLIDE = { duration: 900, easing: easings.easeInOutQuart };
/** Columns (and hover-to-open) from Tailwind `lg` up; below it the strip is an accordion. */
const COLUMNS_QUERY = "(min-width: 64rem)";

const headMask = (v: number) => fadeMask(1 - Math.min(1, Math.abs(v)));

interface Slide {
  y: SpringValue<number>;
  open: SpringValue<number>;
}

/**
 * One conveyor (`y`) + width (`open`) pair per column, as standalone spring
 * values driven imperatively — not `useSprings`: this react-spring build
 * replays a hook's initial update on every commit, which would snap the strip
 * back to its first column each time `active` re-renders it.
 */
const useSlides = (n: number): Slide[] => {
  const slides = useMemo(
    () =>
      Array.from({ length: n }, (_, i) => ({
        y: new SpringValue(i === 0 ? 0 : 1, { config: SLIDE }),
        open: new SpringValue(i === 0 ? 1 : 0, { config: SLIDE }),
      })),
    [n],
  );
  useEffect(
    () => () =>
      slides.forEach((slide) => {
        slide.y.stop();
        slide.open.stop();
      }),
    [slides],
  );
  return slides;
};

/**
 * Services as a row of chapter columns (GetLayers section `colonnade`). Opening
 * a column slides its panel UP into view while the previous one slides UP and
 * out the top — one continuous conveyor ("one in one"). The big headline swaps
 * on the same conveyor and the open column widens. Hover (mouse), focus, click
 * or the arrow keys open a column; below `lg` it is a stacked accordion.
 */
export const ServiceColonnade = ({ services, titleTag = "h2" }: ServiceColonnadeProps) => {
  const uid = useId();
  const still = useMotionOff();
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const slides = useSlides(services.length);

  const select = useCallback(
    (next: number) => {
      const prev = activeRef.current;
      const incoming = slides[next];
      const outgoing = slides[prev];
      if (next === prev || !incoming || !outgoing) return;
      activeRef.current = next;
      setActive(next);
      // The incoming panel always enters travelling upward: if it is still on
      // its way out of the top, snap it back below first.
      incoming.y.set(1);
      incoming.y.start({ to: 0, immediate: still });
      incoming.open.start({ to: 1, immediate: still });
      outgoing.open.start({ to: 0, immediate: still });
      outgoing.y.start({ to: -1, immediate: still }).then(() => {
        // The silent reset: once it has left through the top, park it below
        // again without animating, so it never ping-pongs back down.
        if (outgoing.y.goal === -1 && !outgoing.y.isAnimating) outgoing.y.set(1);
      });
    },
    [slides, still],
  );

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = services.length;
    const keys: Record<string, number> = {
      ArrowRight: (i + 1) % n,
      ArrowDown: (i + 1) % n,
      ArrowLeft: (i - 1 + n) % n,
      ArrowUp: (i - 1 + n) % n,
      Home: 0,
      End: n - 1,
    };
    const to = keys[e.key];
    if (to === undefined) return;
    e.preventDefault();
    buttons.current[to]?.focus(); // focus opens it
  };

  const onHover = (e: PointerEvent<HTMLButtonElement>, i: number) => {
    // Hover only drives the column strip; on the accordion it would reflow the rows under the pointer.
    if (e.pointerType === "mouse" && window.matchMedia(COLUMNS_QUERY).matches) select(i);
  };

  if (services.length === 0) return null;

  // The panel copy is laid out at the OPEN column's width (GROW of the strip's
  // flex total) so it never reflows while the column widens — it is clipped.
  const strip = { "--active-w": `calc(100cqw * ${GROW / (services.length - 1 + GROW)})` } as CSSProperties;

  return (
    <div className="mx-auto w-full max-w-[90rem] px-[2.5rem] py-[6rem] max-sm:px-[1.25rem] max-sm:py-[4rem]">
      {/* Headline stack — the open chapter's title, big, on the same conveyor.
          Decorative echo of the column titles, so hidden from the outline. */}
      <div aria-hidden="true" className="hidden overflow-hidden pb-[2.5rem] lg:grid">
        {services.map((service, i) => (
          <animated.p
            key={service.id}
            className="m-0 text-[5rem] font-normal leading-[0.95] tracking-[-0.03em] text-paper [grid-area:1/1]"
            style={{
              transform: slides[i].y.to(slideY(112)),
              maskImage: slides[i].y.to(headMask),
              WebkitMaskImage: slides[i].y.to(headMask),
            }}
          >
            {service.title}
          </animated.p>
        ))}
      </div>

      <ul className="@container m-0 flex list-none flex-col border-y border-line p-0 lg:h-[40rem] lg:flex-row" style={strip}>
        {services.map((service, i) => (
          <ColonnadeColumn
            key={service.id}
            service={service}
            index={i}
            active={active === i}
            y={slides[i].y}
            open={slides[i].open}
            buttonId={`${uid}-button-${i}`}
            panelId={`${uid}-panel-${i}`}
            titleTag={titleTag}
            buttonRef={(el) => {
              buttons.current[i] = el;
            }}
            onSelect={select}
            onKey={onKey}
            onHover={onHover}
          />
        ))}
      </ul>
    </div>
  );
};
