// @ts-nocheck
/* eslint-disable */
// 📖 GetLayers Image Motion tool, preset `rf-motif-board` ("Endless Board") —
// the engine source from the tool's build prompt, ported verbatim as that
// prompt requires (src/lib/motion-loops/motion-loops.mjs: the declarations
// this template reaches, in bundle order, then its table entry through its
// factory). Do not edit the maths, constants or draw order; skin and
// integration live in `work-wall.tsx`.
//
// Contract: TEMPLATE.render({ ctx, t, width, height, params, images, background })
// paints one full frame (it resets the transform and clears/fills first).
//
// Ours on top (marked `OURS`), so the wall can be handled rather than watched:
//  - `rc.offset` ({x, y}, device px) is added to the board's drift shift, so a
//    drag pans it on any axis. Absent → the preset, unchanged.
//  - `boardGeometry` / `boardCellAt` / `boardTileRect` / `boardSlot` repeat
//    `paintBoard`'s own layout maths for hit-testing (which tile is under the
//    pointer, and which of the images it shows).
//  - `drawLifted` veils the board and redraws one tile raised over it.

// ── Loop engine — declarations this template reaches, in bundle order (src/lib/motion-loops/motion-loops.mjs)

function roundRect(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r || 0, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  if (r <= 0) ctx.rect(x, y, w, h);
  else if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else {
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}

function mediaSize(m) {
  if (!m) return { w: 0, h: 0 };
  if (typeof m.videoWidth === "number" && m.videoWidth > 0) return { w: m.videoWidth, h: m.videoHeight };
  if (typeof m.naturalWidth === "number" && m.naturalWidth > 0) return { w: m.naturalWidth, h: m.naturalHeight };
  return { w: m.width || 0, h: m.height || 0 };
}

var aspectOf = (m) => {
  const s = mediaSize(m);
  return s.w > 0 && s.h > 0 ? s.w / s.h : 1;
};

function parseAspect(s, fallback = 1) {
  if (typeof s !== "string" || !s.includes(":")) return fallback;
  const [a, b] = s.split(":").map(Number);
  return a > 0 && b > 0 ? a / b : fallback;
}

var median = (arr) => {
  const v = arr.filter((x) => x > 0).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};

var GRADIENT_PRESETS = {
  dusk: { angle: 135, stops: [[0, "#2b1055"], [1, "#7597de"]] },
  ember: { angle: 135, stops: [[0, "#f12711"], [1, "#f5af19"]] },
  slate: { angle: 135, stops: [[0, "#232526"], [1, "#414345"]] },
  grape: { angle: 135, stops: [[0, "#41295a"], [1, "#2f0743"]] },
  mint: { angle: 135, stops: [[0, "#0f2027"], [0.5, "#203a43"], [1, "#2c5364"]] },
  peach: { angle: 135, stops: [[0, "#ee9ca7"], [1, "#ffdde1"]] },
  halo: { angle: 0, radial: true, stops: [[0, "#3a3a5a"], [1, "#0d0d14"]] }
};

function paintGradient(ctx, w, h, g) {
  let grad;
  if (g.radial) grad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2);
  else {
    const a = (g.angle ?? 135) * Math.PI / 180, half = (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * h) / 2;
    grad = ctx.createLinearGradient(w / 2 - Math.cos(a) * half, h / 2 - Math.sin(a) * half, w / 2 + Math.cos(a) * half, h / 2 + Math.sin(a) * half);
  }
  for (const s of g.stops) grad.addColorStop(Array.isArray(s) ? s[0] : s.at, Array.isArray(s) ? s[1] : s.color);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

function beginFrame(rc) {
  const { ctx, width: W, height: H, params: P } = rc;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.filter = "none";
  ctx.globalCompositeOperation = "source-over";
  try {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "low";
  } catch {
  }
  ctx.fillStyle = typeof P.background === "string" ? P.background : "#101014";
  ctx.fillRect(0, 0, W, H);
  const type = P.backgroundType || "color";
  if (type === "gradient") {
    let g = GRADIENT_PRESETS[P.backgroundGradient];
    if (P.backgroundGradient === "custom") {
      try {
        g = JSON.parse(P.backgroundGradientCustom);
      } catch {
      }
    }
    if (g && Array.isArray(g.stops) && g.stops.length >= 2) paintGradient(ctx, W, H, g);
  } else if ((type === "image" || type === "preset") && rc.background) {
    const { w, h } = mediaSize(rc.background);
    if (w > 0 && h > 0) {
      const s = Math.max(W / w, H / h);
      ctx.drawImage(rc.background, (W - w * s) / 2, (H - h * s) / 2, w * s, h * s);
    }
  }
  const px = Math.min(W, H) / 1080;
  return { W, H, px, cx: W / 2, cy: H / 2 };
}

var MEDIA_PARAMS = [
  {
    type: "select",
    id: "mediaFit",
    label: "Media",
    default: "natural",
    group: "media",
    options: [{ value: "natural", label: "Natural (original ratio)" }, { value: "crop", label: "Crop" }]
  },
  {
    type: "select",
    id: "cropAspect",
    label: "Crop ratio",
    default: "1:1",
    group: "media",
    visibleIf: { id: "mediaFit", values: ["crop"] },
    options: ["1:1", "4:5", "3:4", "2:3", "9:16", "4:3", "3:2", "16:9", "21:9"].map((v) => ({ value: v, label: v }))
  }
];

function defineTemplate({ id, name, description, category, slotCount, slotRange, defaultDuration, params, render, bezier }) {
  const tplParams = [...params, ...MEDIA_PARAMS];
  if (bezier) {
    tplParams.push({
      type: "select",
      id: "easing",
      label: "Easing",
      default: "custom",
      group: "animation",
      options: ["custom", "smooth", "natural", "slowdown", "snappy", "accelerate", "linear"].map((v) => ({ value: v, label: v }))
    });
    tplParams.push({ type: "text", id: "easeBezier", label: "Custom curve", default: bezier, group: "animation", visibleIf: { id: "easing", values: ["custom"] } });
  }
  return { id, name, description, category, slotCount, slotRange, defaultDuration, params: tplParams, render };
}

var wrapIndex = (i, n) => n <= 0 ? 0 : (i % n + n) % n;

var pick = (media, i) => media.length ? media[wrapIndex(i, media.length)] ?? null : null;

function cellHash(a, b) {
  let h = Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663);
  h = Math.imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
}

var NARROWEST2 = 1080 / 1920;

var WIDEST2 = 2560 / 1080;

var medianAspect = (media) => median(media.map((m) => {
  const { w, h } = mediaSize(m);
  return w > 0 && h > 0 ? w / h : 0;
}));

function slotAspect(S, media, limited = false) {
  if (S.mediaFit !== "natural") return S.cropAspect;
  const med = medianAspect(media);
  if (med === null) return 1;
  if (limited && (med < NARROWEST2 || med > WIDEST2)) return 1;
  return med;
}

function slotBox(width, height, S, scale2, basis, media, limited = false) {
  const aspect = slotAspect(S, media, limited);
  let h = (basis === "short" ? Math.min(width, height) : height) * scale2;
  let w = h * aspect;
  const maxW = 0.92 * width;
  if (w > maxW) {
    w = maxW;
    h = w / aspect;
  }
  return { w, h };
}

function cornerPx(S, width, height, box) {
  const r = Math.max(0, Math.min(Math.min(width, height) / 1080 * S.cornerRadius, box.w / 2, box.h / 2));
  return Number.isFinite(r) ? r : 0;
}

function coverSource(img, aspect) {
  const { w, h } = mediaSize(img);
  const wide = w / h > aspect;
  const sw = wide ? h * aspect : w;
  const sh = wide ? h : w / aspect;
  return { x: (w - sw) / 2, y: (h - sh) / 2, w: sw, h: sh };
}

function paintPlaceholder(ctx, rect, radius, slot, alpha = 1) {
  if (alpha <= 4e-3 || rect.w <= 0 || rect.h <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, radius);
  ctx.clip();
  const light = 30 + 11 * Math.max(0, Math.floor(slot)) % 30;
  ctx.fillStyle = `hsl(230, 6%, ${light}%)`;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.restore();
}

function drawCover2(ctx, img, rect, S, { radius = 0, alpha = 1, shadow = null, slot = 0, tiled = false } = {}) {
  if (rect.w <= 0 || rect.h <= 0) return;
  if (!img) {
    paintPlaceholder(ctx, rect, radius, slot, alpha);
    return;
  }
  if (alpha <= 4e-3) return;
  let box = rect;
  if (S.mediaFit === "natural" && !tiled) {
    const a = aspectOf(img);
    let w = rect.w, h = rect.h;
    if (w / h > a) w = h * a;
    else h = w / a;
    box = { x: rect.x + (rect.w - w) / 2, y: rect.y + (rect.h - h) / 2, w, h };
  }
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (shadow) {
    ctx.save();
    ctx.shadowColor = shadow.color;
    ctx.shadowBlur = shadow.blur;
    ctx.shadowOffsetX = shadow.offsetX;
    ctx.shadowOffsetY = shadow.offsetY;
    ctx.fillStyle = "#000";
    roundRect(ctx, box.x, box.y, box.w, box.h, radius);
    ctx.fill();
    ctx.restore();
  }
  roundRect(ctx, box.x, box.y, box.w, box.h, radius);
  ctx.clip();
  const src = coverSource(img, box.w / box.h);
  ctx.drawImage(img, src.x, src.y, src.w, src.h, box.x, box.y, box.w, box.h);
  ctx.restore();
}

// src/motif/board.js
var DRIFT = {
  right: [1, 0],
  left: [-1, 0],
  down: [0, 1],
  up: [0, -1],
  "down-right": [1, 1],
  "down-left": [-1, 1],
  "up-right": [1, -1],
  "up-left": [-1, -1]
};

function paintBoard(ctx, { t, width, height, S, media, offset }) {
  const count = Math.max(1, media.length);
  const box = slotBox(width, height, S, S.scaleIntensity, "height", media);
  const gap = Math.min(width, height) / 100 * S.spacing;
  const cellW = box.w + gap, cellH = box.h + gap;
  const period = Math.max(Math.ceil(Math.max(width / cellW, height / cellH)) + 2, Math.round(S.travel));
  const [dx, dy] = DRIFT[S.direction] || DRIFT["down-left"];
  // OURS: + offset (the drag pan).
  const shiftX = dx * period * cellW * t + (offset ? offset.x : 0);
  const shiftY = dy * period * cellH * t + (offset ? offset.y : 0);
  const firstCol = Math.floor((shiftX - box.w) / cellW);
  const firstRow = Math.floor((shiftY - box.h) / cellH);
  const cols = Math.ceil((width + 2 * box.w) / cellW) + 2;
  const rows = Math.ceil((height + 2 * box.h) / cellH) + 2;
  const radius = cornerPx(S, width, height, box);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const col = firstCol + c, row = firstRow + r;
      const x = col * cellW - shiftX;
      const y = row * cellH - shiftY;
      if (x > width || y > height || x + box.w < 0 || y + box.h < 0) continue;
      const wrapCol = (col % period + period) % period;
      const wrapRow = (row % period + period) % period;
      const slot = Math.floor(cellHash(wrapCol, wrapRow) * count);
      drawCover2(ctx, pick(media, slot), { x, y, w: box.w, h: box.h }, S, { radius, slot, tiled: true });
    }
  }
}

function isValid(p, v) {
  switch (p.type) {
    case "number":
      return typeof v === "number" && Number.isFinite(v);
    case "toggle":
      return typeof v === "boolean";
    case "color":
      return typeof v === "string" && v !== "";
    case "select":
      return typeof v === "string" && p.options.some((o) => o.value === v);
    default:
      return v !== void 0;
  }
}

function resolveSettings(spec, input) {
  const S = {};
  for (const p of spec.params) S[p.id] = isValid(p, input[p.id]) ? input[p.id] : p.default;
  S.mediaFit = input.mediaFit === "crop" || input.mediaFit === "natural" ? input.mediaFit : spec.mediaFit;
  S.cropAspect = parseAspect(typeof input.cropAspect === "string" ? input.cropAspect : spec.cropAspect, parseAspect(spec.cropAspect, 1));
  return S;
}

function makeMotifTemplate(spec) {
  const paint = PAINTERS[spec.key];
  const tpl = defineTemplate({
    id: `rf-motif-${spec.key}`,
    name: spec.name,
    description: spec.description,
    category: spec.category,
    slotCount: Math.min(spec.slotRange.max, Math.max(spec.slotRange.min, 8)),
    slotRange: spec.slotRange,
    defaultDuration: spec.defaultDuration,
    params: spec.params.map((p) => ({ ...p })),
    render(rc) {
      beginFrame(rc);
      const input = rc.params || {};
      const media = (rc.images || []).filter(Boolean).slice(0, spec.slotRange.max);
      const duration = typeof rc.duration === "number" && rc.duration > 0 ? rc.duration : spec.defaultDuration;
      rc.ctx.save();
      paint(rc.ctx, {
        t: rc.t || 0,
        width: rc.width,
        height: rc.height,
        S: resolveSettings(spec, input),
        media,
        duration,
        // OURS: the drag pan, passed through to the painter.
        offset: rc.offset
      });
      rc.ctx.restore();
    }
  });
  tpl.params = tpl.params.map((p) => {
    if (p.id === "mediaFit") return { ...p, default: spec.mediaFit };
    if (p.id === "cropAspect") return { ...p, default: spec.cropAspect };
    return p;
  });
  return tpl;
}

// ── This template: its table entry (verbatim) through its factory

const SPEC = {
    "key": "board",
    "name": "Endless Board",
    "description": "A shuffled, never-ending grid of images drifts steadily across the frame.",
    "category": "Grid",
    "defaultDuration": 18,
    "slotRange": {
      "min": 2,
      "max": 24
    },
    "mediaFit": "crop",
    "cropAspect": "1:1",
    "params": [
      {
        "type": "number",
        "id": "scaleIntensity",
        "label": "Media Scale",
        "default": 0.3,
        "min": 0.12,
        "max": 0.5,
        "step": 0.01,
        "group": "appearance"
      },
      {
        "type": "number",
        "id": "cornerRadius",
        "label": "Border Radius",
        "default": 16,
        "min": 0,
        "max": 100,
        "step": 1,
        "unit": "px",
        "group": "appearance"
      },
      {
        "type": "number",
        "id": "spacing",
        "label": "Spacing",
        "default": 2,
        "min": 0,
        "max": 10,
        "step": 0.5,
        "group": "template"
      },
      {
        "type": "select",
        "id": "direction",
        "label": "Drift Direction",
        "default": "up-left",
        "options": [
          {
            "value": "up-left",
            "label": "Up and Left"
          },
          {
            "value": "up",
            "label": "Up"
          },
          {
            "value": "up-right",
            "label": "Up and Right"
          },
          {
            "value": "right",
            "label": "Right"
          },
          {
            "value": "down-right",
            "label": "Down and Right"
          },
          {
            "value": "down",
            "label": "Down"
          },
          {
            "value": "down-left",
            "label": "Down and Left"
          },
          {
            "value": "left",
            "label": "Left"
          }
        ],
        "group": "template"
      },
      {
        "type": "number",
        "id": "travel",
        "label": "Drift Speed",
        "default": 18,
        "min": 4,
        "max": 60,
        "step": 1,
        "group": "template"
      }
    ]
  };

var PAINTERS = { board: paintBoard };

export const TEMPLATE = makeMotifTemplate(SPEC);

// ── OURS: hit-testing and the lifted tile — `paintBoard`'s layout, repeated.

/** The board's layout for one frame (the same numbers `paintBoard` uses). */
export function boardGeometry({ t, width, height, params, images, offset }) {
  const S = resolveSettings(SPEC, params || {});
  const media = (images || []).filter(Boolean).slice(0, SPEC.slotRange.max);
  const count = Math.max(1, media.length);
  const box = slotBox(width, height, S, S.scaleIntensity, "height", media);
  const gap = Math.min(width, height) / 100 * S.spacing;
  const cellW = box.w + gap, cellH = box.h + gap;
  const period = Math.max(Math.ceil(Math.max(width / cellW, height / cellH)) + 2, Math.round(S.travel));
  const [dx, dy] = DRIFT[S.direction] || DRIFT["down-left"];
  const shiftX = dx * period * cellW * (t || 0) + (offset ? offset.x : 0);
  const shiftY = dy * period * cellH * (t || 0) + (offset ? offset.y : 0);
  return { S, media, count, box, cellW, cellH, period, shiftX, shiftY, radius: cornerPx(S, width, height, box), px: Math.min(width, height) / 1080 };
}

/** The tile under a point (device px), or null when the point is in a gap. */
export function boardCellAt(g, x, y) {
  const col = Math.floor((x + g.shiftX) / g.cellW);
  const row = Math.floor((y + g.shiftY) / g.cellH);
  const r = boardTileRect(g, col, row);
  if (x > r.x + r.w || y > r.y + r.h) return null;
  return { col, row };
}

export function boardTileRect(g, col, row) {
  return { x: col * g.cellW - g.shiftX, y: row * g.cellH - g.shiftY, w: g.box.w, h: g.box.h };
}

/** Which image (index into `images`) a tile shows. */
export function boardSlot(g, col, row) {
  const wrapCol = (col % g.period + g.period) % g.period;
  const wrapRow = (row % g.period + g.period) % g.period;
  return wrapIndex(Math.floor(cellHash(wrapCol, wrapRow) * g.count), g.media.length);
}

/**
 * Veil the board, then redraw one tile raised over it: scaled up, a soft drop
 * shadow and a hairline ring. `lift` 0→1 (a spring) drives all of it.
 */
export function drawLifted(ctx, g, col, row, lift, { veil, ring }) {
  if (lift <= 1e-3) return;
  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 0.42 * lift;
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  const r = boardTileRect(g, col, row);
  const s = 1 + 0.07 * lift;
  const rect = { x: r.x - r.w * (s - 1) / 2, y: r.y - r.h * (s - 1) / 2, w: r.w * s, h: r.h * s };
  const slot = boardSlot(g, col, row);
  const radius = g.radius * s;
  drawCover2(ctx, pick(g.media, slot), rect, g.S, {
    radius,
    slot,
    tiled: true,
    shadow: { color: `rgba(0,0,0,${0.6 * lift})`, blur: 48 * g.px * lift, offsetX: 0, offsetY: 22 * g.px * lift }
  });
  ctx.save();
  ctx.globalAlpha = lift;
  ctx.strokeStyle = ring;
  ctx.lineWidth = Math.max(1, 2.5 * g.px);
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, radius);
  ctx.stroke();
  ctx.restore();
}
