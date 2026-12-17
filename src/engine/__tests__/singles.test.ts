import { initState, parseGrid } from '../grid';
import { findFullHouse, findHiddenSingleBox, findHiddenSingleLine, findNakedSingle } from '../techniques/singles';
import { SOLVED, withHoles } from './fixtures';

test('full house', () => {
  expect(findFullHouse(initState(parseGrid('12345678.' + '.'.repeat(72)))))
    .toContainEqual(expect.objectContaining({ technique: 'fullHouse', placement: { cell: 8, digit: 9 } }));
});
test('hidden single in box', () => {
  const g = Array(81).fill(0); g[14] = 1; g[25] = 1; g[45] = 1; g[64] = 1;
  expect(findHiddenSingleBox(initState(g)))
    .toContainEqual(expect.objectContaining({ placement: { cell: 2, digit: 1 }, focusRegion: { kind: 'box', index: 0 } }));
});
test('hidden single in row', () => {
  expect(findHiddenSingleLine(initState(withHoles([0, 1, 9, 10]))))
    .toContainEqual(expect.objectContaining({ placement: { cell: 0, digit: 1 } }));
});
test('naked single', () => {
  const g = Array(81).fill(0); g[3] = 2; g[4] = 3; g[5] = 4; g[6] = 5; g[27] = 6; g[36] = 7; g[10] = 8; g[20] = 9;
  expect(findNakedSingle(initState(g)))
    .toContainEqual(expect.objectContaining({ technique: 'nakedSingle', placement: { cell: 0, digit: 1 } }));
});
test('nothing on a solved grid', () => {
  const s = initState(SOLVED);
  expect([...findFullHouse(s), ...findHiddenSingleBox(s), ...findHiddenSingleLine(s), ...findNakedSingle(s)]).toEqual([]);
});
