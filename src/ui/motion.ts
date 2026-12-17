/** Screen-to-screen animation via the View Transitions API, with a plain fallback. */

type TransitionDoc = { startViewTransition?: unknown };

/** True when the browser supports view transitions and the player hasn't asked for reduced motion. */
export function canTransition(doc: TransitionDoc | undefined, reducedMotion: boolean): boolean {
  return !reducedMotion && typeof doc?.startViewTransition === 'function';
}

const prefersReduced = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Runs `update` (which must change the DOM synchronously) inside a view transition when possible. */
export function runTransition(update: () => void, env: { doc?: Document; reduced?: boolean } = {}): void {
  const doc = env.doc ?? (typeof document === 'undefined' ? undefined : document);
  const reduced = env.reduced ?? prefersReduced();
  if (doc && canTransition(doc as TransitionDoc, reduced)) {
    (doc as Document & { startViewTransition(cb: () => void): unknown }).startViewTransition(update);
  } else {
    update();
  }
}
