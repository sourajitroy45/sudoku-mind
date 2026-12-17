import { humanSolve, gradePuzzle, levelOf, applyStep } from '../solver';
import { ALL_TECHNIQUES } from '../techniques';
import { initState } from '../grid';
import { SOLVED, withHoles } from './fixtures';

test('solves a full-house puzzle', () => {
  const r = humanSolve(withHoles([0, 40, 80]), ['fullHouse']);
  expect(r).toMatchObject({ solved: true, hardest: 'fullHouse' }); expect(r.final).toEqual(SOLVED);
});
test('stuck when technique not allowed', () => expect(humanSolve(withHoles([0, 1, 9, 10]), ['fullHouse']).solved).toBe(false));
test('contradictory grid terminates unsolved', () => {
  const g = Array(81).fill(0); g[0] = 1; g[1] = 1;
  expect(humanSolve(g, ALL_TECHNIQUES).solved).toBe(false);
});
test('empty grid terminates unsolved', () => expect(gradePuzzle(Array(81).fill(0))).toEqual({ solved: false, hardest: null, level: null }));
test('bands', () => {
  expect(levelOf('hiddenSingleLine')).toBe('EASY'); expect(levelOf('nakedSingle')).toBe('MEDIUM'); expect(levelOf('pointingPair')).toBe('HARD');
});
test('applyStep immutable, updates peers', () => {
  const s = initState(withHoles([0, 1, 73])); // 73 holds column 1's 1, so cell 1 keeps 1 as a candidate
  const n = applyStep(s, { technique: 'nakedSingle', placement: { cell: 0, digit: 1 }, eliminations: [], focusRegion: { kind: 'box', index: 0 }, evidenceCells: [] });
  expect(s.grid[0]).toBe(0); expect(n.grid[0]).toBe(1);
  expect(s.cands[1] & (1 << 1)).not.toBe(0);
  expect(n.cands[1] & (1 << 1)).toBe(0);
});
