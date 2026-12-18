import { cacheGame, cacheHome, cachedGame, cachedHome } from '../screenCache';

test('screen cache gives the next screen its data on the first render', () => {
  const g = { id: 'g1', status: 'playing' } as never;
  cacheHome({ saved: [g], stars: [] });
  expect(cachedGame('g1')).toBe(g);
  const won = { id: 'g1', status: 'won' } as never;
  cacheGame(won);
  expect(cachedGame('g1')).toBe(won);
  expect(cachedHome()!.saved).toEqual([]);           // a finished chart leaves the Continue list
  cacheGame({ id: 'g2', status: 'playing' } as never);
  expect(cachedHome()!.saved.map(x => (x as { id: string }).id)).toEqual(['g2']);   // newest first
});
