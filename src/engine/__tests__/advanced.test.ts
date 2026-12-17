import { geometry } from '../geometry';
import { findBoxLineReduction } from '../techniques/lines';
import { findHiddenPair } from '../techniques/hidden';
import type { SolverState } from '../types';

export const blank = (size: 6 | 9 | 12 = 9): SolverState => {
  const geo = geometry(size); return { geo, grid: Array(geo.cells).fill(0), cands: Array(geo.cells).fill(geo.all) };
};
export const bits = (...d: number[]) => d.reduce((m, x) => m | (1 << x), 0);

test('box/line: 7 confined to box 0 within row 0', () => {
  const s = blank(); for (let c = 2; c < 9; c++) s.cands[c] &= ~bits(7);
  const steps = findBoxLineReduction(s);
  expect(steps).toHaveLength(1);
  expect(steps[0].focusRegion).toEqual({ kind: 'row', index: 0 });
  expect(steps[0].eliminations).toEqual([9, 10, 11, 18, 19, 20].map(cell => ({ cell, digit: 7 })));
});
test('hidden pair: 3 and 8 only in cells 0 and 1 of row 0', () => {
  const s = blank(); for (let c = 2; c < 9; c++) s.cands[c] &= ~bits(3, 8);
  const steps = findHiddenPair(s);
  expect(steps).toHaveLength(1);
  expect(steps[0].evidenceCells).toEqual([0, 1]);
  expect(steps[0].eliminations).toHaveLength(14);
  expect(steps[0].eliminations).not.toContainEqual({ cell: 0, digit: 3 });
});
test('no steps once applied, on 6×6 too', () => {
  const s = blank(6); for (let c = 2; c < 6; c++) s.cands[c] &= ~bits(3, 5);
  s.cands[0] = bits(3, 5); s.cands[1] = bits(3, 5);
  expect(findHiddenPair(s)).toEqual([]);
});
