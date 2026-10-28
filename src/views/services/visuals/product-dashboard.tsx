"use client";

import { animated, easings, SpringValue, to, useSpring, useSprings } from "@react-spring/web";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { subscribeToTicker } from "@/lib/animation/ticker";

import type { VisualProps } from "./types";

// 📖 GetLayers template "Relay" — `sections/signals/*`: the ring gauge that
// draws while its figure counts up, the two drifting curves with crossing
// markers that glide along their intersections, the diagonal heatmap wave
// with today's glowing peak, the face stack that slides into overlap. Each
// keeps the source's loop (play → hold → ease back → again, only while live).
// Ours: the widgets float as glass panes at different depths and spread
// apart as the pointer tilts the group; lime → violet; faces → initials.

const SPRING_SOFT = { tension: 120, friction: 26 };
/** SPRING_SOFT ~20 % quicker: tension ×1.5, friction ×√1.5 keeps its damping. */
const SOFT_FAST = { tension: SPRING_SOFT.tension * 1.5, friction: SPRING_SOFT.friction * 1.22 };
const TILT = { deg: 10, perspective: 1100, spread: 0.9 };

/** Design box (units) and each pane: x, y, w, h, depth (z units). */
const BOX = { w: 720, h: 560 };
const PANES = {
  mrr: [30, 40, 400, 220, 40],
  gauge: [456, 24, 236, 236, 110],
  week: [30, 286, 360, 220, 80],
  users: [416, 286, 276, 128, 20],
  insight: [276, 432, 416, 104, 150],
} as const;

/* ─── loop phase (Relay `use-signals-motion`) ──────────────────────────── */

/**
 * `on` turns true at mount, stays `lead + play + hold` ms the first time,
 * `play + hold` after, turns false for `reset` ms (springs ease back), and so
 * on — timers run only while `live`. Still: latched on (the resting state).
 */
const useLoopPhase = (live: boolean, still: boolean, { lead = 0, play, hold, reset }: { lead?: number; play: number; hold: number; reset: number }) => {
  const [phase, setPhase] = useState({ on: true, cycle: 0 });
  useEffect(() => {
    if (!live || still) return;
    const id = window.setTimeout(
      () => setPhase((p) => (p.on ? { on: false, cycle: p.cycle + 1 } : { on: true, cycle: p.cycle })),
      phase.on ? (phase.cycle === 0 ? lead : 0) + play + hold : reset,
    );
    return () => window.clearTimeout(id);
  }, [live, still, phase, lead, play, hold, reset]);
  return { on: phase.on || still, cycle: phase.cycle };
};

/** Mount gate: false on the first frame so entrances play from their start. */
const usePlayed = (still: boolean) => {
  const [played, setPlayed] = useState(still);
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setPlayed(true));
    return () => window.cancelAnimationFrame(id);
  }, []);
  return played;
};

/* ─── panes ─────────────────────────────────────────────────────────────── */

interface PaneProps {
  rect: readonly [number, number, number, number, number];
  pointer: { x: SpringValue<number>; y: SpringValue<number> };
  enter: SpringValue<number>;
  children: ReactNode;
  className?: string;
}

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

/** A glass pane at depth `z`; the tilt pushes the panes apart along z. */
const Pane = ({ rect: [x, y, w, h, z], pointer, enter, children, className = "" }: PaneProps) => (
  <animated.article
    className={`absolute overflow-hidden rounded-[1.1em] border border-glass-border bg-linear-150 from-surface-raised/90 to-surface/80 shadow-2xl backdrop-blur-xl ${className}`}
    style={{
      left: pct(x, BOX.w),
      top: pct(y, BOX.h),
      width: pct(w, BOX.w),
      height: pct(h, BOX.h),
      opacity: enter,
      transform: to([pointer.x, pointer.y, enter], (px, py, e) => {
        const spread = 1 + TILT.spread * Math.min(1, Math.hypot(px, py));
        return `translate3d(0, ${(1 - e) * 1.5}em, ${(z * spread) / 16}em)`;
      }),
    }}
  >
    {children}
  </animated.article>
);

const Caption = ({ children }: { children: ReactNode }) => (
  <p className="m-0 text-[0.6875em] uppercase tracking-[0.16em] text-ink-subtle">{children}</p>
);

/* ─── MRR + curves (Relay `curves-chart.tsx`) ───────────────────────────── */

type Pt = readonly [number, number];
type Curve = { m: Pt; segs: readonly (readonly [Pt, Pt, Pt])[] };

const RISE: Curve = {
  m: [0, 78],
  segs: [
    [[60.8333, 78], [76.0417, 26], [128.185, 30]],
    [[182.5, 34], [193.363, 84], [252.024, 82]],
    [[310.685, 80], [325.893, 40], [365, 36]],
  ],
};
const FALL: Curve = {
  m: [0, 34],
  segs: [
    [[60.8333, 34], [76.0417, 86], [128.185, 82]],
    [[182.5, 78], [193.363, 28], [252.024, 30]],
    [[310.685, 32], [325.893, 72], [365, 76]],
  ],
};
const MARKS: readonly Pt[] = [
  [62, 56],
  [185, 56],
  [322, 56],
];
const PERIOD = 4800;
const AMP = 10;
const WINDOW = 45;

const shift = (c: Curve, dx: number): Curve => ({
  m: c.m,
  segs: c.segs.map((seg, s) => seg.map(([x, y], k) => (s === c.segs.length - 1 && k === 2 ? [x, y] : [x + dx, y])) as unknown as readonly [Pt, Pt, Pt]),
});
const f3 = (n: number) => Number(n.toFixed(3));
const toD = ({ m, segs }: Curve) => `M${f3(m[0])} ${f3(m[1])}` + segs.map((seg) => `C${seg.map(([x, y]) => `${f3(x)} ${f3(y)}`).join(" ")}`).join("");
const sample = ({ m, segs }: Curve) => {
  const out: Pt[] = [];
  let p0: Pt = m;
  for (const [p1, p2, p3] of segs) {
    for (let i = 0; i <= 64; i++) {
      const t = i / 64;
      const u = 1 - t;
      const a = u * u * u,
        b = 3 * u * u * t,
        c = 3 * u * t * t,
        d = t * t * t;
      out.push([a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]);
    }
    p0 = p3;
  }
  return out;
};
const yAt = (pts: Pt[], x: number) => {
  for (let i = 1; i < pts.length; i++) {
    if (pts[i][0] >= x) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
    }
  }
  return pts[pts.length - 1][1];
};
const crossings = (a: Curve, b: Curve): Pt[] => {
  const sa = sample(a);
  const sb = sample(b);
  return MARKS.map((mark) => {
    let prevX = mark[0] - WINDOW;
    let prev = yAt(sa, prevX) - yAt(sb, prevX);
    for (let x = prevX + 1; x <= mark[0] + WINDOW; x++) {
      const diff = yAt(sa, x) - yAt(sb, x);
      if (Math.sign(diff) !== Math.sign(prev)) {
        const cx = prevX + prev / (prev - diff);
        return [cx, yAt(sa, cx)] as Pt;
      }
      prev = diff;
      prevX = x;
    }
    return mark;
  });
};
const BASE = crossings(RISE, FALL);
const drawn = (v: number) => ({ strokeDasharray: v >= 1 ? "none" : "1 1", strokeDashoffset: 1 - v, opacity: v > 0 ? 1 : 0 });

const Curves = ({ live, still, played }: { live: boolean; still: boolean; played: boolean }) => {
  const { a, b, m } = useSpring({
    a: played ? 1 : 0,
    b: played ? 1 : 0,
    m: played ? 1 : 0,
    delay: (key: string) => 420 + (key === "b" ? 112 : key === "m" ? 720 : 0),
    immediate: still,
    config: SOFT_FAST,
  });
  const rise = useRef<SVGPathElement>(null);
  const fall = useRef<SVGPathElement>(null);
  const markers = useRef<(SVGCircleElement | null)[]>([]);

  const onFrame = useCallback((elapsed: number) => {
    const dx = AMP * Math.sin((2 * Math.PI * elapsed) / PERIOD);
    const r = shift(RISE, dx);
    const fl = shift(FALL, -dx);
    rise.current?.setAttribute("d", toD(r));
    fall.current?.setAttribute("d", toD(fl));
    crossings(r, fl).forEach(([cx, cy], k) => markers.current[k]?.setAttribute("transform", `translate(${f3(cx - BASE[k][0])} ${f3(cy - BASE[k][1])})`));
  }, []);

  // Drift on the shared ticker once drawn; the clock accumulates across pauses.
  const elapsed = useRef(0);
  useEffect(() => {
    if (!live || still || !played) return;
    let last = -1;
    return subscribeToTicker(
      (now) => {
        elapsed.current += last < 0 ? 0 : now - last;
        last = now;
        onFrame(elapsed.current);
      },
      () => 0,
    );
  }, [live, still, played, onFrame]);

  const style = (v: SpringValue<number>) => ({
    strokeDasharray: v.to((x) => drawn(x).strokeDasharray),
    strokeDashoffset: v.to((x) => drawn(x).strokeDashoffset),
    opacity: v.to((x) => drawn(x).opacity),
  });

  return (
    <svg viewBox="0 0 365 110" fill="none" className="absolute inset-x-[1.4em] bottom-[1.2em] h-[42%] w-[calc(100%-2.8em)] overflow-visible" preserveAspectRatio="none">
      <animated.path ref={rise} d={toD(RISE)} pathLength={1} strokeWidth={3} strokeLinecap="round" className="stroke-accent" style={style(a)} />
      <animated.path ref={fall} d={toD(FALL)} pathLength={1} strokeWidth={3} strokeLinecap="round" className="stroke-paper/25" style={style(b)} />
      {MARKS.map(([cx, cy], k) => (
        <animated.g
          key={cx}
          style={{ opacity: m, transformOrigin: `${cx}px ${cy}px`, transform: m.to((v) => (v >= 1 ? "none" : `scale(${0.4 + 0.6 * v})`)) }}
        >
          <circle
            ref={(el) => {
              markers.current[k] = el;
            }}
            cx={cx}
            cy={cy}
            r={5}
            strokeWidth={2}
            className="fill-surface stroke-accent"
          />
        </animated.g>
      ))}
    </svg>
  );
};

/* ─── ring gauge (Relay `ring-gauge.tsx`) ──────────────────────────────── */

const RING_LOOP = { play: 1440, hold: 2800, reset: 1120 };

const RingGauge = ({ value, label, live, still, delay }: { value: string; label: string; live: boolean; still: boolean; delay: number }) => {
  const { on, cycle } = useLoopPhase(live, still, { lead: delay, ...RING_LOOP });
  const played = usePlayed(still);
  const target = Number.parseInt(value, 10);
  const suffix = value.replace(/^\d+/, "");
  const { p } = useSpring({ p: on && played ? 1 : 0, delay: on && cycle === 0 ? delay : 0, immediate: still, config: SOFT_FAST });
  return (
    <div className="absolute inset-[1.4em] flex flex-col">
      <Caption>{label}</Caption>
      <div className="relative mx-auto mt-[0.6em] aspect-square h-[78%]">
        <svg viewBox="0 0 130 130" fill="none" className="absolute inset-0 size-full">
          <path
            d="M65 119C94.8234 119 119 94.8234 119 65C119 35.1766 94.8234 11 65 11C35.1766 11 11 35.1766 11 65C11 94.8234 35.1766 119 65 119Z"
            strokeWidth={10}
            className="stroke-paper/10"
          />
          <animated.path
            d="M65 11C76.6879 11.0309 88.0503 14.8532 97.3805 21.8927C106.711 28.9322 113.505 38.8089 116.743 50.0393C119.981 61.2698 119.488 73.2477 115.338 84.174C111.188 95.1003 103.605 104.385 93.7277 110.634C83.8504 116.883 72.2124 119.758 60.5615 118.829C48.9106 117.899 37.8758 113.214 29.1146 105.478C20.3534 97.7417 14.3387 87.3717 11.9739 75.9255C9.60906 64.4793 11.0218 52.5748 16 42"
            pathLength={1}
            strokeWidth={10}
            strokeLinecap="round"
            className="stroke-accent"
            style={{
              opacity: p.to((v) => (v > 0 ? 1 : 0)),
              strokeDasharray: p.to((v) => (v >= 1 ? "none" : "1 1")),
              strokeDashoffset: p.to((v) => 1 - v),
            }}
          />
        </svg>
        <animated.span className="absolute inset-0 flex items-center justify-center text-[2.1em] font-medium tabular-nums tracking-[-0.03em] text-paper">
          {p.to((v) => `${Math.round(v * target)}${suffix}`)}
        </animated.span>
      </div>
    </div>
  );
};

/* ─── week heatmap (Relay `week-heatmap.tsx`) ───────────────────────────── */

const CELL_SPRING = { tension: 105, friction: 26.9 };
const GLOW_SPRING = { tension: 33, friction: 15.9 };
const START = 208;
const DIAG = 36;
const WEEK_LOOP = { play: 2240, hold: 2800, reset: 1200 };
const FADE_DIAG = 20;
const ROWS = 4;
/** Load per (day, row), 0..1 — a deterministic weekly shape, peak on today. */
const load = (c: number, r: number) => 0.18 + 0.62 * Math.abs(Math.sin(c * 1.7 + r * 2.3 + 0.4)) * (0.55 + 0.45 * Math.sin((c + 1) * 0.9));
const cellScale = (v: number) => (v >= 1 ? "none" : `scale(${0.92 + 0.08 * v})`);

const WeekHeatmap = ({ days, today, label, live, still }: { days: string[]; today: string; label: string; live: boolean; still: boolean }) => {
  const { on } = useLoopPhase(live, still, WEEK_LOOP);
  const played = usePlayed(still);
  const show = on && played;
  const peakCol = days.indexOf(today);
  const peakRow = 1;
  const lastDiag = days.length - 1 + ROWS - 1;
  const peakDelay = START + (lastDiag + 2) * DIAG;
  const cells = useSprings(
    days.length * ROWS,
    Array.from({ length: days.length * ROWS }, (_, i) => {
      const c = Math.floor(i / ROWS);
      const r = i % ROWS;
      const isPeak = c === peakCol && r === peakRow;
      return {
        t: show ? 1 : 0,
        delay: show ? (isPeak ? peakDelay : START + (c + r) * DIAG) : (c + r) * FADE_DIAG,
        immediate: still,
        config: CELL_SPRING,
      };
    }),
  );
  const { g } = useSpring({ g: show ? 1 : 0, delay: show ? peakDelay + 96 : 0, immediate: !show || still, config: GLOW_SPRING });
  const { rule } = useSpring({ rule: show ? 1 : 0, delay: show ? peakDelay + 336 : 0, immediate: still, config: SOFT_FAST });

  return (
    <div className="absolute inset-[1.4em] flex flex-col gap-[1em]">
      <Caption>{label}</Caption>
      <ul className="m-0 flex flex-1 list-none gap-[0.5em] p-0">
        {days.map((day, c) => (
          <li key={day} className="relative flex flex-1 flex-col">
            <div className="flex flex-col gap-[0.3em]">
              {Array.from({ length: ROWS }, (_, r) => {
                const { t } = cells[c * ROWS + r];
                const style = { opacity: t, transform: t.to(cellScale) };
                return c === peakCol && r === peakRow ? (
                  <animated.span key={r} style={style} className="relative h-[1.15em] rounded-[0.3em] bg-linear-to-r from-accent to-accent-light">
                    <animated.span
                      className="absolute inset-0 rounded-[0.3em] shadow-[0_0_1.4em_var(--accent)]"
                      style={{ opacity: g.to((v) => (v >= 1 ? 0 : Math.sin(Math.PI * v))) }}
                    />
                  </animated.span>
                ) : (
                  <animated.span key={r} style={style} className="h-[1.15em]">
                    <span
                      className="block h-full rounded-[0.3em] bg-linear-to-r from-accent/20 to-accent"
                      style={{ opacity: load(c, r) }}
                    />
                  </animated.span>
                );
              })}
            </div>
            {c === peakCol && (
              <animated.span
                className="mt-[0.45em] block h-[0.12em] origin-left rounded-full bg-accent-light"
                style={{ transform: rule.to((v) => (v >= 1 ? "none" : `scaleX(${Math.max(v, 0)})`)) }}
              />
            )}
            <span className={`mt-auto pt-[0.5em] text-center text-[0.625em] ${c === peakCol ? "text-paper" : "text-ink-subtle"}`}>{day}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

/* ─── face stack (Relay `face-stack.tsx`) ───────────────────────────────── */

const FROM = 2.25; // em the faces start spread out to the right
const SPREAD = 0.875;
const FACE_STEP = 48;
const FACE_LOOP = { play: 1600, hold: 2800, reset: 960 };
const LEAVE_STEP = 32;

const FaceStack = ({ initials, count, label, live, still, delay }: { initials: string[]; count: string; label: string; live: boolean; still: boolean; delay: number }) => {
  const { on, cycle } = useLoopPhase(live, still, { lead: delay, ...FACE_LOOP });
  const played = usePlayed(still);
  const show = on && played;
  const lead = cycle === 0 ? delay : 0;
  const faces = useSprings(
    initials.length,
    initials.map((_, i) => ({
      x: show ? 0 : FROM + i * SPREAD,
      o: show ? 1 : 0,
      delay: show ? lead + i * FACE_STEP : (initials.length - 1 - i) * LEAVE_STEP,
      immediate: still,
      config: SOFT_FAST,
    })),
  );
  const target = Number.parseInt(count, 10);
  const { n } = useSpring({ n: show ? 1 : 0, delay: show ? lead + initials.length * FACE_STEP : 0, immediate: still, config: SOFT_FAST });
  return (
    <div className="absolute inset-[1.4em] flex items-center gap-[1.25em]">
      <ul className="m-0 flex list-none p-0">
        {initials.map((who, i) => (
          <animated.li
            key={who}
            className="-ml-[0.6em] flex size-[2.6em] items-center justify-center rounded-full border-2 border-surface-raised bg-linear-135 from-accent/80 to-surface-raised text-[0.75em] font-medium text-paper first:ml-0"
            style={{ opacity: faces[i].o, transform: faces[i].x.to((v) => (v === 0 ? "none" : `translateX(${v}em)`)) }}
          >
            {who}
          </animated.li>
        ))}
      </ul>
      <p className="m-0 flex flex-col">
        <animated.span className="text-[1.9em] font-medium leading-none tabular-nums tracking-[-0.03em] text-accent">
          {n.to((v) => String(Math.round(v * target)))}
        </animated.span>
        <span className="mt-[0.35em] text-[0.6875em] text-ink-muted">{label}</span>
      </p>
    </div>
  );
};

/* ─── the group ─────────────────────────────────────────────────────────── */

const formatMoney = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

export const ProductDashboard = ({ visual, active, still }: VisualProps<"product-dashboard">) => {
  const played = usePlayed(still);
  const pointer = useMemo(() => ({ x: new SpringValue(0, { config: SPRING_SOFT }), y: new SpringValue(0, { config: SPRING_SOFT }) }), []);
  useEffect(() => () => [pointer.x, pointer.y].forEach((v) => v.stop()), [pointer]);

  const keys = Object.keys(PANES) as (keyof typeof PANES)[];
  const panes = useSprings(
    keys.length,
    keys.map((_, i) => ({ e: played ? 1 : 0, delay: 90 * i, immediate: still, config: SOFT_FAST })),
  );
  const enter = (k: keyof typeof PANES) => panes[keys.indexOf(k)].e;

  const mrrTarget = Number(visual.mrr.value);
  const { mrr } = useSpring({ mrr: played ? mrrTarget : 0, delay: 300, immediate: still, config: { duration: 1400, easing: easings.easeOutCubic } });

  // Insight types itself in once the panes have landed.
  const text = visual.insight.text;
  const { typed } = useSpring({ typed: played ? text.length : 0, delay: 1100, immediate: still, config: { duration: text.length * 22 } });

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (still || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    pointer.x.start(Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)));
    pointer.y.start(Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)));
  };
  const onLeave = () => {
    pointer.x.start(0);
    pointer.y.start(0);
  };

  // The frame's width (and its em, width/45) as a custom property, so a narrow
  // (phone) panel can let it fill more of the frame via a container query.
  const box = "var(--dash-box)";

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 flex items-center justify-center overflow-hidden [container-type:size] [perspective:1100px]"
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_45%_at_55%_45%,var(--accent-soft),transparent_70%)]" />
      <animated.div
        className="relative aspect-[720/560] [--dash-box:min(86cqw,calc(86cqh*720/560))] [transform-style:preserve-3d] @max-[30rem]:[--dash-box:min(98cqw,calc(94cqh*720/560))]"
        style={{
          width: box,
          fontSize: `calc(${box} / 45)`,
          transform: to([pointer.x, pointer.y], (x, y) => `rotateX(${8 - y * TILT.deg}deg) rotateY(${-6 + x * TILT.deg}deg)`),
        }}
      >
        <Pane rect={PANES.mrr} pointer={pointer} enter={enter("mrr")}>
          <div className="absolute inset-[1.4em] flex flex-col gap-[0.5em]">
            <Caption>{visual.mrr.label}</Caption>
            <p className="m-0 flex items-baseline gap-[0.6em]">
              <animated.span className="text-[2.4em] font-medium leading-none tabular-nums tracking-[-0.03em] text-paper">{mrr.to(formatMoney)}</animated.span>
              <span className="rounded-full bg-accent/15 px-[0.6em] py-[0.2em] text-[0.6875em] text-accent-light">{visual.mrr.delta}</span>
            </p>
          </div>
          <Curves live={active} still={still} played={played} />
        </Pane>
        <Pane rect={PANES.gauge} pointer={pointer} enter={enter("gauge")}>
          <RingGauge value={visual.gauge.value} label={visual.gauge.label} live={active} still={still} delay={260} />
        </Pane>
        <Pane rect={PANES.week} pointer={pointer} enter={enter("week")}>
          <WeekHeatmap days={visual.week.days} today={visual.week.today} label={visual.week.label} live={active} still={still} />
        </Pane>
        <Pane rect={PANES.users} pointer={pointer} enter={enter("users")}>
          <FaceStack initials={visual.users.initials} count={visual.users.count} label={visual.users.label} live={active} still={still} delay={360} />
        </Pane>
        <Pane rect={PANES.insight} pointer={pointer} enter={enter("insight")} className="border-accent/40 shadow-[0_0_3em_var(--accent-soft)]">
          <div className="absolute inset-[1.2em] flex gap-[0.9em]">
            <span className="mt-[0.15em] size-[1.6em] shrink-0 rounded-[0.5em] bg-linear-135 from-accent to-accent-light shadow-[0_0_1.2em_var(--accent)]" />
            <div className="flex flex-col gap-[0.35em]">
              <Caption>{visual.insight.label}</Caption>
              {/* The full line sizes the box; the typed copy sits over it. */}
              <p className="m-0 grid text-[0.875em] leading-[1.35] text-paper">
                <span className="invisible [grid-area:1/1]">{text}</span>
                <animated.span className="[grid-area:1/1]">{typed.to((v) => text.slice(0, Math.round(v)))}</animated.span>
              </p>
            </div>
          </div>
        </Pane>
      </animated.div>
    </div>
  );
};
