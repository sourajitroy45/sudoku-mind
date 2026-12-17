import { abandon, enterSymbol, giveUp, selectCell, syncSettings } from '../game';
import { S, acts, clock, resetClock, start } from './helpers';

test('syncSettings applies changed gameplay settings to a saved game, and only when they differ', () => {
  const g = start([0, 1]);
  expect(syncSettings(g, S)).toBe(g);
  const changed = syncSettings(g, { ...S, mistakeFeedback: 'none', inputOrder: 'symbolFirst' });
  expect(changed.settings).toEqual({ ...S, mistakeFeedback: 'none', inputOrder: 'symbolFirst' });
});
test('abandoning a game the app was killed in never counts closed time', () => {
  resetClock(0); const g = selectCell(start([0, 1]), 0, clock());       // running since 1000, last event 2000
  const gone = abandon(g, { now: 3 * 24 * 3600_000, tzOffsetMin: 0 });  // deleted three days later
  expect(gone.elapsedMs).toBe(1_000);
  expect(acts(gone).slice(-2)).toEqual(['Game Paused', 'Game Abandoned']);
  expect(gone.events.at(-1)!.attrs.elapsedMs).toBe(1_000);
});
test('finished games drop the undo stack', () => {
  let g = selectCell(start([0, 1, 2]), 0, clock());
  g = enterSymbol(g, 3, clock()).game;
  expect(g.undoStack.length).toBe(1);
  expect(giveUp(g, clock()).undoStack).toEqual([]);
});

test('opening a game while hidden settles it without starting the timer', async () => {
  const { openGame } = await import('../game');
  resetClock(0); const g = selectCell(start([0, 1]), 0, clock());          // running since 1000, last event 2000
  const hidden = openGame(g, { fresh: false, hidden: true }, { now: 9_999_000, tzOffsetMin: 0 });
  expect(hidden.runningSince).toBeNull(); expect(hidden.elapsedMs).toBe(1_000); expect(hidden.sitting).toBe(1);
  const shown = openGame(g, { fresh: false, hidden: false }, { now: 9_999_000, tzOffsetMin: 0 });
  expect(shown.runningSince).toBe(9_999_000); expect(shown.sitting).toBe(2);
  expect(openGame(g, { fresh: true, hidden: false }, clock())).toBe(g);
});
