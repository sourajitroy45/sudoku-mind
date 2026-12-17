import { parseGrid, gridToString } from '../grid';
import { countSolutions, solveGrid } from '../backtrack';
import { gradePuzzle, levelOf } from '../solver';
import type { PuzzleRecord } from '../types';
const files = import.meta.glob('../../content/packs/*.json', { eager: true, import: 'default' }) as Record<string, PuzzleRecord[]>;
const pack = (m: string) => files[`../../content/packs/${m}.json`];
const MODES = ['6', '9'].flatMap(s => ['EASY', 'MEDIUM', 'HARD', 'EXPERT'].map(l => `${s}-${l}`));

test('every mode has at least 150', () => MODES.forEach(m => expect(pack(m)?.length ?? 0).toBeGreaterThanOrEqual(150)));
test('ids and puzzles unique', () => {
  const all = MODES.flatMap(pack);
  expect(new Set(all.map(p => p.id)).size).toBe(all.length);
  expect(new Set(all.map(p => p.puzzle)).size).toBe(all.length);
});
test('valid, unique and graded as claimed', () => {
  for (const p of MODES.flatMap(pack)) {
    const g = parseGrid(p.puzzle);
    expect(countSolutions(g)).toBe(1);
    expect(gridToString(solveGrid(g)!)).toBe(p.solution);
    expect(gradePuzzle(g).hardest).toBe(p.hardest);
    expect(p.clues).toBe(g.filter(v => v !== 0).length);
  }
}, 180000);
test('levels match (9×9 by technique; 6×6 by the 6×6 rule)', () => {
  MODES.filter(m => m.startsWith('9-')).forEach(m => pack(m).forEach(p => expect(`9-${levelOf(p.hardest)}`).toBe(m)));
  ['EASY', 'MEDIUM'].forEach(l => pack(`6-${l}`).forEach(p => expect(levelOf(p.hardest)).toBe(l)));
  const hard = pack('6-HARD'), expert = pack('6-EXPERT');
  hard.forEach(p => expect(levelOf(p.hardest)).toBe('HARD'));
  const minHardClues = Math.min(...hard.map(p => p.clues));
  expert.forEach(p => expect(levelOf(p.hardest) === 'EXPERT' || p.clues < minHardClues).toBe(true));
});
