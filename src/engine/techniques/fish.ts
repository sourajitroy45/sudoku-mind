import { hasDigit } from '../grid';
import type { SolverState, Step } from '../types';
import { byCell } from './pairs';

/**
 * X-Wing: for digit d, two rows whose candidate cells for d are exactly two,
 * in the same two columns. d leaves those columns in every other row.
 * The same with rows and columns swapped.
 */
export function findXWing(s: SolverState): Step[] {
  const { geo } = s;
  const steps: Step[] = [];
  for (const [base, cover] of [['row', 'col'], ['col', 'row']] as const) {
    const posOf = base === 'row' ? geo.colOf : geo.rowOf;
    for (let d = 1; d <= geo.size; d++) {
      const lines: { index: number; cells: number[] }[] = [];
      for (let i = 0; i < geo.size; i++) {
        const cells = geo.cellsOf({ kind: base, index: i });
        if (cells.some(c => s.grid[c] === d)) continue;
        const spots = cells.filter(c => s.grid[c] === 0 && hasDigit(s.cands[c], d));
        if (spots.length === 2) lines.push({ index: i, cells: spots });
      }
      for (let a = 0; a < lines.length; a++) {
        for (let b = a + 1; b < lines.length; b++) {
          const [p1, p2] = lines[a].cells.map(posOf);
          const [q1, q2] = lines[b].cells.map(posOf);
          if (p1 !== q1 || p2 !== q2) continue;
          const corners = [...lines[a].cells, ...lines[b].cells];
          const eliminations = [p1, p2]
            .flatMap(i => geo.cellsOf({ kind: cover, index: i }))
            .filter(c => !corners.includes(c) && s.grid[c] === 0 && hasDigit(s.cands[c], d))
            .map(cell => ({ cell, digit: d }))
            .sort(byCell);
          if (eliminations.length === 0) continue;
          steps.push({ technique: 'xWing', eliminations, focusRegion: { kind: base, index: lines[a].index }, evidenceCells: corners });
        }
      }
    }
  }
  return steps;
}
