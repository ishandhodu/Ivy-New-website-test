"use client";

import { create } from "zustand";

import { tourHandoff } from "@/utils/showreel/timeline";

/**
 * Homepage tour state, as a store rather than the stage's state — the same
 * shape as `use-scene-visibility.ts`: the stage's scroll frame writes the flag,
 * and only the leaf that reads it (`TourHandoff`) re-renders when it flips.
 */
export interface TourState {
  /** The visitor has reached the final block — point them at the other pages. */
  handoff: boolean;
}

export const useTour = create<TourState>(() => ({ handoff: false }));

/** Called from the scroll frame; commits only when the flag flips. */
export const updateTourHandoff = (progress: number): void => {
  const handoff = tourHandoff(progress);
  if (handoff !== useTour.getState().handoff) useTour.setState({ handoff });
};
