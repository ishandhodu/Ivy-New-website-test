"use client";

import { animated, to, useSpring } from "@react-spring/web";
import { useEffect, useRef, type ReactNode } from "react";

import { useMotionOff } from "@/hooks/animation/use-motion-off";

import { Icon } from "./icons";
import { BTN_ICON } from "./styles";

/**
 * The dialog surface: opaque and edge-lit. Neither it nor the scrim uses
 * `backdrop-filter` — a blurred `::backdrop` made Chromium drop the whole
 * dialog's paint (the palette vanished behind the blur).
 */
const SURFACE =
  "rounded-desk border border-transparent [background:var(--desk-solid-fill)_padding-box,var(--desk-edge-hero)_border-box] shadow-[var(--desk-highlight),var(--desk-elevate-hero)]";

interface DeskDialogProps {
  open: boolean;
  onClose: () => void;
  /** Accessible name; shown as the heading unless `hideTitle`. */
  title: string;
  hideTitle?: boolean;
  /** Narrow forms vs the wider palette. */
  size?: "sm" | "md";
  /** Pin near the top (palette) instead of centring. */
  top?: boolean;
  children: ReactNode;
}

/**
 * A native modal `<dialog>` (focus trap, Esc, inert page for free) that
 * springs in (ADR-0050; no CSS transitions). Clicking the scrim closes it.
 */
export const DeskDialog = ({ open, onClose, title, hideTitle, size = "sm", top, children }: DeskDialogProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const reduced = useMotionOff();
  // Declarative: the target follows `open`, so a re-render (every keystroke
  // in the palette) never restarts or resets the entrance.
  const style = useSpring({
    opacity: open ? 1 : 0,
    y: open ? 0 : 16,
    scale: open ? 1 : 0.97,
    immediate: reduced || !open,
    config: { tension: 380, friction: 30 },
  });

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      data-desk-dialog
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`m-0 max-h-none max-w-none bg-transparent p-[1rem] open:flex h-full w-full justify-center ${top ? "items-start pt-[12vh]" : "items-center"}`}
    >
      <animated.div
        style={{
          opacity: style.opacity,
          transform: to([style.y, style.scale], (y, scale) => `translateY(${y}px) scale(${scale})`),
        }}
        className={`${SURFACE} w-full text-desk-ink ${size === "md" ? "max-w-[40rem]" : "max-w-[30rem]"}`}
      >
        {hideTitle ? null : (
          <header className="flex items-center justify-between gap-[1rem] border-b border-desk-line px-[1.25rem] py-[0.9rem]">
            <h2 className="text-[0.9375rem] font-medium">{title}</h2>
            <button type="button" className={BTN_ICON} onClick={onClose} aria-label="Close">
              <Icon name="close" />
            </button>
          </header>
        )}
        {open ? children : null}
      </animated.div>
    </dialog>
  );
};
