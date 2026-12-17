import type { Level, Size } from '../engine/types';

export const LEVELS: Level[] = ['EASY', 'MEDIUM', 'HARD', 'EXPERT'];
/** Board sizes offered in Play (12×12 arrives in 0.7). */
export const PLAY_SIZES: Size[] = [6, 9];

export const modeId = (size: Size, level: Level): string => `${size}-${level}`;
