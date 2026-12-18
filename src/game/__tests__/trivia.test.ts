import pool from '../../content/trivia.json';
import { TRIVIA_CATEGORIES, pickQuestion, validateTrivia, type TriviaQuestion } from '../trivia';
import { mulberry32 } from '../../engine/rng';

const q = (id: string, category: string, over: Partial<TriviaQuestion> = {}) =>
  ({ id, category, question: `Q ${id}?`, options: ['a', 'b', 'c'], answer: 0, fact: 'F.', ...over }) as TriviaQuestion;
const bundled = pool as TriviaQuestion[];

test('pickQuestion never repeats until a subject is used up', () => {
  const p = [q('t1', 'Tech'), q('t2', 'Tech'), q('t3', 'Tech'), q('c1', 'Cricket')];
  const rng = mulberry32(7);
  let seen: string[] = ['c1'];
  const ids: string[] = [];
  for (let i = 0; i < 3; i++) { const r = pickQuestion(p, 'Tech', seen, rng); ids.push(r.question.id); seen = r.seen; }
  expect(new Set(ids).size).toBe(3);
  const again = pickQuestion(p, 'Tech', seen, rng);
  expect(again.question.category).toBe('Tech');
  expect(again.seen.filter(id => id.startsWith('t'))).toEqual([again.question.id]);
  expect(again.seen).toContain('c1');
});
test('validateTrivia catches bad items', () => {
  expect(validateTrivia([q('a', 'Tech'), q('a', 'Tech')]).length).toBeGreaterThan(0);
  expect(validateTrivia([q('a', 'Tech', { options: ['x', 'y'] as unknown as [string, string, string] })]).length).toBeGreaterThan(0);
  expect(validateTrivia([q('a', 'Tech', { answer: 3 as 0 })]).length).toBeGreaterThan(0);
  expect(validateTrivia([q('a', 'Tech', { fact: '' })]).length).toBeGreaterThan(0);
  expect(validateTrivia([q('a', 'Poetry')]).length).toBeGreaterThan(0);
  expect(validateTrivia([q('a', 'Tech')])).toEqual([]);
});
test('the bundled questions are valid', () => {
  expect(validateTrivia(bundled)).toEqual([]);
});
test('twenty questions per subject', () => {
  for (const c of TRIVIA_CATEGORIES) expect([c, bundled.filter(x => x.category === c).length]).toEqual([c, 20]);
});
test('answers are spread', () => {
  for (const c of TRIVIA_CATEGORIES) {
    const answers = bundled.filter(x => x.category === c).map(x => x.answer);
    for (const a of [0, 1, 2]) expect([c, a, answers.filter(v => v === a).length >= 5]).toEqual([c, a, true]);
  }
});
test('options are distinct and short', () => {
  for (const x of bundled) {
    expect([x.id, new Set(x.options).size]).toEqual([x.id, 3]);
    expect([x.id, x.options.every(o => o.length <= 40), x.question.length <= 140, x.fact.length <= 200]).toEqual([x.id, true, true, true]);
  }
});
