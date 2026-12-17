import { initState } from './grid';
import { applyStep } from './solver';
import { ELIMINATING, PLACING, TECHNIQUES, TECHNIQUE_ORDER, findStep } from './techniques';
import type { Grid, Step, TechniqueId } from './types';

const MAX_ELIMINATIONS = 30;

/**
 * Elimination-only steps followed by exactly one placement.
 * With a target, the placement must be that cell+digit; otherwise the easiest one.
 */
function chainTo(g: Grid, unlocked: TechniqueId[], target?: { cell: number; digit: number }): Step[] | null {
  const placing = TECHNIQUE_ORDER.filter(t => PLACING.includes(t) && unlocked.includes(t));
  const eliminating = ELIMINATING.filter(t => unlocked.includes(t));
  let state = initState(g);
  const chain: Step[] = [];
  for (let i = 0; i <= MAX_ELIMINATIONS; i++) {
    const placements = placing.flatMap(t => TECHNIQUES[t](state));
    const hit = target
      ? placements.find(p => p.placement!.cell === target.cell && p.placement!.digit === target.digit)
      : placements[0];
    if (hit) return [...chain, hit];
    const elim = findStep(state, eliminating);
    if (!elim) return null;
    chain.push(elim);
    state = applyStep(state, elim);
  }
  return null;
}

export function justify(g: Grid, cell: number, digit: number, unlocked: TechniqueId[]): Step[] | null {
  if (g[cell] !== 0) return null;
  return chainTo(g, unlocked, { cell, digit });
}

export const nextStepChain = (g: Grid, unlocked: TechniqueId[]): Step[] | null => chainTo(g, unlocked);
