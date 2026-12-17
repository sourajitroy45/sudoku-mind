import { hasDigit } from '../grid';
import type { SolverState, Step } from '../types';
import { byCell } from './pairs';

/**
 * Box/line reduction ("claiming"): if every candidate for d in a row or column
 * lies inside one box, d can be removed from the rest of that box.
 */
export function findBoxLineReduction(s: SolverState): Step[] {
  const { geo } = s;
  const steps: Step[] = [];
  for (const line of geo.regions) {
    if (line.kind === 'box') continue;
    const cells = geo.cellsOf(line);
    for (let d = 1; d <= geo.size; d++) {
      if (cells.some(c => s.grid[c] === d)) continue;
      const spots = cells.filter(c => s.grid[c] === 0 && hasDigit(s.cands[c], d));
      if (spots.length < 2) continue;
      const box = geo.boxOf(spots[0]);
      if (!spots.every(c => geo.boxOf(c) === box)) continue;
      const inLine = new Set(cells);
      const eliminations = geo.cellsOf({ kind: 'box', index: box })
        .filter(c => !inLine.has(c) && s.grid[c] === 0 && hasDigit(s.cands[c], d))
        .map(cell => ({ cell, digit: d }))
        .sort(byCell);
      if (eliminations.length === 0) continue;
      steps.push({ technique: 'boxLineReduction', eliminations, focusRegion: line, evidenceCells: spots });
    }
  }
  return steps;
}
