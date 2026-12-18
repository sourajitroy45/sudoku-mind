import type { Game } from '../game/game';
import type { Star } from '../game/sky';

/**
 * Last-known screen data kept in memory, so the next screen can render its content on the
 * first frame. That lets a view transition morph the Continue card into the board (and back)
 * instead of into a loading screen. Storage stays the source of truth; screens refresh from it.
 */
type HomeData = { saved: Game[]; stars: Star[]; total?: number; lit?: string[] };

const games = new Map<string, Game>();
let home: HomeData | undefined;

export function cacheHome(data: HomeData): void {
  home = data;
  for (const g of data.saved) games.set(g.id, g);
}

export const cachedHome = (): HomeData | undefined => home;
export const cachedGame = (id: string): Game | undefined => games.get(id);

/** Remember a game; keeps the cached Continue list in step (newest first, finished charts removed). */
export function cacheGame(g: Game): void {
  games.set(g.id, g);
  if (!home) return;
  const rest = home.saved.filter(x => x.id !== g.id);
  home = { ...home, saved: g.status === 'playing' ? [g, ...rest] : rest };
}
