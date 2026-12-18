import { loadPack } from '../content/packs';
import type { Level, Size } from '../engine/types';
import { newGame, newGameId, type Clock, type Game } from '../game/game';
import { modeId } from '../game/modes';
import { pickPuzzle } from '../game/pick';
import { gameSettingsOf, type Settings } from '../game/settings';
import type { KV } from '../storage/kv';
import { markPlayed, playedIds, resetPlayed, saveGame } from '../storage/repo';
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
