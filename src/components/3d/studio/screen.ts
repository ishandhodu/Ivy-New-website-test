// 📖 The Studio Scene's monitor — Canvas 2D drawing for its CanvasTexture.
// Drawn in a 384 × 240 design space and scaled to whatever the canvas is
// (the contact plate uses 384 × 240; the intro film 1024 × 640, so the screen
// stays sharp when the camera flies into it).

export const SCREEN_W = 384;
export const SCREEN_H = 240;
export const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";
export const CODE_PALETTE = ["#ffb547", "#ff3b6f", "#6cf2ff", "#9bf3a4", "#cdb4ff", "#ffd9a0"];
const CODE_LINES = [
  'import { Studio } from "@/ivy-devs";',
  "",
  "const brief = await read(inbox);",
  "const idea  = sketch(brief);",
  "",
  "function Hero({ headline, cta }) {",
  "  return (",
  '    <section className="hero">',
  "      <h1>{headline}</h1>",
  "      <p>{brief.subhead}</p>",
  "      <Button magnetic>{cta}</Button>",
  "    </section>",
  "  );",
  "}",
  "",
  "export default function Page() {",
  "  return (",
  "    <Studio>",
  "      <Hero {...idea.hero} />",
  "      <Story chapters={idea.story} />",
  "      <Projects items={idea.work} />",
  '      <Contact reply="24h" />',
  "    </Studio>",
  "  );",
  "}",
  "",
  "// reply in 24h, never a sales deck.",
  "// you bring the vision. we bring the obsession.",
];

/** The monitor's canvas — an editor scrolling the page's own source. */
export function drawScreen(c: CanvasRenderingContext2D, scroll: number, cursorOn: boolean) {
  const W = SCREEN_W;
  const H = SCREEN_H;
  c.setTransform(c.canvas.width / W, 0, 0, c.canvas.height / H, 0, 0);
  c.fillStyle = "#08080f";
  c.fillRect(0, 0, W, H);
  const grd = c.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, "rgba(255, 181, 71, 0.04)");
  grd.addColorStop(1, "rgba(108, 242, 255, 0.03)");
  c.fillStyle = grd;
  c.fillRect(0, 0, W, H);
  // Window chrome
  c.fillStyle = "#13131c";
  c.fillRect(0, 0, W, 26);
  ["#ff5f56", "#ffbd2e", "#27c93f"].forEach((col, i) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(14 + i * 16, 13, 4, 0, Math.PI * 2);
    c.fill();
  });
  c.fillStyle = "#5b5b6e";
  c.font = `10px ${MONO}`;
  c.fillText("your-idea.studio  ›  /app/page.tsx", 70, 16);
  // File tabs
  c.fillStyle = "#0e0e16";
  c.fillRect(0, 26, W, 18);
  c.fillStyle = "#191923";
  c.fillRect(0, 26, 96, 18);
  c.fillStyle = "#ffd9a0";
  c.fillText("page.tsx", 12, 39);
  c.fillStyle = "#5b5b6e";
  c.fillText("hero.tsx", 110, 39);
  c.fillText("studio.css", 178, 39);
  // Code
  c.font = `11px ${MONO}`;
  const lineH = 13;
  const startY = 60;
  const visible = Math.ceil((H - startY - 22) / lineH) + 1;
  const n = CODE_LINES.length;
  for (let i = 0; i < visible; i++) {
    const idx = (((Math.floor(scroll) + i) % n) + n) % n;
    const line = CODE_LINES[idx];
    const y = startY + i * lineH - (scroll - Math.floor(scroll)) * lineH;
    if (y > H - 22) break;
    c.fillStyle = "#2c2c3a";
    c.fillText(String(idx + 1).padStart(2, "0"), 8, y);
    c.fillStyle = line.startsWith("//") ? "#5a5a6c" : CODE_PALETTE[idx % CODE_PALETTE.length];
    c.fillText(line, 32, y);
  }
  // Status bar
  c.fillStyle = "#0a0a14";
  c.fillRect(0, H - 18, W, 18);
  c.fillStyle = "rgba(255, 181, 71, 0.18)";
  c.fillRect(0, H - 18, W, 1);
  c.fillStyle = "#ffd9a0";
  c.beginPath();
  c.arc(10, H - 9, 3, 0, Math.PI * 2);
  c.fill();
  c.font = `9.5px ${MONO}`;
  c.fillText("LIVE  ·  building hero", 20, H - 6);
  c.fillStyle = "#5b5b6e";
  c.fillText("typescript", W - 90, H - 6);
  if (cursorOn) {
    c.fillStyle = "#ffb547";
    c.fillRect(W - 14, H - 14, 6, 9);
  }
}

// ── Intro film ──────────────────────────────────────────────────────────────

/** What the coder types in the intro film, line by line (the last is a shell prompt). */
export const REVEAL_LINES = [
  "// ivy-devs · studio",
  'import { reveal } from "@ivy-devs/studio";',
  "",
  'const brand = await build("ivy-devs");',
  'reveal(brand, { glow: "neon" });',
  "",
  "$ npm run reveal",
];
export const REVEAL_CHARS = REVEAL_LINES.reduce((n, l) => n + l.length, 0);

/** A box on the monitor canvas, in canvas pixels. */
export interface ScreenRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RevealFrame {
  /** Characters of `REVEAL_LINES` typed so far. */
  typed: number;
  /** Build bar, 0–1 (0 = not started). */
  build: number;
  /** Glitch strength, 0–1. */
  glitch: number;
  /** Cut to black, 0–1 (1 = the editor is gone). */
  black: number;
  /** The logo's two tubes, 0–1 each. */
  leaf: number;
  word: number;
  cursorOn: boolean;
}

export interface RevealArt {
  leaf: HTMLImageElement;
  word: HTMLImageElement;
  /** Where each tube lands on the canvas — mapped from the loader's DOM logo, so the handoff is exact. */
  leafRect: ScreenRect;
  wordRect: ScreenRect;
  neon: string;
}

const KEYWORDS = /\b(import|from|const|await)\b/g;

/** One code line with light syntax colour: keywords pink, strings green, the rest paper. */
function drawCodeLine(c: CanvasRenderingContext2D, line: string, x: number, y: number) {
  if (line.startsWith("//")) {
    c.fillStyle = "#5a5a6c";
    c.fillText(line, x, y);
    return;
  }
  if (line.startsWith("$")) {
    c.fillStyle = "#9bf3a4";
    c.fillText(line, x, y);
    return;
  }
  // Split into string / keyword / plain runs.
  const runs: [string, string][] = [];
  line.split(/("[^"]*"?)/).forEach((part) => {
    if (part.startsWith('"')) return runs.push([part, "#9bf3a4"]);
    let last = 0;
    for (const m of part.matchAll(KEYWORDS)) {
      if (m.index > last) runs.push([part.slice(last, m.index), "#e8e6f0"]);
      runs.push([m[0], "#ff3b6f"]);
      last = m.index + m[0].length;
    }
    if (last < part.length) runs.push([part.slice(last), "#e8e6f0"]);
  });
  let cx = x;
  for (const [text, col] of runs) {
    c.fillStyle = col;
    c.fillText(text, cx, y);
    cx += c.measureText(text).width;
  }
}

/**
 * The intro film's monitor: the editor typing `REVEAL_LINES`, a build bar, a
 * glitch, a cut to black, then the neon logo switching on. Native canvas
 * pixels (no design-space transform), so the logo lands exactly on its rects.
 */
export function drawReveal(c: CanvasRenderingContext2D, f: RevealFrame, art: RevealArt | null) {
  const W = c.canvas.width;
  const H = c.canvas.height;
  const u = W / SCREEN_W; // design px → canvas px
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.shadowBlur = 0;

  if (f.black < 1) {
    c.fillStyle = "#08080f";
    c.fillRect(0, 0, W, H);
    // Chrome
    c.fillStyle = "#13131c";
    c.fillRect(0, 0, W, 26 * u);
    ["#ff5f56", "#ffbd2e", "#27c93f"].forEach((col, i) => {
      c.fillStyle = col;
      c.beginPath();
      c.arc((14 + i * 16) * u, 13 * u, 4 * u, 0, Math.PI * 2);
      c.fill();
    });
    c.fillStyle = "#5b5b6e";
    c.font = `${10 * u}px ${MONO}`;
    c.fillText("ivy-dev.com  ›  /brand/reveal.ts", 70 * u, 16 * u);
    // Code, typed so far
    c.font = `${11.5 * u}px ${MONO}`;
    let left = f.typed;
    let cursor = { x: 32 * u, y: 64 * u };
    for (let i = 0; i < REVEAL_LINES.length && left > 0; i++) {
      const y = (64 + i * 16) * u;
      const line = REVEAL_LINES[i];
      const shown = line.slice(0, Math.max(0, Math.min(line.length, Math.floor(left))));
      c.fillStyle = "#2c2c3a";
      c.fillText(String(i + 1).padStart(2, "0"), 8 * u, y);
      drawCodeLine(c, shown, 32 * u, y);
      cursor = { x: 32 * u + c.measureText(shown).width, y };
      left -= line.length;
    }
    if (f.cursorOn && f.build === 0) {
      c.fillStyle = "#ffb547";
      c.fillRect(cursor.x + 2 * u, cursor.y - 10 * u, 6 * u, 12 * u);
    }
    // Build bar
    if (f.build > 0) {
      const y = 184 * u;
      c.font = `${10 * u}px ${MONO}`;
      c.fillStyle = "#ffd9a0";
      c.fillText(f.build < 1 ? "▸ compiling brand…" : "✓ brand compiled", 32 * u, y);
      c.fillStyle = "#1b1b26";
      c.fillRect(32 * u, y + 8 * u, 320 * u, 6 * u);
      c.fillStyle = f.build < 1 ? "#ffb547" : "#7dff9c";
      c.fillRect(32 * u, y + 8 * u, 320 * u * f.build, 6 * u);
    }
    // Glitch: shear horizontal slices of what's drawn, plus RGB bands + scanlines.
    if (f.glitch > 0) {
      const slices = 9;
      for (let i = 0; i < slices; i++) {
        const sy = Math.random() * H;
        const sh = (4 + Math.random() * 22) * u;
        const dx = (Math.random() - 0.5) * 60 * u * f.glitch;
        c.drawImage(c.canvas, 0, sy, W, sh, dx, sy, W, sh);
      }
      c.globalAlpha = 0.25 * f.glitch;
      c.fillStyle = "#ff3b6f";
      c.fillRect(0, Math.random() * H, W, 6 * u);
      c.fillStyle = "#6cf2ff";
      c.fillRect(0, Math.random() * H, W, 4 * u);
      c.globalAlpha = 0.18 * f.glitch;
      c.fillStyle = "#000";
      for (let y = 0; y < H; y += 3 * u) c.fillRect(0, y, W, u);
      c.globalAlpha = 1;
    }
  }
  // Cut to black
  if (f.black > 0) {
    c.globalAlpha = f.black;
    c.fillStyle = "#000";
    c.fillRect(0, 0, W, H);
    c.globalAlpha = 1;
  }
  // The neon logo switching on
  if (art && (f.leaf > 0 || f.word > 0)) {
    const g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, H * 0.6);
    g.addColorStop(0, "rgba(64, 230, 110, 0.22)");
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    c.globalAlpha = f.leaf;
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.shadowColor = art.neon;
    c.shadowBlur = 24 * u;
    const { leafRect: lr, wordRect: wr } = art;
    c.drawImage(art.leaf, lr.x, lr.y, lr.w, lr.h);
    c.globalAlpha = f.word;
    c.drawImage(art.word, wr.x, wr.y, wr.w, wr.h);
    c.shadowBlur = 0;
    c.globalAlpha = 1;
  }
}
