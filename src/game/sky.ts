import { hashString, mulberry32 } from '../engine/rng';
import type { Level } from '../engine/types';
import type { Game } from './game';

/** A relit star on The Sky. x and y are sky coordinates in [0.04, 0.96]. */
export type Star = { id: string; x: number; y: number; magnitude: 1 | 2 | 3 | 4 };

const MAGNITUDE: Record<Level, Star['magnitude']> = { EASY: 1, MEDIUM: 2, HARD: 3, EXPERT: 4 };

/**
 * MurmurHash3's 32-bit finalizer. FNV-1a alone barely moves its high bits when strings
 * differ near the end (game ids share long date prefixes), which would clump stars.
 */
function mix(h: number): number {
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** Maps a string to a stable number in [0.04, 0.96]. */
const place = (s: string) => 0.04 + (mix(hashString(s)) / 0xffffffff) * 0.92;

/**
 * One star per won game. Position comes from the game id (stable forever, independent
 * of order); brightness from the level, Easy dimmest and Expert brightest.
 */
export function starsFromHistory(history: Pick<Game, 'id' | 'status' | 'level'>[]): Star[] {
  return history
    .filter(g => g.status === 'won')
    .map(g => ({ id: g.id, x: place(`${g.id}:x`), y: place(`${g.id}:y`), magnitude: MAGNITUDE[g.level] }))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** The Sky's ring: progress toward the next multiple of ten stars (rank progress replaces it in 0.4). */
export function ringProgress(count: number): { fraction: number; next: number; remaining: number } {
  const next = (Math.floor(count / 10) + 1) * 10;
  return { fraction: (count % 10) / 10, next, remaining: next - count };
}

/**
 * How many of the newest stars to animate in. `last` is the count when The Sky was last shown;
 * null means this is the first view (e.g. right after an upgrade), so nothing pops in.
 */
export const starsToAnimate = (count: number, last: number | null): number => (last === null ? 0 : Math.max(0, count - last));

/** Ids of the `n` most recently won games. */
export function newestWinIds(history: Pick<Game, 'id' | 'status' | 'finishedAt'>[], n: number): string[] {
  if (n <= 0) return [];
  return history
    .filter(g => g.status === 'won')
    .sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0))
    .slice(0, n)
    .map(g => g.id);
}

/** Spreads stars over `layers` twinkle layers by a stable hash of their id. */
export function splitLayers<T extends { id: string }>(stars: T[], layers = 4): T[][] {
  const out: T[][] = Array.from({ length: layers }, () => []);
  for (const s of stars) out[mix(hashString(s.id)) % layers].push(s);
  return out;
}

/** Background stars, deterministic for a seed. Sizes in CSS pixels. */
export function ambientStars(n: number, seed: number): { x: number; y: number; size: number }[] {
  const rng = mulberry32(seed);
  return Array.from({ length: n }, () => ({ x: rng(), y: rng(), size: 0.5 + rng() * 0.9 }));
}
