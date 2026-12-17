import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
// Vitest blanks CSS imports (even ?raw), so read the stylesheet from disk.
const css = new TextDecoder().decode(readFileSync(fileURLToPath(new URL('../theme.css', import.meta.url))));
const token = (name: string) => new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(css)?.[1];
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('tokens match the spec', () => {
  expect(['bg', 'panel', 'panel-2', 'star', 'moon', 'text', 'dim', 'danger', 'ok'].map(token))
    .toEqual(['#0B1026', '#141B3A', '#1C2550', '#F5C76B', '#8FB8FF', '#EAE6F7', '#8A90B8', '#FF6B6B', '#7FE0B0']);
});
test('palette meets WCAG AA', () => {
  const [bg, panel, panel2] = [token('bg')!, token('panel')!, token('panel-2')!];
  for (const fg of ['text', 'dim', 'star', 'moon', 'danger', 'ok']) {
    for (const back of [bg, panel, panel2]) expect(ratio(token(fg)!, back)).toBeGreaterThanOrEqual(4.5);
  }
  expect(ratio(bg, token('star')!)).toBeGreaterThanOrEqual(4.5);   // indigo label on a gold button
});
test('reduced motion disables all animation', () => {
  expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\*,\s*\*::before,\s*\*::after\s*\{[^}]*animation:\s*none !important/);
});
test('fonts are system stacks', () => {
  expect(css).toContain("--font-title: ui-serif, 'New York', Georgia, serif");
  expect(css).not.toMatch(/Press Start|IBM Plex/);
});
