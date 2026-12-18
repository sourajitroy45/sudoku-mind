import { autoFillNotes, elapsed, enterSymbol, erase, openGame, resume, selectCell, undo, type Game } from '../game';
import { useHint } from '../hints';
import { answerLastLight, askLastLight, declineLastLight, lastLightOpen, resumeAfterLastLight } from '../lastLight';
import { clock, start, acts } from './helpers';

/** A lives-on game (cells 0–2 empty; solution digits 1, 2, 3) after three wrong entries in cell 0. */
function outOfLives(g: Game = start([0, 1, 2], true)): Game {
  g = selectCell(g, 0, clock());
  for (const d of [5, 6, 7]) g = enterSymbol(g, d, clock()).game;
  return g;
}

test('losing the last life offers Last Light instead of a loss', () => {
  const g = outOfLives();
  expect(g.status).toBe('playing');
  expect(g.lastLight).toEqual({ stage: 'choosing' });
  expect(lastLightOpen(g)).toBe(true);
  expect(g.runningSince).toBeNull();
  expect(acts(g).slice(-2)).toEqual(['Life Lost', 'Out of Lives']);
  expect(acts(g)).not.toContain('Game Lost');
});
test('the board ignores input while Last Light is open', () => {
  const g = outOfLives();
  expect(enterSymbol(g, 1, clock()).game).toBe(g);
  expect(selectCell(g, 1, clock())).toBe(g);
  expect(erase(g, clock())).toBe(g);
  expect(undo(g, clock())).toBe(g);
  expect(autoFillNotes(g, clock())).toBe(g);
  expect(useHint(g, 'glimmer', clock())).toBe(g);
});
test('asking records the question', () => {
  const g = askLastLight(outOfLives(), 'Cricket', 'cr-03', clock());
  expect(g.lastLight).toEqual({ stage: 'asking', category: 'Cricket', questionId: 'cr-03' });
  expect(g.events.at(-1)).toMatchObject({ activity: 'Revival Question Shown', attrs: { triviaCategory: 'Cricket', questionId: 'cr-03' } });
});
test('a right answer restores one life; the clock restarts when the player is back at the chart', () => {
  const g = answerLastLight(askLastLight(outOfLives(), 'Cricket', 'cr-03', clock()), true, clock());
  expect(g.livesLeft).toBe(1);
  expect(g.revived).toBe(true);
  expect(g.lastLight).toEqual({ stage: 'done' });
  expect(g.runningSince).toBeNull();          // the result is still on screen
  const c = clock();
  const back = resumeAfterLastLight(g, c);
  expect(back.runningSince).toBe(c.now);
  expect(back.events).toBe(g.events);
  expect(resumeAfterLastLight(back, clock())).toBe(back);
  expect(g.events.at(-1)).toMatchObject({ activity: 'Life Restored', attrs: { triviaCategory: 'Cricket', questionId: 'cr-03', livesLeft: 1 } });
  expect(enterSymbol(selectCell(g, 0, clock()), 1, clock()).result.kind).toBe('correct');
});
test('a wrong answer ends the game', () => {
  const g = answerLastLight(askLastLight(outOfLives(), 'Tech', 'te-01', clock()), false, clock());
  expect(g.status).toBe('lost');
  expect(acts(g).slice(-2)).toEqual(['Revival Failed', 'Game Lost']);
  expect(g.events.at(-2)!.attrs).toMatchObject({ answered: true, triviaCategory: 'Tech', questionId: 'te-01' });
});
test('declining ends the game', () => {
  const g = declineLastLight(outOfLives(), clock());
  expect(g.status).toBe('lost');
  expect(acts(g).slice(-2)).toEqual(['Revival Failed', 'Game Lost']);
  expect(g.events.at(-2)!.attrs.answered).toBe(false);
});
test('Last Light is offered once per game', () => {
  let g = answerLastLight(askLastLight(outOfLives(), 'Tech', 'te-01', clock()), true, clock());
  g = enterSymbol(selectCell(g, 0, clock()), 9, clock()).game;
  expect(g.status).toBe('lost');
  expect(acts(g).slice(-3)).toEqual(['Life Lost', 'Out of Lives', 'Game Lost']);
});
test('resume and openGame keep the clock stopped while Last Light is open', () => {
  const g = outOfLives();
  expect(resume(g, clock(), true)).toBe(g);
  expect(openGame(g, { fresh: false, hidden: false }, clock())).toBe(g);
});
test('elapsed time does not grow while Last Light is open', () => {
  const g = outOfLives();
  expect(elapsed(g, g.events.at(-1)!.at + 60_000)).toBe(g.elapsedMs);
});
test('answering only works while asking; declining only while open', () => {
  const g = outOfLives();
  expect(answerLastLight(g, true, clock())).toBe(g);
  const done = answerLastLight(askLastLight(g, 'Tech', 'te-01', clock()), true, clock());
  expect(declineLastLight(done, clock())).toBe(done);
  expect(askLastLight(done, 'Tech', 'te-02', clock())).toBe(done);
});
