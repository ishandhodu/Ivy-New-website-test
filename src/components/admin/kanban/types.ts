import type { Stage } from "@/lib/desk/stages";

/** One kanban card as the client gets it (dates as ISO strings). */
export interface BoardCard {
  id: string;
  ref: string;
  name: string;
  company: string | null;
  subtitle: string;
  value: number | null;
  position: number;
  nextStepAt: string | null;
  openTasks: number;
  unread: boolean;
  /** Days since it last changed stage — "going cold" once a proposal sits 7+. */
  idleDays: number;
}

export type BoardColumns = Record<Stage, BoardCard[]>;
