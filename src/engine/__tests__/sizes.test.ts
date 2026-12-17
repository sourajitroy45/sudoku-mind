import { humanSolve, gradePuzzle, levelOf } from '../solver';
import { countSolutions, fillRandom } from '../backtrack';
import { generatePuzzle } from '../generator';
import { mulberry32, hashString } from '../rng';
import { ALL_TECHNIQUES } from '../techniques';
import { solvedGrid, withHoles } from './fixtures';

test('6×6 and 12×12 solve by full house', () => {
  expect(humanSolve(withHoles([0, 14, 35], 6), ['fullHouse']).final).toEqual(solvedGrid(6));
  expect(humanSolve(withHoles([0, 77, 143], 12), ['fullHouse']).final).toEqual(solvedGrid(12));
});
test('uniqueness on 6×6', () => {
  expect(countSolutions(withHoles([0, 1], 6))).toBe(1);
  expect(countSolutions(Array(36).fill(0))).toBe(2);
});
test.each([6, 12] as const)('fillRandom(%i) is a valid full grid', size => {
  const g = fillRandom(mulberry32(5), size);
  expect(g.every(v => v >= 1 && v <= size)).toBe(true);
  expect(countSolutions(g)).toBe(1);
});
test('levels', () => {
  expect(levelOf('hiddenSingleLine')).toBe('EASY'); expect(levelOf('nakedSingle')).toBe('MEDIUM');
  expect(levelOf('boxLineReduction')).toBe('HARD'); expect(levelOf('xWing')).toBe('EXPERT');
  expect(gradePuzzle(withHoles([0, 14, 35], 6))).toEqual({ solved: true, hardest: 'fullHouse', level: 'EASY' });
});
test('6×6 generator gives a unique Easy puzzle', () => {
  const out = generatePuzzle(mulberry32(42), { size: 6, allowed: ALL_TECHNIQUES, target: ['hiddenSingleBox', 'hiddenSingleLine'] })!;
  expect(out.puzzle).toHaveLength(36); expect(countSolutions(out.puzzle)).toBe(1);
  expect(gradePuzzle(out.puzzle).level).toBe('EASY');
});
test('hashString is stable', () => expect(hashString('9-HARD')).toBe(hashString('9-HARD')));
