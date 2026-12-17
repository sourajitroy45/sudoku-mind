import type { Grid, Region, SolverState } from './types';

export const ALL = 1022; // bits 1..9

export const rowOf = (cell: number) => Math.floor(cell / 9);
export const colOf = (cell: number) => cell % 9;
export const boxOf = (cell: number) => Math.floor(rowOf(cell) / 3) * 3 + Math.floor(colOf(cell) / 3);

export function parseGrid(s: string): Grid {
  if (s.length !== 81 || !/^[0-9.]{81}$/.test(s)) throw new Error('Invalid grid');
  return [...s].map(ch => (ch === '.' ? 0 : Number(ch)));
}

export const gridToString = (g: Grid): string => g.map(v => (v === 0 ? '.' : String(v))).join('');

function computeRegionCells(r: Region): number[] {
  const out: number[] = [];
  for (let i = 0; i < 9; i++) {
    if (r.kind === 'row') out.push(r.index * 9 + i);
    else if (r.kind === 'col') out.push(i * 9 + r.index);
    else {
      const br = Math.floor(r.index / 3) * 3, bc = (r.index % 3) * 3;
      out.push((br + Math.floor(i / 3)) * 9 + bc + (i % 3));
    }
  }
  return out;
}

export const ALL_REGIONS: Region[] = (['row', 'col', 'box'] as const).flatMap(kind =>
  Array.from({ length: 9 }, (_, index) => ({ kind, index })),
);
const REGION_CELLS = new Map<string, number[]>(ALL_REGIONS.map(r => [`${r.kind}${r.index}`, computeRegionCells(r)]));

export const regionCells = (r: Region): number[] => REGION_CELLS.get(`${r.kind}${r.index}`)!;

export const regionsOf = (cell: number): Region[] => [
  { kind: 'row', index: rowOf(cell) },
  { kind: 'col', index: colOf(cell) },
  { kind: 'box', index: boxOf(cell) },
];

export const PEERS: number[][] = Array.from({ length: 81 }, (_, cell) => {
  const set = new Set<number>();
  regionsOf(cell).forEach(r => regionCells(r).forEach(c => set.add(c)));
  set.delete(cell);
  return [...set].sort((a, b) => a - b);
});

export const hasDigit = (mask: number, d: number) => (mask & (1 << d)) !== 0;
export function countMask(mask: number): number {
  let n = 0;
  for (let d = 1; d <= 9; d++) if (mask & (1 << d)) n++;
  return n;
}
export function digitsOf(mask: number): number[] {
  const out: number[] = [];
  for (let d = 1; d <= 9; d++) if (mask & (1 << d)) out.push(d);
  return out;
}

export function computeCandidates(g: Grid): number[] {
  return g.map((v, cell) => {
    if (v !== 0) return 0;
    let mask = ALL;
    for (const p of PEERS[cell]) if (g[p]) mask &= ~(1 << g[p]);
    return mask;
  });
}

export const initState = (g: Grid): SolverState => ({ grid: [...g], cands: computeCandidates(g) });

/** True if any two filled peers share a digit. */
export function hasConflict(g: Grid): boolean {
  for (let c = 0; c < 81; c++) {
    if (g[c] === 0) continue;
    for (const p of PEERS[c]) if (g[p] === g[c]) return true;
  }
  return false;
}
