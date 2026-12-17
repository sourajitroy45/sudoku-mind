import { PEERS, computeCandidates, digitsOf, hasConflict } from './grid';
import type { Grid } from './types';


/** Empty cell with the fewest candidates; -1 if full, -2 on a dead cell. */
function pickCell(g: Grid, cands: number[]): number {
  let best = -1, bestCount = 10;
  for (let c = 0; c < 81; c++) {
    if (g[c] !== 0) continue;
    const n = digitsOf(cands[c]).length;
    if (n === 0) return -2;
    if (n < bestCount) { best = c; bestCount = n; if (n === 1) break; }
  }
  return best;
}

function place(g: Grid, cands: number[], cell: number, d: number): [Grid, number[]] {
  const ng = [...g], nc = [...cands], bit = 1 << d;
  ng[cell] = d; nc[cell] = 0;
  for (const p of PEERS[cell]) nc[p] &= ~bit;
  return [ng, nc];
}

/**
 * Depth-first search. `visit` returns true to stop.
 * `order` lets fillRandom shuffle the digit order.
 */
function search(
  g: Grid, cands: number[], visit: (g: Grid) => boolean,
  order: (ds: number[]) => number[] = ds => ds,
): boolean {
  const cell = pickCell(g, cands);
  if (cell === -2) return false;
  if (cell === -1) return visit(g);
  for (const d of order(digitsOf(cands[cell]))) {
    const [ng, nc] = place(g, cands, cell, d);
    if (search(ng, nc, visit, order)) return true;
  }
  return false;
}

export function countSolutions(g: Grid, limit = 2): number {
  if (hasConflict(g)) return 0;
  let n = 0;
  search([...g], computeCandidates(g), () => ++n >= limit);
  return n;
}

export function solveGrid(g: Grid): Grid | null {
  if (hasConflict(g)) return null;
  let out: Grid | null = null;
  search([...g], computeCandidates(g), s => { out = s; return true; });
  return out;
}

export function fillRandom(rng: () => number): Grid {
  const shuffle = (ds: number[]) => {
    const a = [...ds];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const empty = Array(81).fill(0);
  let out: Grid | null = null;
  search(empty, computeCandidates(empty), s => { out = s; return true; }, shuffle);
  return out!;
}
