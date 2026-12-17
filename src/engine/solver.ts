import { PEERS, initState } from './grid';
import { ALL_TECHNIQUES, TECHNIQUE_ORDER, findStep } from './techniques';
import type { Band, Grid, SolverState, Step, TechniqueId } from './types';

/** Immutable: returns a new state with the step applied. */
export function applyStep(s: SolverState, step: Step): SolverState {
  const grid = [...s.grid];
  const cands = [...s.cands];
  if (step.placement) {
    const { cell, digit } = step.placement;
    grid[cell] = digit;
    cands[cell] = 0;
    const bit = 1 << digit;
    for (const p of PEERS[cell]) cands[p] &= ~bit;
  }
  for (const { cell, digit } of step.eliminations) cands[cell] &= ~(1 << digit);
  return { grid, cands };
}

/** True if any two filled peers share a digit. */
function hasConflict(g: Grid): boolean {
  for (let c = 0; c < 81; c++) {
    if (g[c] === 0) continue;
    for (const p of PEERS[c]) if (g[p] === g[c]) return true;
  }
  return false;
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

export function bandOf(t: TechniqueId): Band {
  if (t === 'nakedSingle') return 'MEDIUM';
  if (t === 'nakedPair' || t === 'pointingPair') return 'HARD';
  return 'EASY';
}

export function gradePuzzle(g: Grid): { solved: boolean; hardest: TechniqueId | null; band: Band | null } {
  const r = humanSolve(g, ALL_TECHNIQUES);
  if (!r.solved) return { solved: false, hardest: null, band: null };
  return { solved: true, hardest: r.hardest, band: r.hardest ? bandOf(r.hardest) : null };
}
