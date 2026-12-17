import type { Level, PuzzleRecord, Size } from '../engine/types';
import { modeId } from '../game/modes';

// Each pack becomes its own lazily loaded chunk; the service worker precaches them all.
const loaders = import.meta.glob('./packs/*.json', { import: 'default' }) as Record<string, () => Promise<PuzzleRecord[]>>;

export async function loadPack(size: Size, level: Level): Promise<PuzzleRecord[]> {
  const load = loaders[`./packs/${modeId(size, level)}.json`];
  if (!load) throw new Error(`No pack for ${modeId(size, level)}`);
  return load();
}
