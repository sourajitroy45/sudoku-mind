import { hex, over, ratio, read } from './contrast';

const css = read('../theme.css');
const token = (name: string) => new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(css)?.[1];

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
