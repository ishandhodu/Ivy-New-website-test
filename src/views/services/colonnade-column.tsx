"use client";

import { animated, type SpringValue } from "@react-spring/web";
import type { KeyboardEvent, PointerEvent } from "react";

import type { Service } from "@/data/content/services";

/** The open column's flex-grow against 1 for a closed one (GetLayers `colonnade`). */
export const GROW = 2.5;

/** `y` is the conveyor: 1 = parked below, 0 = in, -1 = gone out the top. */
export const slideY = (travel: number) => (v: number) => `translateY(${v * travel}%)`;

export interface ColonnadeColumnProps {
  service: Service;
  index: number;
  active: boolean;
  y: SpringValue<number>;
  open: SpringValue<number>;
  buttonId: string;
  panelId: string;
  titleTag: "h2" | "h3";
  buttonRef: (el: HTMLButtonElement | null) => void;
  onSelect: (i: number) => void;
  onKey: (e: KeyboardEvent<HTMLButtonElement>, i: number) => void;
  onHover: (e: PointerEvent<HTMLButtonElement>, i: number) => void;
}

/**
 * One chapter. `lg` up: a full-height column whose header button covers it
 * (index top, title bottom) over the sliding panel. Below: an accordion row
 * whose panel opens on the `0fr → 1fr` grid-row spring while its copy rises
 * on the same conveyor. One panel is always open (WAI-ARIA accordion: the open
 * header is `aria-disabled`).
 */
export const ColonnadeColumn = ({
  service,
  index,
  active,
  y,
  open,
  buttonId,
  panelId,
  titleTag: Title,
  buttonRef,
  onSelect,
  onKey,
  onHover,
}: ColonnadeColumnProps) => (
  <animated.li
    className="relative flex flex-col border-t border-line first:border-0 lg:min-w-0 lg:basis-0 lg:overflow-hidden lg:border-l lg:border-t-0"
    style={{ flexGrow: open.to((v) => 1 + (GROW - 1) * v) }}
  >
    {/* The single accent: a hairline drawn across the open column. */}
    <animated.span
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -top-px z-[3] h-px origin-left bg-accent lg:top-0"
      style={{ transform: open.to((v) => `scaleX(${v})`) }}
    />

    <Title className="m-0 font-normal lg:absolute lg:inset-0 lg:z-[2]">
      <button
        ref={buttonRef}
        id={buttonId}
        type="button"
        aria-expanded={active}
        aria-controls={panelId}
        aria-disabled={active || undefined}
        onClick={() => onSelect(index)}
        onFocus={() => onSelect(index)}
        onPointerEnter={(e) => onHover(e, index)}
        onKeyDown={(e) => onKey(e, index)}
        className="flex w-full cursor-pointer items-baseline gap-[1rem] py-[1.25rem] text-left outline-accent focus-visible:outline-2 focus-visible:-outline-offset-2 lg:h-full lg:flex-col lg:items-start lg:justify-between lg:gap-0 lg:px-[1.25rem] lg:py-[1.75rem]"
      >
        <span className={`w-[2rem] shrink-0 text-[0.75rem] tabular-nums tracking-[0.1em] lg:w-auto ${active ? "text-accent" : "text-ink-subtle"}`}>
          {service.index}
        </span>
        <span className="flex-1 hyphens-auto text-[1.25rem] leading-[1.05] tracking-[-0.02em] text-paper lg:flex-none">
          {service.title}
        </span>
        <OpenMark open={open} />
      </button>
    </Title>

    {/* `lg` up: the panel surface (the source's art layer) rides the conveyor
        across the whole column, under the index and title. */}
    <animated.span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1] hidden bg-surface bg-[radial-gradient(120%_70%_at_0%_0%,var(--accent-soft),transparent_70%)] lg:block"
      style={{ transform: y.to(slideY(101)) }}
    />

    {/* The copy rides the same conveyor in its own window between the index
        and the title, so text never slides across text. */}
    <animated.div
      id={panelId}
      role="region"
      aria-labelledby={buttonId}
      inert={!active}
      className="grid lg:absolute lg:inset-x-0 lg:bottom-[7.5rem] lg:top-[4.5rem] lg:z-[1] lg:block"
      style={{ gridTemplateRows: open.to((v) => `${v}fr`) }}
    >
      <div className="min-h-0 overflow-hidden lg:h-full">
        <animated.div className="lg:h-full lg:w-(--active-w)" style={{ transform: y.to(slideY(101)) }}>
          <div className="flex flex-col gap-[1.25rem] pb-[1.75rem] pl-[3rem] lg:h-full lg:justify-end lg:px-[1.25rem] lg:pb-0">
            <p className="m-0 max-w-[34ch] text-[1.25rem] leading-[1.3] tracking-[-0.01em] text-paper">{service.lead}</p>
            <ul className="m-0 flex list-none flex-col p-0">
              {service.points.map((point) => (
                <li key={point} className="border-t border-line py-[0.7rem] text-[0.9375rem] leading-[1.4] text-ink-muted">
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </animated.div>
      </div>
    </animated.div>
  </animated.li>
);

/** Accordion-only plus that springs to a minus while its row is open. */
const OpenMark = ({ open }: { open: SpringValue<number> }) => (
  <span aria-hidden="true" className="relative size-[0.75rem] shrink-0 self-center lg:hidden">
    <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-paper" />
    <animated.span
      className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-paper"
      style={{ transform: open.to((v) => `scaleY(${1 - v})`) }}
    />
  </span>
);
