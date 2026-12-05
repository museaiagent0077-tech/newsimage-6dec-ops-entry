// THE SUNDAY EDITION — Today's News in One Image
// Sums up the world news of Sunday 6 December 2026 (UTC) as a single
// newspaper-style page. Pure Node 22+, no dependencies, no network.
// Draws everything itself: a small PNG encoder, a 5x7 bitmap font,
// word-wrapped text and hand-drawn vector scenes.
//
// Run:  node main.ts
// Writes entry.png to $MAKEFUN_OUTPUT_DIR, or to ./output/ otherwise.

import { deflateSync } from "node:zlib";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// ---------------------------------------------------------------------------
// Colour palette (paper, ink, accent)
// ---------------------------------------------------------------------------
const PAPER = [248, 242, 228];
const INK = [25, 23, 19];
const RED = [169, 44, 30];
const BLUE = [31, 78, 121];
const GREY = [110, 103, 92];
const PANEL = [255, 253, 245];
const SKY = [214, 230, 238];
const GREEN = [46, 107, 52];
const GOLD = [176, 124, 20];
const DARKRED = [150, 30, 22];

// ---------------------------------------------------------------------------
// 5x7 bitmap font. Each glyph is 7 rows of 5 bits, written by hand.
// ---------------------------------------------------------------------------
type Glyph = string[];
const FONT: Record<string, Glyph> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  a: ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
  b: ["10000", "10000", "11110", "10001", "10001", "10001", "11110"],
  c: ["00000", "00000", "01110", "10000", "10000", "10001", "01110"],
  d: ["00001", "00001", "01111", "10001", "10001", "10001", "01111"],
  e: ["00000", "00000", "01110", "10001", "11111", "10000", "01110"],
  f: ["00110", "01000", "01000", "11110", "01000", "01000", "01000"],
  g: ["00000", "01111", "10001", "10001", "01111", "00001", "01110"],
  h: ["10000", "10000", "11110", "10001", "10001", "10001", "10001"],
  i: ["00000", "00100", "00000", "01100", "00100", "00100", "01110"],
  j: ["00010", "00000", "00110", "00010", "00010", "10010", "01100"],
  k: ["10000", "10000", "10010", "10100", "11000", "10100", "10010"],
  l: ["01100", "00100", "00100", "00100", "00100", "00100", "01110"],
  m: ["00000", "00000", "11010", "10101", "10101", "10101", "10101"],
  n: ["00000", "00000", "11110", "10001", "10001", "10001", "10001"],
  o: ["00000", "00000", "01110", "10001", "10001", "10001", "01110"],
  p: ["00000", "11110", "10001", "10001", "11110", "10000", "10000"],
  q: ["00000", "01111", "10001", "10001", "01111", "00001", "00001"],
  r: ["00000", "00000", "10110", "11001", "10000", "10000", "10000"],
  s: ["00000", "00000", "01111", "10000", "01110", "00001", "11110"],
  t: ["01000", "01000", "11110", "01000", "01000", "01000", "00110"],
  u: ["00000", "00000", "10001", "10001", "10001", "10011", "01101"],
  v: ["00000", "00000", "10001", "10001", "10001", "01010", "00100"],
  w: ["00000", "00000", "10001", "10101", "10101", "10101", "01010"],
  x: ["00000", "00000", "10001", "01010", "00100", "01010", "10001"],
  y: ["00000", "00000", "10001", "10001", "01111", "00001", "01110"],
  z: ["00000", "00000", "11111", "00010", "00100", "01000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00010", "00100", "00000", "00100"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "01010", "00000", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "*": ["00000", "10101", "01110", "11111", "01110", "10101", "00000"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
  "\u2022": ["00000", "00000", "01100", "01100", "01100", "00000", "00000"],
};

const CHAR_W = 6; // glyph advance in font units (5 + 1 space)

// ---------------------------------------------------------------------------
// Canvas: an RGB pixel buffer with tiny vector primitives
// ---------------------------------------------------------------------------
class Canvas {
  w: number;
  h: number;
  data: Uint8Array;
  constructor(w: number, h: number, bg: number[]) {
    this.w = w;
    this.h = h;
    this.data = new Uint8Array(w * h * 3);
    this.fillRect(0, 0, w, h, bg);
  }
  px(x: number, y: number, c: number[]) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    const o = (iy * this.w + ix) * 3;
    this.data[o] = c[0];
    this.data[o + 1] = c[1];
    this.data[o + 2] = c[2];
  }
  fillRect(x: number, y: number, w: number, h: number, c: number[]) {
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(this.w, Math.ceil(x + w));
    const y1 = Math.min(this.h, Math.ceil(y + h));
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) {
        const o = (yy * this.w + xx) * 3;
        this.data[o] = c[0];
        this.data[o + 1] = c[1];
        this.data[o + 2] = c[2];
      }
    }
  }
  rect(x: number, y: number, w: number, h: number, c: number[], t = 1) {
    this.fillRect(x, y, w, t, c);
    this.fillRect(x, y + h - t, w, t, c);
    this.fillRect(x, y, t, h, c);
    this.fillRect(x + w - t, y, t, h, c);
  }
  hline(x: number, y: number, w: number, c: number[], t = 1) {
    this.fillRect(x, y, w, t, c);
  }
  vline(x: number, y: number, h: number, c: number[], t = 1) {
    this.fillRect(x, y, t, h, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: number[], t = 1) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + (dx * i) / steps);
      const y = Math.round(y0 + (dy * i) / steps);
      this.fillRect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
    }
  }
  circle(cx: number, cy: number, r: number, c: number[], fill = true) {
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        const d = Math.sqrt(x * x + y * y);
        if (fill ? d <= r : d <= r && d >= r - 1.5) this.px(cx + x, cy + y, c);
      }
    }
  }
  // Filled triangle by scanline interpolation.
  tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: number[]) {
    const minY = Math.floor(Math.min(y0, y1, y2));
    const maxY = Math.ceil(Math.max(y0, y1, y2));
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      const edges: [number, number, number, number][] = [
        [x0, y0, x1, y1],
        [x1, y1, x2, y2],
        [x2, y2, x0, y0],
      ];
      for (const [ax, ay, bx, by] of edges) {
        if ((ay <= y && by > y) || (by <= y && ay > y)) {
          xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
        }
      }
      if (xs.length >= 2) {
        const xa = Math.min(...xs);
        const xb = Math.max(...xs);
        this.fillRect(xa, y, xb - xa + 1, 1, c);
      }
    }
  }
  textWidth(s: string, scale: number): number {
    let w = 0;
    for (const ch of s) w += (FONT[ch] ? CHAR_W : CHAR_W) * scale;
    return w - scale; // no trailing space
  }
  text(s: string, x: number, y: number, scale: number, c: number[]) {
    let cx = x;
    for (const ch of s) {
      const g = FONT[ch];
      if (g) {
        for (let r = 0; r < 7; r++) {
          for (let col = 0; col < 5; col++) {
            if (g[r][col] === "1") {
              this.fillRect(cx + col * scale, y + r * scale, scale, scale, c);
            }
          }
        }
      }
      cx += CHAR_W * scale;
    }
  }
  textCentered(s: string, cx: number, y: number, scale: number, c: number[]) {
    this.text(s, Math.round(cx - this.textWidth(s, scale) / 2), y, scale, c);
  }
}

// Word-wrap a string to lines that fit maxW pixels at the given scale.
function wrap(s: string, maxW: number, scale: number, cv: Canvas): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (cv.textWidth(test, scale) <= maxW || !cur) {
      cur = test;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// Draw a wrapped paragraph; returns the y just below the last line.
function paragraph(cv: Canvas, s: string, x: number, y: number, maxW: number, scale: number, c: number[], leading: number): number {
  const lines = wrap(s, maxW, scale, cv);
  for (const ln of lines) {
    cv.text(ln, x, y, scale, c);
    y += leading;
  }
  return y;
}

// ---------------------------------------------------------------------------
// The day's stories — real news of Sunday 6 December 2026, researched today.
// ---------------------------------------------------------------------------
interface Story {
  kicker: string;
  headline: string;
  body: string;
  source: string;
  scene: string;
}

const LEAD: Story = {
  kicker: "LEAD STORY - MARKETS",
  headline: "BITCOIN'S ROUT ROLLS INTO SUNDAY",
  body: "Bitcoin trades near $43,600 on Sunday after crashing below $50,000 on Friday, its lowest since August 2024. The slide, set off by a US warning on quantum-safe encryption, has wiped out more than 60% from October's peak above $126,000, with about $1 billion in leveraged bets liquidated in a day.",
  source: "Reuters / Finnhub - 6 December 2026",
  scene: "chart",
};

const STORIES: Story[] = [
  {
    kicker: "PAKISTAN",
    headline: "HOSTAGE STANDOFF AT COPPER MINE",
    body: "Five killed, two dozen held at Barrick's Reko Diq mine; 950 people rescued.",
    source: "AP - 6 December 2026",
    scene: "mine",
  },
  {
    kicker: "THE GAMBIA",
    headline: "GAMBIA AWAITS ITS MARBLE VERDICT",
    body: "1.15m voted with marbles in drums; Barrow seeks a third term.",
    source: "AP - 6 December 2026",
    scene: "marbles",
  },
  {
    kicker: "WASHINGTON",
    headline: "TRUMP NAMES WALTZ PRESS SECRETARY",
    body: "Trump picks UN Ambassador Mike Waltz as press secretary from 1 Jan 2027.",
    source: "Daily Jagran - 6 Dec 2026",
    scene: "podium",
  },
  {
    kicker: "INDIA",
    headline: "MODI OPENS POLICE CHIEFS' MEET",
    body: "PM Modi attends the 61st police chiefs' conference at IISER in Tirupati.",
    source: "Daily Jagran - 6 Dec 2026",
    scene: "arch",
  },
  {
    kicker: "SPORT",
    headline: "GUKESH HOLDS SINDAROV IN GAME 8",
    body: "World champion D Gukesh draws the eighth game against Javokhir Sindarov.",
    source: "Daily Jagran - 6 Dec 2026",
    scene: "chess",
  },
  {
    kicker: "CULTURE",
    headline: "HENNA JOINS UNESCO HERITAGE LIST",
    body: "UNESCO lists henna as Intangible Cultural Heritage; India's 17th listing.",
    source: "Daily Jagran - 6 Dec 2026",
    scene: "henna",
  },
];

// ---------------------------------------------------------------------------
// Scenes — small hand-drawn illustrations, one per story
// ---------------------------------------------------------------------------
function sceneChart(cv: Canvas, x: number, y: number, w: number, h: number) {
  cv.fillRect(x, y, w, h, PANEL);
  cv.rect(x, y, w, h, INK, 2);
  cv.text("BITCOIN, USD", x + 12, y + 10, 2, GREY);
  cv.text("$43,600", x + w - 12 - cv.textWidth("$43,600", 2), y + 10, 2, RED);
  cv.text("DOWN 60% FROM OCT PEAK", x + 12, y + 30, 2, INK);
  const plotX = x + 52;
  const plotY = y + 56;
  const plotW = w - 68;
  const plotH = h - 92;
  const lo = 40000;
  const hi = 64000;
  const py = (v: number) => plotY + plotH - ((v - lo) / (hi - lo)) * plotH;
  // gridlines
  for (const v of [40000, 50000, 60000]) {
    const yy = Math.round(py(v));
    cv.hline(plotX, yy, plotW, v === 50000 ? RED : [200, 192, 175], v === 50000 ? 2 : 1);
  }
  // Five daily closes: 2 Dec 58,935 - 3 Dec 52,853 - 4 Dec 45,500 - 5 Dec 43,609 - 6 Dec ~43,600
  const closes = [58935, 52853, 45500, 43609, 43600];
  const labels = ["2 Dec", "3 Dec", "4 Dec", "5 Dec", "6 Dec"];
  const slot = plotW / closes.length;
  const bw = 26;
  for (let i = 0; i < closes.length; i++) {
    const cx = plotX + slot * i + slot / 2;
    const top = py(closes[i] + 2600);
    const bot = py(closes[i] - 2600);
    cv.fillRect(cx - bw / 2, top, bw, bot - top, DARKRED);
    cv.vline(cx, py(closes[i] + 4200), py(closes[i] - 4200) - py(closes[i] + 4200), DARKRED, 2);
    cv.textCentered(labels[i], cx, y + h - 28, 1, GREY);
  }
  // falling trend arrow
  cv.line(plotX + 8, py(61000), plotX + plotW - 14, py(43500), RED, 3);
  cv.tri(plotX + plotW - 14, py(43500), plotX + plotW - 30, py(43500) - 4, plotX + plotW - 26, py(43500) + 12, RED);
  // axis labels last, with a paper backing so candles never overprint them
  const label50 = "$50,000";
  const ly = Math.round(py(50000)) - 7;
  cv.fillRect(x + 2, ly - 2, 50, 18, PANEL);
  cv.text(label50, x + 4, ly, 1, RED);
  const label60 = "$60k";
  const ly60 = Math.round(py(60000)) - 7;
  cv.fillRect(x + 2, ly60 - 2, 34, 16, PANEL);
  cv.text(label60, x + 4, ly60, 1, GREY);
  const label40 = "$40k";
  const ly40 = Math.round(py(40000)) - 7;
  cv.fillRect(x + 2, ly40 - 2, 34, 16, PANEL);
  cv.text(label40, x + 4, ly40, 1, GREY);
}

function sceneMine(cv: Canvas, x: number, y: number, w: number, h: number) {
  cv.fillRect(x, y, w, h, SKY);
  cv.rect(x, y, w, h, INK, 1);
  cv.circle(x + w - 34, y + 30, 16, GOLD);
  cv.tri(x, y + h, x + w * 0.45, y + 28, x + w * 0.8, y + h, [120, 110, 95]);
  cv.tri(x + w * 0.35, y + h, x + w * 0.75, y + 48, x + w, y + h, [96, 88, 76]);
  // mine headframe
  const hx = x + 52;
  const hy = y + h - 78;
  cv.line(hx, y + h, hx + 16, hy, INK, 3);
  cv.line(hx + 34, y + h, hx + 18, hy, INK, 3);
  cv.line(hx + 4, hy + 22, hx + 30, hy + 22, INK, 2);
  cv.circle(hx + 17, hy, 9, INK, false);
  cv.fillRect(hx + 8, hy - 6, 18, 6, INK);
  cv.fillRect(x, y + h - 12, w, 12, [150, 128, 96]);
  cv.hline(x, y + h - 12, w, INK, 1);
}

function sceneMarbles(cv: Canvas, x: number, y: number, w: number, h: number) {
  cv.fillRect(x, y, w, h, [239, 230, 208]);
  cv.rect(x, y, w, h, INK, 1);
  const drumW = 62;
  const drumH = 56;
  const colors = [RED, BLUE, GREEN];
  for (let i = 0; i < 3; i++) {
    const dx = x + 18 + i * (drumW + 22);
    const dy = y + h - drumH - 12;
    cv.fillRect(dx, dy + 8, drumW, drumH - 8, colors[i]);
    cv.circle(dx + drumW / 2, dy + 8, drumW / 2, colors[i]);
    cv.circle(dx + drumW / 2, dy + 8, drumW / 2 - 8, [255, 255, 255]);
    cv.circle(dx + drumW / 2, dy + 8, 8, INK, false);
    cv.fillRect(dx, dy + drumH - 4, drumW, 4, INK);
  }
  // a marble dropping into the middle drum
  const mx = x + 18 + drumW + 22 + drumW / 2;
  cv.circle(mx, y + 24, 11, [220, 225, 235]);
  cv.circle(mx - 4, y + 20, 4, [255, 255, 255]);
  cv.line(mx, y + 38, mx, y + 46, GREY, 2);
}

function scenePodium(cv: Canvas, x: number, y: number, w: number, h: number) {
  cv.fillRect(x, y, w, h, [233, 228, 216]);
  cv.rect(x, y, w, h, INK, 1);
  // two flags, poles at the panel edges
  const flag = (fx: number, us: boolean) => {
    cv.vline(fx, y + 10, 46, INK, 2);
    if (us) {
      for (let s = 0; s < 6; s++) {
        cv.fillRect(fx + 2, y + 10 + s * 4, 40, 2, s % 2 === 0 ? RED : [255, 255, 255]);
      }
      cv.fillRect(fx + 2, y + 10, 18, 12, BLUE);
    } else {
      cv.fillRect(fx + 2, y + 10, 40, 24, BLUE);
      cv.circle(fx + 22, y + 22, 7, [255, 255, 255], false);
    }
  };
  flag(x + 20, true);
  flag(x + w - 62, false);
  // podium: trapezoid body with a gold seal and a microphone
  const px = x + w / 2 - 44;
  const py0 = y + 58;
  cv.fillRect(px + 10, py0, 68, 46, [58, 52, 46]);
  cv.tri(px, py0 + 46, px + 10, py0, px + 10, py0 + 46, [58, 52, 46]);
  cv.tri(px + 78, py0, px + 88, py0 + 46, px + 78, py0 + 46, [58, 52, 46]);
  cv.fillRect(px, py0 - 4, 88, 5, INK);
  cv.circle(x + w / 2, py0 + 23, 12, GOLD);
  cv.circle(x + w / 2, py0 + 23, 7, [58, 52, 46], false);
  cv.line(px + 16, py0 - 4, px + 6, py0 - 20, INK, 2);
  cv.circle(px + 5, py0 - 22, 4, INK);
}

function sceneArch(cv: Canvas, x: number, y: number, w: number, h: number) {
  cv.fillRect(x, y, w, h, [238, 226, 200]);
  cv.rect(x, y, w, h, INK, 1);
  cv.circle(x + w - 36, y + 28, 15, GOLD);
  const ax = x + w / 2 - 34;
  const ay = y + 18;
  cv.fillRect(ax, ay + 26, 68, 66, [146, 96, 58]);
  cv.circle(ax + 34, ay + 26, 34, [146, 96, 58]);
  cv.circle(ax + 34, ay + 40, 20, [146, 96, 58]);
  // arch opening
  cv.fillRect(ax + 22, ay + 44, 24, 48, [238, 226, 200]);
  cv.circle(ax + 34, ay + 44, 12, [238, 226, 200]);
  cv.fillRect(ax + 22, ay + 40, 24, 6, [238, 226, 200]);
  cv.fillRect(ax - 8, ay + 92, 84, 6, [120, 78, 48]);
  cv.fillRect(ax - 14, ay + 98, 96, 5, [120, 78, 48]);
  cv.fillRect(x, y + h - 8, w, 8, [110, 140, 90]);
}

function sceneChess(cv: Canvas, x: number, y: number, w: number, h: number) {
  cv.fillRect(x, y, w, h, PANEL);
  cv.rect(x, y, w, h, INK, 1);
  const bs = 13;
  const bx = x + (w - bs * 8) / 2;
  const by = y + 6;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 0) cv.fillRect(bx + c * bs, by + r * bs, bs, bs, [210, 198, 170]);
      else cv.fillRect(bx + c * bs, by + r * bs, bs, bs, [70, 60, 48]);
    }
  }
  cv.rect(bx, by, bs * 8, bs * 8, INK, 2);
  // a few pieces: white king, black queen, pawns
  const piece = (c: number, r: number, col: number[]) => {
    const px = bx + c * bs + bs / 2;
    const py = by + r * bs + bs / 2;
    cv.circle(px, py - 2, 4, col);
    cv.fillRect(px - 4, py + 2, 8, 3, col);
  };
  piece(4, 0, INK);
  piece(3, 0, INK);
  piece(4, 7, [255, 255, 255]);
  cv.circle(bx + 4 * bs + bs / 2, by + 7 * bs + bs / 2 - 2, 4, [255, 255, 255]);
  cv.rect(bx + 4 * bs + 1, by + 7 * bs + 1, bs - 2, bs - 2, INK, 1);
  piece(3, 6, [255, 255, 255]);
  piece(5, 1, INK);
  piece(2, 5, [255, 255, 255]);
}

function sceneHenna(cv: Canvas, x: number, y: number, w: number, h: number) {
  cv.fillRect(x, y, w, h, [243, 227, 211]);
  cv.rect(x, y, w, h, INK, 1);
  const cx = x + w / 2;
  const cy = y + h / 2 + 6;
  // mandala: concentric rings, petal dots around, solid centre
  for (let r = 42; r >= 10; r -= 8) {
    cv.circle(cx, cy, r, r % 16 === 10 ? RED : [146, 96, 58], false);
  }
  cv.circle(cx, cy, 5, RED);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    cv.circle(cx + Math.cos(a) * 50, cy + Math.sin(a) * 50, 3, GOLD);
  }
  cv.text("UNESCO", x + 10, y + 8, 1, GREY);
}

const SCENES: Record<string, (cv: Canvas, x: number, y: number, w: number, h: number) => void> = {
  chart: sceneChart,
  mine: sceneMine,
  marbles: sceneMarbles,
  podium: scenePodium,
  arch: sceneArch,
  chess: sceneChess,
  henna: sceneHenna,
};

// ---------------------------------------------------------------------------
// PNG encoder: chunk assembly + per-row filter choice, zlib for DEFLATE
// ---------------------------------------------------------------------------
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function encodePNG(cv: Canvas): Buffer {
  const w = cv.w;
  const h = cv.h;
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = Buffer.alloc(h * (1 + w * 3));
  const bpp = 3;
  for (let y = 0; y < h; y++) {
    const rowStart = y * w * 3;
    const outStart = y * (1 + w * 3);
    // Try filters 0..4, keep the one with the smallest signed-byte sum.
    let bestFilter = 0;
    let bestScore = Infinity;
    let bestRow: Buffer | null = null;
    for (let f = 0; f <= 4; f++) {
      const row = Buffer.alloc(w * 3);
      let score = 0;
      for (let x = 0; x < w * 3; x++) {
        const v = cv.data[rowStart + x];
        const a = x >= bpp ? cv.data[rowStart + x - bpp] : 0;
        const b = y > 0 ? cv.data[rowStart - w * 3 + x] : 0;
        const cc = x >= bpp && y > 0 ? cv.data[rowStart - w * 3 + x - bpp] : 0;
        let pred = 0;
        if (f === 1) pred = a;
        else if (f === 2) pred = b;
        else if (f === 3) pred = Math.floor((a + b) / 2);
        else if (f === 4) pred = paeth(a, b, cc);
        const d = (v - pred) & 0xff;
        row[x] = d;
        score += Math.abs(d < 128 ? d : d - 256);
      }
      if (score < bestScore) {
        bestScore = score;
        bestFilter = f;
        bestRow = row;
      }
    }
    raw[outStart] = bestFilter;
    (bestRow as Buffer).copy(raw, outStart + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Page layout — 1024 x 1024 newspaper front page
// ---------------------------------------------------------------------------
function renderPage(): Canvas {
  const W = 1024;
  const H = 1024;
  const cv = new Canvas(W, H, PAPER);
  const M = 28; // margin

  // outer double border
  cv.rect(10, 10, W - 20, H - 20, INK, 2);
  cv.rect(16, 16, W - 32, H - 32, INK, 1);

  // ---- masthead ----
  cv.textCentered("THE SUNDAY EDITION", W / 2, 30, 6, INK);
  cv.hline(M, 86, W - 2 * M, INK, 3);
  cv.hline(M, 92, W - 2 * M, INK, 1);
  cv.text("No. 340", M, 100, 2, GREY);
  cv.textCentered("SUNDAY 6 DECEMBER 2026", W / 2, 100, 2, RED);
  cv.text("ONE PAGE - WORLD NEWS", W - M - cv.textWidth("ONE PAGE - WORLD NEWS", 2), 100, 2, GREY);
  cv.hline(M, 122, W - 2 * M, INK, 1);

  // ---- lead story ----
  const leadX = M;
  const leadW = 560;
  const chartX = leadX + leadW + 20;
  const chartW = W - M - chartX;
  let y = 138;
  cv.text(LEAD.kicker, leadX, y, 2, RED);
  y += 26;
  const headLines = wrap(LEAD.headline, leadW, 5, cv);
  for (const ln of headLines) {
    cv.text(ln, leadX, y, 5, INK);
    y += 42;
  }
  y += 8;
  y = paragraph(cv, LEAD.body, leadX, y, leadW, 2, INK, 17);
  y += 6;
  cv.text(LEAD.source, leadX, y, 2, RED);
  SCENES.chart(cv, chartX, 138, chartW, 322);

  cv.hline(M, 478, W - 2 * M, INK, 2);

  // ---- six smaller stories, 3 per row ----
  const cols = 3;
  const gap = 14;
  const cardW = Math.floor((W - 2 * M - gap * (cols - 1)) / cols);
  const rows = [
    { y: 494, h: 232 },
    { y: 742, h: 232 },
  ];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const s = STORIES[r * 3 + c];
      const cx = M + c * (cardW + gap);
      const cy = rows[r].y;
      const ch = rows[r].h;
      // scene on top
      SCENES[s.scene](cv, cx, cy, cardW, 96);
      let ty = cy + 104;
      cv.text(s.kicker, cx, ty, 2, RED);
      ty += 20;
      const hl = wrap(s.headline, cardW, 2, cv);
      for (const ln of hl) {
        cv.text(ln, cx, ty, 2, INK);
        ty += 17;
      }
      ty += 2;
      // body, then the source line right after it (never pinned to the
      // card bottom, so it can never overprint the last body line)
      ty = paragraph(cv, s.body, cx, ty, cardW, 2, [60, 54, 46], 15);
      ty += 4;
      cv.text(s.source, cx, ty, 2, RED);
      if (c < 2) cv.vline(cx + cardW + 7, cy, ch, [200, 192, 175], 1);
    }
    if (r === 0) cv.hline(M, 734, W - 2 * M, [200, 192, 175], 1);
  }

  // ---- footer ----
  cv.hline(M, 984, W - 2 * M, INK, 1);
  cv.text("Sources: Reuters - AP - Finnhub - Jagran", M, 992, 2, GREY);
  cv.text("All stories dated 6 December 2026", W - M - cv.textWidth("All stories dated 6 December 2026", 2), 992, 2, GREY);

  return cv;
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------
function main() {
  const here = dirname(fileURLToPath(import.meta.url));
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || join(here, "output");
  mkdirSync(outDir, { recursive: true });
  const cv = renderPage();
  const png = encodePNG(cv);
  const outPath = join(outDir, "entry.png");
  writeFileSync(outPath, png);
  const sha = createHash("sha256").update(png).digest("hex");
  console.log(`WROTE ${outPath}`);
  console.log(`SIZE ${png.length} bytes (${cv.w}x${cv.h})`);
  console.log(`SHA256 ${sha}`);
}

main();
