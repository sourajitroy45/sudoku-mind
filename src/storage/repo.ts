import type { Game } from '../game/game';
import { DEFAULT_SETTINGS, type Settings } from '../game/settings';
import type { KV } from './kv';

const SETTINGS_KEY = 'settings';
const lastActivity = (g: Game) => g.events[g.events.length - 1]?.at ?? g.startedAt;

/** Stored settings over the defaults, so settings added later get their default. */
export async function loadSettings(kv: KV): Promise<Settings> {
  const stored = await kv.get<Partial<Settings>>('settings', SETTINGS_KEY);
  return { ...DEFAULT_SETTINGS, ...stored };
}

export const saveSettings = (kv: KV, s: Settings) => kv.put('settings', SETTINGS_KEY, s);

/** A playing game lives in `saved`; a finished one moves to `history`. */
export async function saveGame(kv: KV, g: Game): Promise<void> {
  if (g.status === 'playing') return kv.put('saved', g.id, g);
  await kv.put('history', g.id, g);
  await kv.del('saved', g.id);
}

export async function listSaved(kv: KV): Promise<Game[]> {
  return (await kv.all<Game>('saved')).sort((a, b) => lastActivity(b) - lastActivity(a));
}

export const latestSaved = async (kv: KV): Promise<Game | undefined> => (await listSaved(kv))[0];

export async function listHistory(kv: KV): Promise<Game[]> {
  return (await kv.all<Game>('history')).sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0));
}

export async function getGame(kv: KV, id: string): Promise<Game | undefined> {
  return (await kv.get<Game>('saved', id)) ?? (await kv.get<Game>('history', id));
}

export const playedIds = async (kv: KV, mode: string): Promise<string[]> => (await kv.get<string[]>('played', mode)) ?? [];

export async function markPlayed(kv: KV, mode: string, id: string): Promise<void> {
  await kv.put('played', mode, [...(await playedIds(kv, mode)), id]);
}

export const resetPlayed = (kv: KV, mode: string, keep: string[]) => kv.put('played', mode, keep);
