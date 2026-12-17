import type { Grid } from '../types';

/** A valid solved grid: value = ((r*3 + floor(r/3) + c) % 9) + 1 */
export const SOLVED: Grid = Array.from({ length: 81 }, (_, i) => {
  const r = Math.floor(i / 9), c = i % 9;
  return ((r * 3 + Math.floor(r / 3) + c) % 9) + 1;
});

export const withHoles = (holes: number[]): Grid => {
  const g = [...SOLVED];
  holes.forEach(h => (g[h] = 0));
  return g;
};
