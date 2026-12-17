import { parseGrid, gridToString, PEERS, regionCells, ALL_REGIONS, computeCandidates, digitsOf, boxOf } from '../grid';
import { SOLVED, withHoles } from './fixtures';

test('parse/serialise round-trip', () => {
  expect(parseGrid(gridToString(SOLVED))).toEqual(SOLVED);
  expect(parseGrid('.'.repeat(81))).toEqual(Array(81).fill(0));
});
test('parseGrid rejects bad input', () => {
  expect(() => parseGrid('123')).toThrow('Invalid grid');
  expect(() => parseGrid('x'.repeat(81))).toThrow('Invalid grid');
});
test('geometry', () => {
  expect(PEERS[0]).toHaveLength(20); expect(PEERS[0]).not.toContain(0);
  expect(boxOf(40)).toBe(4);
  expect(regionCells({ kind: 'box', index: 8 })).toEqual([60, 61, 62, 69, 70, 71, 78, 79, 80]);
  expect(ALL_REGIONS).toHaveLength(27);
});
test('candidates', () => {
  const c = computeCandidates(withHoles([0]));
  expect(digitsOf(c[0])).toEqual([1]); expect(c[1]).toBe(0);
});
