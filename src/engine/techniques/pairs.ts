import { countMask, digitsOf, hasDigit } from '../grid';
import type { Region, SolverState, Step } from '../types';

export const byCell = (a: { cell: number }, b: { cell: number }) => a.cell - b.cell;

export function findNakedPair(s: SolverState): Step[] {
  const steps: Step[] = [];
  for (const region of s.geo.regions) {
    const empties = s.geo.cellsOf(region).filter(c => s.grid[c] === 0);
    for (let i = 0; i < empties.length; i++) {
      const a = empties[i];
      if (countMask(s.cands[a]) !== 2) continue;
      for (let j = i + 1; j < empties.length; j++) {
        const b = empties[j];
        if (s.cands[b] !== s.cands[a]) continue;
        const pairDigits = digitsOf(s.cands[a]);
        const eliminations = empties
          .filter(c => c !== a && c !== b)
          .flatMap(c => pairDigits.filter(d => hasDigit(s.cands[c], d)).map(digit => ({ cell: c, digit })))
          .sort(byCell);
        if (eliminations.length === 0) continue;
        steps.push({ technique: 'nakedPair', eliminations, focusRegion: region, evidenceCells: [a, b] });
      }
    }
  }
  return steps;
}

export function findPointingPair(s: SolverState): Step[] {
  const { geo } = s;
  const steps: Step[] = [];
  for (let box = 0; box < geo.size; box++) {
    const boxCells = geo.cellsOf({ kind: 'box', index: box });
    for (let d = 1; d <= geo.size; d++) {
      const spots = boxCells.filter(c => s.grid[c] === 0 && hasDigit(s.cands[c], d));
      if (spots.length < 2) continue;
      const lines: Region[] = [];
      if (spots.every(c => geo.rowOf(c) === geo.rowOf(spots[0]))) lines.push({ kind: 'row', index: geo.rowOf(spots[0]) });
      if (spots.every(c => geo.colOf(c) === geo.colOf(spots[0]))) lines.push({ kind: 'col', index: geo.colOf(spots[0]) });
      for (const line of lines) {
        const eliminations = geo.cellsOf(line)
          .filter(c => geo.boxOf(c) !== box && s.grid[c] === 0 && hasDigit(s.cands[c], d))
          .map(cell => ({ cell, digit: d }))
          .sort(byCell);
        if (eliminations.length === 0) continue;
        steps.push({ technique: 'pointingPair', eliminations, focusRegion: { kind: 'box', index: box }, evidenceCells: spots });
      }
    }
  }
  return steps;
}
