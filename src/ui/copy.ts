import { rankFor } from '../game/score';
import type { Level, Size } from '../engine/types';
import type { GameStatus, LessonRef } from '../game/game';

/** Story names for the board sizes. */
export const SIZE_NAME: Record<Size, string> = { 6: 'Moon', 9: 'Planet', 12: 'Galaxy' };

export const LEVEL_LABEL: Record<Level, string> = { EASY: 'Easy', MEDIUM: 'Medium', HARD: 'Hard', EXPERT: 'Expert' };

/** e.g. "Planet · 9×9 · Hard" */
export const modeLabel = (size: Size, level: Level): string => `${SIZE_NAME[size]} · ${size}×${size} · ${LEVEL_LABEL[level]}`;

/** What the level asks of you. 6×6 Expert is mostly Hard techniques with fewer clues (see the 6×6 rule). */
export function levelHint(size: Size, level: Level): string {
  switch (level) {
    case 'EASY': return 'Hidden singles: scan for where a number must go';
    case 'MEDIUM': return 'Naked singles: a cell with only one number left';
    case 'HARD': return 'Pairs and box/line reductions';
    case 'EXPERT': return size === 6 ? 'Pairs with fewer clues, or X-Wing' : 'Triples and X-Wing';
  }
}

const ENDINGS: Record<Exclude<GameStatus, 'playing'>, { line: string; tone: 'star' | 'danger' | 'dim' }> = {
  won: { line: 'A star is relit.', tone: 'star' },
  lost: { line: 'The light fades. Try another chart.', tone: 'danger' },
  gaveUp: { line: 'Orrin shows you the chart.', tone: 'dim' },
  abandoned: { line: 'This chart was set aside.', tone: 'dim' },
};

export const ending = (status: Exclude<GameStatus, 'playing'>) => ENDINGS[status];

/** The line under the title on The Sky; empty until history has loaded (avoids a wrong flash). */
export function skyCountLine(count: number | null): string {
  if (count === null) return '';
  if (count === 0) return 'Your first star is waiting';
  return `${count} star${count === 1 ? '' : 's'} relit`;
}

/** The Sky's ring: progress from the current rank to the next (full at Keeper). */
export function rankRing(total: number): { name: string; fraction: number; caption: string } {
  const r = rankFor(total);
  if (!r.next) return { name: r.name, fraction: 1, caption: 'Keeper of the Observatory' };
  return {
    name: r.name,
    fraction: (total - r.from) / (r.next.from - r.from),
    caption: `${(r.next.from - total).toLocaleString('en-US')} to ${r.next.name}`,
  };
}

/** Orrin's prologue, one card each. */
export const PROLOGUE: string[] = [
  'Long ago, the night sky was a grid. Every star held a number, and every number had its place.',
  'Then came the Scramble. The numbers fell, the stars went dark, and the old charts stopped making sense.',
  "I'm Orrin, the last Keeper of this Observatory. I can't relight the sky alone. Each chart you set right puts one star back.",
  'Logic is our only instrument. No guessing: every number must be proven. Shall we begin, apprentice?',
];

/** Shown when a puzzle pack can't be loaded (e.g. offline before it was cached). */
export const LOAD_ERROR = "Couldn't load that chart. Check your connection and try again.";

/** Settings' sound check: what the player should do after pressing Play. */
export function soundCheckNote(status: 'unsupported' | 'waiting' | 'on'): string {
  if (status === 'unsupported') return "This browser can't play sound.";
  if (status === 'waiting') return 'Sound starts with your next tap. Tap Play again.';
  return 'Sound is on. Heard nothing? Turn up the volume buttons.';
}

/** Constellations (0.5). */
export const litLine = (name: string): string => `${name} is lit`;
export const suggestionLine = (level: Level): string => `Orrin suggests: ${SIZE_NAME[9]} · ${LEVEL_LABEL[level]}`;
export const constellationsTile = (lit: number): string => `Constellations · ${lit} of 12 lit`;
export const lessonHudTitle = (name: string, ref: LessonRef): string =>
  `${name} · ${ref.part === 'trial' ? 'Trial' : `Practice ${ref.index + 1}`}`;
