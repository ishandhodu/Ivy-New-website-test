/**
 * The pipeline a lead moves through (ADR-0050). `short` fits a phone column. Plain data, safe on the
 * client: the kanban columns, the stage pill and the API all read this list.
 */
export const STAGES = [
  { value: "new", label: "New", short: "New", hint: "Just landed — reply inside 24 h" },
  { value: "contacted", label: "Contacted", short: "Replied", hint: "We replied, waiting on them" },
  { value: "discovery", label: "Discovery", short: "Call", hint: "Call booked or held" },
  { value: "proposal", label: "Proposal", short: "Sent", hint: "Scope and price sent" },
  { value: "won", label: "Won", short: "Won", hint: "Signed — build time" },
  { value: "lost", label: "Lost", short: "Lost", hint: "Not this time" },
] as const;

export type Stage = (typeof STAGES)[number]["value"];

export const STAGE_VALUES = STAGES.map((s) => s.value) as [Stage, ...Stage[]];

/** Stages still in play: counted in the open pipeline value. */
export const OPEN_STAGES: readonly Stage[] = ["new", "contacted", "discovery", "proposal"];

/** Rough chance each open stage closes, for the weighted forecast. */
export const STAGE_WEIGHT: Record<Stage, number> = {
  new: 0.1,
  contacted: 0.2,
  discovery: 0.4,
  proposal: 0.6,
  won: 1,
  lost: 0,
};

export const stageLabel = (stage: string): string =>
  STAGES.find((s) => s.value === stage)?.label ?? stage;

export const isStage = (value: string): value is Stage =>
  (STAGE_VALUES as readonly string[]).includes(value);
