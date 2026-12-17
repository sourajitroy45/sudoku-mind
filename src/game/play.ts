import { geometry } from '../engine/geometry';
import { parseGrid } from '../engine/grid';

const { peers: PEERS, boxOf, colOf, rowOf } = geometry(9);
import type { Grid, PuzzleRecord } from '../engine/types';

export type Game = {
  id: string; givens: boolean[]; grid: Grid; solution: Grid;
  wrong: boolean[]; selected: number | null; history: Grid[];
};
export type PlaceResult =
  | { kind: 'correct' }
  | { kind: 'conflict'; cells: number[]; message: string }
  | { kind: 'unproven'; message: 'Not proven — what forces this?' }
  | { kind: 'ignored' };

/** A filled cell is wrong when it differs from the solution. */
const wrongOf = (grid: Grid, solution: Grid): boolean[] =>
  grid.map((v, i) => v !== 0 && v !== solution[i]);

export function newGame(p: PuzzleRecord): Game {
  const grid = parseGrid(p.puzzle);
  const solution = parseGrid(p.solution);
  return { id: p.id, givens: grid.map(v => v !== 0), grid, solution, wrong: wrongOf(grid, solution), selected: null, history: [] };
}

export const select = (g: Game, cell: number): Game => ({ ...g, selected: cell });

export const findConflicts = (grid: Grid, cell: number, digit: number): number[] =>
  PEERS[cell].filter(p => grid[p] === digit);

export function conflictMessage(cell: number, conflictCell: number, digit: number): string {
  if (rowOf(cell) === rowOf(conflictCell)) return `Row ${rowOf(cell) + 1} already has a ${digit}`;
  if (colOf(cell) === colOf(conflictCell)) return `Column ${colOf(cell) + 1} already has a ${digit}`;
  return `Box ${boxOf(cell) + 1} already has a ${digit}`;
}

const editable = (g: Game): g is Game & { selected: number } => g.selected !== null && !g.givens[g.selected];

function withGrid(g: Game, grid: Grid): Game {
  return { ...g, grid, wrong: wrongOf(grid, g.solution), history: [...g.history, g.grid] };
}

export function placeDigit(g: Game, digit: number): { game: Game; result: PlaceResult } {
  if (!editable(g)) return { game: g, result: { kind: 'ignored' } };
  const cell = g.selected;
  const conflicts = findConflicts(g.grid, cell, digit);
  const grid = [...g.grid];
  grid[cell] = digit;
  const game = withGrid(g, grid);
  if (conflicts.length > 0) {
    return { game, result: { kind: 'conflict', cells: conflicts, message: conflictMessage(cell, conflicts[0], digit) } };
  }
  if (digit !== g.solution[cell]) return { game, result: { kind: 'unproven', message: 'Not proven — what forces this?' } };
  return { game, result: { kind: 'correct' } };
}

export function erase(g: Game): Game {
  if (!editable(g) || g.grid[g.selected] === 0) return g;
  const grid = [...g.grid];
  grid[g.selected] = 0;
  return withGrid(g, grid);
}

export function undo(g: Game): Game {
  if (g.history.length === 0) return g;
  const grid = g.history[g.history.length - 1];
  return { ...g, grid, wrong: wrongOf(grid, g.solution), history: g.history.slice(0, -1) };
}

export const isComplete = (g: Game): boolean => g.grid.every(v => v !== 0) && !g.wrong.some(Boolean);
