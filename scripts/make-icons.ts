/**
 * Writes the app icons as PNGs using only node:zlib (no image library).
 * The Violet Tide icon: a four-point star filled with a violet-to-teal gradient, with a soft violet
 * glow over a faint 3×3 grid on near-black, drawn at full resolution with 4×4 supersampling per pixel for smooth edges.
 * Run: npm run icons
 */
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

type RGB = [number, number, number];
const BG: RGB = [0x05, 0x06, 0x0f], GRID: RGB = [0x24, 0x22, 0x4a], VIOLET: RGB = [0x7b, 0x5c, 0xff], TEAL: RGB = [0x18, 0xd4, 0xc1];

// Four-point star: outer points up/right/down/left, inner radius ≈ 0.38 of the outer.
const OUTER = 0.3, INNER = OUTER * 0.38;
const STAR_POLY: [number, number][] = Array.from({ length: 8 }, (_, i) => {
  const r = i % 2 === 0 ? OUTER : INNER, a = -Math.PI / 2 + (i * Math.PI) / 4;
  return [0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)];
});

function inPolygon(x: number, y: number, poly: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const mixRGB = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t) as RGB;

/** Colour of one sample point in unit coordinates. */
function sample(u: number, v: number): RGB {
  let c = BG;
  const nearLine = (t: number) => [1 / 3, 2 / 3].some(g => Math.abs(t - g) < 0.01);
  if ((nearLine(u) && v > 0.12 && v < 0.88) || (nearLine(v) && u > 0.12 && u < 0.88)) c = GRID;
  const d = Math.hypot(u - 0.5, v - 0.5);
  const glow = 0.45 * Math.max(0, 1 - d / 0.45) ** 2;
  c = mixRGB(c, VIOLET, glow);
  // Diagonal gradient across the star: violet at top-left to teal at bottom-right.
  const t = Math.min(1, Math.max(0, (u + v - 0.4) / 1.2));
  return inPolygon(u, v, STAR_POLY) ? mixRGB(VIOLET, TEAL, t) : c;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];

function chunk(type: string, data: Uint8Array): number[] {
  const typed = new Uint8Array([...type].map(c => c.charCodeAt(0)).concat([...data]));
  return [...u32(data.length), ...typed, ...u32(crc32(typed))];
}

function png(size: number): Uint8Array {
  const SS = 4;
  const raw = new Uint8Array(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    const row = y * (size * 3 + 1); // first byte: filter type 0
    for (let x = 0; x < size; x++) {
      const acc = [0, 0, 0];
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        const c = sample((x + (sx + 0.5) / SS) / size, (y + (sy + 0.5) / SS) / size);
        acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2];
      }
      raw.set(acc.map(v => Math.round(v / (SS * SS))), row + 1 + x * 3);
    }
  }
  const ihdr = new Uint8Array([...u32(size), ...u32(size), 8, 2, 0, 0, 0]); // 8-bit RGB
  return new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ...chunk('IHDR', ihdr), ...chunk('IDAT', deflateSync(raw)), ...chunk('IEND', new Uint8Array()),
  ]);
}

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');
mkdirSync(OUT, { recursive: true });
for (const size of [180, 192, 512]) {
  writeFileSync(join(OUT, `icon-${size}.png`), png(size));
  console.log(`wrote public/icons/icon-${size}.png`);
}
