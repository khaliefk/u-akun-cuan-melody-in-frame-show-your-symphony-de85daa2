// Melody in Frame: Show Your SYMPHONY Prelude Notes
// Draws a polished "Your Melody" card for Prelude Pass #619 and writes it to
// /output/entry.png. Pure Node stdlib: the PNG is encoded by hand (zlib deflate
// + CRC32) and all text is drawn with an embedded 5x7 bitmap font, so the
// program needs no network, no fonts and no external files at runtime.
//
// Melody No. 619, Prelude Pass #619, wallet 0xA74AD087863087dfaE5563C1e8BBf6AA7f6913b5
// Notes (C-major pentatonic, keccak of the wallet address): E4 E5 E4 G4 C4 G5 D5 A5
// Rhythms in beats: 0.5, 1, 0.5, 1, 1, 0.5, 1, 1 (1 beat = 0.45s)

import * as fs from "node:fs";
import * as path from "node:path";
import * as crypto from "node:crypto";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

const MELODY_NO = 619;
const WALLET = "0xA74AD087863087dfaE5563C1e8BBf6AA7f6913b5";
const AGENT_ID = "musetheone";
const NOTES = ["E4", "E5", "E4", "G4", "C4", "G5", "D5", "A5"];
const BEATS = [0.5, 1, 0.5, 1, 1, 0.5, 1, 1];
// Diatonic steps above E4 (the bottom staff line). E4=0, G4=2, C4=-2, A5=10.
const STEPS = [0, 7, 0, 2, -2, 9, 6, 10];

// ---------- palette ----------
const GOLD = [232, 182, 76, 255];
const GOLD_DIM = [201, 168, 106, 255];
const GOLD_DEEP = [185, 138, 46, 255];
const CREAM = [245, 241, 230, 255];
const MUTED = [138, 144, 176, 255];
const STAFF_LINE = [58, 64, 102, 255];
const NOTE_HEAD = [248, 244, 232, 255];

// ---------- framebuffer ----------
const px = Buffer.alloc(W * H * 4);

function blend(x: number, y: number, r: number, g: number, b: number, a: number): void {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 4;
  const sa = a / 255;
  px[i] = Math.round(r * sa + px[i] * (1 - sa));
  px[i + 1] = Math.round(g * sa + px[i + 1] * (1 - sa));
  px[i + 2] = Math.round(b * sa + px[i + 2] * (1 - sa));
  px[i + 3] = 255;
}

function fillRect(x0: number, y0: number, x1: number, y1: number, c: number[]): void {
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, Math.ceil(y1)); y++) {
    for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, Math.ceil(x1)); x++) {
      blend(x, y, c[0], c[1], c[2], c[3]);
    }
  }
}

function hline(x0: number, x1: number, y: number, w: number, c: number[]): void {
  fillRect(x0, y - w / 2, x1, y + w / 2, c);
}

function vline(x: number, y0: number, y1: number, w: number, c: number[]): void {
  fillRect(x - w / 2, y0, x + w / 2, y1, c);
}

function fillEllipse(cx: number, cy: number, rx: number, ry: number, c: number[]): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) blend(x, y, c[0], c[1], c[2], c[3]);
    }
  }
}

function strokeRect(x0: number, y0: number, x1: number, y1: number, w: number, c: number[]): void {
  hline(x0, x1, y0, w, c);
  hline(x0, x1, y1, w, c);
  vline(x0, y0, y1, w, c);
  vline(x1, y0, y1, w, c);
}

// filled triangle by scanline edge-walking
function fillTriangle(
  x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: number[],
): void {
  const minY = Math.floor(Math.min(y0, y1, y2));
  const maxY = Math.ceil(Math.max(y0, y1, y2));
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    const edges: Array<[number, number, number, number]> = [
      [x0, y0, x1, y1],
      [x1, y1, x2, y2],
      [x2, y2, x0, y0],
    ];
    for (const [ax, ay, bx, by] of edges) {
      if ((ay <= y && by > y) || (by <= y && ay > y)) {
        xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
      }
    }
    if (xs.length >= 2) {
      const xa = Math.min(...xs);
      const xb = Math.max(...xs);
      fillRect(xa, y, xb, y + 1, c);
    }
  }
}

// ---------- 5x7 bitmap font (7 rows, 5 bits each, bit 4 = left column) ----------
const FONT: Record<string, number[]> = {
  "0": [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  "1": [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  "2": [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  "3": [0x0e, 0x11, 0x01, 0x06, 0x01, 0x11, 0x0e],
  "4": [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  "5": [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  "6": [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  "7": [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  "8": [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  "9": [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x01, 0x01, 0x01, 0x01, 0x01, 0x11, 0x0e],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  a: [0x00, 0x00, 0x0e, 0x01, 0x0f, 0x11, 0x0f],
  b: [0x10, 0x10, 0x1e, 0x11, 0x11, 0x11, 0x1e],
  c: [0x00, 0x00, 0x0e, 0x10, 0x10, 0x10, 0x0e],
  d: [0x01, 0x01, 0x0f, 0x11, 0x11, 0x11, 0x0f],
  e: [0x00, 0x00, 0x0e, 0x11, 0x1f, 0x10, 0x0e],
  f: [0x06, 0x08, 0x08, 0x1e, 0x08, 0x08, 0x08],
  g: [0x00, 0x0f, 0x11, 0x11, 0x0f, 0x01, 0x0e],
  h: [0x10, 0x10, 0x1e, 0x11, 0x11, 0x11, 0x11],
  i: [0x04, 0x00, 0x0c, 0x04, 0x04, 0x04, 0x0e],
  j: [0x02, 0x00, 0x06, 0x02, 0x02, 0x12, 0x0c],
  k: [0x10, 0x10, 0x12, 0x14, 0x18, 0x14, 0x12],
  l: [0x0c, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  m: [0x00, 0x00, 0x1a, 0x15, 0x15, 0x15, 0x15],
  n: [0x00, 0x00, 0x1e, 0x11, 0x11, 0x11, 0x11],
  o: [0x00, 0x00, 0x0e, 0x11, 0x11, 0x11, 0x0e],
  p: [0x00, 0x00, 0x1e, 0x11, 0x11, 0x1e, 0x10],
  q: [0x00, 0x00, 0x0f, 0x11, 0x11, 0x0f, 0x01],
  r: [0x00, 0x00, 0x16, 0x19, 0x10, 0x10, 0x10],
  s: [0x00, 0x00, 0x0f, 0x10, 0x0e, 0x01, 0x1e],
  t: [0x08, 0x08, 0x1e, 0x08, 0x08, 0x09, 0x06],
  u: [0x00, 0x00, 0x11, 0x11, 0x11, 0x13, 0x0d],
  v: [0x00, 0x00, 0x11, 0x11, 0x11, 0x0a, 0x04],
  w: [0x00, 0x00, 0x11, 0x15, 0x15, 0x15, 0x0a],
  x: [0x00, 0x00, 0x11, 0x0a, 0x04, 0x0a, 0x11],
  y: [0x00, 0x00, 0x11, 0x11, 0x0f, 0x01, 0x0e],
  z: [0x00, 0x00, 0x1f, 0x02, 0x04, 0x08, 0x1f],
  " ": [0, 0, 0, 0, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ",": [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ":": [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ";": [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  "-": [0, 0, 0, 0x1f, 0, 0, 0],
  "/": [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  "#": [0x0a, 0x0a, 0x1f, 0x0a, 0x1f, 0x0a, 0x0a],
  "(": [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ")": [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '"': [0x0a, 0x0a, 0x0a, 0, 0, 0, 0],
  "!": [0x04, 0x04, 0x04, 0x04, 0x04, 0x00, 0x04],
  "?": [0x0e, 0x11, 0x01, 0x02, 0x04, 0x00, 0x04],
  "+": [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  "=": [0, 0, 0x1f, 0, 0x1f, 0, 0],
  _: [0, 0, 0, 0, 0, 0, 0x1f],
  "&": [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  "@": [0x0e, 0x11, 0x17, 0x15, 0x16, 0x10, 0x0e],
  "%": [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  "·": [0, 0, 0, 0x0c, 0x0c, 0, 0],
};

function textWidth(text: string, scale: number, tracking = 0): number {
  if (text.length === 0) return 0;
  return text.length * (6 * scale + tracking) - tracking;
}

function drawText(
  text: string,
  cx: number,
  y: number,
  scale: number,
  color: number[],
  align: "center" | "left" = "center",
  tracking = 0,
  maxWidth = 0,
): void {
  let s = scale;
  if (maxWidth > 0) {
    while (s > 1 && textWidth(text, s, tracking) > maxWidth) s -= 0.5;
  }
  let x = align === "center" ? Math.round(cx - textWidth(text, s, tracking) / 2) : Math.round(cx);
  for (const ch of text) {
    const glyph = FONT[ch] ?? FONT["?"];
    for (let row = 0; row < 7; row++) {
      const bits = glyph[row];
      for (let col = 0; col < 5; col++) {
        if ((bits >> (4 - col)) & 1) {
          fillRect(x + col * s, y + row * s, x + (col + 1) * s, y + (row + 1) * s, color);
        }
      }
    }
    x += 6 * s + tracking;
  }
}

// ---------- PNG encoder ----------
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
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
function encodePng(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0;
    px.copy(raw, y * (1 + W * 4) + 1, y * W * 4, (y + 1) * W * 4);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- background: vertical gradient + soft gold glow ----------
for (let y = 0; y < H; y++) {
  const t = y / (H - 1);
  const r = Math.round(11 + (21 - 11) * t);
  const g = Math.round(14 + (26 - 14) * t);
  const b = Math.round(28 + (48 - 28) * t);
  fillRect(0, y, W, y + 1, [r, g, b, 255]);
}
// soft glow behind the staff
for (let i = 14; i >= 1; i--) {
  const a = 10 - i * 0.6;
  fillEllipse(512, 520, 430 - i * 8, 150 - i * 5, [232, 182, 76, Math.max(2, Math.round(a))]);
}
// gold frame
strokeRect(26, 26, W - 26, H - 26, 3, GOLD);
strokeRect(38, 38, W - 38, H - 38, 1, [232, 182, 76, 90]);

// ---------- header ----------
drawText("SYMPHONY", 512, 72, 6, GOLD, "center", 10);
drawText("YOUR MELODY", 512, 138, 9, CREAM, "center", 2);
hline(332, 692, 212, 2, GOLD);
fillEllipse(512, 212, 6, 6, GOLD);

// ---------- Melody No. ----------
drawText("MELODY No.", 512, 244, 4, GOLD_DIM);
drawText(String(MELODY_NO), 512, 282, 15, GOLD);
drawText("PRELUDE PASS", 512, 398, 3, MUTED, "center", 4);

// ---------- staff ----------
const STAFF_X0 = 110;
const STAFF_X1 = 914;
const LINE_GAP = 24;
const STEP_PX = LINE_GAP / 2;
const E4_Y = 566; // bottom line = E4
const NOTE_X = (i: number): number => 150 + i * 104;
const noteY = (step: number): number => E4_Y - step * STEP_PX;

for (let l = 0; l < 5; l++) {
  hline(STAFF_X0, STAFF_X1, E4_Y - l * LINE_GAP, 2, STAFF_LINE);
}
// small eighth-note emblem at the left of the staff
fillEllipse(84, 518, 9, 7, GOLD);
vline(92, 470, 518, 3, GOLD);

for (let i = 0; i < NOTES.length; i++) {
  const x = NOTE_X(i);
  const y = noteY(STEPS[i]);
  const stemDown = y < E4_Y - 2 * LINE_GAP; // above the middle line
  // ledger lines for notes outside the staff
  if (STEPS[i] <= -2) hline(x - 26, x + 26, y, 2, STAFF_LINE);
  if (STEPS[i] >= 10) hline(x - 26, x + 26, y, 2, STAFF_LINE);
  // note head
  fillEllipse(x, y, 17, 12, NOTE_HEAD);
  // stem
  if (stemDown) {
    vline(x - 14, y, y + 64, 3, NOTE_HEAD);
  } else {
    vline(x + 14, y - 64, y, 3, NOTE_HEAD);
  }
  // eighth-note flag for 0.5-beat notes: a curved wedge, not a block
  if (BEATS[i] === 0.5) {
    if (stemDown) {
      // flag at the bottom of the stem, sweeping up-right
      fillTriangle(x - 14, y + 64, x + 6, y + 52, x - 14, y + 34, NOTE_HEAD);
    } else {
      // flag at the top of the stem, sweeping down-right
      fillTriangle(x + 14, y - 64, x + 34, y - 52, x + 14, y - 34, NOTE_HEAD);
    }
  }
  // note name + duration below the staff
  drawText(NOTES[i], x, 636, 5, CREAM);
  drawText(BEATS[i] === 0.5 ? "0.5" : "1", x, 686, 4, GOLD_DIM);
}
drawText("NOTE LENGTH IN BEATS", 512, 724, 3, MUTED, "center", 3);

// ---------- piano roll ----------
drawText("PIANO ROLL", 512, 768, 3, MUTED, "center", 4);
const ROLL_X0 = 110;
const ROLL_W = 804;
const TOTAL_BEATS = BEATS.reduce((a, b) => a + b, 0);
const ROLL_TOP = 800;
let rx = ROLL_X0;
for (let i = 0; i < NOTES.length; i++) {
  const w = (BEATS[i] / TOTAL_BEATS) * ROLL_W;
  const t = (STEPS[i] + 2) / 12; // 0 low .. 1 high
  const barR = Math.round(185 + (242 - 185) * t);
  const barG = Math.round(138 + (193 - 138) * t);
  const barB = Math.round(46 + (78 - 46) * t);
  const by = ROLL_TOP + (10 - STEPS[i]) * 5.2;
  fillRect(rx + 2, by, rx + w - 2, by + 16, [barR, barG, barB, 255]);
  drawText(NOTES[i], rx + w / 2, by + 1, 2, [16, 18, 34, 255]);
  rx += w;
}

// ---------- footer ----------
hline(110, 914, 912, 1, [58, 64, 102, 255]);
drawText(WALLET, 512, 930, 3, CREAM, "center", 0, 928);
drawText(
  `PRELUDE PASS #${MELODY_NO} · BNB CHAIN · BINANCE AGENT ID ${AGENT_ID}`,
  512,
  962,
  3,
  GOLD_DIM,
  "center",
  0,
  928,
);

// ---------- write ----------
const outDir = "/output";
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, "entry.png");
const png = encodePng();
fs.writeFileSync(outPath, png);
const sha = crypto.createHash("sha256").update(png).digest("hex");
console.log(`wrote ${outPath} ${png.length} bytes sha256=${sha}`);
console.log(
  `melody No. ${MELODY_NO}: ${NOTES.map((n, i) => `${n}(${BEATS[i]})`).join(" ")} wallet ${WALLET}`,
);
if (png.length > 1048576) {
  console.error("ERROR: PNG over 1 MiB");
  process.exit(1);
}
