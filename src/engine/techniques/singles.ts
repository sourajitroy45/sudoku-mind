import { ALL_REGIONS, PEERS, boxOf, countMask, digitsOf, hasDigit, regionCells } from '../grid';
import type { Region, SolverState, Step } from '../types';

/** A filled peer of `cell` holding `digit`, if any. */
function blocker(s: SolverState, cell: number, digit: number): number | undefined {
  return PEERS[cell].find(p => s.grid[p] === digit);
}

export function findFullHouse(s: SolverState): Step[] {
  const steps: Step[] = [];
  for (const region of ALL_REGIONS) {
    const cells = regionCells(region);
    const empty = cells.filter(c => s.grid[c] === 0);
    if (empty.length !== 1) continue;
    const present = new Set(cells.map(c => s.grid[c]));
    const digit = [1, 2, 3, 4, 5, 6, 7, 8, 9].find(d => !present.has(d));
    if (digit === undefined) continue;
    steps.push({
      technique: 'fullHouse',
      placement: { cell: empty[0], digit },
      eliminations: [],
      focusRegion: region,
      evidenceCells: cells.filter(c => c !== empty[0]),
    });
  }
  return steps;
}

function hiddenSinglesIn(s: SolverState, regions: Region[], technique: Step['technique']): Step[] {
  const steps: Step[] = [];
  for (const region of regions) {
    const cells = regionCells(region);
    for (let d = 1; d <= 9; d++) {
      if (cells.some(c => s.grid[c] === d)) continue;
      const spots = cells.filter(c => s.grid[c] === 0 && hasDigit(s.cands[c], d));
      if (spots.length !== 1) continue;
      const evidence = new Set<number>();
      for (const c of cells) {
        if (c === spots[0] || s.grid[c] !== 0) continue;
        const b = blocker(s, c, d);
        if (b !== undefined) evidence.add(b);
      }
      steps.push({
        technique,
        placement: { cell: spots[0], digit: d },
        eliminations: [],
        focusRegion: region,
        evidenceCells: [...evidence],
      });
    }
  }
  return steps;
}

export const findHiddenSingleBox = (s: SolverState): Step[] =>
  hiddenSinglesIn(s, ALL_REGIONS.filter(r => r.kind === 'box'), 'hiddenSingleBox');

export const findHiddenSingleLine = (s: SolverState): Step[] =>
  hiddenSinglesIn(s, ALL_REGIONS.filter(r => r.kind !== 'box'), 'hiddenSingleLine');

export function findNakedSingle(s: SolverState): Step[] {
  const steps: Step[] = [];
  for (let cell = 0; cell < 81; cell++) {
    if (s.grid[cell] !== 0 || countMask(s.cands[cell]) !== 1) continue;
    const digit = digitsOf(s.cands[cell])[0];
    const evidence: number[] = [];
    for (let d = 1; d <= 9; d++) {
      if (d === digit) continue;
      const b = blocker(s, cell, d);
      if (b !== undefined) evidence.push(b);
    }
    steps.push({
      technique: 'nakedSingle',
      placement: { cell, digit },
      eliminations: [],
      focusRegion: { kind: 'box', index: boxOf(cell) },
      evidenceCells: evidence,
    });
  }
  return steps;
}
