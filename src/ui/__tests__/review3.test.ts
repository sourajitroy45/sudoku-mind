import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { skyCountLine } from '../copy';

const read = (rel: string) => new TextDecoder().decode(readFileSync(fileURLToPath(new URL(rel, import.meta.url))));
const board = read('../board.css'), screens = read('../screens.css');
// 0.3's sky text-shadow and SVG star-colour tests were retired in 0.3.1 with the old sky (StarLayers draws on canvas; text sits on glass).


// The 0.3 selected-cell wash test was superseded by 'selected cell keeps digits and mistakes readable' in theme.test.ts (Violet Tide).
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
