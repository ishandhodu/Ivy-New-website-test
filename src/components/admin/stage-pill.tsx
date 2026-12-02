import { stageLabel, type Stage } from "@/lib/desk/stages";

/** The stage's hue as a background utility (dot) — tokens in `desk.css`. */
export const STAGE_DOT: Record<Stage, string> = {
  new: "bg-desk-stage-new",
  contacted: "bg-desk-stage-contacted",
  discovery: "bg-desk-stage-discovery",
  proposal: "bg-desk-stage-proposal",
  won: "bg-desk-stage-won",
  lost: "bg-desk-stage-lost",
};

/** A lead's stage: a coloured dot and its name. */
export const StagePill = ({ stage }: { stage: Stage }) => (
  <span className="inline-flex shrink-0 items-center gap-[0.4rem] rounded-full border border-desk-line bg-desk-raised px-[0.55rem] py-[0.15rem] text-[0.75rem] text-desk-muted">
    <span aria-hidden className={`size-[0.45rem] rounded-full ${STAGE_DOT[stage]}`} />
    {stageLabel(stage)}
  </span>
);
