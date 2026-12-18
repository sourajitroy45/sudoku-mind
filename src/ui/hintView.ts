import { geometry } from '../engine/geometry';
import type { Size, Step } from '../engine/types';
import type { Game } from '../game/game';
import type { HintTier } from '../game/score';

/** Board cells a hint lights: Glimmer the focus region; Lens adds the evidence and the cells losing candidates. */
export function hintHighlight(chain: Step[], tier: 'glimmer' | 'lens', size: Size): { region: number[]; evidence: number[] } {
  const first = chain[0];
  const region = geometry(size).cellsOf(first.focusRegion);
  if (tier === 'glimmer') return { region, evidence: [] };
  return { region, evidence: [...new Set([...first.evidenceCells, ...first.eliminations.map(e => e.cell)])] };
}

/** Each tap on Hint goes one tier further for the current move. */
export const nextTier = (pending: HintTier | null | undefined): HintTier =>
  pending === 'lens' ? 'reveal' : pending === 'glimmer' ? 'lens' : 'glimmer';

/** The streak chip's glow: 1 from ×3, 2 from ×5, 3 from ×10. */
export const streakGlow = (n: number): 0 | 1 | 2 | 3 => (n >= 10 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0);

/** Starlight gained by the latest correct entry (0 if none). */
export function lastGain(g: Game): number {
  for (let i = g.events.length - 1; i >= 0; i--) {
    if (g.events[i].activity === 'Correct Entry') return g.events[i].attrs.starlight ?? 0;
  }
  return 0;
}

/**
 * Whether play may show right-or-wrong feedback (chime, +N, sparkle, streak chip). When the player has
 * chosen to hide some mistakes, a correct-entry cue would give them away.
 */
export const feedbackShown = (g: Game): boolean => g.livesOn || g.settings.mistakeFeedback === 'all';
