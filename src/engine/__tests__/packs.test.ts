import arcade from '../../content/arcade.json';
import chapters from '../../content/chapters.json';
import { parseGrid, gridToString } from '../grid';
import { countSolutions, solveGrid } from '../backtrack';
import { gradePuzzle, levelOf } from '../solver';
import type { PuzzleRecord, TechniqueId } from '../types';

const chs = chapters as unknown as Record<string, { training: PuzzleRecord[]; boss: PuzzleRecord }>;
const all = [...arcade.EASY, ...arcade.MEDIUM, ...arcade.HARD,
  ...Object.values(chs).flatMap(c => [...c.training, c.boss])] as PuzzleRecord[];

test('sizes', () => {
  (['EASY', 'MEDIUM', 'HARD'] as const).forEach(b => expect(arcade[b].length).toBeGreaterThanOrEqual(100));
  expect(Object.keys(chs).sort()).toEqual(['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7']);
  Object.values(chs).forEach(c => expect(c.training).toHaveLength(4));
});
test('ids unique', () => expect(new Set(all.map(p => p.id)).size).toBe(all.length));
test('valid, unique, correctly graded', () => {
  for (const p of all) {
    const g = parseGrid(p.puzzle);
    expect(countSolutions(g)).toBe(1);
    expect(gridToString(solveGrid(g)!)).toBe(p.solution);
    expect(gradePuzzle(g).hardest).toBe(p.hardest);
  }
}, 120000);
test('arcade band matches grade', () => {
  (['EASY', 'MEDIUM', 'HARD'] as const).forEach(b => arcade[b].forEach(p => expect(levelOf(p.hardest as TechniqueId)).toBe(b)));
});
