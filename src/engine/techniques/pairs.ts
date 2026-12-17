import { ALL_REGIONS, boxOf, colOf, countMask, digitsOf, hasDigit, regionCells, rowOf } from '../grid';
import type { Region, SolverState, Step } from '../types';

const byCell = (a: { cell: number }, b: { cell: number }) => a.cell - b.cell;

export function findNakedPair(s: SolverState): Step[] {
  const steps: Step[] = [];
  for (const region of ALL_REGIONS) {
    const cells = regionCells(region);
    const empties = cells.filter(c => s.grid[c] === 0);
    const seen = new Set<string>();
    for (let i = 0; i < empties.length; i++) {
      const a = empties[i];
      if (countMask(s.cands[a]) !== 2) continue;
      for (let j = i + 1; j < empties.length; j++) {
        const b = empties[j];
        if (s.cands[b] !== s.cands[a]) continue;
        const key = `${a}-${b}`;
        if (seen.has(key)) continue;
        seen.add(key);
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
  const steps: Step[] = [];
  for (let box = 0; box < 9; box++) {
    const boxCells = regionCells({ kind: 'box', index: box });
    for (let d = 1; d <= 9; d++) {
      const spots = boxCells.filter(c => s.grid[c] === 0 && hasDigit(s.cands[c], d));
      if (spots.length < 2) continue;
      const lines: Region[] = [];
      if (spots.every(c => rowOf(c) === rowOf(spots[0]))) lines.push({ kind: 'row', index: rowOf(spots[0]) });
      if (spots.every(c => colOf(c) === colOf(spots[0]))) lines.push({ kind: 'col', index: colOf(spots[0]) });
      for (const line of lines) {
        const eliminations = regionCells(line)
          .filter(c => boxOf(c) !== box && s.grid[c] === 0 && hasDigit(s.cands[c], d))
          .map(cell => ({ cell, digit: d }))
          .sort(byCell);
        if (eliminations.length === 0) continue;
        steps.push({ technique: 'pointingPair', eliminations, focusRegion: { kind: 'box', index: box }, evidenceCells: spots });
      }
    }
  }
  return steps;
}
