import { selectCell, enterSymbol, erase, undo, toggleNotesMode, visibleWrongCells, remaining, newGameId, isComplete } from '../game';
import { DEFAULT_SETTINGS } from '../settings';
import { S, clock, start, acts } from './helpers';

test('id format uses local time', () => expect(newGameId({ now: Date.UTC(2026, 11, 17, 8, 30, 5), tzOffsetMin: 330 }, () => 0.5)).toMatch(/^sm-20261217-140005-[0-9a-z]{4}$/));
test('correct entry, then win', () => {
  let g = selectCell(start([0]), 0, clock());
  const r = enterSymbol(g, 1, clock()); g = r.game;
  expect(r.result.kind).toBe('correct'); expect(isComplete(g)).toBe(true);
  expect(acts(g).slice(0, 3)).toEqual(['Game Started', 'Cell Selected', 'Correct Entry']);
});
test('rule break vs not proven', () => {
  const g = selectCell(start([...Array(18).keys()]), 0, clock());
  expect(acts(enterSymbol(g, 4, clock()).game).at(-1)).toBe('Wrong Entry: Not Proven');
  const g2 = selectCell(start([0, 1]), 0, clock());
  const r2 = enterSymbol(g2, 3, clock());
  expect(r2.result).toMatchObject({ kind: 'conflict', message: 'Row 1 already has a 3' });
  expect(r2.game.mistakes).toBe(1);
});
test('givens and same-symbol re-entry are ignored', () => {
  expect(enterSymbol(selectCell(start([0]), 5, clock()), 1, clock()).result.kind).toBe('ignored');
  let g = selectCell(start([0, 1]), 0, clock()); g = enterSymbol(g, 1, clock()).game;
  const again = enterSymbol(g, 1, clock());
  expect(again.result.kind).toBe('ignored'); expect(again.game.events.length).toBe(g.events.length);
});
test('rework flags re-entry into a touched cell', () => {
  let g = selectCell(start([0, 1]), 0, clock());
  g = enterSymbol(g, 3, clock()).game; g = erase(g, clock()); g = enterSymbol(g, 1, clock()).game;
  expect(g.events.at(-1)!.attrs).toMatchObject({ rework: true, previousValue: 0, cell: 0, symbol: 1 });
});
test('notes toggle, auto-clear on placement', () => {
  let g = selectCell(start([0, 1, 2]), 1, clock()); g = toggleNotesMode(g);
  g = enterSymbol(g, 1, clock()).game; expect(acts(g).at(-1)).toBe('Note Added');
  g = toggleNotesMode(selectCell(g, 0, clock())); g = enterSymbol(g, 1, clock()).game;
  expect(g.notes[1] & (1 << 1)).toBe(0);
});
test('undo restores the grid and records what it reverted', () => {
  let g = selectCell(start([0, 1]), 0, clock()); g = enterSymbol(g, 3, clock()).game; g = undo(g, clock());
  expect(g.grid[0]).toBe(0); expect(g.mistakes).toBe(1);
  expect(g.events.at(-1)).toMatchObject({ activity: 'Undo', attrs: { cell: 0, symbol: 0, previousValue: 3 } });
});
test('feedback setting filters visible wrong cells', () => {
  let g = selectCell(start([...Array(18).keys()]), 0, clock()); g = enterSymbol(g, 4, clock()).game;
  expect(visibleWrongCells(g)).toEqual([0]);
  expect(visibleWrongCells({ ...g, settings: { ...S, mistakeFeedback: 'rules' } })).toEqual([]);
  expect(visibleWrongCells({ ...g, settings: { ...S, mistakeFeedback: 'none' }, livesOn: true })).toEqual([0]);
});
test('6×6 remaining counts', () => expect(remaining(start([0, 1], false, 6)).slice(1, 3)).toEqual([1, 1]));
test('settings defaults', () => expect(DEFAULT_SETTINGS).toMatchObject({ livesOn: false, mistakeFeedback: 'all', inputOrder: 'cellFirst', showTimer: true }));

test('conflict message wording (ported from v0.1), with letters on 12×12', async () => {
  const { conflictMessage } = await import('../game');
  expect(conflictMessage(9, 0, 4, 7)).toBe('Row 1 already has a 7');
  expect(conflictMessage(9, 0, 36, 7)).toBe('Column 1 already has a 7');
  expect(conflictMessage(9, 0, 10, 7)).toBe('Box 1 already has a 7');
  expect(conflictMessage(6, 0, 7, 2)).toBe('Box 1 already has a 2');
  expect(conflictMessage(12, 0, 5, 11)).toBe('Row 1 already has a B');
});

test('remaining never goes below zero', () => {
  let g = selectCell(start([...Array(18).keys()]), 0, clock());
  for (const cell of [0, 1, 2]) g = enterSymbol(selectCell(g, cell, clock()), 9, clock()).game;   // overfill 9s
  expect(Math.min(...remaining(g))).toBe(0);
});
