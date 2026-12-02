import { Icon } from "@/components/admin/icons";
import { Rise } from "@/components/admin/motion";
import { KanbanBoard } from "@/components/admin/kanban/kanban-board";
import type { BoardCard, BoardColumns } from "@/components/admin/kanban/types";
import { projectLabel } from "@/lib/desk/alerts";
import { getDeskDb } from "@/lib/desk/db/client";
import { formatMoney } from "@/lib/desk/format";
import { pipelineBoard, type LeadRow } from "@/lib/desk/queries";
import { OPEN_STAGES, STAGES, STAGE_WEIGHT } from "@/lib/desk/stages";

import { NotConnected, PageHeader } from "./parts";

const toCard = (l: LeadRow, now: Date): BoardCard => ({
  id: l.id,
  ref: l.ref,
  name: l.contactName,
  company: l.company,
  subtitle: l.title ?? projectLabel(l.projectType),
  value: l.value,
  position: l.position,
  nextStepAt: l.nextStepAt?.toISOString() ?? null,
  openTasks: l.openTasks,
  unread: !l.seenAt,
  idleDays: Math.floor((now.getTime() - l.stageChangedAt.getTime()) / 86_400_000),
});

/** `/admin/pipeline`: the deal board (ADR-0050). Won/lost show the last 90 days. */
export const PipelineView = async () => {
  const db = getDeskDb();
  if (!db) return <NotConnected />;
  const now = new Date();
  const board = await pipelineBoard(db, now);
  const columns = Object.fromEntries(STAGES.map((s) => [s.value, board[s.value].map((l) => toCard(l, now))])) as BoardColumns;
  const open = OPEN_STAGES.flatMap((s) => board[s]);
  const openValue = open.reduce((sum, l) => sum + (l.value ?? 0), 0);
  const weighted = Math.round(open.reduce((sum, l) => sum + (l.value ?? 0) * STAGE_WEIGHT[l.stage], 0));

  return (
    <>
      <PageHeader
        title="Pipeline"
        lede={
          <>
            {open.length} open · {formatMoney(openValue)} in play · {formatMoney(weighted)} weighted forecast
            <span className="ml-[0.6rem] inline-flex items-center gap-[0.35rem] rounded-full border border-desk-line px-[0.55rem] py-[0.1rem] text-[0.75rem] text-desk-subtle max-lg:hidden">
              <Icon name="grip" className="size-[0.8rem]" strokeWidth={3} /> Drag a card by its grip to move it
            </span>
          </>
        }
      />
      <Rise order={1}>
        <KanbanBoard initial={columns} />
      </Rise>
    </>
  );
};
