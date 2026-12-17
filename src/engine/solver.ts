import { hasConflict, initState } from './grid';
import { ALL_TECHNIQUES, TECHNIQUE_ORDER, findStep } from './techniques';
import type { Grid, Level, SolverState, Step, TechniqueId } from './types';

/** Immutable: returns a new state with the step applied. */
export function applyStep(s: SolverState, step: Step): SolverState {
  const grid = [...s.grid];
  const cands = [...s.cands];
  if (step.placement) {
    const { cell, digit } = step.placement;
    grid[cell] = digit;
    cands[cell] = 0;
    const bit = 1 << digit;
    for (const p of s.geo.peers[cell]) cands[p] &= ~bit;
  }
  for (const { cell, digit } of step.eliminations) cands[cell] &= ~(1 << digit);
  return { geo: s.geo, grid, cands };
}


const harder = (a: TechniqueId | null, b: TechniqueId): TechniqueId =>
  a === null || TECHNIQUE_ORDER.indexOf(b) > TECHNIQUE_ORDER.indexOf(a) ? b : a;

export function humanSolve(g: Grid, allowed: TechniqueId[]) {
  let s = initState(g);
  const steps: Step[] = [];
  let hardest: TechniqueId | null = null;
  if (hasConflict(s.grid)) return { solved: false, steps, hardest, final: s.grid };
  for (;;) {
    if (s.grid.every(v => v !== 0)) return { solved: true, steps, hardest, final: s.grid };
    if (s.grid.some((v, i) => v === 0 && s.cands[i] === 0)) break;
    const step = findStep(s, allowed);
    if (!step) break;
    s = applyStep(s, step);
    steps.push(step);
    hardest = harder(hardest, step.technique);
  }
  return { solved: false, steps, hardest, final: s.grid };
}

const LEVEL_OF: Record<TechniqueId, Level> = {
  fullHouse: 'EASY', hiddenSingleBox: 'EASY', hiddenSingleLine: 'EASY',
  nakedSingle: 'MEDIUM',
  nakedPair: 'HARD', pointingPair: 'HARD', boxLineReduction: 'HARD', hiddenPair: 'HARD',
  nakedTriple: 'EXPERT', hiddenTriple: 'EXPERT', xWing: 'EXPERT',
};

export const levelOf = (t: TechniqueId): Level => LEVEL_OF[t];

export function gradePuzzle(g: Grid): { solved: boolean; hardest: TechniqueId | null; level: Level | null } {
  const r = humanSolve(g, ALL_TECHNIQUES);
  if (!r.solved) return { solved: false, hardest: null, level: null };
  return { solved: true, hardest: r.hardest, level: r.hardest ? levelOf(r.hardest) : null };
}
