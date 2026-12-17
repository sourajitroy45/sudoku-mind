import type { SolverState, Step, TechniqueId } from '../types';
import { findFullHouse, findHiddenSingleBox, findHiddenSingleLine, findNakedSingle } from './singles';
import { findNakedPair, findPointingPair } from './pairs';

export const TECHNIQUE_ORDER: TechniqueId[] = [
  'fullHouse', 'hiddenSingleBox', 'hiddenSingleLine', 'nakedSingle', 'nakedPair', 'pointingPair',
];
export const ALL_TECHNIQUES: TechniqueId[] = [...TECHNIQUE_ORDER];
export const PLACING: TechniqueId[] = ['fullHouse', 'hiddenSingleBox', 'hiddenSingleLine', 'nakedSingle'];
export const ELIMINATING: TechniqueId[] = ['nakedPair', 'pointingPair'];

export const TECHNIQUES: Record<TechniqueId, (s: SolverState) => Step[]> = {
  fullHouse: findFullHouse,
  hiddenSingleBox: findHiddenSingleBox,
  hiddenSingleLine: findHiddenSingleLine,
  nakedSingle: findNakedSingle,
  nakedPair: findNakedPair,
  pointingPair: findPointingPair,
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
