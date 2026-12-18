import { hex, over, ratio, read } from './contrast';

const theme = read('../theme.css'), aurora = read('../aurora.css'), board = read('../board.css'), home = read('../home.css'), stars = read('../stars.css');
const num = (re: RegExp, src: string) => Number(re.exec(src)?.[1] ?? NaN);   // NaN makes the assertion fail, not the file
const screen = (a: number[], b: number[]) => a.map((v, i) => 255 - ((255 - v) * (255 - b[i])) / 255);

/** The brightest background that actually renders: violet and teal blobs screen-blended, at the aurora's opacity. */
const auroraOpacity = num(/\.aurora \{[^}]*opacity: ([0-9.]+)/, aurora);
const sky = over(screen(hex('#7B5CFF'), hex('#18D4C1')), auroraOpacity, hex('#05060F'));
const strongAlpha = num(/--glass-strong: rgba\(8,10,24,([0-9.]+)\)/, theme);
const strong = over([8, 10, 24], strongAlpha, sky);
const text2Alpha = num(/--text-2: rgba\(255,255,255,([0-9.]+)\)/, theme);
const tint = (sel: string) => num(new RegExp(`\\.cell${sel} \\{[^}]*background: rgba\\(255, 255, 255, ([0-9.]+)\\)`), board);

test('secondary text stays readable directly over the brightest aurora', () => {
  expect(ratio(over([255, 255, 255], text2Alpha, sky), sky)).toBeGreaterThanOrEqual(4.5);
});
test('mistakes, hearts and the message chip stay readable over the brightest aurora', () => {
  expect(board).toMatch(/\.msg\.has-text \{[^}]*background: var\(--glass-strong\)/);
  expect(ratio(hex('#FF6B8B'), strong)).toBeGreaterThanOrEqual(4.5);
  expect(ratio(hex('#B9A8FF'), strong)).toBeGreaterThanOrEqual(4.5);
});
test('wrong digits stay readable in every board cell state', () => {
  expect(board).toMatch(/\.board \{[^}]*background: var\(--glass-strong\)/);
  const selAlpha = num(/\.cell\.sel \{[^}]*background: rgba\(123, 92, 255, ([0-9.]+)\)/, board);
  const states = {
    tile: over([255, 255, 255], tint(''), strong),
    alt: over([255, 255, 255], tint('\\.alt'), strong),
    peer: over([255, 255, 255], tint('\\.peer'), strong),
    sel: over(hex('#7B5CFF'), selAlpha, strong),
  };
  for (const [name, bg] of Object.entries(states)) {
    expect([name, ratio(hex('#FF6B8B'), bg) >= 4.5]).toEqual([name, true]);
    expect([name, ratio(hex('#5EF2DC'), bg) >= 4.5]).toEqual([name, true]);
  }
});
test('a fresh star stays visible when animations are off', () => {
  expect(stars).toMatch(/\.star-layer\.fresh\.on \{[^}]*opacity: 1/);
});
test('taps pass through a screen transition', () => {
  expect(theme).toMatch(/::view-transition \{[^}]*pointer-events: none/);
});
test('the aurora and ring avoid per-frame blur work', () => {
  expect(aurora).not.toMatch(/filter:\s*blur/);
  expect(aurora).toMatch(/radial-gradient\(closest-side/);
  expect(home).not.toMatch(/\.ring::before \{[^}]*backdrop-filter/);
});
