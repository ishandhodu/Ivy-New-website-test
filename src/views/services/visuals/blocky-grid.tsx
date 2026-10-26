"use client";

import { BlockyGrid } from "@/components/3d/blocky-grid";

import type { VisualProps } from "./types";

/**
 * Web apps — "a plane that wakes where you touch it": the GetLayers Blocky
 * Grid field, glass tiles rising out of a black plane under the pointer
 * (a ghost cursor walks it between visits; a click sends a ripple).
 * Modular building blocks — the metaphor for real software.
 */
export const BlockyGridVisual = ({ active, still }: VisualProps<"blocky-grid">) => (
  <div aria-hidden="true" className="absolute inset-0">
    <BlockyGrid className="absolute inset-0 cursor-crosshair" active={active} still={still} />
    {/* Fade the far rows into the panel. */}
    <div className="pointer-events-none absolute inset-x-0 top-0 h-[22%] bg-linear-to-b from-surface to-transparent" />
  </div>
);
