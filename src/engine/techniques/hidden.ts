import { hasDigit } from '../grid';
import type { SolverState, Step } from '../types';
import { byCell } from './pairs';

/** Candidate cells of each unplaced digit in a region (index = digit; null if placed). */
export function spotsByDigit(s: SolverState, cells: number[]): (number[] | null)[] {
  const out: (number[] | null)[] = [null];
  for (let d = 1; d <= s.geo.size; d++) {
    out.push(cells.some(c => s.grid[c] === d) ? null : cells.filter(c => s.grid[c] === 0 && hasDigit(s.cands[c], d)));
  }
  return out;
}

/**
 * Hidden pair: two digits whose only candidate cells in a region are the same
 * two cells; every other candidate can be removed from those cells.
 */
export function findHiddenPair(s: SolverState): Step[] {
  const steps: Step[] = [];
  for (const region of s.geo.regions) {
    const spots = spotsByDigit(s, s.geo.cellsOf(region));
    for (let a = 1; a <= s.geo.size; a++) {
      const sa = spots[a];
      if (!sa || sa.length !== 2) continue;
      for (let b = a + 1; b <= s.geo.size; b++) {
        const sb = spots[b];
        if (!sb || sb.length !== 2 || sb[0] !== sa[0] || sb[1] !== sa[1]) continue;
        const keep = (1 << a) | (1 << b);
        const eliminations = sa
          .flatMap(cell => {
            const out: { cell: number; digit: number }[] = [];
            for (let d = 1; d <= s.geo.size; d++) if ((s.cands[cell] & ~keep) & (1 << d)) out.push({ cell, digit: d });
            return out;
          })
          .sort(byCell);
        if (eliminations.length === 0) continue;
        steps.push({ technique: 'hiddenPair', eliminations, focusRegion: region, evidenceCells: [...sa] });
      }
    }
  }
  return steps;
}
