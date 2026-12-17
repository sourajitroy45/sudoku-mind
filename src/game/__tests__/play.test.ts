import { newGame, select, placeDigit, erase, undo, isComplete, findConflicts, conflictMessage } from '../play';
import { gridToString } from '../../engine/grid';
import { SOLVED, withHoles } from '../../engine/__tests__/fixtures';
const rec = { id: 't', size: 9 as const, level: 'EASY' as const, puzzle: gridToString(withHoles([0, 1])), solution: gridToString(SOLVED), hardest: 'fullHouse' as const, clues: 79 };

test('given cells cannot be changed', () => {
  const g = select(newGame(rec), 5);
  const { game, result } = placeDigit(g, 1);
  expect(result.kind).toBe('ignored'); expect(game.grid[5]).toBe(SOLVED[5]);
  expect(erase(g).grid[5]).toBe(SOLVED[5]);
});
test('correct placement', () => {
  expect(placeDigit(select(newGame(rec), 0), 1).result.kind).toBe('correct');
});
test('conflict names the rule', () => {
  const { game, result } = placeDigit(select(newGame(rec), 0), 3);
  expect(result).toMatchObject({ kind: 'conflict', message: 'Row 1 already has a 3' });
  expect(game.wrong[0]).toBe(true);
  expect(findConflicts(game.grid, 0, 3)).toContain(2);
});
test('wrong but non-conflicting is unproven', () => {
  // rows 0–1 empty: cell 0 can visibly be 1 or 4 (col 0 and box 0 lack both); the solution is 1
  const g = newGame({ ...rec, puzzle: gridToString(withHoles([...Array(18).keys()])) });
  const { game, result } = placeDigit(select(g, 0), 4);
  expect(result.kind).toBe('unproven'); expect(game.wrong[0]).toBe(true);
});
test('complete only with no wrong cells; undo restores', () => {
  let g = select(newGame(rec), 0);
  g = placeDigit(g, 3).game; expect(isComplete(g)).toBe(false);
  g = undo(g); expect(g.grid[0]).toBe(0);
  g = placeDigit(select(g, 0), 1).game; g = placeDigit(select(g, 1), 2).game;
  expect(isComplete(g)).toBe(true);
});
test('message wording', () => {
  expect(conflictMessage(0, 4, 7)).toBe('Row 1 already has a 7');
  expect(conflictMessage(0, 36, 7)).toBe('Column 1 already has a 7');
  expect(conflictMessage(0, 10, 7)).toBe('Box 1 already has a 7');
});
