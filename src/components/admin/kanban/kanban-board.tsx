"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { apiFetch } from "@/lib/api-client";
import { formatMoneyCompact } from "@/lib/desk/format";
import { moveCard } from "@/lib/desk/positions";
import { STAGES, type Stage } from "@/lib/desk/stages";

import { STAGE_DOT } from "../stage-pill";
import { LABEL } from "../styles";
import { KanbanCard } from "./kanban-card";
import type { BoardCard, BoardColumns } from "./types";

const findCard = (cols: BoardColumns, id: string): { stage: Stage; card: BoardCard } | null => {
  for (const s of STAGES) {
    const card = cols[s.value].find((c) => c.id === id);
    if (card) return { stage: s.value, card };
  }
  return null;
};

/**
 * The pipeline (ADR-0050): six stage columns, drag a card within or across
 * them. The move shows at once and is saved with one PATCH; if the save
 * fails the board snaps back.
 */
export const KanbanBoard = ({ initial }: { initial: BoardColumns }) => {
  const router = useRouter();
  const [cols, setCols] = useState<BoardColumns>(initial);
  const [error, setError] = useState<string | null>(null);
  const columnRefs = useRef<Partial<Record<Stage, HTMLUListElement | null>>>({});
  const [over, setOver] = useState<Stage | null>(null);

  /** The column nearest to a pointer's x. */
  const columnAt = (x: number): Stage | null => {
    let target: Stage | null = null;
    let nearest = Infinity;
    for (const s of STAGES) {
      const el = columnRefs.current[s.value];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      const d = x < r.left ? r.left - x : x > r.right ? x - r.right : 0;
      if (d < nearest) {
        nearest = d;
        target = s.value;
      }
    }
    return target;
  };
  const onHover = (x: number | null) => {
    const next = x === null ? null : columnAt(x);
    setOver((prev) => (prev === next ? prev : next));
  };

  const commit = async (cardId: string, target: Stage, index: number) => {
    const found = findCard(cols, cardId);
    if (!found) return;
    const before = cols;
    const { list, position } = moveCard(cols[target], found.card, index);
    const next: BoardColumns = { ...cols, [found.stage]: cols[found.stage].filter((c) => c.id !== cardId), [target]: list };
    const patch: Record<string, unknown> = { position };
    if (target !== found.stage) {
      patch.stage = target;
      if (target === "lost") {
        const reason = window.prompt(`Why was ${found.card.name} lost? (optional)`);
        if (reason) patch.lostReason = reason.trim();
      }
    }
    setCols(next);
    setError(null);
    try {
      await apiFetch(`/api/admin/leads/${cardId}`, { method: "PATCH", body: JSON.stringify(patch) });
      router.refresh();
    } catch (err) {
      setCols(before);
      setError(err instanceof Error ? err.message : "Couldn't move it — put it back.");
    }
  };

  /** Where a pointer at (x, y) lands: the column under it, and the slot by card midpoints. */
  const onDrop = (cardId: string, x: number, y: number) => {
    const target = columnAt(x);
    if (!target) return;
    const cards = [...(columnRefs.current[target]?.querySelectorAll<HTMLElement>("[data-card-id]") ?? [])].filter(
      (el) => el.dataset.cardId !== cardId,
    );
    const index = cards.filter((el) => {
      const r = el.getBoundingClientRect();
      return r.top + r.height / 2 < y;
    }).length;
    void commit(cardId, target, index);
  };

  const onMove = (cardId: string, stage: Stage) => void commit(cardId, stage, 0);

  return (
    <div className="flex flex-col gap-[0.75rem]">
      {error ? (
        <p role="alert" className="text-[0.8125rem] text-desk-danger">
          {error}
        </p>
      ) : null}
      <div className="desk-fade-x -mx-[1rem] flex snap-x snap-mandatory scroll-px-[1rem] gap-[0.75rem] overflow-x-auto px-[1rem] pb-[1rem] xl:mx-0 xl:overflow-visible xl:px-0 xl:[mask-image:none]">
        {STAGES.map((s) => {
          const cards = cols[s.value];
          const total = cards.reduce((sum, c) => sum + (c.value ?? 0), 0);
          return (
            <section
              key={s.value}
              aria-label={`${s.label}: ${cards.length} leads`}
              className={`desk-glass flex w-[78vw] has-[[data-dragging]]:z-30 shrink-0 snap-start flex-col gap-[0.6rem] rounded-desk p-[0.6rem] sm:w-[16rem] xl:w-auto xl:min-w-0 xl:flex-1 ${
                over === s.value ? "desk-glass-hero" : ""
              }`}
            >
              <header className="flex flex-col gap-[0.35rem] px-[0.3rem] pt-[0.2rem]">
                <span aria-hidden className={`h-[0.15rem] w-full rounded-full opacity-70 ${STAGE_DOT[s.value]}`} />
                <div className="flex items-baseline justify-between gap-[0.5rem]">
                  <h2 className="flex items-baseline gap-[0.45rem] text-[0.875rem] font-medium text-desk-ink">
                    {s.label}
                    <span className="text-[0.75rem] text-desk-subtle tabular-nums">{cards.length}</span>
                  </h2>
                  <span className="text-[0.75rem] text-desk-muted tabular-nums">{total ? formatMoneyCompact(total) : ""}</span>
                </div>
                <p className={`${LABEL} normal-case tracking-normal`}>{s.hint}</p>
              </header>
              <ul
                ref={(el) => {
                  columnRefs.current[s.value] = el;
                }}
                className="flex min-h-[6rem] flex-1 flex-col gap-[0.5rem]"
              >
                {cards.map((c) => (
                  <KanbanCard key={c.id} card={c} stage={s.value} onDrop={onDrop} onMove={onMove} onHover={onHover} />
                ))}
                {cards.length === 0 ? (
                  <li
                    aria-hidden
                    className={`grid flex-1 place-items-center rounded-desk-sm border border-dashed text-[0.75rem] ${
                      over === s.value ? "border-desk-ivy text-desk-ivy" : "border-desk-line text-desk-subtle"
                    }`}
                  >
                    Drop here
                  </li>
                ) : null}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
};
