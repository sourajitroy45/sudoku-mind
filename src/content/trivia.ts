import type { TriviaQuestion } from '../game/trivia';

/** The question list is its own chunk, loaded when Last Light first needs it. */
export const loadTrivia = (): Promise<TriviaQuestion[]> =>
  import('./trivia.json').then(m => m.default as TriviaQuestion[]);
