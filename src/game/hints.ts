import { geometry, symbolOf } from '../engine/geometry';
import { nextStepChain } from '../engine/justify';
import { ALL_TECHNIQUES } from '../engine/techniques';
import type { Region, Size, Step, TechniqueId } from '../engine/types';
import { canPlay, isComplete, placeRevealed, solutionOf, withEvent, type Clock, type Game } from './game';
import type { HintTier } from './score';

/**
 * The engine's next easiest step chain for this board, reasoning from the true board
 * (the player's wrong entries are removed first). Null when there's nothing to hint.
 */
export function currentHint(g: Game): Step[] | null {
  if (!canPlay(g) || isComplete(g)) return null;
  return nextStepChain(g.grid, ALL_TECHNIQUES, solutionOf(g));
}

export const regionName = (_size: Size, r: Region): string =>
  `${r.kind === 'col' ? 'column' : r.kind} ${r.index + 1}`;

const cellName = (size: Size, cell: number): string => {
  const geo = geometry(size);
  return `row ${geo.rowOf(cell) + 1}, column ${geo.colOf(cell) + 1}`;
};

export const TECHNIQUE_LABEL: Record<TechniqueId, string> = {
  fullHouse: 'Full house',
  hiddenSingleBox: 'Hidden single',
  hiddenSingleLine: 'Hidden single',
  nakedSingle: 'Naked single',
  nakedPair: 'Naked pair',
  pointingPair: 'Pointing pair',
  boxLineReduction: 'Box/line reduction',
  hiddenPair: 'Hidden pair',
  nakedTriple: 'Naked triple',
  hiddenTriple: 'Hidden triple',
  xWing: 'X-Wing',
};

/** One sentence on why each technique works. */
const WHY: Record<TechniqueId, string> = {
  fullHouse: 'Only one cell is empty here, so it takes the one missing number.',
  hiddenSingleBox: 'Every other cell in this box is blocked for that number by its row or column.',
  hiddenSingleLine: 'Every other cell in this line is blocked for that number by its box or crossing line.',
  nakedSingle: 'Its row, column and box already use every other number.',
  nakedPair: 'Two cells share the same two candidates, so those numbers can leave the rest of the region.',
  pointingPair: 'In this box the number fits only along one line, so it can leave that line outside the box.',
  boxLineReduction: 'In this line the number fits only inside one box, so it can leave the rest of that box.',
  hiddenPair: 'Two numbers fit only in the same two cells, so those cells can drop every other candidate.',
  nakedTriple: 'Three cells share just three candidates, so those numbers can leave the rest of the region.',
  hiddenTriple: 'Three numbers fit only in the same three cells, so those cells can drop every other candidate.',
  xWing: 'Two lines each allow the number in the same two places, so it can leave those crossing lines elsewhere.',
};

export function glimmerText(chain: Step[], size: Size): string {
  const last = chain[chain.length - 1];
  if (chain.length === 1 && last.placement) {
    return `Look at ${regionName(size, last.focusRegion)}. Where can a ${symbolOf(last.placement.digit)} go?`;
  }
  return `Look at ${regionName(size, chain[0].focusRegion)}. Something can be ruled out.`;
}

export function lensText(chain: Step[], size: Size): string {
  const first = chain[0];
  return `${TECHNIQUE_LABEL[first.technique]} in ${regionName(size, first.focusRegion)}. ${WHY[first.technique]}`;
}

export function revealLines(chain: Step[], size: Size): string[] {
  const lines = chain.map(step => {
    const where = `${TECHNIQUE_LABEL[step.technique]} in ${regionName(size, step.focusRegion)}`;
    if (step.placement) return `${where}.`;
    const n = step.eliminations.length;
    return `${where}: ${n} candidate${n === 1 ? '' : 's'} ruled out.`;
  });
  const last = chain[chain.length - 1].placement!;
  return [...lines, `So ${cellName(size, last.cell)} must be ${symbolOf(last.digit)}.`];
}

const STRENGTH: Record<HintTier, number> = { glimmer: 1, lens: 2, reveal: 3 };

/** Records a Glimmer or Lens hint for the current move; lowers that move's Starlight and breaks the streak. */
export function useHint(g: Game, tier: 'glimmer' | 'lens', clock: Clock): Game {
  const chain = currentHint(g);
  if (!chain) return g;
  const pending = g.pendingHint && STRENGTH[g.pendingHint] >= STRENGTH[tier] ? g.pendingHint : tier;
  const next: Game = {
    ...g, pendingHint: pending, streak: 0,
    hintsUsed: (g.hintsUsed ?? 0) + (g.pendingHint ? 0 : 1),
  };
  return recordHint(next, tier === 'glimmer' ? 'Hint: Glimmer' : 'Hint: Lens', tier, chain[0].technique, clock);
}

/** Reveal: records the hint, then places the chain's number as an unscored entry. */
export function revealHint(g: Game, clock: Clock): Game {
  if (g.lesson?.part === 'trial') return g;   // Reveal is closed in a trial
  const chain = currentHint(g);
  if (!chain) return g;
  const placement = chain[chain.length - 1].placement!;
  const counted: Game = { ...g, hintsUsed: (g.hintsUsed ?? 0) + (g.pendingHint ? 0 : 1) };
  const withHint = recordHint(counted, 'Hint: Reveal', 'reveal', chain[0].technique, clock);
  return placeRevealed(withHint, placement.cell, placement.digit, clock);
}

function recordHint(g: Game, activity: 'Hint: Glimmer' | 'Hint: Lens' | 'Hint: Reveal', tier: HintTier, technique: TechniqueId, clock: Clock): Game {
  return withEvent(g, activity, { hintTier: tier, technique }, clock);
}
