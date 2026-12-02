/**
 * Ivy Desk's shared class strings (ADR-0050). Tokens from `src/style/desk.css`
 * only — no raw colours. Plain strings, safe on server and client.
 */

/** A frosted glass panel: gradient hairline, top highlight, grain (`desk.css`). */
export const PANEL = "desk-glass rounded-desk";

/** The page's one hero panel: deeper elevation and a brighter ivy edge. */
export const PANEL_HERO = "desk-glass desk-glass-hero rounded-desk";

/** Gradient headline text (greeting, brand words). */
export const GRADIENT_TEXT = "bg-[image:var(--desk-gradient-text)] bg-clip-text text-transparent";

/** A row or card sitting on a panel. */
export const RAISED = "rounded-desk-sm border border-desk-line bg-desk-raised";

/** Small uppercase label above a field or section. */
export const LABEL = "text-[0.6875rem] font-medium uppercase tracking-[0.16em] text-desk-subtle";

/** Section heading inside a page. */
export const H2 = "text-[0.9375rem] font-medium tracking-[0.01em] text-desk-ink";

export const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-desk-ivy";

/** Inputs, selects, textareas. */
export const FIELD = `w-full rounded-desk-sm border border-desk-line bg-desk-raised px-[0.85rem] py-[0.6rem] text-[0.875rem] text-desk-ink placeholder:text-desk-subtle hover:border-desk-line-strong ${FOCUS}`;

const BTN = `inline-flex items-center justify-center gap-[0.45rem] rounded-desk-sm px-[0.95rem] py-[0.55rem] text-[0.8125rem] font-medium disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`;

/** The one loud button on a screen: the ivy → ocean gradient. */
export const BTN_PRIMARY = `${BTN} bg-[image:var(--desk-gradient)] text-desk-on-accent shadow-desk-glow hover:brightness-110`;

export const BTN_GHOST = `${BTN} border border-desk-line bg-desk-raised text-desk-ink hover:bg-desk-raised-hover hover:border-desk-line-strong`;

export const BTN_DANGER = `${BTN} border border-desk-danger-soft bg-desk-danger-soft text-desk-danger hover:brightness-125`;

/** Icon-only square button. */
export const BTN_ICON = `inline-flex size-[2rem] shrink-0 items-center justify-center rounded-desk-sm text-desk-muted hover:bg-desk-raised-hover hover:text-desk-ink ${FOCUS}`;

/** Text link inside desk copy. */
export const LINK = `text-desk-ink underline decoration-desk-line-strong underline-offset-[0.2em] hover:decoration-desk-ivy ${FOCUS}`;

export const NUM = "tabular-nums";
