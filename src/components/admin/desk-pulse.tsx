"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

/** The orb's chunk (orbloom) loads only on Today, after paint. */
const DeskPulseOrb = dynamic(() => import("./desk-pulse-orb").then((m) => m.DeskPulseOrb), { ssr: false, loading: () => null });

/** Today's pulse beside the greeting — desktop only, so phones never open a WebGL context for it. */
export const DeskPulse = ({ excited }: { excited: boolean }) => {
  const [wide, setWide] = useState(false);
  useEffect(() => setWide(window.matchMedia("(min-width: 64rem)").matches), []);
  return wide ? <DeskPulseOrb excited={excited} /> : null;
};
