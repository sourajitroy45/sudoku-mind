import { digitOf, geometryOf, symbolOf } from './geometry';
import type { Grid, SolverState } from './types';

const SIZE_BY_LENGTH: Record<number, number> = { 36: 6, 81: 9, 144: 12 };

/** Size comes from the length (36, 81, 144); '.' or '0' is empty; symbols must not exceed the size. */
export function parseGrid(s: string): Grid {
  const size = SIZE_BY_LENGTH[s.length];
  if (!size) throw new Error('Invalid grid');
  return [...s].map(ch => {
    const d = digitOf(ch);
    if (d < 0 || d > size) throw new Error('Invalid grid');
    return d;
  });
}

export const gridToString = (g: Grid): string => g.map(symbolOf).join('');

export const hasDigit = (mask: number, d: number) => (mask & (1 << d)) !== 0;
export function countMask(mask: number): number {
  let n = 0;
  for (let d = 1; d <= 12; d++) if (mask & (1 << d)) n++;
  return n;
}
export function digitsOf(mask: number): number[] {
  const out: number[] = [];
  for (let d = 1; d <= 12; d++) if (mask & (1 << d)) out.push(d);
  return out;
}

export function computeCandidates(g: Grid): number[] {
  const geo = geometryOf(g);
  return g.map((v, cell) => {
    if (v !== 0) return 0;
    let mask = geo.all;
    for (const p of geo.peers[cell]) if (g[p]) mask &= ~(1 << g[p]);
    return mask;
  });
}

export const initState = (g: Grid): SolverState => ({ geo: geometryOf(g), grid: [...g], cands: computeCandidates(g) });

/** True if any two filled peers share a digit. */
export function hasConflict(g: Grid): boolean {
  const geo = geometryOf(g);
  for (let c = 0; c < g.length; c++) {
    if (g[c] === 0) continue;
    for (const p of geo.peers[c]) if (g[p] === g[c]) return true;
  }
  return false;
}
