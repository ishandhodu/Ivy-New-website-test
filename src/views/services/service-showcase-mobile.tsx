"use client";

import { useInView } from "@react-spring/web";
import { useCallback, useRef, type RefObject } from "react";

import { ProgressTrigger } from "@/components/animation/springs/progress-trigger";
import type { ServiceVisual } from "@/data/content/services";
import { ServiceVisualView } from "@/views/services/visuals";

export interface MobileVisualProps {
  visual: ServiceVisual;
  index: string;
  still: boolean;
}

/**
 * A chapter's visual on phones and small tablets, under its copy: a ~70vh
 * panel whose visual mounts only while the panel is on screen (one live
 * visual at a time as you scroll) and reads the panel's pass through the
 * viewport as its chapter progress.
 */
export const MobileVisual = ({ visual, index, still }: MobileVisualProps) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const getProgress = useCallback(() => progress.current, []);
  const [viewRef, inView] = useInView({ rootMargin: "0px" });

  return (
    <div
      ref={(el) => {
        panelRef.current = el;
        viewRef.current = el;
      }}
      className="relative mt-[0.5rem] h-[70svh] overflow-hidden rounded-panel border border-line bg-surface"
    >
      {inView && <ServiceVisualView visual={visual} active progress={getProgress} still={still} />}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-[1.25rem] top-[1rem] z-[2] flex justify-between text-[0.6875rem] uppercase tracking-[0.2em] text-ink-subtle">
        <span>( {index} )</span>
        <span className="flex items-center gap-[0.5rem]">
          <span className="size-[0.375rem] rounded-full bg-accent" />
          {visual.hint}
        </span>
      </div>
      <ProgressTrigger
        tag="span"
        trigger={panelRef as RefObject<HTMLElement>}
        start="top bottom"
        end="bottom top"
        frameInterval={0}
        className="hidden"
        onChange={({ progress: p }: { progress: number }) => {
          progress.current = p;
        }}
      />
    </div>
  );
};
