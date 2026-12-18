import { enterSymbol, erase, newGame, openForPlay, selectCell, undo, type Clock, type Game } from '../game';
import { revealHint } from '../hints';
import { S, clock, rec, start } from './helpers';

const place = (g: Game, cell: number, d: number) => enterSymbol(selectCell(g, cell, clock()), d, clock()).game;

test('a cell scores once: erase then re-place earns nothing', () => {
  let g = place(start([0, 1, 2, 3]), 0, 1);
  expect([g.starlight, g.streak]).toEqual([15, 1]);
  for (let k = 0; k < 4; k++) { g = erase(g, clock()); g = place(g, 0, 1); }
  expect([g.starlight, g.streak]).toEqual([15, 1]);
  expect(g.events.at(-1)!.attrs.starlight).toBe(0);
});
test('a cell scores once: undo then re-place earns nothing', () => {
  let g = place(start([0, 1, 2, 3]), 0, 1);
  g = place(undo(g, clock()), 0, 1);
  expect([g.starlight, g.streak]).toEqual([15, 1]);
});
test('a revealed number stays unscored after undo and retyping', () => {
  let g = revealHint(start([0, 1, 2, 3]), clock());
  const cell = g.selected!, d = g.grid[cell];
  g = place(undo(g, clock()), cell, d);
  expect([g.starlight ?? 0, g.streak ?? 0]).toEqual([0, 0]);
});
test('typing the right number over a wrong one is judged from the true board', () => {
  let g = place(start([0, 1]), 0, 5);              // wrong
  g = enterSymbol(g, 1, clock()).game;              // typed over it
  expect(g.events.at(-1)!.attrs).toMatchObject({ deduction: 'clean', starlight: 15 });
  expect(g.events.at(-1)!.attrs.technique).toBeDefined();
});
test('reopening after a crash never counts closed time, even when settings changed meanwhile', () => {
  const at = (now: number): Clock => ({ now, tzOffsetMin: 330 });
  const t0 = 50_000_000;
  let g = newGame(rec([0, 1, 2, 3]), { id: 'crash', livesOn: false, settings: S }, at(t0));
  g = enterSymbol(selectCell(g, 0, at(t0 + 30_000)), 1, at(t0 + 60_000)).game;   // app killed here: no pause saved
  const opened = openForPlay(g, { ...S, mistakeFeedback: 'none' }, { fresh: false, hidden: false }, at(t0 + 3_600_000));
  expect(opened.elapsedMs).toBe(60_000);
  expect(opened.events.some(e => e.activity === 'Setting Changed')).toBe(true);
});
