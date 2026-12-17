import { countSolutions, fillRandom } from './backtrack';
import { shuffle } from './rng';
import { humanSolve } from './solver';
import { geometry } from './geometry';
import type { Grid, Size, TechniqueId } from './types';

export type GenOptions = { size: Size; allowed: TechniqueId[]; target: TechniqueId[]; maxHoles?: number; maxAttempts?: number };
export type Generated = { puzzle: Grid; solution: Grid; hardest: TechniqueId };

export function generatePuzzle(rng: () => number, opts: GenOptions): Generated | null {
  const { size, allowed, target, maxAttempts = 50 } = opts;
  const n = geometry(size).cells;
  const maxHoles = opts.maxHoles ?? n;
  const cells = Array.from({ length: n }, (_, i) => i);
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const solution = fillRandom(rng, size);
    const puzzle = [...solution];
    let holes = 0;
    for (const cell of shuffle(cells, rng)) {
      if (holes >= maxHoles) break;
      const digit = puzzle[cell];
      puzzle[cell] = 0;
      if (countSolutions(puzzle) === 1 && humanSolve(puzzle, allowed).solved) holes++;
      else puzzle[cell] = digit;
    }
    const { hardest } = humanSolve(puzzle, allowed);
    if (hardest && target.includes(hardest)) return { puzzle, solution, hardest };
  }
  return null;
}
