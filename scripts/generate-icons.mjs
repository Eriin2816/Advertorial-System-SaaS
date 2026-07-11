// AdvertsAI placeholder icon generator — zero dependencies (pure Node).
// Renders the temporary geometric "A" wordmark onto the brand deep-blue tile
// and encodes PNGs (and favicon.ico) by hand. Replace the generated files in
// public/icons/ with final brand assets when available (see REBRAND_ADVERTSAI.md).
//
// Usage: node scripts/generate-icons.mjs
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";

/* ── Brand tokens (from src/app/globals.css) ─────────────────────────── */
const BLUE = [0x16, 0x26, 0x4d]; // --primary
const BLUE_HI = [0x1d, 0x31, 0x63]; // --primary-hover (subtle top-glow)
const CYAN = [0x22, 0xd3, 0xee]; // cyan-400 — crossbar accent (reads at 16px)
const WHITE = [0xff, 0xff, 0xff];

/* ── Geometry helpers ────────────────────────────────────────────────── */
function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

/**
 * Renders one icon into an RGBA buffer.
 * u,v are unit coordinates (0..1) across the full canvas.
 * glyphScale shrinks the "A" toward the center (maskable safe zone).
 * cornerRadius 0 = full-bleed square (maskable / apple).
 */
function render(size, { cornerRadius, glyphScale }) {
  const buf = Buffer.alloc(size * size * 4);
  const SS = 3; // 3x3 supersampling for clean edges
  const r = cornerRadius * size;

  // Glyph in unit space, centered, scaled.
  const g = (t) => 0.5 + (t - 0.5) * glyphScale;
  const apex = [g(0.5), g(0.2)];
  const legL = [g(0.265), g(0.8)];
  const legR = [g(0.735), g(0.8)];
  const strokeW = 0.095 * glyphScale;
  const barY1 = g(0.585);
  const barY2 = g(0.665);
  // Crossbar spans between the legs at bar height (slightly inset).
  const barT = (barY1 + barY2) / 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  const tAt = (barT - apex[1]) / (legL[1] - apex[1]);
  const barX1 = lerp(apex[0], legL[0], tAt) - strokeW * 0.2;
  const barX2 = lerp(apex[0], legR[0], tAt) + strokeW * 0.2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let bg = 0;
      let stroke = 0;
      let bar = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const px = x + (sx + 0.5) / SS;
          const py = y + (sy + 0.5) / SS;

          // Rounded-rect coverage
          let inside = true;
          if (r > 0) {
            const qx = Math.max(Math.abs(px - size / 2) - (size / 2 - r), 0);
            const qy = Math.max(Math.abs(py - size / 2) - (size / 2 - r), 0);
            inside = Math.hypot(qx, qy) <= r;
          }
          if (!inside) continue;
          bg++;

          const u = px / size;
          const v = py / size;
          const w = strokeW / 2;
          // Crossbar (cyan) wins over strokes where they overlap.
          if (u >= barX1 && u <= barX2 && v >= barY1 && v <= barY2) {
            bar++;
          } else if (
            distToSegment(u, v, apex[0], apex[1], legL[0], legL[1]) <= w ||
            distToSegment(u, v, apex[0], apex[1], legR[0], legR[1]) <= w
          ) {
            stroke++;
          }
        }
      }
      const total = SS * SS;
      const aCov = bg / total;
      if (aCov === 0) continue;

      // Vertical glow: blend BLUE_HI at top into BLUE at bottom.
      const glow = Math.max(0, 0.5 - y / size) * 0.9;
      let cr = BLUE[0] + (BLUE_HI[0] - BLUE[0]) * glow;
      let cg = BLUE[1] + (BLUE_HI[1] - BLUE[1]) * glow;
      let cb = BLUE[2] + (BLUE_HI[2] - BLUE[2]) * glow;

      const sCov = stroke / total;
      const bCov = bar / total;
      cr = cr * (1 - sCov - bCov) + WHITE[0] * sCov + CYAN[0] * bCov;
      cg = cg * (1 - sCov - bCov) + WHITE[1] * sCov + CYAN[1] * bCov;
      cb = cb * (1 - sCov - bCov) + WHITE[2] * sCov + CYAN[2] * bCov;

      const i = (y * size + x) * 4;
      buf[i] = Math.round(cr);
      buf[i + 1] = Math.round(cg);
      buf[i + 2] = Math.round(cb);
      buf[i + 3] = Math.round(aCov * 255);
    }
  }
  return buf;
}

/* ── PNG encoding (pure Node) ────────────────────────────────────────── */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePng(rgba, size) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  // Scanlines with filter byte 0
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/* ── ICO encoding (BMP DIB entries — max compatibility) ──────────────── */
function icoEntryFromRgba(rgba, size) {
  // BITMAPINFOHEADER (40) + BGRA bottom-up + AND mask
  const header = Buffer.alloc(40);
  header.writeUInt32LE(40, 0);
  header.writeInt32LE(size, 4);
  header.writeInt32LE(size * 2, 8); // height doubled (XOR+AND)
  header.writeUInt16LE(1, 12);
  header.writeUInt16LE(32, 14);
  const pixels = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const src = ((size - 1 - y) * size + x) * 4; // bottom-up
      const dst = (y * size + x) * 4;
      pixels[dst] = rgba[src + 2]; // B
      pixels[dst + 1] = rgba[src + 1]; // G
      pixels[dst + 2] = rgba[src]; // R
      pixels[dst + 3] = rgba[src + 3]; // A
    }
  }
  const maskRow = Math.ceil(size / 32) * 4;
  const mask = Buffer.alloc(maskRow * size); // all 0 = fully visible (alpha rules)
  return Buffer.concat([header, pixels, mask]);
}
function encodeIco(entries /* [{size, rgba}] */) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(entries.length, 4);
  const dirs = [];
  const bodies = [];
  let offset = 6 + entries.length * 16;
  for (const { size, rgba } of entries) {
    const body = icoEntryFromRgba(rgba, size);
    const dir = Buffer.alloc(16);
    dir[0] = size === 256 ? 0 : size;
    dir[1] = size === 256 ? 0 : size;
    dir.writeUInt16LE(1, 4);
    dir.writeUInt16LE(32, 6);
    dir.writeUInt32LE(body.length, 8);
    dir.writeUInt32LE(offset, 12);
    offset += body.length;
    dirs.push(dir);
    bodies.push(body);
  }
  return Buffer.concat([header, ...dirs, ...bodies]);
}

/* ── Generate ────────────────────────────────────────────────────────── */
const outDir = path.resolve(process.cwd(), "public/icons");
mkdirSync(outDir, { recursive: true });

const standard = { cornerRadius: 0.22, glyphScale: 1 };
// Maskable: full-bleed background, glyph inside the ~80% safe zone.
const maskable = { cornerRadius: 0, glyphScale: 0.72 };
// Apple touch: full-bleed (iOS applies its own mask), regular glyph.
const apple = { cornerRadius: 0, glyphScale: 0.9 };

const files = [
  ["icon-192.png", 192, standard],
  ["icon-512.png", 512, standard],
  ["icon-maskable-192.png", 192, maskable],
  ["icon-maskable-512.png", 512, maskable],
  ["apple-touch-icon.png", 180, apple],
];
for (const [name, size, opts] of files) {
  writeFileSync(path.join(outDir, name), encodePng(render(size, opts), size));
  console.log(`✓ public/icons/${name}`);
}

const ico = encodeIco([
  { size: 16, rgba: render(16, { cornerRadius: 0.19, glyphScale: 1.08 }) },
  { size: 32, rgba: render(32, standard) },
  { size: 48, rgba: render(48, standard) },
]);
writeFileSync(path.resolve(process.cwd(), "src/app/favicon.ico"), ico);
console.log("✓ src/app/favicon.ico");
