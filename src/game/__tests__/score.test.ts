import { placementStarlight, winBonus, rankFor, totalStarlight, rankUpToShow } from '../score';
test('starlight per placement', () => {
  expect(placementStarlight('clean', null)).toBe(15); expect(placementStarlight('clean', 'glimmer')).toBe(10);
  expect(placementStarlight('clean', 'lens')).toBe(5); expect(placementStarlight('lucky', null)).toBe(5);
  expect(placementStarlight('revealed', 'reveal')).toBe(0);
});
test('win bonus', () => {
  expect(winBonus('EASY', false, false)).toBe(30);
  expect(winBonus('EXPERT', true, true)).toBe(Math.round(120 * 1.5 * 1.25));
  expect(winBonus('HARD', true, false)).toBe(120);
});
test('ranks', () => {
  expect(rankFor(0).name).toBe('Stargazer'); expect(rankFor(999).next).toEqual({ name: 'Navigator', from: 1000 });
  expect(rankFor(10000)).toMatchObject({ name: 'Keeper', next: null });
});
test('totals treat missing starlight as zero', () => expect(totalStarlight([{ starlight: 40 }, {}, { starlight: 5 }])).toBe(45));
test('level-up shows once, for the highest new rank', () => {
  expect(rankUpToShow(2600, 'Apprentice')).toBe('Cartographer');
  expect(rankUpToShow(2600, 'Cartographer')).toBeNull();
  expect(rankUpToShow(2600, null)).toBeNull();
});
