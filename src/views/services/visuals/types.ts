import type { ServiceVisual, ServiceVisualId } from "@/data/content/services";

/** Props every showcase visual takes. */
export interface VisualProps<K extends ServiceVisualId = ServiceVisualId> {
  visual: Extract<ServiceVisual, { kind: K }>;
  /** Its chapter is the open one and the stage is on screen — run the loop. */
  active: boolean;
  /** Progress through the chapter, 0 → 1, read per frame (never re-renders). */
  progress: () => number;
  /** Reduced motion or the robot form: render a still frame. */
  still: boolean;
}
