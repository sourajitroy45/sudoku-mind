import { modeLabel, levelHint, ending, PROLOGUE, SIZE_NAME, soundCheckNote } from '../copy';
test('names', () => {
  expect(modeLabel(9, 'HARD')).toBe('Planet · 9×9 · Hard');
  expect(modeLabel(6, 'EASY')).toBe('Moon · 6×6 · Easy');
  expect(SIZE_NAME[12]).toBe('Galaxy');
});
test('6×6 Expert hint tells the truth', () => {
  expect(levelHint(6, 'EXPERT')).toBe('Pairs with fewer clues, or X-Wing');
  expect(levelHint(9, 'EXPERT')).toBe('Triples and X-Wing');
});
test('ending lines', () => {
  expect(ending('won')).toEqual({ line: 'A star is relit.', tone: 'star' });
  expect(ending('lost').line).toBe('The light fades. Try another chart.');
  expect(ending('gaveUp').line).toBe('Orrin shows you the chart.');
});
test('prologue is the four cards', () => {
  expect(PROLOGUE).toHaveLength(4);
  expect(PROLOGUE[0]).toBe('Long ago, the night sky was a grid. Every star held a number, and every number had its place.');
  expect(PROLOGUE[3]).toBe('Logic is our only instrument. No guessing: every number must be proven. Shall we begin, apprentice?');
});
test('the sound check says what to do next', () => {
  expect(soundCheckNote('unsupported')).toBe("This browser can't play sound.");
  expect(soundCheckNote('waiting')).toBe('Sound starts with your next tap. Tap Play again.');
  expect(soundCheckNote('on')).toBe('Sound is on. Heard nothing? Turn up the volume buttons.');
});
