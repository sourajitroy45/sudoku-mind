import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { skyCountLine } from '../copy';

const read = (rel: string) => new TextDecoder().decode(readFileSync(fileURLToPath(new URL(rel, import.meta.url))));
const theme = read('../theme.css'), board = read('../board.css'), screens = read('../screens.css'), sky = read('../sky.css');
const skyCanvas = read('../SkyCanvas.tsx');

const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const token = (name: string) => hex(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(theme)![1]);
const over = (fg: number[], alpha: number, bg: number[]) => fg.map((c, i) => c * alpha + bg[i] * (1 - alpha));
const lum = (rgb: number[]) => {
  const [r, g, b] = rgb.map(v => v / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: number[], b: number[]) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('selected cell keeps wrong digits and notes readable (composite over the board panel)', () => {
  const sel = /\.cell\.sel \{ background: rgba\(143, 184, 255, ([0-9.]+)\)/.exec(board)!;
  const boardBg = over(token('panel'), 0.92, token('bg'));
  const selected = over(hex('#8FB8FF'), Number(sel[1]), boardBg);
  expect(ratio(token('danger'), selected)).toBeGreaterThanOrEqual(4.5);
  expect(ratio(token('dim'), selected)).toBeGreaterThanOrEqual(4.5);
});
test('reduced motion still marks conflicting cells', () => {
  expect(board).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.cell\.flash\s*\{[^}]*background:/);
});
test('The Sky shows no star count until history has loaded', () => {
  expect(skyCountLine(null)).toBe('');
  expect(skyCountLine(0)).toBe('Your first star is waiting');
  expect(skyCountLine(1)).toBe('1 star relit');
  expect(skyCountLine(42)).toBe('42 stars relit');
});
test('the HUD title truncates instead of overlapping hearts or the save warning', () => {
  expect(screens).toMatch(/\.hud-title \{[^}]*min-width: 0[^}]*white-space: nowrap[^}]*text-overflow: ellipsis/);
});
test('text on The Sky stays readable over stars', () => {
  expect(sky).toMatch(/\.sky-head, \.sky-menu \{[^}]*text-shadow:/);
});
test('star colours come from CSS, not var() in SVG attributes', () => {
  expect(skyCanvas).not.toMatch(/="var\(/);
  expect(sky).toMatch(/\.sky-star-core \{[^}]*fill: var\(--star\)/);
});
