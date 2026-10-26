"use client";

import type { ReactNode } from "react";

import { Hover } from "@/components/animation/springs/hover";

export interface CarouselButtonProps {
  /** Accessible name — the button is icon-only. */
  label: string;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}

/**
 * Round glass control for the /work carousels (prev / next / pause). The
 * hover is a spring-driven paper wash (0 → 14 %), not a CSS transition.
 */
export const CarouselButton = ({ label, onClick, children, className = "" }: CarouselButtonProps) => (
  <button
    type="button"
    aria-label={label}
    onClick={onClick}
    className={`relative isolate grid size-12 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full border border-line bg-white/5 text-paper backdrop-blur-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent max-sm:size-11 ${className}`}
  >
    <Hover
      tag="span"
      aria-hidden="true"
      from={{ opacity: 0 }}
      to={{ opacity: 0.14 }}
      config={{ tension: 300, friction: 28 }}
      className="absolute inset-0 -z-10 bg-paper"
    />
    <span className="pointer-events-none">{children}</span>
  </button>
);

export type CarouselGlyphKind = "prev" | "next" | "pause" | "play";

const GLYPH: Record<CarouselGlyphKind, string> = {
  prev: "m14.5 6-6 6 6 6",
  next: "m9.5 6 6 6-6 6",
  pause: "M9 6.5v11M15 6.5v11",
  play: "M8.5 6.2v11.6L17.5 12z",
};

/** Stroke glyph for a carousel control. Inherits colour. */
export const CarouselGlyph = ({ kind }: { kind: CarouselGlyphKind }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    className="size-[1.125rem]"
  >
    <path d={GLYPH[kind]} />
  </svg>
);
