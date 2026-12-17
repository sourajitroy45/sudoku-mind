import { hashString } from '../engine/rng';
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
