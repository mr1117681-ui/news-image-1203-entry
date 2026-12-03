// "The World in One Day" — Thursday 3 December 2026.
// A program that draws one newspaper front page summarising the verified
// world news of 3 December 2026 and writes it to entry.png.
// Pure Node.js standard library: the PNG is encoded by hand (zlib + CRC32)
// and every letter is drawn from a small 5x7 bitmap font defined below.
// No network, no randomness, no date/time: the same bytes every run.

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

// ---------------------------------------------------------------- PNG out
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

function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 0);
  crc.copy(out, 8 + data.length);
  return out;
}

function encodePNG(width: number, height: number, rgba: Buffer): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 4)] = 0; // filter: none
    rgba.copy(raw, y * (1 + width * 4) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------------ font
// 5x7 bitmap font, uppercase + digits + punctuation. "#" = ink, " " = blank.
const FONT: Record<string, string[]> = {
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
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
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
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
};

// ---------------------------------------------------------------- canvas
const W = 1024;
const H = 1024;
const rgba = Buffer.alloc(W * H * 4);

type RGB = [number, number, number];
const PAPER: RGB = [247, 243, 232];
const INK: RGB = [26, 26, 26];
const NAVY: RGB = [20, 33, 61];
const RED: RGB = [185, 28, 28];
const GOLD: RGB = [201, 162, 39];
const WHITE: RGB = [253, 251, 245];
const GREY: RGB = [90, 90, 90];
const LIGHT_LINE: RGB = [200, 192, 172];

function setPixel(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  rgba[i] = c[0];
  rgba[i + 1] = c[1];
  rgba[i + 2] = c[2];
  rgba[i + 3] = 255;
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) setPixel(xx, yy, c);
}

function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let dy = -r; dy <= r; dy++) {
    const dx = Math.floor(Math.sqrt(r * r - dy * dy));
    for (let xx = cx - dx; xx <= cx + dx; xx++) setPixel(xx, cy + dy, c);
  }
}

function circleOutline(cx: number, cy: number, r: number, c: RGB, t: number): void {
  for (let a = 0; a < 360; a += 1) {
    const rad = (a * Math.PI) / 180;
    for (let k = 0; k < t; k++) {
      setPixel(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
    }
  }
}

function drawLine(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0;
  let y = y0;
  for (;;) {
    setPixel(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
}

function drawThickLine(x0: number, y0: number, x1: number, y1: number, c: RGB, t: number): void {
  for (let o = 0; o < t; o++) drawLine(x0, y0 + o, x1, y1 + o, c);
}

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale;
}

function drawText(x: number, y: number, s: string, scale: number, c: RGB): void {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = FONT[ch];
    if (g) {
      for (let r = 0; r < 7; r++) {
        for (let col = 0; col < 5; col++) {
          if (g[r][col] === "1") fillRect(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}

function drawTextCentered(cx: number, y: number, s: string, scale: number, c: RGB): void {
  drawText(cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, c);
}

function wrapText(s: string, maxWidth: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const trial = line ? line + " " + w : w;
    if (textWidth(trial, scale) <= maxWidth || !line) line = trial;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawWrapped(x: number, y: number, s: string, scale: number, c: RGB, maxWidth: number): number {
  const lines = wrapText(s, maxWidth, scale);
  lines.forEach((ln, i) => drawText(x, y + i * (7 * scale + 6), ln, scale, c));
  return lines.length * (7 * scale + 6);
}

// ------------------------------------------------------------- pictograms
// Great Hall of the People, Beijing: pediment, columns, flags.
function drawGreatHall(x: number, y: number, w: number, h: number): void {
  const baseY = y + h - 18;
  fillRect(x, baseY, w, 10, NAVY);
  const colW = 16;
  const colH = h - 90;
  const gap = (w - 5 * colW) / 6;
  for (let i = 0; i < 5; i++) {
    const cx = x + gap + i * (colW + gap);
    fillRect(Math.round(cx), baseY - colH, colW, colH, NAVY);
  }
  fillRect(x + 8, baseY - colH - 16, w - 16, 14, NAVY);
  // pediment triangle
  drawLine(x + 8, baseY - colH - 16, x + Math.floor(w / 2), y + 26, NAVY);
  drawLine(x + w - 8, baseY - colH - 16, x + Math.floor(w / 2), y + 26, NAVY);
  fillRect(x + Math.floor(w / 2) - 22, y + 52, 44, 8, GOLD);
  // flags on poles flanking the hall
  drawThickLine(x + 4, y + 10, x + 4, baseY, INK, 3);
  fillRect(x + 7, y + 10, 44, 26, RED);
  fillCircle(x + 16, y + 23, 4, GOLD);
  drawThickLine(x + w - 7, y + 10, x + w - 7, baseY, INK, 3);
  fillRect(x + w - 51, y + 10, 44, 26, RED);
  fillCircle(x + w - 42, y + 23, 4, GOLD);
  // red sun
  fillCircle(x + Math.floor(w / 2), y + 8, 10, RED);
}

// Gold coin with a dollar sign (Buffett / Berkshire).
function drawCoin(cx: number, cy: number, r: number): void {
  fillCircle(cx, cy, r, GOLD);
  circleOutline(cx, cy, r, [146, 110, 16], 4);
  drawText(cx - 15, cy - 17, "$", 5, [120, 88, 10]);
}

// Seismic waves + cracked ground (earthquake panels).
function drawQuake(x: number, y: number, w: number, h: number): void {
  const midY = y + Math.floor(h / 2);
  drawThickLine(x, midY, x + w, midY, RED, 3);
  let px = x;
  let py = midY;
  for (let i = 0; i < 6; i++) {
    const nx = px + Math.floor(w / 6);
    const ny = i % 2 === 0 ? midY - 22 : midY + 22;
    drawLine(px, py, nx, ny, RED);
    px = nx;
    py = ny;
  }
  drawLine(px, py, x + w, midY, RED);
  // waves below
  for (let k = 0; k < 3; k++) {
    const wy = y + h - 14 - k * 12;
    for (let xx = x; xx < x + w; xx += 4) {
      const yy = wy + Math.round(4 * Math.sin((xx / w) * Math.PI * 2 + k));
      setPixel(xx, yy, NAVY);
      setPixel(xx, yy + 1, NAVY);
    }
  }
}

// Globe with meridian lines (UN panel).
function drawGlobe(cx: number, cy: number, r: number): void {
  circleOutline(cx, cy, r, NAVY, 4);
  drawLine(cx - r, cy, cx + r, cy, NAVY);
  drawLine(cx, cy - r, cx, cy + r, NAVY);
  for (const off of [-Math.floor(r / 2), Math.floor(r / 2)]) {
    drawLine(cx - r + 8, cy + off, cx + r - 8, cy + off, NAVY);
  }
  // meridian ellipse approximated with two arcs of points
  for (let a = 0; a < 360; a += 2) {
    const rad = (a * Math.PI) / 180;
    const ex = Math.round(cx + Math.floor(r * 0.55) * Math.cos(rad));
    const ey = Math.round(cy + r * Math.sin(rad));
    setPixel(ex, ey, NAVY);
  }
}

// Cracked building (Mexico panel).
function drawBuilding(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, NAVY);
  for (let i = 0; i < 3; i++) {
    fillRect(x + 12 + i * Math.floor((w - 24) / 3), y + 14, 14, 14, GOLD);
    fillRect(x + 12 + i * Math.floor((w - 24) / 3), y + 40, 14, 14, GOLD);
  }
  // crack zigzag down the facade
  let px = x + Math.floor(w / 2);
  let py = y;
  for (let i = 0; i < 5; i++) {
    const nx = px + (i % 2 === 0 ? 14 : -14);
    const ny = py + Math.floor(h / 5);
    drawThickLine(px, py, nx, ny, RED, 3);
    px = nx;
    py = ny;
  }
}

// ------------------------------------------------------------------ layout
function panel(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, WHITE);
  fillRect(x, y, w, 3, NAVY);
  fillRect(x, y + h - 3, w, 3, NAVY);
  fillRect(x, y, 3, h, NAVY);
  fillRect(x + w - 3, y, 3, h, NAVY);
}

function draw(): void {
  fillRect(0, 0, W, H, PAPER);

  // ---- masthead ----
  fillRect(0, 0, W, 140, NAVY);
  drawTextCentered(512, 22, "THE WORLD IN ONE DAY", 5, WHITE);
  drawTextCentered(512, 82, "THURSDAY - 3 DECEMBER 2026", 4, GOLD);
  fillRect(0, 140, W, 6, RED);

  // ---- lead story: Kim's state visit to Beijing ----
  const lx = 24;
  const ly = 158;
  const lw = 976;
  const lh = 294;
  panel(lx, ly, lw, lh);
  drawGreatHall(lx + 22, ly + 34, 300, 226);
  drawText(lx + 352, ly + 20, "BEIJING - DIPLOMACY", 2, RED);
  drawWrapped(lx + 352, ly + 48, "KIM MAKES FIRST STATE VISIT TO CHINA IN 44 YEARS", 4, INK, lw - 352 - 24);
  drawWrapped(
    lx + 352,
    ly + 48 + 3 * (7 * 4 + 6) + 10,
    "XI AND KIM PLEDGE DEEPER TIES AS THE FIRST STATE VISIT BY A NORTH KOREAN LEADER IN 44 YEARS CONTINUES.",
    3,
    GREY,
    lw - 352 - 24,
  );

  // ---- row 2 ----
  const r2y = 464;
  const r2h = 256;
  const pw = 476;

  // Buffett
  panel(24, r2y, pw, r2h);
  drawText(44, r2y + 16, "OBITUARY - OMAHA", 2, RED);
  drawCoin(24 + pw - 62, r2y + 52, 34);
  drawWrapped(44, r2y + 44, "BUFFETT DIES AT 96", 4, INK, pw - 130);
  drawWrapped(
    44,
    r2y + 44 + 2 * (7 * 4 + 6) + 8,
    "ORACLE OF OMAHA BUILT BERKSHIRE HATHAWAY INTO A $1.2 TRILLION EMPIRE.",
    3,
    GREY,
    pw - 40,
  );

  // Alaska quake
  panel(524, r2y, pw, r2h);
  drawText(544, r2y + 16, "NATURAL DISASTER - ALASKA", 2, RED);
  drawQuake(524 + pw - 150, r2y + 22, 130, 62);
  const alaskaHeadH = drawWrapped(544, r2y + 44, "M7.5 QUAKE OFF ALASKA", 4, INK, pw - 180);
  drawWrapped(
    544,
    r2y + 44 + alaskaHeadH + 8,
    "TSUNAMI WARNING AFTER ALEUTIAN ISLANDS TREMOR.",
    3,
    GREY,
    pw - 40,
  );

  // ---- row 3 ----
  const r3y = 732;
  const r3h = 216;

  // UN / Lebanon
  panel(24, r3y, pw, r3h);
  drawText(44, r3y + 14, "UNITED NATIONS - LEBANON", 2, RED);
  drawGlobe(24 + pw - 56, r3y + 48, 32);
  drawWrapped(44, r3y + 40, "UN: ISRAEL MAY HAVE COMMITTED WAR CRIMES IN LEBANON", 3, INK, pw - 120);
  drawWrapped(
    44,
    r3y + 40 + 3 * (7 * 3 + 6) + 8,
    "UN INQUIRY FINDS REASONABLE GROUNDS, REPORTED 3 DECEMBER.",
    2,
    GREY,
    pw - 40,
  );

  // Mexico quake
  panel(524, r3y, pw, r3h);
  drawText(544, r3y + 14, "NATURAL DISASTER - MEXICO", 2, RED);
  drawBuilding(524 + pw - 96, r3y + 20, 76, 62);
  drawWrapped(544, r3y + 40, "M6.8 SHAKES SOUTHERN MEXICO", 3, INK, pw - 120);
  drawWrapped(544, r3y + 40 + 2 * (7 * 3 + 6) + 8, "TREMOR FELT IN MEXICO CITY.", 3, GREY, pw - 40);

  // ---- bottom ticker ----
  fillRect(0, 960, W, 64, NAVY);
  drawText(
    24,
    970,
    "ALSO: TWO MSF STAFF KILLED IN GAZA STRIKE - 50 MIGRANTS DIE OFF MAURITANIA",
    2,
    WHITE,
  );
  drawText(24, 994, "MICHAEL CAINE DIES AT 93 - ESTONIA CLOSES BORDER WITH RUSSIA", 2, GOLD);
}

// -------------------------------------------------------------------- main
function main(): void {
  draw();
  const png = encodePNG(W, H, rgba);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(`${outDir}/entry.png`, png);
}

main();
