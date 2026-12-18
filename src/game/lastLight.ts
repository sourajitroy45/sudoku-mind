import { finish, lastLightOpen, withEvent, type Clock, type Game } from './game';

export { lastLightOpen };

/**
 * The player picked a subject and was shown this question. While asking, only the sheet's
 * missing-question path (a question removed by an update) asks again; the UI never re-rolls otherwise.
 */
export function askLastLight(g: Game, category: string, questionId: string, clock: Clock): Game {
  if (g.status !== 'playing' || !lastLightOpen(g)) return g;
  return withEvent({ ...g, lastLight: { stage: 'asking', category, questionId } }, 'Revival Question Shown',
    { triviaCategory: category, questionId }, clock);
}

/** Right: one life returns (the clock restarts once the player is back at the chart). Wrong: the game is lost. */
export function answerLastLight(g: Game, correct: boolean, clock: Clock): Game {
  const ll = g.lastLight;
  if (g.status !== 'playing' || ll?.stage !== 'asking') return g;
  const asked = { triviaCategory: ll.category, questionId: ll.questionId };
  if (correct) {
    return withEvent({ ...g, livesLeft: 1, revived: true, lastLight: { stage: 'done' } }, 'Life Restored', asked, clock);
  }
  const failed = withEvent({ ...g, lastLight: { stage: 'done' } }, 'Revival Failed', { ...asked, answered: true }, clock);
  return finish(failed, 'lost', 'Game Lost', clock);
}

/** "Let the light fade": the game is lost without answering. */
export function declineLastLight(g: Game, clock: Clock): Game {
  const ll = g.lastLight;
  if (g.status !== 'playing' || !ll || !lastLightOpen(g)) return g;
  const asked = ll.stage === 'asking' ? { triviaCategory: ll.category, questionId: ll.questionId } : {};
  const failed = withEvent({ ...g, lastLight: { stage: 'done' } }, 'Revival Failed', { ...asked, answered: false }, clock);
  return finish(failed, 'lost', 'Game Lost', clock);
}

/** Back at the chart after a life returned: the clock runs again (no event; Life Restored marks the moment). */
export function resumeAfterLastLight(g: Game, clock: Clock): Game {
  if (g.status !== 'playing' || g.lastLight?.stage !== 'done' || g.runningSince !== null) return g;
  return { ...g, runningSince: clock.now };
}
