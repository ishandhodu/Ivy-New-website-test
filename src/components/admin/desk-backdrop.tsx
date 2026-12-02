import { DeskBackdropScene } from "./desk-backdrop-scene";

/**
 * The desk's backdrop layer (ADR-0050), fixed behind every desk page so it
 * covers the whole scroll height: near-black, a CSS ivy/ocean poster, the
 * optional live Cynosure field (desktop only), a veil that keeps contrast,
 * and a faint grain. Inert — `aria-hidden`, no pointer events, and nothing a
 * page waits for. `scene={false}` on pages that run their own WebGL (sign-in).
 */
export const DeskBackdrop = ({ scene = true }: { scene?: boolean }) => (
  <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-desk-bg">
    <div className="absolute inset-0 bg-[image:var(--desk-poster)]" />
    {scene ? <DeskBackdropScene /> : null}
    <div className="absolute inset-0 bg-[image:var(--desk-veil)] opacity-80" />
    <div className="absolute inset-0 bg-[image:var(--desk-grain)] opacity-[0.04] mix-blend-overlay" />
  </div>
);
