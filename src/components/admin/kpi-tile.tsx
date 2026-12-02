"use client";

import { animated, easings, useSpring } from "@react-spring/web";

import { useMotionOff } from "@/hooks/animation/use-motion-off";

import { Rise } from "./motion";
import { LABEL, PANEL, PANEL_HERO } from "./styles";

type KpiFormat = "number" | "money" | "percent" | "hours";

const render = (n: number, format: KpiFormat): string => {
  switch (format) {
    case "money":
      return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
    case "percent":
      return `${Math.round(n * 100)}%`;
    case "hours":
      return n < 1 ? `${Math.max(1, Math.round(n * 60))} min` : `${n.toFixed(1)} h`;
    default:
      return Math.round(n).toLocaleString("en-US");
  }
};

/**
 * One headline number that springs up from zero on arrival (ADR-0050).
 * `null` shows a dash — no data yet is not zero.
 */
export const KpiTile = ({
  label,
  value,
  format = "number",
  hint,
  glow,
  order = 0,
}: {
  label: string;
  value: number | null;
  format?: KpiFormat;
  hint?: string;
  glow?: boolean;
  order?: number;
}) => {
  const reduced = useMotionOff();
  // Settles in ~0.9 s on an ease-out, so the final figure is exact and quick.
  const { n } = useSpring({
    from: { n: 0 },
    to: { n: value ?? 0 },
    delay: 120 + order * 70,
    immediate: reduced,
    config: { duration: 900, easing: easings.easeOutCubic },
  });
  return (
    <Rise order={order} className="min-w-0">
      <div className={`${glow ? PANEL_HERO : PANEL} flex h-full flex-col gap-[0.55rem] overflow-hidden p-[1rem] lg:p-[1.25rem]`}>
        {glow ? <span aria-hidden className="pointer-events-none absolute -top-[3rem] -right-[2rem] size-[8rem] rounded-full bg-desk-ivy-soft blur-[2rem]" /> : null}
        <p className={LABEL}>{label}</p>
        <p className="text-[1.75rem] font-medium leading-none tracking-[-0.03em] text-desk-ink tabular-nums lg:text-[2.25rem]">
          {value === null ? "—" : <animated.span>{n.to((v) => render(v, format))}</animated.span>}
        </p>
        {hint ? <p className="text-[0.75rem] text-desk-subtle">{hint}</p> : null}
      </div>
    </Rise>
  );
};
