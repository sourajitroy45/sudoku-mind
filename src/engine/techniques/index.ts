import type { SolverState, Step, TechniqueId } from '../types';
import { findFullHouse, findHiddenSingleBox, findHiddenSingleLine, findNakedSingle } from './singles';
import { findNakedPair, findPointingPair } from './pairs';
import { findBoxLineReduction } from './lines';
import { findHiddenPair } from './hidden';
import { findNakedTriple, findHiddenTriple } from './triples';
import { findXWing } from './fish';

export const TECHNIQUE_ORDER: TechniqueId[] = [
  'fullHouse', 'hiddenSingleBox', 'hiddenSingleLine', 'nakedSingle',
  'nakedPair', 'pointingPair', 'boxLineReduction', 'hiddenPair',
  'nakedTriple', 'hiddenTriple', 'xWing',
];
export const ALL_TECHNIQUES: TechniqueId[] = [...TECHNIQUE_ORDER];
export const PLACING: TechniqueId[] = ['fullHouse', 'hiddenSingleBox', 'hiddenSingleLine', 'nakedSingle'];
export const ELIMINATING: TechniqueId[] = TECHNIQUE_ORDER.filter(t => !PLACING.includes(t));

export const TECHNIQUES: Record<TechniqueId, (s: SolverState) => Step[]> = {
  fullHouse: findFullHouse,
  hiddenSingleBox: findHiddenSingleBox,
  hiddenSingleLine: findHiddenSingleLine,
  nakedSingle: findNakedSingle,
  nakedPair: findNakedPair,
  pointingPair: findPointingPair,
  boxLineReduction: findBoxLineReduction,
  hiddenPair: findHiddenPair,
  nakedTriple: findNakedTriple,
  hiddenTriple: findHiddenTriple,
  xWing: findXWing,
};

/** First step of the easiest allowed technique that has one. */
export function findStep(s: SolverState, allowed: TechniqueId[]): Step | null {
  for (const t of TECHNIQUE_ORDER) {
    if (!allowed.includes(t)) continue;
    const steps = TECHNIQUES[t](s);
    if (steps.length > 0) return steps[0];
  }
  return null;
}
