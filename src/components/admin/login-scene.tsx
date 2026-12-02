"use client";

import { animated, useSpring } from "@react-spring/web";
import { useEffect, useState } from "react";

import { CynosureGradient, GlassLeaf } from "@/components/3d/lazy";
import type { AimPoint } from "@/components/3d/cynosure-gradient";
import { useMotionOff } from "@/hooks/animation/use-motion-off";

/** The sign-in card the streaks converge on (`views/admin/login.tsx`). */
export const LOGIN_CARD_ID = "desk-login-card";

type Tier = "none" | "field" | "full";

/** WebGL2 + memory → the field; a wide screen too → the leaf as well. */
const sceneTier = (): Tier => {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (memory !== undefined && memory < 4) return "none";
  try {
    if (!document.createElement("canvas").getContext("webgl2")) return "none";
  } catch {
    return "none";
  }
  return window.matchMedia("(min-width: 48rem)").matches ? "full" : "field";
};

/**
 * The sign-in's living scene (ADR-0050): the GetLayers Cynosure field, every
 * streak aimed at the card, and the glass ivy leaf turning slowly behind it.
 * Reduced motion, no WebGL2 or a low-memory device keep the CSS poster
 * (`DeskBackdrop`) on its own. Two contexts at most, on this page only.
 */
export const LoginScene = () => {
  const still = useMotionOff();
  const [tier, setTier] = useState<Tier>("none");
  const [aim, setAim] = useState<AimPoint | null>(null);
  const leaf = useSpring({
    from: { o: 0, y: 24 },
    to: { o: tier === "full" ? 1 : 0, y: 0 },
    delay: 500,
    immediate: still,
    config: { tension: 60, friction: 22 },
  });

  useEffect(() => {
    setTier(sceneTier());
    const measure = () => {
      const card = document.getElementById(LOGIN_CARD_ID)?.getBoundingClientRect();
      if (card) setAim({ x: card.left + card.width / 2, y: card.top + card.height * 0.3 });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  if (still || tier === "none") return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-[5]">
      <div className="absolute inset-0 opacity-[0.85]">
        <CynosureGradient className="absolute inset-0" aim={aim} />
      </div>
      <div className="absolute inset-0 bg-[image:var(--desk-veil)] opacity-50" />
      {tier === "full" ? (
        <animated.div
          style={{ opacity: leaf.o, transform: leaf.y.to((y) => `translate3d(-50%, calc(-50% + ${y}px), 0)`) }}
          className="absolute top-[calc(50%-5rem)] left-[calc(50%+21rem)] h-[38rem] w-[30rem] mix-blend-screen [mask-image:var(--desk-feather)]"
        >
          <GlassLeaf className="h-full w-full" />
        </animated.div>
      ) : null}
    </div>
  );
};
