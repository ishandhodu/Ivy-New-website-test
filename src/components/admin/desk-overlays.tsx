"use client";

import { CommandPalette } from "./command-palette";
import { DeskDialog } from "./desk-dialog";
import { useDeskUi } from "./desk-ui-store";
import { Icon } from "./icons";
import { HoverLift } from "./motion";
import { NewLeadDialog } from "./new-lead-dialog";
import { BTN_GHOST, BTN_PRIMARY } from "./styles";
import { TaskAddForm } from "./task-add-form";

const NewTaskDialog = () => {
  const { overlay, close } = useDeskUi();
  return (
    <DeskDialog open={overlay === "new-task"} onClose={close} title="New task" size="md">
      <div className="p-[1.25rem]">
        <TaskAddForm onDone={close} autoFocus />
      </div>
    </DeskDialog>
  );
};

/** Every desk overlay, mounted once in the shell. */
export const DeskOverlays = () => (
  <>
    <CommandPalette />
    <NewLeadDialog />
    <NewTaskDialog />
  </>
);

/**
 * "New lead" + the ⌘K search trigger. `stack` (the sidebar): two full-width
 * rows; otherwise one compact row for the phone header.
 */
export const DeskQuickActions = ({ stack = false }: { stack?: boolean }) => {
  const open = useDeskUi((s) => s.open);
  return (
    <div className={stack ? "flex flex-col gap-[0.5rem]" : "flex items-center gap-[0.5rem]"}>
      <HoverLift className="rounded-desk-sm" glowClassName="rounded-desk-sm shadow-desk-glow">
        <button type="button" onClick={() => open("new-lead")} className={`${BTN_PRIMARY} w-full`} aria-label="New lead">
          <Icon name="plus" />
          <span className={stack ? "" : "hidden sm:inline"}>New lead</span>
        </button>
      </HoverLift>
      <button
        type="button"
        onClick={() => open("palette")}
        aria-label="Search (⌘K)"
        className={`${BTN_GHOST} min-w-0 justify-start text-desk-subtle ${stack ? "w-full" : "order-first flex-1"}`}
      >
        <Icon name="search" />
        <span className="flex-1 truncate text-left">Search…</span>
        <kbd className="hidden rounded-[0.3rem] border border-desk-line px-[0.35rem] text-[0.6875rem] text-desk-subtle lg:inline">⌘K</kbd>
      </button>
    </div>
  );
};
