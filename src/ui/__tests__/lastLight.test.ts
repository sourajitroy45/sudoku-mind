import { enterSymbol, selectCell, type Game } from '../../game/game';
import { askLastLight } from '../../game/lastLight';
import type { TriviaQuestion } from '../../game/trivia';
import { clock, start } from '../../game/__tests__/helpers';
import { LAST_LIGHT, lastLightView } from '../lastLightView';

const pool: TriviaQuestion[] = [{ id: 'cr-03', category: 'Cricket', question: 'Q?', options: ['a', 'b', 'c'], answer: 1, fact: 'F.' }];
function outOfLives(): Game {
  let g = selectCell(start([0, 1, 2], true), 0, clock());
  for (const d of [5, 6, 7]) g = enterSymbol(g, d, clock()).game;
  return g;
}

test('Last Light copy', () => {
  expect(LAST_LIGHT.line).toBe('Your lives are spent. Answer one question true and a light returns.');
  expect(LAST_LIGHT.decline).toBe('Let the light fade');
});
test('the view shows the stored question while asking', () => {
  const g = askLastLight(outOfLives(), 'Cricket', 'cr-03', clock());
  expect(lastLightView(g, pool)).toEqual({ stage: 'asking', question: pool[0] });
  expect(lastLightView(g, null)).toEqual({ stage: 'loading' });
});
test('a stored question missing from the list shows the subjects again, and asking again works', () => {
  const g = askLastLight(outOfLives(), 'Cricket', 'gone-01', clock());
  expect(lastLightView(g, pool)).toEqual({ stage: 'choosing' });
  const again = askLastLight(g, 'Cricket', 'cr-03', clock());
  expect(again.lastLight).toEqual({ stage: 'asking', category: 'Cricket', questionId: 'cr-03' });
});
test('closed when Last Light is not waiting', () => {
  expect(lastLightView(start([0]), pool)).toEqual({ stage: 'closed' });
});
