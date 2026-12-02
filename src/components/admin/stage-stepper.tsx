"use client";

import { animated, useSpring } from "@react-spring/web";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useMotionOff } from "@/hooks/animation/use-motion-off";
import { apiFetch } from "@/lib/api-client";
import { STAGES, type Stage } from "@/lib/desk/stages";

import { FOCUS } from "./styles";

/** The forward path; Lost sits apart as its own exit. */
const PATH = STAGES.filter((s) => s.value !== "lost");

/**
 * The lead's stage as a segmented stepper (ADR-0050): the path New → Won lit
 * up to where the deal is, the fill springing along when a step is clicked.
 * Click a step (or Lost) to move the deal; the timeline logs it.
 */
export const StageStepper = ({ leadId, stage }: { leadId: string; stage: Stage }) => {
  const router = useRouter();
  const reduced = useMotionOff();
  const [current, setCurrent] = useState<Stage>(stage);
  const [busy, setBusy] = useState(false);
  const index = PATH.findIndex((s) => s.value === current);
  const lost = current === "lost";
  const { fill } = useSpring({
    fill: lost ? 0 : (index + 1) / PATH.length,
    immediate: reduced,
    config: { tension: 200, friction: 28 },
  });

  const move = async (next: Stage) => {
    if (next === current || busy) return;
    const before = current;
    const patch: Record<string, string> = { stage: next };
    if (next === "lost") {
      const reason = window.prompt("Why was it lost? (optional)");
      if (reason?.trim()) patch.lostReason = reason.trim();
    }
    setCurrent(next);
    setBusy(true);
    try {
      await apiFetch(`/api/admin/leads/${leadId}`, { method: "PATCH", body: JSON.stringify(patch) });
      router.refresh();
    } catch {
      setCurrent(before);
    } finally {
      setBusy(false);
    }
  };

  return (
    <nav aria-label="Deal stage" className="flex min-w-0 flex-wrap items-center gap-[0.6rem]">
      <ol className="relative flex min-w-0 flex-1 overflow-hidden rounded-full border border-desk-line bg-desk-raised p-[0.2rem]">
        <animated.span
          aria-hidden
          style={{ width: fill.to((f) => `calc(${f * 100}% - 0.4rem * ${f})`) }}
          className="absolute top-[0.2rem] bottom-[0.2rem] left-[0.2rem] rounded-full bg-[image:var(--desk-gradient)] opacity-90 shadow-desk-glow"
        />
        {PATH.map((s, i) => {
          const reached = !lost && i <= index;
          return (
            <li key={s.value} className="relative min-w-0 flex-1">
              <button
                type="button"
                onClick={() => move(s.value)}
                aria-current={s.value === current ? "step" : undefined}
                disabled={busy}
                className={`w-full truncate rounded-full px-[0.4rem] py-[0.35rem] text-[0.75rem] font-medium ${FOCUS} ${
                  reached ? "text-desk-on-accent" : "text-desk-muted hover:text-desk-ink"
                }`}
              >
                {s.label}
              </button>
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        onClick={() => move("lost")}
        aria-pressed={lost}
        disabled={busy}
        className={`rounded-full border px-[0.75rem] py-[0.4rem] text-[0.75rem] ${FOCUS} ${
          lost ? "border-desk-danger-soft bg-desk-danger-soft text-desk-danger" : "border-desk-line text-desk-subtle hover:text-desk-ink"
        }`}
      >
        Lost
      </button>
    </nav>
  );
};
