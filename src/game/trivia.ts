/** The six Last Light (and, from 0.6, Comet and Archive) subjects, in display order. */
export const TRIVIA_CATEGORIES = ['Tech', 'Business', 'Stand-up Comedy', 'The Office (US)', 'Cricket', 'Geography'] as const;
export type TriviaCategory = (typeof TRIVIA_CATEGORIES)[number];

export type TriviaQuestion = {
  id: string; category: TriviaCategory; question: string;
  options: [string, string, string]; answer: 0 | 1 | 2; fact: string;
};

/**
 * A question from `category` the player hasn't seen, and the new seen list. When the subject is used
 * up, its ids are dropped from `seen` first, so it reshuffles while other subjects keep their history.
 */
export function pickQuestion(pool: TriviaQuestion[], category: string, seen: string[], rng: () => number): { question: TriviaQuestion; seen: string[] } {
  const inCategory = pool.filter(q => q.category === category);
  if (inCategory.length === 0) throw new Error(`No questions for ${category}`);
  let base = seen;
  let unseen = inCategory.filter(q => !seen.includes(q.id));
  if (unseen.length === 0) {
    const ids = new Set(inCategory.map(q => q.id));
    base = seen.filter(id => !ids.has(id));
    unseen = inCategory;
  }
  const question = unseen[Math.min(unseen.length - 1, Math.floor(rng() * unseen.length))];
  return { question, seen: [...base, question.id] };
}

/** Problems with a question list (empty when it is valid). */
export function validateTrivia(pool: TriviaQuestion[]): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const q of pool) {
    const at = q.id || '(no id)';
    if (!q.id) errors.push('missing id');
    else if (ids.has(q.id)) errors.push(`${at}: duplicate id`);
    ids.add(q.id);
    if (!(TRIVIA_CATEGORIES as readonly string[]).includes(q.category)) errors.push(`${at}: unknown category ${q.category}`);
    if (!q.question?.trim()) errors.push(`${at}: empty question`);
    if (!Array.isArray(q.options) || q.options.length !== 3 || q.options.some(o => !o?.trim())) errors.push(`${at}: needs three answers`);
    if (![0, 1, 2].includes(q.answer)) errors.push(`${at}: answer must be 0, 1 or 2`);
    if (!q.fact?.trim()) errors.push(`${at}: empty fact`);
  }
  return errors;
}
