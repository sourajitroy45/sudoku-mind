import type { Game } from '../game/game';
import type { TriviaQuestion } from '../game/trivia';

export const LAST_LIGHT = {
  title: 'Last Light',
  line: 'Your lives are spent. Answer one question true and a light returns.',
  choose: 'Choose a subject',
  decline: 'Let the light fade',
  right: 'A light returns.',
  wrong: 'The light fades.',
  back: 'Back to the chart',
  see: 'See the chart',
} as const;

export type LastLightView =
  | { stage: 'closed' }
  | { stage: 'loading' }
  | { stage: 'choosing' }
  | { stage: 'asking'; question: TriviaQuestion };

/**
 * What the Last Light sheet shows for a game. A stored question that is no longer in the list
 * (changed in an update) shows the subjects again, so the player isn't stuck.
 */
export function lastLightView(g: Pick<Game, 'lastLight' | 'status'>, pool: TriviaQuestion[] | null): LastLightView {
  const ll = g.lastLight;
  if (g.status !== 'playing' || !ll || ll.stage === 'done') return { stage: 'closed' };
  if (ll.stage === 'choosing') return { stage: 'choosing' };
  if (!pool) return { stage: 'loading' };
  const question = pool.find(q => q.id === ll.questionId);
  return question ? { stage: 'asking', question } : { stage: 'choosing' };
}
