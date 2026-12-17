import { newGame } from '../game';
import { gridToString } from '../../engine/grid';
import { solvedGrid, withHoles } from '../../engine/__tests__/fixtures';

export const S = { mistakeFeedback: 'all', autoClearNotes: true, inputOrder: 'cellFirst' } as const;
export const rec = (holes: number[], size: 6 | 9 = 9) => ({ id: 'p', size, level: 'EASY' as const, hardest: 'fullHouse' as const,
  puzzle: gridToString(withHoles(holes, size)), solution: gridToString(solvedGrid(size)), clues: size * size - holes.length });
let t = 1_000;
export const resetClock = (ms: number) => { t = ms; };
export const clock = () => ({ now: (t += 1000), tzOffsetMin: 330 });   // each call is 1 s later
export const start = (holes: number[], livesOn = false, size: 6 | 9 = 9) => newGame(rec(holes, size), { id: 'g1', livesOn, settings: S }, clock());
export const acts = (g: { events: { activity: string }[] }) => g.events.map(e => e.activity);
