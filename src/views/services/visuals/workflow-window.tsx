"use client";

import { animated, SpringValue, to, useSpring, useSprings } from "@react-spring/web";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

import type { WorkflowRun } from "@/data/content/services";
import { subscribeToTicker } from "@/lib/animation/ticker";

import type { VisualProps } from "./types";

// 📖 GetLayers template "Relay" — `sections/hero/product-window.tsx`,
// `flow-live.tsx`, `window-node.tsx`, `live-runs.tsx`, `timeline.ts`,
// `hero-tilt.tsx`. Kept from the source: the load sequence (frame → grid wave
// → nodes in flow order → connectors draw → first packet), the live packet
// loop with its eased trip and port flashes, the "last runs" shift, and the
// cursor tilt with parallax depth layers. Ours: the window is re-laid for a
// four-step chain (the source fans one trigger into two branches), the trip
// is longer to match, each finished trip logs a run, and the lime is violet.

/** Relay `lib/motion`: short dense spring, and the slower one for strokes. */
const SPRING = { tension: 280, friction: 32 };
const SPRING_SOFT = { tension: 120, friction: 26 };
const STEP = 70;

/** Relay `timeline.ts` LOAD, ms after mount (nodes stepped for four). */
const LOAD = {
  grid: 192,
  chrome: 288,
  nodes: [416, 416 + 0.8 * STEP, 416 + 1.6 * STEP, 416 + 2.4 * STEP],
  connectors: 688,
  status: 896,
  runs: 800,
  packet: 944,
};
/** Live run: one packet trip and trip-to-trip period (ms), port flash fall-off. */
const LIVE = { trip: 1400, period: 2600, flash: 416 };
/** Cursor tilt: ±deg at the pointer's reach, and parallax depth per layer (px). */
const TILT = { deg: 8, perspective: 1400, depth: { grid: 10, flow: 22, front: 34 } };

/** Window design box (units); everything inside is placed in these units. */
const BOX = { w: 720, h: 560 };
const NODE = { w: 172, h: 60 };
/** Node top-left corners in run order. */
const NODES: readonly (readonly [number, number])[] = [
  [24, 150],
  [272, 96],
  [520, 150],
  [520, 270],
];

type Pt = readonly [number, number];
type Seg = readonly [Pt, Pt, Pt, Pt]; // cubic; a line repeats its ends

const line = (a: Pt, b: Pt): Seg => [a, a, b, b];
const bend = (a: Pt, b: Pt): Seg => {
  const mx = (a[0] + b[0]) / 2;
  return [a, [mx, a[1]], [mx, b[1]], b];
};

const PORT = {
  aOut: [NODES[0][0] + NODE.w, NODES[0][1] + NODE.h / 2] as Pt,
  bIn: [NODES[1][0], NODES[1][1] + NODE.h / 2] as Pt,
  bOut: [NODES[1][0] + NODE.w, NODES[1][1] + NODE.h / 2] as Pt,
  cIn: [NODES[2][0], NODES[2][1] + NODE.h / 2] as Pt,
  cMid: [NODES[2][0] + NODE.w / 2, NODES[2][1] + NODE.h / 2] as Pt,
  cOut: [NODES[2][0] + NODE.w / 2, NODES[2][1] + NODE.h] as Pt,
  dIn: [NODES[3][0] + NODE.w / 2, NODES[3][1]] as Pt,
};

/** The drawn connectors (between cards). */
const CONNECTORS: readonly Seg[] = [bend(PORT.aOut, PORT.bIn), bend(PORT.bOut, PORT.cIn), line(PORT.cOut, PORT.dIn)];
/** The packet's whole trip, through each card; `hits` = ports in order. */
const TRIP: readonly Seg[] = [
  CONNECTORS[0],
  line(PORT.bIn, PORT.bOut),
  CONNECTORS[1],
  line(PORT.cIn, PORT.cMid),
  line(PORT.cMid, PORT.cOut),
  CONNECTORS[2],
];
const HIT_AFTER_SEG = [-1, 0, 2, 5]; // port i is reached at the end of TRIP[seg] (−1 = start)
const PORTS: readonly Pt[] = [PORT.aOut, PORT.bIn, PORT.cIn, PORT.dIn];

const cubic = (s: Seg, t: number): Pt => {
  const m = 1 - t;
  const a = m * m * m,
    b = 3 * m * m * t,
    c = 3 * m * t * t,
    d = t * t * t;
  return [a * s[0][0] + b * s[1][0] + c * s[2][0] + d * s[3][0], a * s[0][1] + b * s[1][1] + c * s[2][1] + d * s[3][1]];
};

/** Relay `buildRoute`: sampled points with cumulative arc length. */
const buildRoute = (segs: readonly Seg[]) => {
  const pts: Pt[] = [segs[0][0]];
  const len = [0];
  const ends: number[] = [];
  for (const s of segs) {
    for (let i = 1; i <= 48; i++) {
      const p = cubic(s, i / 48);
      const q = pts[pts.length - 1];
      pts.push(p);
      len.push(len[len.length - 1] + Math.hypot(p[0] - q[0], p[1] - q[1]));
    }
    ends.push(len[len.length - 1]);
  }
  return { pts, len, total: ends[ends.length - 1], ends };
};
const ROUTE = buildRoute(TRIP);

const pointAt = (d: number): Pt => {
  const { pts, len } = ROUTE;
  let i = 1;
  while (i < len.length - 1 && len[i] < d) i++;
  const span = len[i] - len[i - 1] || 1;
  const t = Math.min(1, Math.max(0, (d - len[i - 1]) / span));
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
};

const ease = (u: number) => (1 - Math.cos(Math.PI * u)) / 2;
/** Trip fraction at which the eased packet reaches arc fraction `s`. */
const easeInv = (s: number) => Math.acos(1 - 2 * s) / Math.PI;
const HITS = HIT_AFTER_SEG.map((seg) => (seg < 0 ? 0 : easeInv(ROUTE.ends[seg] / ROUTE.total)));

const segD = (s: Seg) => `M${s[0][0]} ${s[0][1]}C${s[1][0]} ${s[1][1]} ${s[2][0]} ${s[2][1]} ${s[3][0]} ${s[3][1]}`;
const u = (v: number, of: number) => `${(v / of) * 100}%`;

/** Live runs: `hh:mm:ss` arithmetic (Relay `live-runs.tsx`). */
const toSeconds = (t: string) => {
  const [h, m, s] = t.split(":").map(Number);
  return h * 3600 + m * 60 + s;
};
const toTime = (sec: number) =>
  [Math.floor(sec / 3600) % 24, Math.floor(sec / 60) % 60, sec % 60].map((v) => String(v).padStart(2, "0")).join(":");

/** Pointer springs shared by the tilt group and its depth layers. */
const usePointer = (still: boolean) => {
  const pointer = useMemo(() => ({ x: new SpringValue(0, { config: SPRING_SOFT }), y: new SpringValue(0, { config: SPRING_SOFT }) }), []);
  useEffect(() => () => [pointer.x, pointer.y].forEach((v) => v.stop()), [pointer]);
  const track = (e: React.PointerEvent<HTMLElement>) => {
    if (still || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    let nx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let ny = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const l = Math.hypot(nx, ny);
    if (l > 1) {
      nx /= l;
      ny /= l;
    }
    pointer.x.start(Math.round(nx * 1000) / 1000);
    pointer.y.start(Math.round(ny * 1000) / 1000);
  };
  const reset = () => {
    pointer.x.start(0);
    pointer.y.start(0);
  };
  return { pointer, track, reset };
};

type Pointer = ReturnType<typeof usePointer>["pointer"];

const DepthLayer = ({ pointer, depth, children, className = "" }: { pointer: Pointer; depth: number; children: ReactNode; className?: string }) => (
  <animated.div
    className={className}
    style={{ transform: to([pointer.x, pointer.y], (x, y) => (x === 0 && y === 0 ? "none" : `translate3d(${x * depth}px, ${y * depth}px, 0)`)) }}
  >
    {children}
  </animated.div>
);

interface FeedRow extends WorkflowRun {
  key: number;
}

export const WorkflowWindow = ({ visual, active, still }: VisualProps<"workflow-window">) => {
  const { pointer, track, reset } = usePointer(still);
  const [played, setPlayed] = useState(still);
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setPlayed(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  // Load sequence — object-form springs keyed on `played` (re-renders are safe).
  const { grid } = useSpring({ grid: played ? 1 : -0.25, delay: LOAD.grid, immediate: still, config: SPRING_SOFT });
  const { chrome } = useSpring({ chrome: played ? 1 : 0, delay: LOAD.chrome, immediate: still, config: SPRING });
  const { status } = useSpring({ status: played ? 1 : 0, delay: LOAD.status, immediate: still, config: SPRING });
  const { draw } = useSpring({ draw: played ? 0 : 1, delay: LOAD.connectors, immediate: still, config: SPRING_SOFT });
  const nodes = useSprings(
    NODES.length,
    NODES.map((_, i) => ({ o: played ? 1 : 0, y: played ? 0 : 8, delay: LOAD.nodes[i], immediate: still, config: SPRING })),
  );
  const ports = useSprings(
    PORTS.length,
    PORTS.map(() => ({ s: played ? 1 : 0.4, o: played ? 1 : 0, delay: LOAD.connectors, immediate: still, config: SPRING_SOFT })),
  );

  // Last runs: the content rows at rest; each finished trip logs a new one.
  const [feed, setFeed] = useState<FeedRow[]>(() => visual.runs.map((r, i) => ({ ...r, key: -i - 1 })));
  const logged = useRef(0);

  // Live packet loop (Relay "живой прогон"), written straight to the DOM.
  const packet = useRef<SVGGElement>(null);
  const flashes = useRef<(HTMLSpanElement | null)[]>([]);
  useEffect(() => {
    if (!active || still) return;
    let t0 = -1;
    let trips = -1;
    return subscribeToTicker(
      (time) => {
        if (t0 < 0) t0 = time + LOAD.packet;
        const t = time - t0;
        const el = packet.current;
        if (t < 0 || !el) return;
        const k = Math.floor(t / LIVE.period);
        const into = t - k * LIVE.period;
        const p = into / LIVE.trip;
        if (p <= 1) {
          const [x, y] = pointAt(ease(p) * ROUTE.total);
          el.setAttribute("transform", `translate(${x} ${y})`);
          el.style.opacity = String(Math.min(1, p / 0.08, (1 - p) / 0.04));
        } else {
          el.style.opacity = "0";
          if (k > trips) {
            trips = k;
            const n = logged.current++;
            setFeed((prev) => {
              const next = visual.pool[n % visual.pool.length];
              const time = toTime(toSeconds(prev[0].time) + visual.gaps[n % visual.gaps.length]);
              return [{ ...next, time, key: n }, ...prev].slice(0, 4);
            });
          }
        }
        HITS.forEach((hit, i) => {
          const flash = flashes.current[i];
          if (!flash) return;
          const since = into - hit * LIVE.trip;
          const f = since < 0 || since > LIVE.flash ? 0 : (1 - since / LIVE.flash) ** 2;
          flash.style.opacity = String(f * 0.85);
          flash.style.transform = `translate(-50%, -50%) scale(${1 + (1 - f) * 1.4})`;
        });
      },
      () => 0,
    );
  }, [active, still, visual.pool, visual.gaps]);

  const at = (x: number, y: number): CSSProperties => ({ left: u(x, BOX.w), top: u(y, BOX.h) });

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 flex items-center justify-center overflow-hidden [container-type:size]"
      onPointerMove={track}
      onPointerLeave={reset}
    >
      {/* Bloom behind the glass so the frosting has something to frost. */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(45%_40%_at_62%_42%,var(--accent-soft),transparent_70%),radial-gradient(30%_30%_at_30%_70%,color-mix(in_srgb,var(--accent-light)_8%,transparent),transparent_70%)]" />

      <animated.div
        className="relative aspect-[720/560] w-[min(88cqw,calc(84cqh*720/560))] text-[calc(min(88cqw,calc(84cqh*720/560))/45)] @max-[30rem]:w-[min(98cqw,calc(94cqh*720/560))] @max-[30rem]:text-[calc(min(98cqw,calc(94cqh*720/560))/45)]"
        style={{
          transform: to([pointer.x, pointer.y], (x, y) =>
            x === 0 && y === 0 ? "none" : `perspective(${TILT.perspective}px) rotateX(${-y * TILT.deg}deg) rotateY(${x * TILT.deg}deg)`,
          ),
        }}
      >
        {/* The window: glass + gradient ring. */}
        <div className="absolute inset-0 overflow-hidden rounded-[1.25em] border border-glass-border bg-linear-160 from-surface-raised/85 to-surface/90 shadow-2xl backdrop-blur-xl">
          <DepthLayer pointer={pointer} depth={TILT.depth.grid} className="absolute inset-[-2em]">
            <animated.div
              className="absolute inset-0 bg-[radial-gradient(circle,color-mix(in_srgb,var(--paper)_13%,transparent)_0.07em,transparent_0.1em)] bg-size-[1.5em_1.5em]"
              style={{
                maskImage: grid.to((v) => (v >= 1 ? "none" : `radial-gradient(circle at 50% 45%, black ${v * 30}em, transparent ${v * 30 + 7.5}em)`)),
                WebkitMaskImage: grid.to((v) => (v >= 1 ? "none" : `radial-gradient(circle at 50% 45%, black ${v * 30}em, transparent ${v * 30 + 7.5}em)`)),
              }}
            />
          </DepthLayer>

          {/* Top bar */}
          <animated.div className="absolute inset-x-0 top-0 h-[3.5em] border-b border-line" style={{ opacity: chrome }}>
            <span className="absolute left-[1.5em] top-0 flex h-full items-center gap-[0.75em]">
              <span className="flex gap-[0.35em]">
                {[0, 1, 2].map((d) => (
                  <span key={d} className="size-[0.55em] rounded-full bg-paper/20" />
                ))}
              </span>
              <span className="text-[0.875em] text-paper">{visual.title}</span>
              <span className="h-[1em] w-px bg-line" />
              <span className="text-[0.6875em] uppercase tracking-[0.16em] text-ink-subtle">{visual.meta}</span>
            </span>
          </animated.div>
          <animated.span
            className="absolute right-[1.5em] top-0 flex h-[3.5em] items-center gap-[0.5em] text-[0.75em] text-accent"
            style={{ opacity: status }}
          >
            <span className="size-[0.5em] rounded-full bg-accent shadow-[0_0_0.75em_var(--accent)]" />
            {visual.status}
          </animated.span>

          {/* Flow: connectors, packet, port flashes, nodes. */}
          <DepthLayer pointer={pointer} depth={TILT.depth.flow} className="absolute inset-0">
            <svg viewBox={`0 0 ${BOX.w} ${BOX.h}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" fill="none">
              <defs>
                <linearGradient id="wf-connector" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" className="[stop-color:var(--accent)] [stop-opacity:0.3]" />
                  <stop offset="1" className="[stop-color:var(--accent)] [stop-opacity:0.95]" />
                </linearGradient>
              </defs>
              {CONNECTORS.map((s, i) => (
                <animated.path
                  key={i}
                  d={segD(s)}
                  stroke={i === 2 ? undefined : "url(#wf-connector)"}
                  className={i === 2 ? "stroke-accent/60" : undefined}
                  strokeWidth={2}
                  strokeLinecap="round"
                  pathLength={1}
                  strokeDasharray="1 1"
                  strokeDashoffset={draw}
                />
              ))}
              <g ref={packet} opacity={0}>
                <circle r={7} className="fill-accent/35" />
                <circle r={3} className="fill-accent-light" />
              </g>
            </svg>
            {PORTS.map(([x, y], i) => (
              <span key={i} className="absolute" style={at(x, y)}>
                <span
                  ref={(el) => {
                    flashes.current[i] = el;
                  }}
                  className="absolute left-0 top-0 size-[1em] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent opacity-0"
                />
                <animated.span
                  className="absolute left-0 top-0 block size-[0.5em] rounded-full border border-accent bg-surface"
                  style={{
                    opacity: ports[i].o,
                    transform: ports[i].s.to((v) => `translate(-50%, -50%) scale(${v})`),
                  }}
                />
              </span>
            ))}
            {visual.nodes.map((node, i) => (
              <animated.div
                key={node.title}
                className={`absolute flex flex-col justify-center gap-[0.25em] overflow-hidden rounded-[0.75em] border px-[1em] backdrop-blur-md ${i === 1 ? "border-accent/60 bg-accent/12 shadow-[0_0_2.5em_var(--accent-soft)]" : "border-glass-border bg-surface-raised/85 shadow-xl"}`}
                style={{
                  ...at(NODES[i][0], NODES[i][1]),
                  width: u(NODE.w, BOX.w),
                  height: u(NODE.h, BOX.h),
                  opacity: nodes[i].o,
                  transform: nodes[i].y.to((v) => (v === 0 ? "none" : `translateY(${v / 16}em)`)),
                }}
              >
                <span className="whitespace-nowrap text-[0.875em] font-medium leading-none text-paper">{node.title}</span>
                <span className="whitespace-nowrap text-[0.6875em] leading-none text-ink-subtle">{node.source}</span>
              </animated.div>
            ))}
          </DepthLayer>

          {/* Last runs */}
          <animated.div className="absolute inset-x-[1.5em] top-[24.75em]" style={{ opacity: chrome }}>
            <span className="block h-px bg-line" />
            <span className="mt-[0.9em] block text-[0.6875em] uppercase tracking-[0.16em] text-ink-subtle">{visual.runsLabel}</span>
          </animated.div>
          <RunFeed rows={feed} still={still} delay={LOAD.runs} played={played} />
        </div>
      </animated.div>
    </div>
  );
};

/** Row pitch (em of the window's font). */
const PITCH = 2.1;

const Row = ({ run, live }: { run: WorkflowRun; live: ReactNode }) => (
  <>
    {live}
    <span className="w-[6em] text-ink-subtle">{run.time}</span>
    <span className="flex-1 text-ink-muted">{run.name}</span>
    <span className="text-ink-subtle">{run.duration}</span>
  </>
);

const Dot = ({ live }: { live: boolean }) => <span className={`size-[0.5em] shrink-0 rounded-full ${live ? "bg-accent" : "bg-paper/25"}`} />;

/** Relay `Shift`: the new run slides into the top, the rest move down a row. */
const Shift = ({ rows }: { rows: FeedRow[] }) => {
  const { p } = useSpring({ from: { p: 0 }, to: { p: 1 }, config: SPRING });
  return (
    <>
      {rows.map((run, i) => (
        <animated.li
          key={run.key}
          className="absolute inset-x-0 top-0 flex h-[1.6em] items-center gap-[1.25em] text-[0.75em] tabular-nums"
          style={{
            transform: p.to((v) => `translateY(${((i - 1 + v) * PITCH) / 0.75}em)`),
            opacity: i === 0 ? p : i === 3 ? p.to((v) => 1 - v) : 1,
          }}
        >
          <Row
            run={run}
            live={
              i === 1 ? (
                <span className="relative size-[0.5em] shrink-0">
                  <span className="absolute inset-0 rounded-full bg-paper/25" />
                  <animated.span className="absolute inset-0 rounded-full bg-accent" style={{ opacity: p.to((v) => 1 - v) }} />
                </span>
              ) : (
                <Dot live={i === 0} />
              )
            }
          />
        </animated.li>
      ))}
    </>
  );
};

/**
 * Relay `LiveRuns`: the content rows at rest; each logged run remounts a
 * `Shift` (keyed by the run) that slides it in over the others.
 */
const RunFeed = ({ rows, still, delay, played }: { rows: FeedRow[]; still: boolean; delay: number; played: boolean }) => {
  const { rise } = useSpring({ rise: played ? 1 : 0, delay, immediate: still, config: SPRING });
  const fresh = rows[0].key >= 0;
  return (
    <animated.ul className="absolute inset-x-[1.5em] top-[28.75em] m-0 h-[6.6em] list-none overflow-hidden p-0" style={{ opacity: rise }}>
      {fresh ? (
        <Shift key={rows[0].key} rows={rows} />
      ) : (
        rows.slice(0, 3).map((run, i) => (
          <li
            key={run.key}
            className="absolute inset-x-0 top-0 flex h-[1.6em] items-center gap-[1.25em] text-[0.75em] tabular-nums"
            style={{ transform: `translateY(${(i * PITCH) / 0.75}em)` }}
          >
            <Row run={run} live={<Dot live={i === 0} />} />
          </li>
        ))
      )}
    </animated.ul>
  );
};
