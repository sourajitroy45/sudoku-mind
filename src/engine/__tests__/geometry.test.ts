import { geometry, geometryOf, symbolOf, digitOf } from '../geometry';
import { parseGrid, gridToString, computeCandidates, digitsOf, hasConflict } from '../grid';
import { solvedGrid } from './fixtures';

test('6×6 has 2×3 boxes', () => {
  const g = geometry(6);
  expect([g.cells, g.all, g.regions.length]).toEqual([36, 126, 18]);
  expect(g.cellsOf({ kind: 'box', index: 1 })).toEqual([3, 4, 5, 9, 10, 11]);
  expect(g.boxOf(35)).toBe(5);
  expect(g.peers[0]).toHaveLength(12);
});
test('9×9 unchanged', () => {
  const g = geometry(9);
  expect(g.peers[0]).toHaveLength(20);
  expect(g.cellsOf({ kind: 'box', index: 8 })).toEqual([60, 61, 62, 69, 70, 71, 78, 79, 80]);
});
test('12×12 has 3×4 boxes', () => {
  const g = geometry(12);
  expect([g.cells, g.all]).toEqual([144, 8190]);
  expect(g.boxOf(4 * 12 + 5)).toBe(4);
  expect(g.cellsOf({ kind: 'box', index: 4 })[0]).toBe(40);
  expect(g.peers[0]).toHaveLength(28);
});
test('memoized and inferred', () => {
  expect(geometry(9)).toBe(geometry(9));
  expect(geometryOf(Array(36).fill(0)).size).toBe(6);
  expect(() => geometryOf(Array(80).fill(0))).toThrow('Invalid grid');
});
test('symbols', () => {
  expect([symbolOf(0), symbolOf(9), symbolOf(10), symbolOf(12)]).toEqual(['.', '9', 'A', 'C']);
  expect([digitOf('.'), digitOf('B')]).toEqual([0, 11]);
});
test.each([6, 9, 12] as const)('solved %i×%i grid round-trips and is valid', size => {
  const s = solvedGrid(size);
  expect(parseGrid(gridToString(s))).toEqual(s);
  expect(hasConflict(s)).toBe(false);
});
test('parseGrid rejects symbols beyond the size and bad lengths', () => {
  expect(() => parseGrid('7' + '.'.repeat(35))).toThrow('Invalid grid');
  expect(() => parseGrid('D' + '.'.repeat(143))).toThrow('Invalid grid');
  expect(() => parseGrid('.'.repeat(80))).toThrow('Invalid grid');
  expect(parseGrid('C' + '.'.repeat(143))[0]).toBe(12);
});
test('candidates on 12×12 include A–C', () => {
  const g = solvedGrid(12); g[0] = 0;
  expect(digitsOf(computeCandidates(g)[0])).toEqual([1]);
  expect(digitsOf(computeCandidates(Array(144).fill(0))[0])).toHaveLength(12);
});
