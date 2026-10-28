"use client";

import { create } from "zustand";

/**
 * What the homepage showreel needs before its first scroll: its five WebGL
 * scenes (each named on its `<Prewarm>`) and the camera-flight tiles (the
 * stage decodes them).
 */
export const STAGE_PARTS = ["hero-gradient", "glass-leaf", "aurora", "sphere", "target", "tiles"] as const;
export type StagePart = (typeof STAGE_PARTS)[number];

/**
 * Which parts of the homepage stage are warm: a scene once its programs are
 * compiled and one frame is drawn (or it has failed, so nothing waits on it),
 * the tiles once decoded. The phone intro loader holds its curtain until every
 * part is, so the first scroll never lands on a stage that is still
 * downloading, decoding and compiling. Same store shape as
 * `use-scene-visibility.ts`.
 */
export interface StageWarmState {
  warm: Partial<Record<StagePart, true>>;
}

export const useStageWarm = create<StageWarmState>(() => ({ warm: {} }));

/** Called once per part; later calls are no-ops. */
export const markStageWarm = (part: StagePart): void => {
  const { warm } = useStageWarm.getState();
  if (warm[part]) return;
  useStageWarm.setState({ warm: { ...warm, [part]: true } });
};

/** How many of the stage's parts are warm (0 to `STAGE_PARTS.length`). */
export const useStageWarmCount = (): number => useStageWarm((s) => Object.keys(s.warm).length);
