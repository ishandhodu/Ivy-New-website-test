"use client";

import { animated, useSpring } from "@react-spring/web";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { CynosureGradient } from "@/components/3d/lazy";
import { useMotionOff } from "@/hooks/animation/use-motion-off";
import { adminPaths } from "@/lib/admin/paths";

/** Desktop-class device with WebGL2 and memory to spare — else the poster stays. */
const canRunScene = (): boolean => {
  if (!window.matchMedia("(min-width: 64rem)").matches) return false;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (memory !== undefined && memory < 4) return false;
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
};

/** Streaks lean toward the brand mark, top-left. */
const AIM = { x: 40, y: 30 };

/**
 * The desk's living backdrop (ADR-0050): the GetLayers Cynosure field in
 * ivy and ocean, dimmed under a veil so every panel keeps its contrast.
 *
 * One WebGL context per page: Today runs its own orb, so the field stays off
 * there, as it does on phones, low-memory devices, without WebGL2 and when
 * motion is reduced — the CSS poster shows instead. It pauses while the tab
 * is hidden.
 */
export const DeskBackdropScene = () => {
  const pathname = usePathname();
  const still = useMotionOff();
  const [capable, setCapable] = useState(false);
  const [visible, setVisible] = useState(true);
  const fade = useSpring({ opacity: capable ? 0.55 : 0, config: { tension: 60, friction: 26 }, immediate: still });

  useEffect(() => {
    setCapable(canRunScene());
    const onVisibility = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  if (!capable || still || pathname === adminPaths.home()) return null;
  return (
    <animated.div style={fade} className="absolute inset-0">
      <CynosureGradient className="absolute inset-0" active={visible} aim={AIM} />
    </animated.div>
  );
};
