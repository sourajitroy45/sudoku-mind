import { constellationsTile, lessonHudTitle, litLine, suggestionLine } from '../copy';

test('constellation copy', () => {
  expect(litLine('The Twins')).toBe('The Twins is lit');
  expect(suggestionLine('HARD')).toBe('Orrin suggests: Planet · Hard');
  expect(constellationsTile(3)).toBe('Constellations · 3 of 12 lit');
  expect(lessonHudTitle('The Twins', { id: 'twins', part: 'practice', index: 1 })).toBe('The Twins · Practice 2');
  expect(lessonHudTitle('The Twins', { id: 'twins', part: 'trial', index: 0 })).toBe('The Twins · Trial');
});
