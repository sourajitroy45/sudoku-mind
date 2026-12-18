import { geometry } from '../../engine/geometry';
import { currentHint } from '../../game/hints';
import { enterSymbol, selectCell } from '../../game/game';
import { clock, start } from '../../game/__tests__/helpers';
import { feedbackShown, hintHighlight, lastGain, nextTier, streakGlow } from '../hintView';
import { hex, over, ratio, read } from './contrast';

test('glimmer lights the focus region only', () => {
  const chain = currentHint(start([0, 1, 9, 10]))!;
  const h = hintHighlight(chain, 'glimmer', 9);
  expect(h.region).toEqual(geometry(9).cellsOf(chain[0].focusRegion));
  expect(h.evidence).toEqual([]);
});
test('lens also lights the evidence and the cells losing candidates', () => {
  const chain = currentHint(start([0, 1, 9, 10]))!;
  const h = hintHighlight(chain, 'lens', 9);
  for (const c of chain[0].evidenceCells) expect(h.evidence).toContain(c);
  for (const e of chain[0].eliminations) expect(h.evidence).toContain(e.cell);
  expect(new Set(h.evidence).size).toBe(h.evidence.length);
});
test('hint taps step glimmer, lens, reveal', () => {
  expect([nextTier(undefined), nextTier(null), nextTier('glimmer'), nextTier('lens')]).toEqual(['glimmer', 'glimmer', 'lens', 'reveal']);
});
test('the streak chip glows at 3, 5 and 10', () => {
  expect([2, 3, 4, 5, 9, 10, 30].map(streakGlow)).toEqual([0, 1, 1, 2, 2, 3, 3]);
});
test('a correct entry reports the Starlight it gained', () => {
  const g = enterSymbol(selectCell(start([0, 1]), 0, clock()), 1, clock()).game;
  expect(lastGain(g)).toBe(15);
  expect(lastGain(start([0]))).toBe(0);
});
test('right/wrong feedback is held back when mistakes are hidden', () => {
  const g = start([0]);
  expect(feedbackShown(g)).toBe(true);
  expect(feedbackShown({ ...g, settings: { ...g.settings, mistakeFeedback: 'none' } })).toBe(false);
  expect(feedbackShown({ ...g, settings: { ...g.settings, mistakeFeedback: 'rules' } })).toBe(false);
  expect(feedbackShown({ ...g, livesOn: true, settings: { ...g.settings, mistakeFeedback: 'none' } })).toBe(true);
});

const theme = read('../theme.css'), aurora = read('../aurora.css'), board = read('../board.css');
const num = (re: RegExp, src: string) => Number(re.exec(src)?.[1] ?? NaN);
const screen = (a: number[], b: number[]) => a.map((v, i) => 255 - ((255 - v) * (255 - b[i])) / 255);
test('digits stay readable on hint-lit cells', () => {
  const sky = over(screen(hex('#7B5CFF'), hex('#18D4C1')), num(/\.aurora \{[^}]*opacity: ([0-9.]+)/, aurora), hex('#05060F'));
  const strong = over([8, 10, 24], num(/--glass-strong: rgba\(8,10,24,([0-9.]+)\)/, theme), sky);
  for (const cls of ['hint-region', 'hint-evidence']) {
    const a = num(new RegExp(`\\.cell\\.${cls} \\{[^}]*background: rgba\\(24, 212, 193, ([0-9.]+)\\)`), board);
    const bg = over(hex('#18D4C1'), a, strong);
    for (const fg of ['#FFFFFF', '#5EF2DC', '#FF6B8B', '#B9A8FF']) expect([cls, fg, ratio(hex(fg), bg) >= 4.5]).toEqual([cls, fg, true]);
  }
});
