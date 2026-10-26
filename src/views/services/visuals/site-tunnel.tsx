"use client";

import { animated, SpringValue, to } from "@react-spring/web";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";

import type { TunnelMedia } from "@/data/content/services";
import { subscribeToTicker } from "@/lib/animation/ticker";
import { loadImage } from "@/utils/media/load-image";

import { TEMPLATE } from "./tunnel-engine";
import type { VisualProps } from "./types";

// 📖 GetLayers Image Motion tool, preset `rf-tunnel` ("Image Tunnel"). The
// engine (`tunnel-engine.ts`) and this host loop follow the tool's build
// prompt: DPR cap 2, a 10 s linear loop, the background painted BEHIND the
// cards, one still frame at t = 0.12 under reduced motion. Ours on top: the
// walls are 16 of our builds (three of them live scroll-through recordings),
// the chapter's scroll and a drag push the flight, and the pointer steers a
// spring tilt + vanishing-point pan. Skin: the stage's surface behind.

const DPR_CAP = 2;
const LOOP_SECONDS = 10.0;
const PARAMS = {
  cornerRadius: 3,
  padding: 6,
  shadowEnabled: false,
  scaleIntensity: 0.9,
  depthFade: 0.45,
  gap: 10,
  direction: "forward",
  mediaFit: "crop",
  cropAspect: "1:1",
  backgroundType: "color",
  background: "rgba(0,0,0,0)",
};
/** `ai-studio-style` surface (`--surface`), in place of the preset's #0c0b10. */
const BACKGROUND = "#0c0a10";
const STILL_T = 0.12;

/** One chapter of scroll flies this many loops. */
const SCROLL_LOOPS = 0.6;
/** A drag across the panel's short side scrubs this many loops. */
const DRAG_LOOPS = 0.35;
/** Flick inertia: per-second decay of the release velocity. */
const FLICK_DECAY = 3.2;
/** Pointer steer: tilt (deg) and vanishing-point pan (% of the canvas). */
const STEER = { tiltX: 5, tiltY: 7, pan: 5, perspective: 1200 };
const STEER_SPRING = { tension: 120, friction: 26 };

type Media = HTMLImageElement | HTMLVideoElement;

/** Optimizer WebP/AVIF at ~1024px — the near wall is large on screen. */
const TEXTURE_WIDTH = 400;

const paintBehind = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "destination-over";
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
};

/**
 * Wall media in slot order. Images (and each recording's poster) load first,
 * so the tunnel starts with all 16 slots filled — the engine compacts holes,
 * which would reshuffle the walls as files arrive. Recordings load only while
 * `playVideos` (the chapter is open and running): each takes its slot from
 * its poster once it has a frame — whichever finishes first, posters or the
 * recording — and hands the slot back to the poster when it is released.
 */
const useWallMedia = (items: TunnelMedia[], playVideos: boolean) => {
  const slots = useRef<Media[]>([]);
  const posters = useRef<HTMLImageElement[]>([]);
  const recordings = useRef(new Map<number, HTMLVideoElement>());
  const [ready, setReady] = useState(false);

  const fill = useCallback(() => {
    if (posters.current.length) slots.current = posters.current.map((img, i) => recordings.current.get(i) ?? img);
  }, []);

  useEffect(() => {
    let live = true;
    void Promise.all(items.map((m) => loadImage(m.kind === "video" ? m.poster : m.src, TEXTURE_WIDTH)))
      .then((imgs) => {
        if (!live) return;
        posters.current = imgs;
        fill();
        setReady(true);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [items, fill]);

  useEffect(() => {
    if (!playVideos) return;
    let live = true;
    const ready = recordings.current;
    const made = items.flatMap((m, i) => {
      if (m.kind !== "video") return [];
      const v = document.createElement("video");
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.preload = "auto";
      v.addEventListener("loadeddata", () => {
        if (!live) return;
        ready.set(i, v);
        fill();
        void v.play().catch(() => {});
      });
      v.src = m.src;
      return [v];
    });
    return () => {
      live = false;
      made.forEach((v) => {
        v.pause();
        v.removeAttribute("src");
        v.load();
      });
      ready.clear();
      fill();
    };
  }, [items, playVideos, fill]);

  return { slots, ready };
};

export const SiteTunnel = ({ visual, active, progress, still }: VisualProps<"site-tunnel">) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { slots, ready } = useWallMedia(visual.media, active && !still);

  const flight = useRef({ t: STILL_T, last: -1, p: 0, push: 0, drag: null as { x: number; y: number; at: number } | null });
  const steer = useMemo(() => ({ x: new SpringValue(0, { config: STEER_SPRING }), y: new SpringValue(0, { config: STEER_SPRING }) }), []);
  useEffect(() => () => [steer.x, steer.y].forEach((v) => v.stop()), [steer]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !slots.current.length) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    TEMPLATE.render({ ctx, t: flight.current.t, width: canvas.width, height: canvas.height, params: PARAMS, images: slots.current, background: null });
    paintBehind(ctx, canvas.width, canvas.height);
  }, [slots]);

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

  // The loop: linear phase + scroll push + drag / flick, on the shared ticker.
  useEffect(() => {
    if (!ready || !active || still) return;
    const f = flight.current;
    f.last = -1;
    f.p = progress();
    return subscribeToTicker(
      (now) => {
        const dt = f.last < 0 ? 0 : Math.min(0.05, (now - f.last) / 1000);
        f.last = now;
        const p = progress();
        const dp = Math.max(-0.05, Math.min(0.05, p - f.p));
        f.p = p;
        if (!f.drag) {
          f.t += dt / LOOP_SECONDS + dp * SCROLL_LOOPS + f.push * dt;
          f.push *= Math.exp(-FLICK_DECAY * dt);
        }
        f.t = ((f.t % 1) + 1) % 1; // linear phase, seamless at 1 → 0
        draw();
      },
      () => 0,
    );
  }, [ready, active, still, draw, progress]);

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const box = boxRef.current;
    if (!box) return;
    const r = box.getBoundingClientRect();
    if (e.pointerType === "mouse" && !still) {
      steer.x.start(((e.clientX - r.left) / r.width) * 2 - 1);
      steer.y.start(((e.clientY - r.top) / r.height) * 2 - 1);
    }
    const f = flight.current;
    if (!f.drag) return;
    // Mouse scrubs on either axis; touch only sideways (vertical stays scroll).
    const d = e.pointerType === "mouse" ? -(e.clientX - f.drag.x) - (e.clientY - f.drag.y) : -(e.clientX - f.drag.x);
    const loops = (d / Math.min(r.width, r.height)) * DRAG_LOOPS;
    const dt = Math.max(1, e.timeStamp - f.drag.at) / 1000;
    f.t += loops;
    f.push = 0.6 * f.push + 0.4 * (loops / dt);
    f.drag = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    if (still) draw();
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    flight.current.drag = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    flight.current.push = 0;
  };

  const release = () => {
    flight.current.drag = null;
  };

  const resetSteer = () => {
    steer.x.start(0);
    steer.y.start(0);
  };

  return (
    <div
      ref={boxRef}
      aria-hidden="true"
      className="absolute inset-0 cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing"
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={resetSteer}
    >
      <animated.div
        className="absolute inset-0"
        style={{
          transform: to([steer.x, steer.y], (x, y) =>
            x === 0 && y === 0
              ? "none"
              : `perspective(${STEER.perspective}px) rotateX(${-y * STEER.tiltX}deg) rotateY(${x * STEER.tiltY}deg)`,
          ),
        }}
      >
        <animated.canvas
          ref={canvasRef}
          className="absolute -inset-[8%] h-[116%] w-[116%]"
          style={{
            transform: to([steer.x, steer.y], (x, y) => (x === 0 && y === 0 ? "none" : `translate(${-x * STEER.pan}%, ${-y * STEER.pan}%)`)),
          }}
        />
      </animated.div>
      {/* Soft edge into the panel so the walls never end on a hard line. */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_120%_at_50%_50%,transparent_55%,var(--surface)_100%)]" />
    </div>
  );
};
