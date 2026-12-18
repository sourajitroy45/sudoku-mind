import { loadLessonData } from '../content/lessons';
import { loadPack } from '../content/packs';
import type { Level, Size } from '../engine/types';
import { newGame, newGameId, type Clock, type Game, type LessonPart } from '../game/game';
import { modeId } from '../game/modes';
import { pickPuzzle } from '../game/pick';
import { gameSettingsOf, type Settings } from '../game/settings';
import type { KV } from '../storage/kv';
import { listHistory, markPlayed, playedIds, resetPlayed, saveGame } from '../storage/repo';
import { litLessons } from '../game/lessons';
import { cacheGame } from './screenCache';

/** Ids of games created this session, so the game screen doesn't count their first open as a new sitting. */
export const justStarted = new Set<string>();

export const nowClock = (): Clock => ({ now: Date.now(), tzOffsetMin: -new Date().getTimezoneOffset() });

/** Picks an unplayed puzzle for the mode, records it as played, creates and saves the game. */
export async function startGame(kv: KV, settings: Settings, size: Size, level: Level): Promise<Game> {
  const mode = modeId(size, level);
  const pack = await loadPack(size, level);
  const { record, newCycle } = pickPuzzle(pack, await playedIds(kv, mode), Math.random);
  if (newCycle) await resetPlayed(kv, mode, [record.id]);
  else await markPlayed(kv, mode, record.id);
  const clock = nowClock();
  const game = newGame(record, { id: newGameId(clock, Math.random), livesOn: settings.livesOn, settings: gameSettingsOf(settings), appVersion: __APP_VERSION__ }, clock);
  await saveGame(kv, game);
  justStarted.add(game.id);
  cacheGame(game);
  return game;
}

/** Creates and saves a lesson chart (practice `index`, or the trial). Lesson charts have no lives. */
export async function startLessonGame(kv: KV, settings: Settings, lessonId: string, part: LessonPart, index: number): Promise<Game> {
  const data = (await loadLessonData())[lessonId];
  if (!data) throw new Error(`No lesson ${lessonId}`);
  // Only the first lighting pays the lesson bonus and earns the lit moment.
  const firstLight = part === 'trial' && !litLessons(await listHistory(kv)).has(lessonId);
  const record = part === 'trial' ? data.trial : data.practice[index];
  const clock = nowClock();
  const game = newGame(record, {
    id: newGameId(clock, Math.random), livesOn: false, settings: gameSettingsOf(settings), appVersion: __APP_VERSION__,
    lesson: part === 'trial' ? { id: lessonId, part, index: 0, firstLight } : { id: lessonId, part, index },
  }, clock);
  await saveGame(kv, game);
  justStarted.add(game.id);
  cacheGame(game);
  return game;
}
