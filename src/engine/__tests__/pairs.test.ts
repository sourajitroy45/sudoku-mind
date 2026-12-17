import { geometry } from '../geometry';
import { findNakedPair, findPointingPair } from '../techniques/pairs';
const blank = () => ({ geo: geometry(9), grid: Array(81).fill(0), cands: Array(81).fill(geometry(9).all) });
const bits = (...d: number[]) => d.reduce((m, x) => m | (1 << x), 0);

test('naked pair in row 0', () => {
  const s = blank(); s.cands[0] = bits(1, 2); s.cands[1] = bits(1, 2);
  const row = findNakedPair(s).find(st => st.focusRegion.kind === 'row' && st.focusRegion.index === 0)!;
  expect(row.eliminations).toHaveLength(14);
  expect(row.eliminations).toContainEqual({ cell: 2, digit: 1 });
  expect(row.eliminations).toContainEqual({ cell: 8, digit: 2 });
  expect([...row.evidenceCells].sort((a, b) => a - b)).toEqual([0, 1]);
});
test('pointing pair: 5 confined to row 0 of box 0', () => {
  const s = blank(); [9, 10, 11, 18, 19, 20].forEach(c => (s.cands[c] &= ~(1 << 5)));
  const step = findPointingPair(s).find(st => st.focusRegion.index === 0)!;
  expect(step.eliminations).toEqual([3, 4, 5, 6, 7, 8].map(cell => ({ cell, digit: 5 })));
});
test('no step once eliminations already applied', () => {
  const s = blank(); s.cands[0] = bits(1, 2); s.cands[1] = bits(1, 2);
  for (let c = 2; c < 9; c++) s.cands[c] &= ~bits(1, 2);
  [9, 10, 11, 18, 19, 20].forEach(c => (s.cands[c] &= ~bits(1, 2)));
  expect(findNakedPair(s)).toEqual([]);
});
