import type { Level } from '../engine/types';

export type HintTier = 'glimmer' | 'lens' | 'reveal';
export type Deduction = 'clean' | 'lucky' | 'revealed';

/** Starlight for one correct placement. Reasoning without help earns the most. */
export function placementStarlight(d: Deduction, hint: HintTier | null): number {
  if (d === 'revealed' || hint === 'reveal') return 0;
  if (d === 'lucky') return 5;
  return hint === 'lens' ? 5 : hint === 'glimmer' ? 10 : 15;
}

const WIN_BASE: Record<Level, number> = { EASY: 30, MEDIUM: 50, HARD: 80, EXPERT: 120 };

/** Bonus for clearing a chart: ×1.5 with no hints, ×1.25 more with no mistakes. */
/** Starlight for lighting a constellation (winning a lesson's trial). */
export const LESSON_BONUS = 250;

export function winBonus(level: Level, cleanWin: boolean, noMistakes: boolean): number {
  return Math.round(WIN_BASE[level] * (cleanWin ? 1.5 : 1) * (noMistakes ? 1.25 : 1));
}

export const RANKS: { name: string; from: number }[] = [
  { name: 'Stargazer', from: 0 },
  { name: 'Apprentice', from: 300 },
  { name: 'Navigator', from: 1000 },
  { name: 'Cartographer', from: 2500 },
  { name: 'Astronomer', from: 5000 },
  { name: 'Keeper', from: 10000 },
];

export function rankFor(total: number): { name: string; from: number; next: { name: string; from: number } | null } {
  let i = 0;
  while (i + 1 < RANKS.length && total >= RANKS[i + 1].from) i++;
  return { ...RANKS[i], next: RANKS[i + 1] ?? null };
}

/** Sum of Starlight across games; games from before 0.4 have none and count as 0. */
export const totalStarlight = (games: { starlight?: number }[]): number =>
  games.reduce((sum, g) => sum + (Number.isFinite(g.starlight) ? (g.starlight as number) : 0), 0);

/**
 * The rank to celebrate, if it is above the last one shown. With nothing shown yet (an upgrade),
 * returns null so the caller records the current rank without a retroactive pop.
 */
export function rankUpToShow(total: number, lastShown: string | null): string | null {
  if (lastShown === null) return null;
  const now = rankFor(total).name;
  const idx = (n: string) => RANKS.findIndex(r => r.name === n);
  return idx(now) > idx(lastShown) ? now : null;
}
