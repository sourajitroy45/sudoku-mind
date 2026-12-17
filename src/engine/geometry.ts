import type { Grid, Region, Size } from './types';

export type Geometry = {
  size: Size;
  boxRows: number;
  boxCols: number;
  cells: number;
  /** Candidate mask with bits 1..size set. */
  all: number;
  /** Rows 0..n-1, then columns, then boxes. */
  regions: Region[];
  cellsOf(r: Region): number[];
  rowOf(cell: number): number;
  colOf(cell: number): number;
  boxOf(cell: number): number;
  peers: number[][];
};

const BOX_SHAPE: Record<Size, [rows: number, cols: number]> = { 6: [2, 3], 9: [3, 3], 12: [3, 4] };
const SIZE_BY_CELLS: Record<number, Size> = { 36: 6, 81: 9, 144: 12 };
const cache = new Map<Size, Geometry>();

function build(size: Size): Geometry {
  const [boxRows, boxCols] = BOX_SHAPE[size];
  const stacks = size / boxCols;
  const rowOf = (cell: number) => Math.floor(cell / size);
  const colOf = (cell: number) => cell % size;
  const boxOf = (cell: number) => Math.floor(rowOf(cell) / boxRows) * stacks + Math.floor(colOf(cell) / boxCols);

  const regions: Region[] = (['row', 'col', 'box'] as const).flatMap(kind =>
    Array.from({ length: size }, (_, index) => ({ kind, index })));
  const regionCells = new Map<string, number[]>();
  for (const r of regions) {
    const out: number[] = [];
    for (let i = 0; i < size; i++) {
      if (r.kind === 'row') out.push(r.index * size + i);
      else if (r.kind === 'col') out.push(i * size + r.index);
      else {
        const br = Math.floor(r.index / stacks) * boxRows, bc = (r.index % stacks) * boxCols;
        out.push((br + Math.floor(i / boxCols)) * size + bc + (i % boxCols));
      }
    }
    regionCells.set(`${r.kind}${r.index}`, out);
  }
  const cellsOf = (r: Region) => regionCells.get(`${r.kind}${r.index}`)!;

  const peers = Array.from({ length: size * size }, (_, cell) => {
    const set = new Set<number>([
      ...cellsOf({ kind: 'row', index: rowOf(cell) }),
      ...cellsOf({ kind: 'col', index: colOf(cell) }),
      ...cellsOf({ kind: 'box', index: boxOf(cell) }),
    ]);
    set.delete(cell);
    return [...set].sort((a, b) => a - b);
  });

  return {
    size, boxRows, boxCols, cells: size * size, all: ((1 << (size + 1)) - 1) & ~1,
    regions, cellsOf, rowOf, colOf, boxOf, peers,
  };
}

export function geometry(size: Size): Geometry {
  let g = cache.get(size);
  if (!g) { g = build(size); cache.set(size, g); }
  return g;
}

export function geometryOf(g: Grid): Geometry {
  const size = SIZE_BY_CELLS[g.length];
  if (!size) throw new Error('Invalid grid');
  return geometry(size);
}

const SYMBOLS = '.123456789ABC';
export const symbolOf = (d: number): string => SYMBOLS[d];
/** '.' and '0' are empty; returns -1 for anything that isn't a symbol. */
export const digitOf = (ch: string): number => (ch === '0' ? 0 : SYMBOLS.indexOf(ch));
