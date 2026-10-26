// @ts-nocheck
/* eslint-disable */
// 📖 GetLayers Image Motion tool, preset `rf-tunnel` ("Image Tunnel") — the
// engine source from the tool's build prompt, ported verbatim as that prompt
// requires (src/lib/motion-loops/motion-loops.mjs: the declarations this
// template reaches, in bundle order, then its table entry through its
// factory). Do not edit the maths, constants or draw order; skin and
// integration live in `site-tunnel.tsx`.
//
// Contract: TEMPLATE.render({ ctx, t, width, height, params, images, background })
// paints one full frame (it resets the transform and clears/fills first).
// `images` may hold HTMLVideoElements — `mediaSize` reads `videoWidth`.

// ── Loop engine — declarations this template reaches, in bundle order (src/lib/motion-loops/motion-loops.mjs)

var clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;

var mod = (a, n) => n <= 0 ? 0 : (a % n + n) % n;

var wrap01 = (v) => (v % 1 + 1) % 1;

function mediaSize(m) {
  if (!m) return { w: 0, h: 0 };
  if (typeof m.videoWidth === "number" && m.videoWidth > 0) return { w: m.videoWidth, h: m.videoHeight };
  if (typeof m.naturalWidth === "number" && m.naturalWidth > 0) return { w: m.naturalWidth, h: m.naturalHeight };
  return { w: m.width || 0, h: m.height || 0 };
}

function parseAspect(s, fallback = 1) {
  if (typeof s !== "string" || !s.includes(":")) return fallback;
  const [a, b] = s.split(":").map(Number);
  return a > 0 && b > 0 ? a / b : fallback;
}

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

var str = (P, id, def) => typeof P[id] === "string" ? P[id] : def;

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

// src/standalone/cards.js
function placeholderColor(slot) {
  const lightness = 30 + 11 * Math.max(0, Math.floor(slot)) % 30;
  return `hsl(230, 6%, ${lightness}%)`;
}

function medianAspect2(media) {
  const list = media.filter((m) => m && m.w > 0 && m.h > 0).map((m) => m.w / m.h).sort((a, b) => a - b);
  if (!list.length) return null;
  const mid = list.length >> 1;
  return list.length % 2 ? list[mid] : (list[mid - 1] + list[mid]) / 2;
}

function slotAspect2(look, media, fallback = 1) {
  if (look.natural) return medianAspect2(media) ?? fallback;
  return look.cropAspect > 0 ? look.cropAspect : fallback;
}

function coverSource2(item, boxW, boxH) {
  const boxAspect = boxW / boxH;
  const srcAspect = item.w / item.h;
  const sw = srcAspect > boxAspect ? item.h * boxAspect : item.w;
  const sh = srcAspect > boxAspect ? item.h : item.w / boxAspect;
  return { x: (item.w - sw) / 2, y: (item.h - sh) / 2, w: sw, h: sh };
}

// src/standalone/tunnel.js
var WALLS2 = [
  { horizontal: true, sign: -1 },
  { horizontal: true, sign: 1 },
  { horizontal: false, sign: -1 },
  { horizontal: false, sign: 1 }
];

function drawPanel(ctx, item, slot, g) {
  const { W, H, horizontal, sign, offset, span, depth, start, zNear, zFar, focal, alpha } = g;
  const cx = W / 2, cy = H / 2;
  const center = horizontal ? cx : cy;
  const frameSize = horizontal ? W : H;
  const farEdge = center + sign * offset * focal / zFar;
  const nearEdge = Math.max(-8, Math.min(frameSize + 8, center + sign * offset * focal / zNear));
  const slices = Math.max(6, Math.min(900, Math.round(Math.abs(nearEdge - farEdge) / 2)));
  const depthAtScreen = (p) => sign * offset * focal / (p - center);
  ctx.save();
  ctx.globalAlpha *= alpha;
  const halfNear = span * (focal / depthAtScreen(nearEdge)) / 2;
  const halfFar = focal / zFar * span / 2;
  ctx.beginPath();
  if (horizontal) {
    ctx.moveTo(nearEdge, cy - halfNear);
    ctx.lineTo(farEdge, cy - halfFar);
    ctx.lineTo(farEdge, cy + halfFar);
    ctx.lineTo(nearEdge, cy + halfNear);
  } else {
    ctx.moveTo(cx - halfNear, nearEdge);
    ctx.lineTo(cx + halfNear, nearEdge);
    ctx.lineTo(cx + halfFar, farEdge);
    ctx.lineTo(cx - halfFar, farEdge);
  }
  ctx.closePath();
  ctx.clip();
  if (!item) {
    ctx.fillStyle = placeholderColor(slot);
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    return;
  }
  const src = horizontal ? coverSource2(item, depth, span) : coverSource2(item, span, depth);
  const edges = [];
  for (let i = 0; i <= slices; i++) edges.push(Math.round(nearEdge + (farEdge - nearEdge) * i / slices));
  const flipped = farEdge < nearEdge;
  for (let i = 0; i < slices; i++) {
    const p0 = edges[i], p1 = edges[i + 1];
    if (p0 === p1) continue;
    const z0 = depthAtScreen(p0), z1 = depthAtScreen(p1);
    const f0 = clamp01((z0 - start) / depth);
    const f1 = clamp01((z1 - start) / depth);
    if (f1 <= f0) continue;
    const from = flipped ? 1 - f1 : f0;
    const to = flipped ? 1 - f0 : f1;
    const across = span * focal * 2 / (z0 + z1);
    const pos = Math.min(p0, p1);
    const len = Math.abs(p1 - p0);
    if (horizontal) {
      ctx.drawImage(item.img, src.x + src.w * from, src.y, src.w * (to - from), src.h, pos, cy - across / 2, len, across);
    } else {
      ctx.drawImage(item.img, src.x, src.y + src.h * from, src.w, src.h * (to - from), cx - across / 2, pos, across, len);
    }
  }
  ctx.restore();
}

var tunnel = {
  draw(ctx, F) {
    const { W, H, t, S, media, look } = F;
    if (!media.length) return;
    const short = Math.min(W, H);
    const focal = short;
    const zMin = 0.18 * short;
    const zMax = 4.5 * short;
    const halfW = W / 2 * S.scaleIntensity;
    const halfH = H / 2 * S.scaleIntensity;
    const gapFrac = S.gap / 100;
    const spanSide = 2 * halfH * (1 - gapFrac);
    const spanFlat = 2 * halfW * (1 - gapFrac);
    const aspect = slotAspect2(look, media);
    const rawDepth = spanSide <= spanFlat ? aspect * spanSide : spanFlat / Math.max(aspect, 0.01);
    const depth = Math.min(2.2 * short, Math.max(0.2 * short, rawDepth));
    const pitch = depth / (1 - gapFrac);
    const count = Math.max(4, media.length);
    const wallShift = Math.max(1, Math.round(count / 4));
    const travel = (S.direction === "forward" ? 1 : -1) * wrap01(t) * pitch * count;
    const firstRing = Math.floor((zMin + travel) / pitch) - 1;
    const lastRing = Math.ceil((zMax + travel) / pitch);
    for (let ring = lastRing; ring >= firstRing; ring--) {
      const mid = (ring + 0.5) * pitch - travel;
      const zNear = Math.max(mid - depth / 2, zMin);
      const zFar = mid + depth / 2;
      if (zFar <= zNear || zNear > zMax) continue;
      const far = clamp01((mid - zMin) / (zMax - zMin));
      const alpha = (1 - S.depthFade * Math.pow(far, 1.2)) * clamp01((zMax - mid) / (0.9 * pitch));
      if (alpha <= 4e-3) continue;
      for (let w = 0; w < WALLS2.length; w++) {
        const { horizontal, sign } = WALLS2[w];
        const offset = horizontal ? halfW : halfH;
        if (focal * offset / zFar > (horizontal ? W / 2 : H / 2) + 4) continue;
        const slot = mod(ring + w * wallShift, count);
        drawPanel(ctx, media[slot] ?? null, slot, {
          W,
          H,
          horizontal,
          sign,
          offset,
          span: horizontal ? spanSide : spanFlat,
          depth,
          start: mid - depth / 2,
          zNear,
          zFar,
          focal,
          alpha
        });
      }
    }
  }
};

// src/standalone/standalone.js
var LOOP_DURATION = 10;

var ASPECT_OVERRIDES = { "21:9": 2560 / 1080 };

var cropAspectOf = (value) => ASPECT_OVERRIDES[value] ?? parseAspect(value, 1);

var select = (id, label, def, options, extra = {}) => ({
  type: "select",
  id,
  label,
  default: def,
  options: options.map(([value, text]) => ({ value, label: text })),
  ...extra
});

var slider = (id, label, def, min, max, step, extra = {}) => ({ type: "number", id, label, default: def, min, max, step, ...extra });

function makeTemplate(def) {
  const defaults = Object.fromEntries(def.params.map((p) => [p.id, p.default]));
  const tpl = defineTemplate({
    id: def.id,
    name: def.name,
    description: def.description,
    category: def.category,
    slotCount: Math.min(def.slotRange.max, Math.max(def.slotRange.min, 8)),
    slotRange: def.slotRange,
    defaultDuration: LOOP_DURATION,
    params: def.params.map((p) => ({ ...p })),
    render(rc) {
      const { W, H } = beginFrame(rc);
      const input = rc.params || {};
      const S = { ...defaults };
      for (const p of def.params) {
        const v = input[p.id];
        if (p.type === "number" ? typeof v === "number" && Number.isFinite(v) : typeof v === "string") S[p.id] = v;
      }
      const look = {
        natural: str(input, "mediaFit", def.mediaFit) !== "crop",
        cropAspect: cropAspectOf(str(input, "cropAspect", "1:1"))
      };
      const media = (rc.images || []).slice(0, def.slotRange.max).filter(Boolean).map((img) => {
        const { w, h } = mediaSize(img);
        return { img, w, h };
      }).filter((m) => m.w > 0 && m.h > 0);
      const { ctx } = rc;
      ctx.save();
      try {
        ctx.imageSmoothingQuality = "low";
      } catch {
      }
      def.renderer.draw(ctx, { W, H, t: rc.t || 0, S, media, look });
      ctx.restore();
    }
  });
  tpl.params = tpl.params.map((p) => p.id === "mediaFit" ? { ...p, default: def.mediaFit } : p);
  return tpl;
}

// ── This template: its table entry (verbatim) through its factory

const DEF = {
    id: "rf-tunnel",
    name: "Image Tunnel",
    description: "An endless flight down a tunnel whose walls are built from your images.",
    category: "3D & Perspective",
    slotRange: { min: 4, max: 16 },
    mediaFit: "crop",
    renderer: tunnel,
    params: [
      slider("scaleIntensity", "Media Scale", 0.9, 0.6, 1.2, 0.02, { group: "appearance" }),
      slider("depthFade", "Depth Fade", 0.45, 0, 1, 0.05, { group: "appearance" }),
      slider("gap", "Gap", 10, 2, 20, 1, { unit: "%", group: "template" }),
      select("direction", "Direction", "forward", [["forward", "Forward"], ["backward", "Backward"]], { group: "animation" })
    ]
  };

export const TEMPLATE = makeTemplate(DEF);
