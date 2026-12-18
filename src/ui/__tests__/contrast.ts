import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Vitest blanks CSS imports (even ?raw), so read stylesheets from disk.
export const read = (rel: string) => new TextDecoder().decode(readFileSync(fileURLToPath(new URL(rel, import.meta.url))));
export const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** `fg` at `alpha` composited over `bg` (RGB 0–255). */
export const over = (fg: number[], alpha: number, bg: number[]) => fg.map((c, i) => c * alpha + bg[i] * (1 - alpha));
const lum = (rgb: number[]) => {
  const [r, g, b] = rgb.map(v => v / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const ratio = (a: number[], b: number[]) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
