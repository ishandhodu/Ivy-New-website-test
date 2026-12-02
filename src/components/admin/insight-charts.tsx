import type { Insights, Share } from "@/lib/desk/insights";

import { STAGE_DOT } from "./stage-pill";

/**
 * Ivy Desk's charts (ADR-0050): plain SVG and HTML rendered on the server —
 * no chart library, no client JS. Each has a text equivalent for screen
 * readers (`<title>` / a visually hidden table).
 */

/** A smooth path through the points (Catmull-Rom → cubic Bézier). */
const smooth = (pts: [number, number][]): string => {
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${Math.min(40, c1[1])} ${c2[0]},${Math.min(40, c2[1])} ${p2[0]},${p2[1]}`;
  }
  return d;
};

/** Leads per week (or month): a soft ivy→ocean area under a glowing line. */
export const SeriesChart = ({ series, id }: { series: Insights["series"]; id: string }) => {
  const max = Math.max(1, ...series.map((s) => s.count));
  const step = series.length > 1 ? 100 / (series.length - 1) : 100;
  const pts = series.map((s, i): [number, number] => [i * step, 38 - (s.count / max) * 32]);
  const line = smooth(pts);
  const area = line ? `${line} L100,40 L0,40 Z` : "";
  return (
    <figure className="flex flex-col gap-[0.5rem]">
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-[11rem] w-full overflow-visible" role="img" aria-labelledby={`${id}-t`}>
        <title id={`${id}-t`}>{series.map((s) => `${s.label}: ${s.count}`).join(", ")}</title>
        <defs>
          <linearGradient id={`${id}-a`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: "var(--desk-ivy)", stopOpacity: 0.45 }} />
            <stop offset="70%" style={{ stopColor: "var(--desk-ocean)", stopOpacity: 0.12 }} />
            <stop offset="100%" style={{ stopColor: "var(--desk-ocean)", stopOpacity: 0 }} />
          </linearGradient>
          <linearGradient id={`${id}-l`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" style={{ stopColor: "var(--desk-ivy)" }} />
            <stop offset="100%" style={{ stopColor: "var(--desk-ocean)" }} />
          </linearGradient>
          <filter id={`${id}-glow`} x="-10%" y="-50%" width="120%" height="200%">
            <feGaussianBlur stdDeviation="0.8" />
          </filter>
        </defs>
        {[10, 20, 30].map((y) => (
          <line key={y} x1="0" x2="100" y1={y} y2={y} className="stroke-desk-line" strokeWidth="1" strokeDasharray="2 4" vectorEffect="non-scaling-stroke" />
        ))}
        <path d={area} fill={`url(#${id}-a)`} />
        <path d={line} fill="none" stroke={`url(#${id}-l)`} strokeWidth="4" opacity="0.5" filter={`url(#${id}-glow)`} vectorEffect="non-scaling-stroke" />
        <path d={line} fill="none" stroke={`url(#${id}-l)`} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption className="flex justify-between text-[0.6875rem] text-desk-subtle tabular-nums" aria-hidden>
        {series.map((s, i) => (
          <span key={i} className={`flex flex-col items-center gap-[0.1rem] ${series.length > 8 && i % 2 ? "invisible" : ""}`}>
            <span className={s.count ? "text-desk-ink" : ""}>{s.count}</span>
            {s.label}
          </span>
        ))}
      </figcaption>
    </figure>
  );
};

/** Horizontal share bars (sources, project types). */
export const ShareBars = ({ items, total }: { items: Share[]; total: number }) => (
  <ul className="flex flex-col gap-[0.6rem]">
    {items.map((s) => {
      const pct = total ? Math.round((s.count / total) * 100) : 0;
      return (
        <li key={s.key} className="flex flex-col gap-[0.25rem]">
          <span className="flex justify-between text-[0.8125rem]">
            <span className="text-desk-ink">{s.label}</span>
            <span className="text-desk-subtle tabular-nums">
              {s.count} · {pct}%
            </span>
          </span>
          <span aria-hidden className="h-[0.45rem] overflow-hidden rounded-full bg-desk-raised">
            <span className="block h-full rounded-full bg-[image:var(--desk-gradient)] shadow-desk-glow" style={{ width: `${Math.max(pct, 2)}%` }} />
          </span>
        </li>
      );
    })}
  </ul>
);

/** How far leads got: one bar per stage, width = share of all leads. */
export const Funnel = ({ funnel, total }: { funnel: Insights["funnel"]; total: number }) => (
  <ol className="flex flex-col gap-[0.45rem]">
    {funnel.map((f) => {
      const pct = total ? (f.count / total) * 100 : 0;
      return (
        <li key={f.stage} className="grid grid-cols-[6rem_1fr_3rem] items-center gap-[0.6rem] text-[0.8125rem]">
          <span className="text-desk-muted">{f.label}</span>
          <span aria-hidden className="h-[0.9rem] overflow-hidden rounded-full bg-desk-raised">
            <span className={`block h-full rounded-full opacity-85 shadow-desk-glow ${STAGE_DOT[f.stage]}`} style={{ width: `${Math.max(pct, f.count ? 2 : 0)}%` }} />
          </span>
          <span className="text-right text-desk-ink tabular-nums">{f.count}</span>
        </li>
      );
    })}
  </ol>
);
