import { selectCell, enterSymbol, undo, changeSettings } from '../game';
import { S, clock, start, acts } from './helpers';

test('a forced placement is clean and earns 15; streak grows', () => {
  let g = selectCell(start([0, 1]), 0, clock()); g = enterSymbol(g, 1, clock()).game;
  expect(g.events.at(-1)!.attrs).toMatchObject({ deduction: 'clean', starlight: 15, streak: 1 });
  expect(g.starlight).toBe(15);
});
test('a wrong entry resets the streak', () => {
  let g = selectCell(start([0, 1, 2]), 0, clock()); g = enterSymbol(g, 1, clock()).game;
  g = enterSymbol(selectCell(g, 1, clock()), 5, clock()).game;
  expect(g.streak).toBe(0);
});
test('a lucky guess earns 5 and no streak', () => {
  let g = selectCell(start([...Array(18).keys()]), 0, clock());        // rows 0–1 empty: cell 0 isn't forced yet
  g = enterSymbol(g, 1, clock()).game;
  expect(g.events.at(-1)!.attrs).toMatchObject({ deduction: 'lucky', starlight: 5, streak: 0 });
});
test('winning adds the bonus', () => {
  let g = selectCell(start([0]), 0, clock()); g = enterSymbol(g, 1, clock()).game;
  expect(acts(g).at(-1)).toBe('Game Won');
  expect(g.events.at(-1)!.attrs.starlight).toBe(Math.round(30 * 1.5 * 1.25));
  expect(g.starlight).toBe(15 + Math.round(30 * 1.5 * 1.25));
});
test('setting changes and undo selection are recorded', () => {
  let g = changeSettings(start([0, 1]), { ...S, mistakeFeedback: 'none' }, clock());
  expect(g.events.at(-1)).toMatchObject({ activity: 'Setting Changed', attrs: { setting: 'mistakeFeedback', value: 'none' } });
  g = enterSymbol(selectCell(g, 0, clock()), 3, clock()).game; g = selectCell(g, 1, clock()); g = undo(g, clock());
  expect(acts(g).slice(-2)).toEqual(['Undo', 'Cell Selected']);
});
test('new games record the app version', async () => {
  const { newGame } = await import('../game');
  const { rec } = await import('./helpers');
  expect(newGame(rec([0]), { id: 'v', livesOn: false, settings: S, appVersion: '0.4.0' }, clock()).appVersion).toBe('0.4.0');
});

test('fill notes writes true candidates and can be undone', async () => {
  const { autoFillNotes } = await import('../game');
  let g = start([0, 1]); g = autoFillNotes(g, clock());
  expect(acts(g).at(-1)).toBe('Notes Auto-filled');
  expect(g.notes[0]).toBe(1 << 1); expect(g.notes[1]).toBe(1 << 2);
  g = undo(g, clock()); expect(g.notes[0]).toBe(0);
});
