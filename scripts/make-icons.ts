/**
 * Writes the app icons as PNGs using only node:zlib (no image library).
 * A 16×16 pixel-art "9" in a box, glow green on the app background, scaled nearest-neighbour.
 * Run: npm run icons
 */
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const FG = [0x39, 0xff, 0x88], BG = [0x0b, 0x0b, 0x14];
const ART = [
  '................',
  '.##############.',
  '.#............#.',
  '.#....####....#.',
  '.#...##..##...#.',
  '.#...##..##...#.',
  '.#...##..##...#.',
  '.#....#####...#.',
  '.#.......##...#.',
  '.#.......##...#.',
  '.#...##..##...#.',
  '.#....####....#.',
  '.#............#.',
  '.#............#.',
  '.##############.',
  '................',
];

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
  const scale = size / 16;
  const raw = new Uint8Array(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    const row = y * (size * 3 + 1); // first byte: filter type 0
    for (let x = 0; x < size; x++) {
      const on = ART[Math.floor(y / scale)][Math.floor(x / scale)] === '#';
      raw.set(on ? FG : BG, row + 1 + x * 3);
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
