"use client";

import { animated, useSpring } from "@react-spring/web";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";

import { QuoteParticles } from "@/components/3d/quote-particles";
import type { QuoteOption } from "@/data/content/services";

import type { VisualProps } from "./types";

// 📖 GetLayers template "Relay" — `sections/pricing/run-meter.tsx` (a native
// range input laid invisibly over a drawn track, so keyboard, touch and
// screen readers work while the drawn knob and fill trail it on a spring) and
// `price-roll.tsx` (odometer digits that roll left to right and spring their
// column widths). Behind them, the GetLayers Particle Forms `portal` form
// re-forms and flashes as each quote lands.

const SPRING = { tension: 280, friction: 32 };
const SPRING_SOFT = { tension: 120, friction: 26 };
/** SPRING_SOFT ~20 % quicker: tension ×1.5, friction ×√1.5 keeps its damping. */
const SOFT_FAST = { tension: SPRING_SOFT.tension * 1.5, friction: SPRING_SOFT.friction * 1.22 };
const STEP = 70;
/** A quote "lands" this long after the last change (drags settle first). */
const LAND_MS = 260;
/** The missed-call toast: first show, how long it stays, the cycle. */
const TOAST = { first: 2200, stay: 4200, every: 9000 };

const priceOf = (o: QuoteOption, size: number) => Math.round((o.base + o.rate * (size - o.min)) / 5) * 5;
const money = (n: number) => `$${n.toLocaleString("en-US")}`;

/* ─── Relay `price-roll.tsx` ────────────────────────────────────────────── */

/** Row 10 of each strip is empty — a column that the current price doesn't use. */
const BLANK = 10;
const ROWS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", " "];
/** Zero-width text keeps a line box (and so the baseline) in an empty column. */
const ZWSP = "​";

const Digit = ({ value, delay, widths, still }: { value: number; delay: number; widths: readonly number[] | null; still: boolean }) => {
  const target = widths ? (value === BLANK ? 0 : widths[value]) : 0;
  /* the first measured width is applied as-is; only later changes spring */
  const primed = useRef(false);
  useEffect(() => {
    if (widths) primed.current = true;
  }, [widths]);
  const { d, w } = useSpring({
    d: value,
    w: target,
    delay: (key: string) => (key === "w" && !primed.current ? 0 : delay),
    config: SOFT_FAST,
    /* before the glyphs are measured the column sizes itself */
    immediate: (key: string) => still || (key === "w" && !primed.current),
  });
  return (
    <animated.span className="relative inline-block" style={{ width: widths ? w.to((v) => `${v}px`) : undefined }}>
      {/* Sizer: the real digit in flow keeps the advance and baseline. */}
      <span className="text-transparent">{value === BLANK ? ZWSP : ROWS[value]}</span>
      <span className="absolute inset-0 overflow-clip">
        <animated.span className="absolute inset-x-0 flex flex-col" style={{ top: d.to((v) => `${-v * 100}%`) }}>
          {ROWS.map((row, n) => (
            <span key={n} className="block">
              {row}
            </span>
          ))}
        </animated.span>
      </span>
    </animated.span>
  );
};

const PriceRoll = ({ price, columns, still, className = "" }: { price: string; columns: number; still: boolean; className?: string }) => {
  const prefix = price.replace(/[\d,]/g, "");
  const digits = price.replace(/\D/g, "").padStart(columns, "x");
  const probe = useRef<HTMLSpanElement>(null);
  const [widths, setWidths] = useState<number[] | null>(null);
  useEffect(() => {
    let live = true;
    void document.fonts.ready.then(() => {
      const el = probe.current;
      if (!live || !el) return;
      setWidths([...el.children].map((child) => child.getBoundingClientRect().width));
    });
    return () => {
      live = false;
    };
  }, []);
  return (
    <span className={`relative whitespace-nowrap ${className}`}>
      <span aria-hidden="true">
        {prefix}
        {[...digits].map((ch, n) => (
          <Digit key={n} value={ch === "x" ? BLANK : Number(ch)} delay={n * 0.8 * STEP} widths={widths} still={still} />
        ))}
      </span>
      <span ref={probe} aria-hidden="true" className="invisible absolute left-0 top-0">
        {ROWS.slice(0, BLANK).map((row) => (
          <span key={row} className="inline-block">
            {row}
          </span>
        ))}
      </span>
    </span>
  );
};

/* ─── the demo ──────────────────────────────────────────────────────────── */

export const InstantQuote = ({ visual, active, still }: VisualProps<"instant-quote">) => {
  const uid = useId();
  const [pick, setPick] = useState(0);
  const option = visual.options[pick];
  const [size, setSize] = useState(Math.min(option.max, Math.max(option.min, visual.start)));
  const price = priceOf(option, size);
  const columns = Math.max(...visual.options.map((o) => String(priceOf(o, o.max)).length));

  // A quote lands once the inputs rest — the particles re-form and flash.
  const [pulse, setPulse] = useState(0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = window.setTimeout(() => setPulse((n) => n + 1), LAND_MS);
    return () => window.clearTimeout(id);
  }, [pick, size]);

  // Meter: the drawn fill + knob trail the native input on a spring.
  const fill = (size - option.min) / (option.max - option.min);
  const { knob } = useSpring({ knob: fill, immediate: still, config: SPRING });
  const meterStyle = { "--quote-fill": knob.to((v) => String(v)) } as unknown as CSSProperties;

  // The toast slides in, stays, leaves — on a cycle while live.
  const [toast, setToast] = useState(still);
  useEffect(() => {
    if (!active || still) return;
    const timers: number[] = [];
    const cycle = (delay: number) => {
      timers.push(
        window.setTimeout(() => {
          setToast(true);
          timers.push(window.setTimeout(() => setToast(false), TOAST.stay));
          cycle(TOAST.every);
        }, delay),
      );
    };
    cycle(TOAST.first);
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [active, still]);
  const toastSpring = useSpring({ t: toast ? 1 : 0, immediate: still, config: SPRING_SOFT });

  const { rise } = useSpring({ from: { rise: still ? 1 : 0 }, to: { rise: 1 }, delay: 200, immediate: still, config: SPRING_SOFT });

  return (
    <div className="absolute inset-0 overflow-hidden [container-type:size]">
      <QuoteParticles
        seed={pick}
        pulse={pulse}
        active={active}
        still={still}
        className="absolute inset-0 mix-blend-screen [mask-image:radial-gradient(70%_70%_at_62%_45%,black_40%,transparent_100%)]"
      />

      {/* Missed-call toast (decoration). */}
      <animated.div
        aria-hidden="true"
        className="absolute right-[1.5rem] top-[3.75rem] flex w-[min(17rem,70cqw)] items-center gap-[0.75rem] rounded-[1rem] border border-glass-border bg-surface-raised/85 p-[0.75rem] shadow-2xl backdrop-blur-xl [@container_(max-height:22rem)]:hidden"
        style={{
          opacity: toastSpring.t,
          transform: toastSpring.t.to((v) => (v >= 1 ? "none" : `translateY(${(v - 1) * 1.25}rem) scale(${0.96 + 0.04 * v})`)),
        }}
      >
        <span className="flex size-[2.25rem] shrink-0 items-center justify-center rounded-[0.65rem] bg-linear-135 from-accent to-accent-light text-[0.75rem] font-medium text-ink">SMS</span>
        <span className="flex min-w-0 flex-col gap-[0.15rem]">
          <span className="flex items-center gap-[0.4rem] text-[0.8125rem] text-paper">
            {visual.toast.title}
            <span className="text-accent-light">→</span>
          </span>
          <span className="text-[0.75rem] text-ink-muted">{visual.toast.body}</span>
        </span>
        <span className="ml-auto self-start text-[0.6875rem] text-ink-subtle">now</span>
      </animated.div>

      {/* The quote card — real, labelled controls. */}
      <animated.form
        onSubmit={(e) => e.preventDefault()}
        aria-label="Instant quote demo"
        className="absolute bottom-[1.5rem] left-[1.5rem] flex w-[min(25rem,calc(100cqw-3rem))] flex-col gap-[1.25rem] rounded-[1.25rem] border border-glass-border bg-surface/80 p-[1.5rem] shadow-2xl backdrop-blur-xl [@container_(max-height:22rem)]:bottom-[0.75rem] [@container_(max-height:22rem)]:left-[0.75rem] [@container_(max-height:22rem)]:w-[calc(100cqw-1.5rem)] [@container_(max-height:22rem)]:gap-[0.75rem] [@container_(max-height:22rem)]:p-[1rem]"
        style={{ opacity: rise, transform: rise.to((v) => (v >= 1 ? "none" : `translateY(${1 - v}rem)`)) }}
      >
        <fieldset className="m-0 flex flex-col gap-[0.6rem] border-0 p-0">
          <legend className="mb-[0.6rem] p-0 text-[0.6875rem] uppercase tracking-[0.16em] text-ink-subtle">{visual.serviceLabel}</legend>
          <div className="flex flex-wrap gap-[0.4rem]">
            {visual.options.map((o, i) => (
              <label key={o.label} className="relative cursor-pointer">
                <input
                  type="radio"
                  name={`${uid}-service`}
                  value={o.label}
                  checked={pick === i}
                  onChange={() => {
                    setPick(i);
                    setSize((s) => Math.min(o.max, Math.max(o.min, s)));
                  }}
                  className="peer absolute inset-0 m-0 cursor-pointer appearance-none rounded-full outline-accent focus-visible:outline-2 focus-visible:outline-offset-2"
                />
                <span
                  className={`block rounded-full border px-[0.85rem] py-[0.4rem] text-[0.8125rem] ${pick === i ? "border-accent bg-accent/20 text-paper" : "border-line text-ink-muted peer-hover:text-paper"}`}
                >
                  {o.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-[0.6rem]">
          <div className="flex items-baseline justify-between">
            <label htmlFor={`${uid}-size`} className="text-[0.6875rem] uppercase tracking-[0.16em] text-ink-subtle">
              {visual.sizeLabel}
            </label>
            <span aria-hidden="true" className="text-[0.8125rem] tabular-nums text-paper">
              {size.toLocaleString("en-US")} {option.unit}
            </span>
          </div>
          <animated.div className="relative h-[1.75rem]" style={meterStyle}>
            <input
              id={`${uid}-size`}
              type="range"
              min={option.min}
              max={option.max}
              step={option.step}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              aria-valuetext={`${size.toLocaleString("en-US")} ${option.unit}, ${money(price)}`}
              className="peer absolute inset-0 z-[1] m-0 size-full cursor-pointer appearance-none opacity-0"
            />
            <span className="pointer-events-none absolute inset-x-0 top-1/2 h-[0.375rem] -translate-y-1/2 overflow-hidden rounded-full bg-paper/10 outline-offset-4 outline-accent peer-focus-visible:outline-2">
              <span className="block h-full w-[calc(var(--quote-fill)*100%)] bg-linear-to-r from-accent/60 to-accent-light" />
            </span>
            <span className="pointer-events-none absolute top-1/2 size-[1.25rem] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent-light bg-paper shadow-[0_0_1rem_var(--accent)] left-[calc(var(--quote-fill)*100%)]" />
          </animated.div>
        </div>

        <div className="flex items-end justify-between gap-[1rem] border-t border-line pt-[1rem] [@container_(max-height:22rem)]:pt-[0.6rem]">
          <span className="text-[0.6875rem] uppercase tracking-[0.16em] text-ink-subtle">{visual.priceLabel}</span>
          <output htmlFor={`${uid}-size`} aria-live="polite" className="text-paper">
            <span className="sr-only">{money(price)}</span>
            <PriceRoll price={money(price)} columns={columns} still={still} className="text-[2.75rem] font-medium leading-none tracking-[-0.03em] [@container_(max-height:22rem)]:text-[2rem]" />
          </output>
        </div>
      </animated.form>
    </div>
  );
};
