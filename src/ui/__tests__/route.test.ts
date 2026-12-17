import { parseHash } from '../route';
test('old and dead routes fall back', () => {
  expect(parseHash('#/arcade/EASY')).toEqual({ name: 'play' });
  expect(parseHash('#/nonsense')).toEqual({ name: 'home' });
  expect(parseHash('#/game/sm-20261217-140005-ab12')).toEqual({ name: 'game', id: 'sm-20261217-140005-ab12' });
});
test('prologue route', () => expect(parseHash('#/prologue')).toEqual({ name: 'prologue' }));
