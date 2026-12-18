import { LESSONS } from '../content/lessons';
import type { Level } from '../engine/types';
import type { Game } from './game';

/** Practice charts 0–3 are a lesson's set; 4–9 feed Practice more. */
export const PRACTICE_SET = 4;
export const PRACTICE_POOL = 10;

export type LessonStatus = {
  learned: boolean;
  /** Distinct charts of the set (0–3) won. */
  practiceWon: number;
  /** The trial is won: the constellation is lit. */
  lit: boolean;
  /** The lesson chart in progress, if any (newest). */
  open: Game | null;
  /** The part Orrin recommends next; null once lit. */
  next: 'learn' | 'practice' | 'trial' | null;
};

const chartsOf = (id: string, games: Game[]) => games.filter(g => g.mode === 'lesson' && g.lesson?.id === id);

export function lessonStatus(id: string, games: Game[], learned: string[]): LessonStatus {
  const mine = chartsOf(id, games);
  const won = mine.filter(g => g.status === 'won');
  const practiceWon = new Set(won.filter(g => g.lesson!.part === 'practice' && g.lesson!.index < PRACTICE_SET).map(g => g.lesson!.index)).size;
  const lit = won.some(g => g.lesson!.part === 'trial');
  const open = mine.filter(g => g.status === 'playing').sort((a, b) => b.startedAt - a.startedAt)[0] ?? null;
  const isLearned = learned.includes(id);
  const next = lit ? null : !isLearned ? 'learn' : practiceWon < PRACTICE_SET ? 'practice' : 'trial';
  return { learned: isLearned, practiceWon, lit, open, next };
}

/** Lessons whose trial has been won. */
export const litLessons = (history: Game[]): Set<string> =>
  new Set(history.filter(g => g.mode === 'lesson' && g.status === 'won' && g.lesson?.part === 'trial').map(g => g.lesson!.id));

/** The first lesson in order that isn't lit yet. */
export const nextLessonId = (lit: Set<string>): string | null => LESSONS.find(l => !lit.has(l.id))?.id ?? null;

/** Lessons gating each Open Sky level, cumulatively. Rules and notes teach skills and gate nothing. */
const GATES: [Level, string[]][] = [
  ['EASY', ['fullHouse', 'crosshair', 'ranger']],
  ['MEDIUM', ['loneStar']],
  ['HARD', ['twins', 'pointer', 'anchor', 'hiddenTwins']],
  ['EXPERT', ['trident', 'wings']],
];

/** The highest Open Sky level whose techniques all have lit constellations. */
export function suggestedLevel(lit: Set<string>): Level | null {
  let level: Level | null = null;
  for (const [l, ids] of GATES) {
    if (!ids.every(id => lit.has(id))) break;
    level = l;
  }
  return level;
}

/** The practice chart to start next: the set's first unwon chart, then unplayed extras, then the least recently finished. */
export function nextPracticeIndex(id: string, games: Game[]): number {
  const practice = chartsOf(id, games).filter(g => g.lesson!.part === 'practice');
  const won = new Set(practice.filter(g => g.status === 'won').map(g => g.lesson!.index));
  for (let i = 0; i < PRACTICE_SET; i++) if (!won.has(i)) return i;
  const played = new Set(practice.map(g => g.lesson!.index));
  for (let i = PRACTICE_SET; i < PRACTICE_POOL; i++) if (!played.has(i)) return i;
  const last = new Map<number, number>();
  for (const g of practice) last.set(g.lesson!.index, Math.max(last.get(g.lesson!.index) ?? 0, g.finishedAt ?? g.startedAt));
  let best = 0;
  for (let i = 1; i < PRACTICE_POOL; i++) if ((last.get(i) ?? 0) < (last.get(best) ?? 0)) best = i;
  return best;
}

/** Reveal is closed in a trial: the guardian chart must be proven. */
export const revealAllowed = (g: Pick<Game, 'lesson'>): boolean => g.lesson?.part !== 'trial';
