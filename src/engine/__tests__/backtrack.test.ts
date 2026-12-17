import { countSolutions, solveGrid, fillRandom } from '../backtrack';
import { SOLVED, withHoles } from './fixtures';
test('unique', () => { const g = withHoles([0, 40]); expect(countSolutions(g)).toBe(1); expect(solveGrid(g)).toEqual(SOLVED); });
test('empty grid capped at limit', () => expect(countSolutions(Array(81).fill(0), 2)).toBe(2));
test('invalid grid has none', () => { const g = Array(81).fill(0); g[0] = g[1] = 5; expect(countSolutions(g)).toBe(0); expect(solveGrid(g)).toBeNull(); });
test('fillRandom gives a valid full grid', () => {
  let x = 7; const rng = () => ((x = (x * 16807) % 2147483647) / 2147483647);
  const g = fillRandom(rng, 9);
  expect(g.every(v => v >= 1 && v <= 9)).toBe(true);
  expect(countSolutions(g)).toBe(1);
});
