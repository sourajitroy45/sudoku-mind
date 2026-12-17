import type { Grid, Size } from '../types';

const BOX: Record<Size, [number, number]> = { 6: [2, 3], 9: [3, 3], 12: [3, 4] };

/** A valid solved grid: value(r, c) = ((r % boxRows) * boxCols + floor(r / boxRows) + c) % size + 1 */
export function solvedGrid(size: Size): Grid {
  const [boxRows, boxCols] = BOX[size];
  return Array.from({ length: size * size }, (_, i) => {
    const r = Math.floor(i / size), c = i % size;
    return (((r % boxRows) * boxCols + Math.floor(r / boxRows) + c) % size) + 1;
  });
}

export const SOLVED: Grid = solvedGrid(9);

export const withHoles = (holes: number[], size: Size = 9): Grid => {
  const g = solvedGrid(size);
  holes.forEach(h => (g[h] = 0));
  return g;
};
