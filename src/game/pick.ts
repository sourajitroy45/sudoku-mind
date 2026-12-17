import type { PuzzleRecord } from '../engine/types';

/**
 * A random puzzle not yet played in this cycle. When every puzzle has been played,
 * a new cycle starts (newCycle: true) without repeating the last one played.
 * Played ids that aren't in the pack (e.g. after a pack update) are ignored.
 */
export function pickPuzzle(pack: PuzzleRecord[], played: string[], rand: () => number): { record: PuzzleRecord; newCycle: boolean } {
  const inPack = new Set(pack.map(p => p.id));
  const playedHere = played.filter(id => inPack.has(id));
  const playedSet = new Set(playedHere);
  const unplayed = pack.filter(p => !playedSet.has(p.id));
  const choose = (pool: PuzzleRecord[]) => pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
  if (unplayed.length > 0) return { record: choose(unplayed), newCycle: false };
  const last = playedHere[playedHere.length - 1];
  const pool = pack.length > 1 ? pack.filter(p => p.id !== last) : pack;
  return { record: choose(pool), newCycle: true };
}
