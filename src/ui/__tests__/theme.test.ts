import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Vitest blanks CSS imports (even ?raw), so read stylesheets from disk.
export const read = (rel: string) => new TextDecoder().decode(readFileSync(fileURLToPath(new URL(rel, import.meta.url))));
const css = read('../theme.css');
const token = (name: string) => new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(css)?.[1];
export const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** `fg` at `alpha` composited over `bg` (RGB 0–255). */
export const over = (fg: number[], alpha: number, bg: number[]) => fg.map((c, i) => c * alpha + bg[i] * (1 - alpha));
const lum = (rgb: number[]) => {
  const [r, g, b] = rgb.map(v => v / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const ratio = (a: number[], b: number[]) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('Violet Tide tokens', () => {
  expect(['bg', 'aurora-1', 'aurora-2', 'aurora-3', 'entry', 'danger', 'text'].map(token))
    .toEqual(['#05060F', '#7B5CFF', '#18D4C1', '#2F6BFF', '#5EF2DC', '#FF6B8B', '#FFFFFF']);
  expect(css).toContain('--accent: linear-gradient(90deg, #7B5CFF, #18D4C1)');
  expect(css).toContain('--glass-fill: rgba(12,14,34,0.45)');
});
test('text on glass stays readable over the brightest aurora', () => {
  const worstSky = over(hex('#18D4C1'), 0.55, hex('#05060F'));
  const glass = over([12, 14, 34], 0.45, worstSky);
  expect(ratio([255, 255, 255], glass)).toBeGreaterThanOrEqual(4.5);
  expect(ratio(over([255, 255, 255], 0.68, glass), glass)).toBeGreaterThanOrEqual(4.5);
  expect(ratio(hex('#FF6B8B'), over([12, 14, 34], 0.45, hex('#05060F')))).toBeGreaterThanOrEqual(4.5);
});
test('reduced motion disables all animation and transitions', () => {
  expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\*,\s*\*::before,\s*\*::after\s*\{[^}]*animation:\s*none !important/);
  expect(css).toMatch(/::view-transition-group\(\*\)[^}]*animation:\s*none/);
});
test('spring easing is a linear() curve', () => expect(css).toMatch(/--spring:\s*linear\(/));
test('fonts are system stacks', () => {
  expect(css).toContain("--font-display: -apple-system, 'SF Pro Display', system-ui, sans-serif");
  expect(css).toContain('--font-digits: ui-rounded, -apple-system, system-ui, sans-serif');
});

test('selected cell keeps digits and mistakes readable', () => {
  const board = read('../board.css');
  const sel = /\.cell\.sel \{[^}]*background: rgba\(123, 92, 255, ([0-9.]+)\)/.exec(board)!;
  const tile = over([12, 14, 34], 0.45, hex('#05060F'));
  const selected = over(hex('#7B5CFF'), Number(sel[1]), tile);
  expect(ratio([255, 255, 255], selected)).toBeGreaterThanOrEqual(4.5);
  expect(ratio(hex('#5EF2DC'), selected)).toBeGreaterThanOrEqual(4.5);
  expect(ratio(hex('#FF6B8B'), selected)).toBeGreaterThanOrEqual(4.5);
});
