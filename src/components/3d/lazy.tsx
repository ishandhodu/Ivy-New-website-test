"use client";

// The R3F scenes as lazy chunks, mounted one at a time. The first five are the
// home showreel's; the sub-page scenes (GetLayers ports) mount immediately —
// each sub-page has one scene above the fold.
//
// They were static imports, which put three.js + fiber + drei (~700 KB) in the
// page's main chunk to parse and evaluate at hydration — while the stage that
// renders them mounts only after hydration anyway (`ShowreelStage`'s `mounted`
// gate). Each now arrives in its own chunk after the page is interactive, and
// the robot form (D-016) never downloads them at all.
//
// One at a time: the chunks resolve together and React would mount all four
// canvases — four WebGL contexts, four shader compiles — in one commit, a
// 125–160 ms frame that landed inside the first scroll (3/3 runs on PC). The
// hero's gradient mounts at once (it is the first screen, under the loader);
// the others, all off-screen at load, follow a frame's breath apart.
import dynamic from "next/dynamic";
import { useEffect, useState, type ComponentProps, type ComponentType } from "react";

const STAGGER_MS = 160;

const staggered = <P extends object>(Scene: ComponentType<P>, slot: number) => {
  const Staggered = (props: P) => {
    const [on, setOn] = useState(slot === 0);
    useEffect(() => {
      if (slot === 0) return;
      const id = window.setTimeout(() => setOn(true), slot * STAGGER_MS);
      return () => window.clearTimeout(id);
    }, []);
    return on ? <Scene {...props} /> : null;
  };
  Staggered.displayName = `Staggered(${Scene.displayName || "Scene"})`;
  return Staggered;
};

const lazy = <P extends object>(load: () => Promise<ComponentType<P>>) =>
  dynamic(load, { ssr: false, loading: () => null });

// Named so `preloadShowreelScenes` (below) runs these very `import()`s — the
// same chunks — ahead of a visit to `/`.
const loadHeroGradient = () => import("./hero-gradient").then((m) => m.HeroGradient);
const loadFlameBackground = () => import("./flame-background").then((m) => m.FlameBackground);
const loadParticleSphere = () => import("./particle-sphere").then((m) => m.ParticleSphere);
const loadTargetStar = () => import("./target-star").then((m) => m.TargetStar);
const loadGlassLeaf = () => import("./glass-leaf").then((m) => m.GlassLeaf);

const HeroGradientScene = lazy(loadHeroGradient);
const FlameBackgroundScene = lazy(loadFlameBackground);
const ParticleSphereScene = lazy(loadParticleSphere);
const TargetStarScene = lazy(loadTargetStar);
const GlassLeafScene = lazy(loadGlassLeaf);

export const HeroGradient = staggered<ComponentProps<typeof HeroGradientScene>>(HeroGradientScene, 0);
// The hero's glass leaf is on the first screen too, but under the loader — a
// breath after the gradient so the two contexts never compile in one commit.
export const GlassLeaf = staggered<ComponentProps<typeof GlassLeafScene>>(GlassLeafScene, 1);
export const FlameBackground = staggered<ComponentProps<typeof FlameBackgroundScene>>(FlameBackgroundScene, 2);
export const ParticleSphere = staggered<ComponentProps<typeof ParticleSphereScene>>(ParticleSphereScene, 3);
export const TargetStar = staggered<ComponentProps<typeof TargetStarScene>>(TargetStarScene, 4);

/**
 * Download and evaluate the five homepage scenes now — three.js, fiber, drei
 * and each scene's own module — so a later client-side visit to `/` mounts
 * them from the module cache. The phone welcome screen runs it while it
 * counts down (ADR-0042). Never rejects.
 */
export const preloadShowreelScenes = (): Promise<unknown> =>
  Promise.allSettled([loadHeroGradient(), loadGlassLeaf(), loadFlameBackground(), loadParticleSphere(), loadTargetStar()]);

const SpiralNetworkScene = lazy(() => import("./spiral-network").then((m) => m.SpiralNetwork));
const PixelGlassScene = lazy(() => import("./pixel-glass").then((m) => m.PixelGlass));
const StudioDeskScene = lazy(() => import("./studio-desk").then((m) => m.StudioDesk));
const StudioRevealScene = lazy(() => import("./studio-reveal").then((m) => m.StudioReveal));
const DemiluneGradientScene = lazy(() => import("./demilune-gradient").then((m) => m.DemiluneGradient));
const CynosureGradientScene = lazy(() => import("./cynosure-gradient").then((m) => m.CynosureGradient));

export const SpiralNetwork = staggered<ComponentProps<typeof SpiralNetworkScene>>(SpiralNetworkScene, 0);
export const PixelGlass = staggered<ComponentProps<typeof PixelGlassScene>>(PixelGlassScene, 0);
export const StudioDesk = staggered<ComponentProps<typeof StudioDeskScene>>(StudioDeskScene, 0);
// The homepage intro film (inside the loader, over the stage) — the first
// canvas a desktop visitor sees, so slot 0 with the hero gradient.
export const StudioReveal = staggered<ComponentProps<typeof StudioRevealScene>>(StudioRevealScene, 0);
export const DemiluneGradient = staggered<ComponentProps<typeof DemiluneGradientScene>>(DemiluneGradientScene, 0);
// The phone welcome screen's background (ADR-0042) — that page's only canvas.
export const CynosureGradient = staggered<ComponentProps<typeof CynosureGradientScene>>(CynosureGradientScene, 0);
