import { enterSymbol, isOpenSky, newGame, selectCell } from '../game';
import { LESSON_BONUS, winBonus } from '../score';
import { starsFromHistory } from '../sky';
import { S, clock, rec } from './helpers';

const lessonGame = (part: 'practice' | 'trial', firstLight = part === 'trial') =>
  newGame(rec([0]), { id: 'L1', livesOn: true, settings: S, lesson: { id: 'twins', part, index: 0, ...(part === 'trial' ? { firstLight } : {}) } }, clock());

test('newGame with a lesson is a lesson game without lives', () => {
  const g = lessonGame('practice');
  expect(g.mode).toBe('lesson');
  expect(g.livesOn).toBe(false);
  expect(g.lesson).toEqual({ id: 'twins', part: 'practice', index: 0 });
});
test('isOpenSky tells Open Sky games from lesson games', () => {
  expect(isOpenSky({ mode: 'play' })).toBe(true);
  expect(isOpenSky({ mode: 'lesson' })).toBe(false);
});
test('stars come from Open Sky wins only', () => {
  const stars = starsFromHistory([
    { id: 'a', status: 'won', level: 'EASY', mode: 'lesson' },
    { id: 'b', status: 'won', level: 'EASY', mode: 'play' },
  ]);
  expect(stars.map(s => s.id)).toEqual(['b']);
});
test('a trial win adds the lesson bonus', () => {
  const won = enterSymbol(selectCell(lessonGame('trial'), 0, clock()), 1, clock()).game;
  expect(won.events.at(-1)).toMatchObject({ activity: 'Game Won', attrs: { starlight: winBonus('EASY', true, true) + LESSON_BONUS } });
  const practice = enterSymbol(selectCell(lessonGame('practice'), 0, clock()), 1, clock()).game;
  expect(practice.events.at(-1)!.attrs.starlight).toBe(winBonus('EASY', true, true));
});
test('replaying a trial already lit pays no lesson bonus', () => {
  const replay = enterSymbol(selectCell(lessonGame('trial', false), 0, clock()), 1, clock()).game;
  expect(replay.events.at(-1)).toMatchObject({ activity: 'Game Won', attrs: { starlight: winBonus('EASY', true, true) } });
});
