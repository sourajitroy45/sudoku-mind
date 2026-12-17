import type { Geometry } from './geometry';
export type Grid = number[];
export type Size = 6 | 9 | 12;
export type TechniqueId =
  | 'fullHouse' | 'hiddenSingleBox' | 'hiddenSingleLine'
  | 'nakedSingle'
  | 'nakedPair' | 'pointingPair' | 'boxLineReduction' | 'hiddenPair'
  | 'nakedTriple' | 'hiddenTriple' | 'xWing';
export type Level = 'EASY' | 'MEDIUM' | 'HARD' | 'EXPERT';
export type Region = { kind: 'row' | 'col' | 'box'; index: number };
export type Step = {
  technique: TechniqueId;
  placement?: { cell: number; digit: number };
  eliminations: { cell: number; digit: number }[];
  focusRegion: Region;
  evidenceCells: number[];
};
export type SolverState = { geo: Geometry; grid: Grid; cands: number[] };
export type PuzzleRecord = { id: string; size: Size; level: Level; puzzle: string; solution: string; hardest: TechniqueId; clues: number };
