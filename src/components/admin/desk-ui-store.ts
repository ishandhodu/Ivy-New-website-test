import { create } from "zustand";

/**
 * Which desk overlay is open (ADR-0050): the ⌘K palette, the new-lead form or
 * the new-task form. One at a time — opening one closes the others.
 */
export type DeskOverlay = "palette" | "new-lead" | "new-task" | null;

interface DeskUiState {
  overlay: DeskOverlay;
  open: (overlay: Exclude<DeskOverlay, null>) => void;
  close: () => void;
}

export const useDeskUi = create<DeskUiState>((set) => ({
  overlay: null,
  open: (overlay) => set({ overlay }),
  close: () => set({ overlay: null }),
}));
