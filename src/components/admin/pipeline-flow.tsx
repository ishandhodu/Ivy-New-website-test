import Link from "next/link";

import { adminPaths } from "@/lib/admin/paths";
import { STAGES, type Stage } from "@/lib/desk/stages";

import { STAGE_DOT } from "./stage-pill";
import { FOCUS, LABEL } from "./styles";

/**
 * Today's pipeline at a glance (ADR-0050): each stage a glowing node sized by
 * how many leads sit in it, joined by the ivy → ocean rule. Links to the board.
 */
export const PipelineFlow = ({ counts }: { counts: Record<Stage, number> }) => {
  const max = Math.max(1, ...Object.values(counts));
  return (
    <Link
      href={adminPaths.pipeline()}
      aria-label="Open the pipeline"
      className={`desk-glass block rounded-desk px-[1.1rem] py-[1rem] lg:px-[1.5rem] ${FOCUS}`}
    >
      <ol className="relative flex items-start justify-between">
        <span aria-hidden className="absolute top-[1.1rem] right-[4%] left-[4%] h-px bg-[image:var(--desk-rule)]" />
        {STAGES.map((s) => {
          const n = counts[s.value];
          const size = 0.7 + (n / max) * 0.9;
          return (
            <li key={s.value} className="relative flex min-w-0 flex-1 flex-col items-center gap-[0.45rem]">
              <span className="grid h-[2.2rem] place-items-center">
                <span
                  aria-hidden
                  style={{ width: `${size}rem`, height: `${size}rem` }}
                  className={`rounded-full ${STAGE_DOT[s.value]} ${n ? "shadow-desk-glow" : "opacity-30"}`}
                />
              </span>
              <span className="text-[1.05rem] font-medium leading-none text-desk-ink tabular-nums">{n}</span>
              <span className={`${LABEL} max-w-full truncate text-[0.625rem] max-sm:text-[0.5625rem] max-sm:tracking-[0.06em]`}>
                <span className="max-sm:hidden">{s.label}</span>
                <span className="sm:hidden">{s.short}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </Link>
  );
};
