import { countMask, digitsOf, hasDigit } from '../grid';
import type { SolverState, Step } from '../types';
import { spotsByDigit } from './hidden';
import { byCell } from './pairs';

/** All 3-element combinations of `items`, in order. */
function triples<T>(items: T[]): [T, T, T][] {
  const out: [T, T, T][] = [];
  for (let i = 0; i < items.length; i++)
    for (let j = i + 1; j < items.length; j++)
      for (let k = j + 1; k < items.length; k++) out.push([items[i], items[j], items[k]]);
  return out;
}

/**
 * Naked triple: three empty cells in a region, each with 2–3 candidates, whose
 * candidates together are exactly three digits. Those digits leave the region's other cells.
 */
export function findNakedTriple(s: SolverState): Step[] {
  const steps: Step[] = [];
  for (const region of s.geo.regions) {
    const empties = s.geo.cellsOf(region).filter(c => s.grid[c] === 0);
    const eligible = empties.filter(c => { const n = countMask(s.cands[c]); return n === 2 || n === 3; });
    for (const trio of triples(eligible)) {
      const union = s.cands[trio[0]] | s.cands[trio[1]] | s.cands[trio[2]];
      if (countMask(union) !== 3) continue;
      const digits = digitsOf(union);
      const eliminations = empties
        .filter(c => !trio.includes(c))
        .flatMap(c => digits.filter(d => hasDigit(s.cands[c], d)).map(digit => ({ cell: c, digit })))
        .sort(byCell);
      if (eliminations.length === 0) continue;
      steps.push({ technique: 'nakedTriple', eliminations, focusRegion: region, evidenceCells: [...trio] });
    }
  }
  return steps;
}

/**
 * Hidden triple: three unplaced digits, each with at least 2 candidate cells in a
 * region, whose candidate cells together are exactly three cells. Every other
 * candidate leaves those cells.
 */
export function findHiddenTriple(s: SolverState): Step[] {
  const steps: Step[] = [];
  for (const region of s.geo.regions) {
    const spots = spotsByDigit(s, s.geo.cellsOf(region));
    const digits: number[] = [];
    for (let d = 1; d <= s.geo.size; d++) { const sd = spots[d]; if (sd && sd.length >= 2 && sd.length <= 3) digits.push(d); }
    for (const trio of triples(digits)) {
      const cells = [...new Set(trio.flatMap(d => spots[d]!))].sort((a, b) => a - b);
      if (cells.length !== 3) continue;
      const keep = trio.reduce((m, d) => m | (1 << d), 0);
      const eliminations = cells
        .flatMap(cell => digitsOf(s.cands[cell] & ~keep).map(digit => ({ cell, digit })))
        .sort(byCell);
      if (eliminations.length === 0) continue;
      steps.push({ technique: 'hiddenTriple', eliminations, focusRegion: region, evidenceCells: cells });
    }
  }
  return steps;
}
