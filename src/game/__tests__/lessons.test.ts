import { newGame, type Game, type GameStatus, type LessonPart } from '../game';
import { revealHint } from '../hints';
import { lessonStatus, litLessons, nextLessonId, nextPracticeIndex, revealAllowed, suggestedLevel } from '../lessons';
import { S, clock, rec } from './helpers';

let n = 0;
function lg(id: string, part: LessonPart, index: number, status: GameStatus = 'won', finishedAt = ++n): Game {
  const g = newGame(rec([0, 1]), { id: `g${++n}`, livesOn: false, settings: S, lesson: { id, part, index } }, clock());
  return { ...g, status, finishedAt: status === 'playing' ? null : finishedAt };
}
const lit = (...ids: string[]) => new Set(ids);

test('practiceWon counts distinct practice charts 0–3 won', () => {
  const games = [lg('twins', 'practice', 0), lg('twins', 'practice', 1), lg('twins', 'practice', 1), lg('twins', 'practice', 5), lg('pointer', 'practice', 2)];
  expect(lessonStatus('twins', games, []).practiceWon).toBe(2);
});
test('a won trial lights the lesson; next steps learn → practice → trial → done', () => {
  expect(lessonStatus('twins', [], []).next).toBe('learn');
  expect(lessonStatus('twins', [], ['twins']).next).toBe('practice');
  const four = [0, 1, 2, 3].map(i => lg('twins', 'practice', i));
  expect(lessonStatus('twins', four, ['twins']).next).toBe('trial');
  const done = lessonStatus('twins', [...four, lg('twins', 'trial', 0)], ['twins']);
  expect(done.lit).toBe(true);
  expect(done.next).toBeNull();
  expect(lessonStatus('twins', [lg('twins', 'trial', 0, 'abandoned')], []).lit).toBe(false);
});
test('open is the saved lesson chart for this lesson', () => {
  const playing = lg('twins', 'practice', 2, 'playing');
  expect(lessonStatus('twins', [lg('twins', 'practice', 0), playing, lg('pointer', 'practice', 0, 'playing')], []).open?.id).toBe(playing.id);
  expect(lessonStatus('anchor', [playing], []).open).toBeNull();
});
test('nextPracticeIndex', () => {
  expect(nextPracticeIndex('twins', [])).toBe(0);
  expect(nextPracticeIndex('twins', [lg('twins', 'practice', 0), lg('twins', 'practice', 1)])).toBe(2);
  expect(nextPracticeIndex('twins', [0, 1, 2, 3].map(i => lg('twins', 'practice', i)))).toBe(4);
  expect(nextPracticeIndex('twins', [lg('twins', 'practice', 1), lg('twins', 'practice', 0, 'abandoned')])).toBe(0);
  const allPlayed = [3, 1, 4, 0, 5, 9, 2, 8, 6, 7].map((i, k) => lg('twins', 'practice', i, 'won', 1000 + k));
  expect(nextPracticeIndex('twins', allPlayed)).toBe(3);
});
test('suggestedLevel', () => {
  expect(suggestedLevel(lit())).toBeNull();
  expect(suggestedLevel(lit('fullHouse', 'crosshair'))).toBeNull();
  expect(suggestedLevel(lit('fullHouse', 'crosshair', 'ranger'))).toBe('EASY');
  expect(suggestedLevel(lit('fullHouse', 'crosshair', 'ranger', 'loneStar'))).toBe('MEDIUM');
  expect(suggestedLevel(lit('fullHouse', 'crosshair', 'ranger', 'loneStar', 'twins', 'pointer', 'anchor', 'hiddenTwins'))).toBe('HARD');
  expect(suggestedLevel(lit('fullHouse', 'crosshair', 'ranger', 'loneStar', 'twins', 'pointer', 'anchor', 'hiddenTwins', 'trident', 'wings'))).toBe('EXPERT');
  expect(suggestedLevel(lit('fullHouse', 'crosshair', 'ranger', 'twins', 'pointer', 'anchor', 'hiddenTwins'))).toBe('EASY');
});
test('litLessons and nextLessonId', () => {
  const history = [lg('rules', 'trial', 0), lg('twins', 'trial', 0), lg('fullHouse', 'practice', 0)];
  expect([...litLessons(history)].sort()).toEqual(['rules', 'twins']);
  expect(nextLessonId(litLessons(history))).toBe('fullHouse');
  expect(nextLessonId(lit('rules', 'fullHouse', 'crosshair', 'ranger', 'loneStar', 'quill', 'twins', 'pointer', 'anchor', 'hiddenTwins', 'trident', 'wings'))).toBeNull();
});
test('revealHint does nothing in a trial', () => {
  const trial = { ...lg('twins', 'trial', 0, 'playing'), selected: 0 };
  expect(revealAllowed(trial)).toBe(false);
  expect(revealHint(trial, clock())).toBe(trial);
  expect(revealAllowed(lg('twins', 'practice', 0, 'playing'))).toBe(true);
});
