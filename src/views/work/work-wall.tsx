"use client";

import { SpringValue } from "@react-spring/web";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";

import type { Project } from "@/data/content/projects";
import { useMotionOff } from "@/hooks/animation/use-motion-off";
import { subscribeToTicker } from "@/lib/animation/ticker";
import { loadImage } from "@/utils/media/load-image";

import { TEMPLATE, boardCellAt, boardGeometry, boardSlot, drawLifted } from "./board-engine";

// 📖 GetLayers Image Motion tool, preset `rf-motif-board` ("Endless Board").
// The engine (`board-engine.ts`) and this host loop follow the tool's build
// prompt: DPR cap 2, an 18 s linear loop, the background painted BEHIND the
// cards, one still frame at t = 0.12 under reduced motion. Ours on top: the
// board is our 20 builds; a drag pans it on any axis and flicks on release;
// the drift eases nearly to a stop while the pointer is over it; the tile
// under the pointer lifts (spring) and a click opens that project.

const DPR_CAP = 2;
const LOOP_SECONDS = 18.0;
const PARAMS = {
  cornerRadius: 16,
  padding: 6,
  shadowEnabled: false,
  scaleIntensity: 0.2,
  spacing: 2,
  direction: "up-left",
  travel: 18,
  mediaFit: "crop",
  // The screenshots are 16:10; 3:2 keeps nearly all of each frame.
  cropAspect: "3:2",
  backgroundType: "color",
  background: "rgba(0,0,0,0)",
};
/** Portrait stages (tablets) get smaller tiles, so a column of them still reads as a wall. */
const PORTRAIT_SCALE = 0.13;
/**
 * A phone's stage (portrait, under this many CSS px wide) is short (60svh), so
 * it keeps the preset's 0.2: about three columns across, the desktop wall's
 * density. At 0.13 the tiles were ~65 px thumbnails.
 */
const PHONE_MAX_WIDTH = 640;
const STILL_T = 0.12;
/** Optimizer WebP at ~640 px — a tile is a fifth of the stage's height. */
const TEXTURE_WIDTH = 320;

/** Drift pace while the pointer is over the wall (1 = the preset's speed). */
const HOVER_PACE = 0.12;
const PACE_SPRING = { tension: 60, friction: 20 };
const LIFT_SPRING = { tension: 300, friction: 24 };
/** Flick inertia: per-second decay of the release velocity. */
const FLICK_DECAY = 3.2;
/** A press that moves this far (CSS px) is a drag, not a click. */
const DRAG_SLOP = 4;

/** `ai-studio-style` tokens the canvas paints with (read from CSS, not typed in). */
const TOKENS = { ground: "--background", ring: "--accent" } as const;

interface Cell {
  col: number;
  row: number;
}

interface Press {
  x: number;
  y: number;
  sx: number;
  sy: number;
  at: number;
  touch: boolean;
  dragging: boolean;
}

export interface WorkWallProps {
  projects: Project[];
  /** The project under the pointer changed (index into `projects`). */
  onHover: (index: number) => void;
  /** A tile was clicked (index into `projects`). */
  onOpen: (index: number) => void;
}

const readToken = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/**
 * The `/work` project wall — an endless, drifting board of every build's
 * screenshot that you can drag, flick, hover and click. Canvas 2D on the
 * shared ticker; paused off-screen. Decorative to assistive tech
 * (`aria-hidden`): the section's project chips are the accessible way in.
 */
export const WorkWall = memo(({ projects, onHover, onOpen }: WorkWallProps) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const still = useMotionOff();

  const images = useRef<HTMLImageElement[]>([]);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);

  const colours = useRef({ ground: "", ring: "" });
  const motion = useRef({
    t: STILL_T,
    ox: 0,
    oy: 0,
    vx: 0,
    vy: 0,
    last: -1,
    press: null as Press | null,
    /** Pointer position in device px, while it is over the wall (mouse only). */
    pointer: null as { x: number; y: number } | null,
    /** The lifted tile — kept after the pointer leaves it, so the lift can settle back down. */
    hover: null as Cell | null,
    /** The pointer is over `hover` right now. */
    active: false,
  });
  const springs = useMemo(
    () => ({ pace: new SpringValue(1, { config: PACE_SPRING }), lift: new SpringValue(0, { config: LIFT_SPRING }) }),
    [],
  );
  useEffect(() => () => [springs.pace, springs.lift].forEach((v) => v.stop()), [springs]);

  // Latest callbacks, so the memoised wall never re-renders for them.
  const handlers = useRef({ onHover, onOpen });
  handlers.current = { onHover, onOpen };

  useEffect(() => {
    colours.current = { ground: readToken(TOKENS.ground), ring: readToken(TOKENS.ring) };
    let live = true;
    void Promise.all(projects.map((p) => loadImage(p.image, TEXTURE_WIDTH)))
      .then((imgs) => {
        if (!live) return;
        images.current = imgs;
        setReady(true);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [projects]);

  const frame = useCallback((canvas: HTMLCanvasElement) => {
    const m = motion.current;
    return {
      t: m.t,
      width: canvas.width,
      height: canvas.height,
      params: canvas.height > canvas.width && canvas.clientWidth >= PHONE_MAX_WIDTH ? { ...PARAMS, scaleIntensity: PORTRAIT_SCALE } : PARAMS,
      images: images.current,
      offset: { x: m.ox, y: m.oy },
    };
  }, []);

  /** Re-read which tile is under the (stationary) pointer — tiles drift under it. */
  const updateHover = useCallback(
    (canvas: HTMLCanvasElement) => {
      const m = motion.current;
      const g = boardGeometry(frame(canvas));
      const cell: Cell | null = m.pointer && !m.press?.dragging ? boardCellAt(g, m.pointer.x, m.pointer.y) : null;
      const current = m.active ? m.hover : null;
      if (cell && current && cell.col === current.col && cell.row === current.row) return;
      if (!cell && !current) return;
      if (cell) {
        m.hover = cell;
        m.active = true;
        springs.lift.set(0);
        springs.lift.start(1);
        handlers.current.onHover(boardSlot(g, cell.col, cell.row));
      } else {
        m.active = false;
        springs.lift.start(0);
      }
    },
    [frame, springs],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !images.current.length) return;
    const rc = frame(canvas);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    TEMPLATE.render({ ctx, ...rc, background: null });
    const hover = motion.current.hover;
    if (hover) {
      drawLifted(ctx, boardGeometry(rc), hover.col, hover.row, springs.lift.get(), {
        veil: colours.current.ground,
        ring: colours.current.ring,
      });
    }
    paintBehind(ctx, canvas.width, canvas.height, colours.current.ground);
  }, [frame, springs]);

  // Backing store = CSS size × min(dpr, 2); a still frame is redrawn on resize.
  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      draw();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(box);
    return () => observer.disconnect();
  }, [draw, ready]);

  // Run only while on screen.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "120px" });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  // The loop: linear phase × hover pace, plus the flick, on the shared ticker.
  // Reduced motion: no drift or inertia — `onPointerMove` redraws instead.
  useEffect(() => {
    if (!ready || !visible || still) return;
    const m = motion.current;
    m.last = -1;
    return subscribeToTicker(
      (now) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const dt = m.last < 0 ? 0 : Math.min(0.05, (now - m.last) / 1000);
        m.last = now;
        m.t = (m.t + (dt * springs.pace.get()) / LOOP_SECONDS) % 1; // linear phase, seamless at 1 → 0
        if (!m.press?.dragging) {
          m.ox += m.vx * dt;
          m.oy += m.vy * dt;
          const k = Math.exp(-FLICK_DECAY * dt);
          m.vx *= k;
          m.vy *= k;
        }
        updateHover(canvas);
        draw();
      },
      () => 0,
    );
  }, [ready, visible, still, draw, updateHover, springs]);

  const toDevice = (e: PointerEvent<HTMLDivElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const r = canvas.getBoundingClientRect();
    const dpr = canvas.width / Math.max(1, r.width);
    return { x: (e.clientX - r.left) * dpr, y: (e.clientY - r.top) * dpr, dpr };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const m = motion.current;
    const at = toDevice(e);
    if (!at) return;
    if (e.pointerType === "mouse") m.pointer = { x: at.x, y: at.y };
    const p = m.press;
    if (p) {
      if (!p.dragging && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > DRAG_SLOP) {
        p.dragging = true;
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      if (p.dragging) {
        // The board follows the pointer 1:1 (touch: sideways only — vertical is page scroll).
        const dx = (e.clientX - p.x) * at.dpr;
        const dy = p.touch ? 0 : (e.clientY - p.y) * at.dpr;
        const dt = Math.max(1, e.timeStamp - p.at) / 1000;
        m.ox -= dx;
        m.oy -= dy;
        m.vx = 0.6 * m.vx + 0.4 * (-dx / dt);
        m.vy = 0.6 * m.vy + 0.4 * (-dy / dt);
        p.x = e.clientX;
        p.y = e.clientY;
        p.at = e.timeStamp;
      }
    }
    if (still) {
      const canvas = canvasRef.current;
      if (canvas) updateHover(canvas);
      draw();
    }
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const m = motion.current;
    m.vx = 0;
    m.vy = 0;
    m.press = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, at: e.timeStamp, touch: e.pointerType !== "mouse", dragging: false };
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const m = motion.current;
    const p = m.press;
    m.press = null;
    if (!p || p.dragging) return;
    // A press that never moved is a click: open the tile under it.
    const canvas = canvasRef.current;
    const at = toDevice(e);
    if (!canvas || !at) return;
    const g = boardGeometry(frame(canvas));
    const cell: Cell | null = boardCellAt(g, at.x, at.y);
    if (cell) handlers.current.onOpen(boardSlot(g, cell.col, cell.row));
  };

  const onPointerCancel = () => {
    motion.current.press = null;
  };

  const onPointerEnter = () => {
    springs.pace.start(HOVER_PACE);
  };

  const onPointerLeave = () => {
    const m = motion.current;
    m.pointer = null;
    springs.pace.start(1);
    if (still) {
      const canvas = canvasRef.current;
      if (canvas) updateHover(canvas);
      draw();
    }
  };

  return (
    <div
      ref={boxRef}
      aria-hidden="true"
      className="absolute inset-0 cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing"
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
    </div>
  );
});
WorkWall.displayName = "WorkWall";

const paintBehind = (ctx: CanvasRenderingContext2D, w: number, h: number, colour: string) => {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "destination-over";
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
};
