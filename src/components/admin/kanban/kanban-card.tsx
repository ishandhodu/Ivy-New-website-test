"use client";

import { animated, to, useSpring } from "@react-spring/web";
import { useDrag } from "@use-gesture/react";
import Link from "next/link";
import { useState } from "react";

import { useMotionOff } from "@/hooks/animation/use-motion-off";
import { adminPaths } from "@/lib/admin/paths";
import { formatMoney, relativeTime } from "@/lib/desk/format";
import { STAGES, type Stage } from "@/lib/desk/stages";

import { Icon } from "../icons";
import { FOCUS } from "../styles";
import type { BoardCard } from "./types";

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/**
 * A draggable deal card (ADR-0050). The grip is the handle — it alone has
 * `touch-action: none`, so the page still scrolls under a thumb anywhere else.
 * While dragged the card follows the pointer on a spring and tilts with the
 * drag's velocity; on release it springs home and the board moves it.
 * The stage `<select>` is the keyboard (and no-drag) way to move it.
 */
export const KanbanCard = ({
  card,
  stage,
  onDrop,
  onMove,
  onHover,
}: {
  card: BoardCard;
  stage: Stage;
  onDrop: (cardId: string, x: number, y: number) => void;
  onMove: (cardId: string, stage: Stage) => void;
  /** Pointer position while dragging (null once released) — lights the target column. */
  onHover: (x: number | null) => void;
}) => {
  const reduced = useMotionOff();
  // Declarative: the board re-renders while a card is dragged (the target
  // column lights up), and an imperative spring would reset on every render.
  const [drag, setDrag] = useState({ x: 0, y: 0, rot: 0, active: false });
  const dragging = drag.active;
  const { x, y, rot, scale } = useSpring({
    x: drag.x,
    y: drag.y,
    rot: drag.rot,
    scale: dragging && !reduced ? 1.04 : 1,
    immediate: (key: string) => reduced || (dragging && (key === "x" || key === "y")),
    config: { tension: 320, friction: 26 },
  });

  const bind = useDrag(
    ({ active, last, movement: [mx, my], velocity: [vx], direction: [dx], xy: [px, py] }) => {
      if (active) {
        onHover(px);
        setDrag({ x: mx, y: my, rot: reduced ? 0 : clamp(dx * vx * 6, -9, 9), active: true });
      }
      if (last) {
        onHover(null);
        setDrag({ x: 0, y: 0, rot: 0, active: false });
        if (Math.abs(mx) + Math.abs(my) > 8) onDrop(card.id, px, py);
      }
    },
    { filterTaps: true, pointer: { capture: true } },
  );

  const cold = stage === "proposal" && card.idleDays >= 7;

  return (
    <animated.li
      data-card-id={card.id}
      data-dragging={dragging || undefined}
      style={{
        transform: to([x, y, rot, scale], (tx, ty, r, s) => `translate3d(${tx}px, ${ty}px, 0) rotate(${r}deg) scale(${s})`),
        zIndex: dragging ? 50 : undefined,
      }}
      className={`relative flex flex-col gap-[0.55rem] rounded-desk-sm border bg-desk-panel-solid p-[0.8rem] ${
        dragging ? "border-desk-ivy shadow-desk-glow" : "border-desk-line shadow-desk hover:border-desk-line-strong"
      }`}
    >
      <div className="flex items-start gap-[0.4rem]">
        <Link href={adminPaths.lead(card.id)} className={`min-w-0 flex-1 rounded-[0.25rem] ${FOCUS}`}>
          <p className="flex items-center gap-[0.4rem] truncate text-[0.875rem] font-medium text-desk-ink">
            {card.unread ? <span aria-label="Unread" className="size-[0.45rem] shrink-0 rounded-full bg-desk-ivy" /> : null}
            {card.name}
          </p>
          <p className="truncate text-[0.75rem] text-desk-subtle">{card.company ?? card.subtitle}</p>
        </Link>
        <button
          type="button"
          {...bind()}
          aria-label={`Drag ${card.name}`}
          className={`-mr-[0.3rem] -mt-[0.2rem] grid size-[1.75rem] shrink-0 cursor-grab touch-none place-items-center rounded-[0.35rem] text-desk-subtle hover:bg-desk-raised-hover hover:text-desk-ink active:cursor-grabbing ${FOCUS}`}
        >
          <Icon name="grip" strokeWidth={3} />
        </button>
      </div>
      {card.company ? <p className="truncate text-[0.75rem] text-desk-muted">{card.subtitle}</p> : null}
      <div className="flex items-center gap-[0.5rem] text-[0.75rem] text-desk-subtle">
        <span className={`tabular-nums ${card.value ? "text-desk-ink" : ""}`}>{formatMoney(card.value)}</span>
        {card.openTasks ? (
          <span className="flex items-center gap-[0.2rem]">
            <Icon name="tasks" className="size-[0.8rem]" />
            {card.openTasks}
          </span>
        ) : null}
        {card.nextStepAt ? <span className="ml-auto tabular-nums">{relativeTime(card.nextStepAt)}</span> : null}
        {cold ? <span className="ml-auto rounded-full bg-desk-warn-soft px-[0.45rem] text-desk-warn">cold {card.idleDays}d</span> : null}
      </div>
      <label className="sr-only focus-within:not-sr-only max-lg:not-sr-only">
        <span className="sr-only">Move {card.name} to</span>
        <select value={stage} onChange={(e) => onMove(card.id, e.target.value as Stage)} className="w-full rounded-[0.35rem] border border-desk-line bg-desk-raised px-[0.4rem] py-[0.2rem] text-[0.75rem] text-desk-ink">
          {STAGES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
    </animated.li>
  );
};
