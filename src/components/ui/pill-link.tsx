"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Hover } from "@/components/animation/springs/hover";

export type PillLinkVariant = "ghost" | "solid" | "ink" | "paper";

export interface PillLinkProps {
  href: string;
  children: ReactNode;
  variant?: PillLinkVariant;
  /** Sizing (padding / text size) — placements differ (vmin on the showreel, rem elsewhere). */
  className?: string;
  /** Open in a new tab (external project links). */
  external?: boolean;
  /** Replace the current history entry instead of pushing one (the phone welcome screen). */
  replace?: boolean;
  /** Accessible name, when the visible label alone is too terse. */
  "aria-label"?: string;
}

/** Surface + ink per variant, and the hover wash laid over it. */
const SURFACE: Record<PillLinkVariant, { base: string; wash: string }> = {
  ghost: { base: "border border-white/20 bg-white/10 text-white backdrop-blur-md", wash: "bg-white" },
  solid: { base: "bg-white text-black", wash: "bg-black" },
  ink: { base: "bg-ink text-paper", wash: "bg-white" },
  paper: { base: "bg-paper text-ink", wash: "bg-black" },
};

/**
 * A real link styled as a button. The hover is a spring-driven wash (an
 * overlay fading 0 → 12 %), not a CSS transition — house rule. The label sits
 * above the wash with `pointer-events-none` so the wash element owns the
 * hover events. Internal routes use `next/link`; `external` opens a new tab.
 */
export const PillLink = ({
  href,
  children,
  variant = "ink",
  className = "",
  external = false,
  replace = false,
  "aria-label": ariaLabel,
}: PillLinkProps) => {
  const surface = SURFACE[variant];
  return (
    <Link
      href={href}
      replace={replace}
      aria-label={ariaLabel}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`relative isolate inline-flex items-center justify-center overflow-hidden rounded-btn leading-none ${surface.base} ${className}`}
    >
      <Hover
        tag="span"
        aria-hidden="true"
        from={{ opacity: 0 }}
        to={{ opacity: 0.12 }}
        config={{ tension: 300, friction: 28 }}
        className={`absolute inset-0 -z-10 ${surface.wash}`}
      />
      <span className="pointer-events-none">{children}</span>
    </Link>
  );
};
