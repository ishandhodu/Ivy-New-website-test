"use client";

import { animated, SpringValue, to, useSprings } from "@react-spring/web";
import type { OrbState } from "orbloom";
import { useEffect, useMemo, useState } from "react";

import { AgentOrb as Orb } from "@/components/3d/agent-orb";

import type { VisualProps } from "./types";

/** The orb tool's staging (its prompt): base #1c0a2b at ~0.19 L cooled toward a blue-violet night, accent key light up-left, faint aurora, quiet counter-light. */
const ATMOSPHERE = {
  background: [
    "radial-gradient(38% 30% at 34% 26%, oklch(0.66 0.17 295 / 0.24), transparent 70%)",
    "linear-gradient(135deg, transparent 40%, oklch(0.9 0.05 295 / 0.05) 50%, transparent 60%)",
    "radial-gradient(30% 26% at 78% 82%, oklch(0.45 0.2 290 / 0.12), transparent 70%)",
    "radial-gradient(85% 75% at 50% 42%, oklch(0.19 0.06 305), oklch(0.12 0.045 275) 55%, oklch(0.06 0.02 275) 100%)",
  ].join(", "),
};

/** Typing pace (ms per character) and the beats between lines. */
const PACE = { visitor: 38, agent: 30, think: 900, after: 700, hold: 3200 };
const LEAN = { px: 14, deg: 9, spring: { tension: 120, friction: 26 } };

const STATUS: Record<OrbState, string> = {
  idle: "Online",
  listening: "Listening",
  thinking: "Thinking",
  speaking: "Replying",
  success: "Sent",
  error: "Offline",
};

/**
 * AI agents — a glass nebula orb (GetLayers Orb Studio) that listens while
 * the visitor's message types in, thinks, then pulses as it "speaks" while
 * its reply types out; the exchange loops. The orb leans toward the pointer.
 */
export const AgentOrb = ({ visual, active, still }: VisualProps<"agent-orb">) => {
  const { chat } = visual;
  const [shown, setShown] = useState(still ? chat.length : 0);
  const [state, setState] = useState<OrbState>("idle");
  const typed = useMemo(() => chat.map((line) => new SpringValue(still ? line.text.length : 0)), [chat, still]);
  const lean = useMemo(() => ({ x: new SpringValue(0, { config: LEAN.spring }), y: new SpringValue(0, { config: LEAN.spring }) }), []);
  useEffect(() => () => [...typed, lean.x, lean.y].forEach((v) => v.stop()), [typed, lean]);

  // The conversation loop: type each line in turn, the orb's state following.
  useEffect(() => {
    if (!active || still) return;
    let live = true;
    const timers: number[] = [];
    const wait = (ms: number) => new Promise<void>((resolve) => timers.push(window.setTimeout(resolve, ms)));
    const run = async () => {
      while (live) {
        typed.forEach((v) => v.set(0));
        setShown(0);
        setState("idle");
        await wait(500);
        for (let i = 0; i < chat.length && live; i++) {
          const line = chat[i];
          if (line.from === "agent") {
            setState("thinking");
            await wait(PACE.think);
            if (!live) return;
            setState("speaking");
          } else {
            setState("listening");
          }
          setShown(i + 1);
          await typed[i].start({ to: line.text.length, config: { duration: line.text.length * PACE[line.from] } });
          if (!live) return;
          setState(line.from === "agent" ? "idle" : "listening");
          await wait(PACE.after);
        }
        await wait(PACE.hold);
      }
    };
    void run();
    return () => {
      live = false;
      timers.forEach((id) => window.clearTimeout(id));
      typed.forEach((v) => v.stop());
    };
  }, [active, still, chat, typed]);

  const bubbles = useSprings(
    chat.length,
    chat.map((_, i) => ({ o: i < shown ? 1 : 0, y: i < shown ? 0 : 0.75, immediate: still, config: { tension: 280, friction: 32 } })),
  );

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (still || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    lean.x.start(((e.clientX - r.left) / r.width) * 2 - 1);
    lean.y.start(((e.clientY - r.top) / r.height) * 2 - 1);
  };
  const onLeave = () => {
    lean.x.start(0);
    lean.y.start(0);
  };

  // Show the latest exchange: the visible window is the last two lines.
  const first = Math.max(0, shown - 2);

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 flex flex-col items-center justify-center gap-[2rem] overflow-hidden px-[2rem] [container-type:size]"
      style={ATMOSPHERE}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      <animated.div
        className="relative"
        style={{
          transform: to([lean.x, lean.y], (x, y) =>
            x === 0 && y === 0
              ? "none"
              : `perspective(900px) translate(${x * LEAN.px}px, ${y * LEAN.px}px) rotateY(${x * LEAN.deg}deg) rotateX(${-y * LEAN.deg}deg)`,
          ),
        }}
      >
        <Orb state={state} active={active} still={still} className="w-[min(20rem,44cqh)]" />
      </animated.div>

      <div className="flex w-[min(30rem,88cqw)] flex-col gap-[0.75rem]">
        <p className="m-0 flex items-center justify-between text-[0.6875rem] uppercase tracking-[0.18em] text-ink-subtle">
          <span>{visual.agent}</span>
          <span className="flex items-center gap-[0.5rem] text-accent-light">
            <span className="size-[0.375rem] rounded-full bg-accent" />
            {state === "idle" ? visual.status : STATUS[state]}
          </span>
        </p>
        <ol className="m-0 flex min-h-[7rem] list-none flex-col justify-start gap-[0.5rem] p-0">
          {chat.map((line, i) =>
            i < first || i >= Math.max(shown, still ? chat.length : 0) ? null : (
              <animated.li
                key={i}
                className={`max-w-[85%] rounded-[1rem] px-[1rem] py-[0.65rem] text-[0.9375rem] leading-[1.4] ${line.from === "agent" ? "self-start rounded-bl-[0.3rem] border border-accent/40 bg-accent/15 text-paper" : "self-end rounded-br-[0.3rem] bg-paper/10 text-ink-muted"}`}
                style={{ opacity: bubbles[i].o, transform: bubbles[i].y.to((v) => (v === 0 ? "none" : `translateY(${v}rem)`)) }}
              >
                <span className="grid">
                  <span className="invisible [grid-area:1/1]">{line.text}</span>
                  <animated.span className="[grid-area:1/1]">{typed[i].to((v) => line.text.slice(0, Math.round(v)))}</animated.span>
                </span>
              </animated.li>
            ),
          )}
        </ol>
      </div>
    </div>
  );
};
