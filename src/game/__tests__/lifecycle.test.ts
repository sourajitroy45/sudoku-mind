import { selectCell, enterSymbol, erase, undo, pause, resume, elapsed, giveUp, abandon, replayGrid } from '../game';
import { declineLastLight } from '../lastLight';
import { clock, resetClock, start, acts } from './helpers';

test('three wrong entries with lives on offer Last Light; letting it fade loses the game', () => {
  let g = selectCell(start([...Array(18).keys()], true), 0, clock());
  for (const d of [4, 4, 4]) { g = enterSymbol(g, d, clock()).game; g = erase(g, clock()); }
  expect(g.status).toBe('playing');
  expect(acts(g).slice(-2)).toEqual(['Life Lost', 'Out of Lives']);
  g = declineLastLight(g, clock());
  expect(g.status).toBe('lost');
  expect(acts(g).slice(-3)).toEqual(['Out of Lives', 'Revival Failed', 'Game Lost']);
});
test('undo never restores a life; finished games ignore actions', () => {
  let g = selectCell(start([0, 1], true), 0, clock());
  g = enterSymbol(g, 3, clock()).game; g = undo(g, clock());
  expect(g.livesLeft).toBe(2);
  let w = enterSymbol(g, 1, clock()).game;               // cell 0 correct
  w = enterSymbol(selectCell(w, 1, clock()), 2, clock()).game;   // cell 1 correct → board full
  expect(w.status).toBe('won');
  expect(enterSymbol(selectCell(w, 0, clock()), 5, clock()).game).toBe(w);
  expect(undo(w, clock())).toBe(w);
});
test('timer counts only running time', () => {
  resetClock(0); let g = start([0, 1]);    // starts at t=1000
  g = pause(g, { now: 5_000, tzOffsetMin: 0 });
  g = resume(g, { now: 60_000, tzOffsetMin: 0 }, false);
  expect(elapsed(g, 61_000)).toBe(5_000);
});
test('resume after a crash closes the open run at the last event', () => {
  resetClock(0); let g = selectCell(start([0, 1]), 0, clock());   // last event at t=2000, still running
  g = resume(g, { now: 999_999, tzOffsetMin: 0 }, true);
  expect(g.elapsedMs).toBe(1_000); expect(g.sitting).toBe(2);
  expect(acts(g).slice(-2)).toEqual(['Game Paused', 'Game Resumed']);
  expect(g.events.at(-2)!.at).toBe(2_000);
});
test('give up and abandon end the game', () => {
  expect(giveUp(start([0]), clock())).toMatchObject({ status: 'gaveUp' });
  expect(acts(abandon(start([0]), clock())).at(-1)).toBe('Game Abandoned');
});
test('replaying the events reproduces the grid', () => {
  let g = selectCell(start([0, 1, 2]), 0, clock());
  g = enterSymbol(g, 3, clock()).game; g = undo(g, clock()); g = enterSymbol(g, 1, clock()).game;
  g = selectCell(g, 1, clock()); g = enterSymbol(g, 5, clock()).game; g = erase(g, clock());
  expect(replayGrid(g)).toEqual(g.grid);
});

test('timeSoFar stops at the last event of a stored game; progress counts player-filled cells', async () => {
  const { timeSoFar, progress } = await import('../game');
  resetClock(0); let g = selectCell(start([0, 1, 2, 3]), 0, clock());   // started t=1000, last event t=2000
  expect(timeSoFar(g)).toBe(1_000);
  g = enterSymbol(g, 1, clock()).game;
  expect(progress(g)).toBe(0.25);
});
