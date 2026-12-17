import { mulberry32 } from '../rng';
import { fillRandom, countSolutions } from '../backtrack';
import { generatePuzzle } from '../generator';
import { humanSolve } from '../solver';
import type { TechniqueId } from '../types';
const SINGLES: TechniqueId[] = ['fullHouse', 'hiddenSingleBox', 'hiddenSingleLine', 'nakedSingle'];

test('rng deterministic', () => { const a = mulberry32(7), b = mulberry32(7); expect([a(), a()]).toEqual([b(), b()]); });
test('fillRandom valid', () => { const g = fillRandom(mulberry32(1), 9); expect(g.includes(0)).toBe(false); expect(countSolutions(g)).toBe(1); });
test.each([
  ['hiddenSingleBox', ['fullHouse', 'hiddenSingleBox']],
  ['nakedSingle', SINGLES],
] as [TechniqueId, TechniqueId[]][])('unique puzzle graded %s', (target, allowed) => {
  const out = generatePuzzle(mulberry32(42), { size: 9, allowed, target: [target] })!;
  expect(out).not.toBeNull(); expect(countSolutions(out.puzzle)).toBe(1);
  const r = humanSolve(out.puzzle, allowed);
  expect(r.solved).toBe(true); expect(r.hardest).toBe(target); expect(r.final).toEqual(out.solution);
}, 30000);
test('same seed → same puzzle', () => {
  const o: Parameters<typeof generatePuzzle>[1] = { size: 9, allowed: ['fullHouse'], target: ['fullHouse'], maxHoles: 8 };
  expect(generatePuzzle(mulberry32(3), o)!.puzzle).toEqual(generatePuzzle(mulberry32(3), o)!.puzzle);
});
