import { parseHash, toHash } from '../route';
test('old and dead routes fall back', () => {
  expect(parseHash('#/arcade/EASY')).toEqual({ name: 'play' });
  expect(parseHash('#/nonsense')).toEqual({ name: 'home' });
  expect(parseHash('#/game/sm-20261217-140005-ab12')).toEqual({ name: 'game', id: 'sm-20261217-140005-ab12' });
});
test('prologue route', () => expect(parseHash('#/prologue')).toEqual({ name: 'prologue' }));
test('constellation routes round-trip', () => {
  for (const r of [{ name: 'constellations' }, { name: 'lesson', id: 'twins' }, { name: 'learn', id: 'hiddenTwins' }] as const) {
    expect(parseHash(toHash(r))).toEqual(r);
  }
  expect(toHash({ name: 'lesson', id: 'twins' })).toBe('#/lesson/twins');
  expect(toHash({ name: 'learn', id: 'twins' })).toBe('#/learn/twins');
  expect(toHash({ name: 'constellations' })).toBe('#/constellations');
});
