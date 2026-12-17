import { countMask, digitsOf, hasDigit } from '../grid';
import type { Region, SolverState, Step } from '../types';

/** A filled peer of `cell` holding `digit`, if any. */
function blocker(s: SolverState, cell: number, digit: number): number | undefined {
  return s.geo.peers[cell].find(p => s.grid[p] === digit);
}

export function findFullHouse(s: SolverState): Step[] {
  const steps: Step[] = [];
  for (const region of s.geo.regions) {
    const cells = s.geo.cellsOf(region);
    const empty = cells.filter(c => s.grid[c] === 0);
    if (empty.length !== 1) continue;
    const present = new Set(cells.map(c => s.grid[c]));
    let digit = 0;
    for (let d = 1; d <= s.geo.size; d++) if (!present.has(d)) { digit = d; break; }
    if (digit === 0) continue;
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
    const cells = s.geo.cellsOf(region);
    for (let d = 1; d <= s.geo.size; d++) {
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
  hiddenSinglesIn(s, s.geo.regions.filter(r => r.kind === 'box'), 'hiddenSingleBox');

export const findHiddenSingleLine = (s: SolverState): Step[] =>
  hiddenSinglesIn(s, s.geo.regions.filter(r => r.kind !== 'box'), 'hiddenSingleLine');

export function findNakedSingle(s: SolverState): Step[] {
  const steps: Step[] = [];
  for (let cell = 0; cell < s.geo.cells; cell++) {
    if (s.grid[cell] !== 0 || countMask(s.cands[cell]) !== 1) continue;
    const digit = digitsOf(s.cands[cell])[0];
    const evidence: number[] = [];
    for (let d = 1; d <= s.geo.size; d++) {
      if (d === digit) continue;
      const b = blocker(s, cell, d);
      if (b !== undefined) evidence.push(b);
    }
    steps.push({
      technique: 'nakedSingle',
      placement: { cell, digit },
      eliminations: [],
      focusRegion: { kind: 'box', index: s.geo.boxOf(cell) },
      evidenceCells: evidence,
    });
  }
  return steps;
}
