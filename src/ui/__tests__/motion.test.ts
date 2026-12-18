import { canTransition, runTransition } from '../motion';
test('navigates without a transition when unsupported or reduced', () => {
  expect(canTransition(undefined, false)).toBe(false);
  expect(canTransition({}, false)).toBe(false);
  expect(canTransition({ startViewTransition: () => {} }, true)).toBe(false);
  expect(canTransition({ startViewTransition: () => {} }, false)).toBe(true);
  let ran = 0; runTransition(() => { ran++; }, { doc: {} as Document, reduced: false }); expect(ran).toBe(1);
  let via = 0; const doc = { startViewTransition: (f: () => void) => { via++; f(); } } as unknown as Document;
  runTransition(() => { ran++; }, { doc, reduced: false }); expect([via, ran]).toEqual([1, 2]);
});
test('a skipped transition is caught, not left as an unhandled rejection', () => {
  let handled = 0;
  const ready = { then: (_ok?: unknown, bad?: unknown) => { if (bad) handled++; return ready; }, catch: () => { handled++; return ready; } };
  const doc = { startViewTransition: (f: () => void) => { f(); return { ready, finished: Promise.resolve(), updateCallbackDone: Promise.resolve() }; } } as unknown as Document;
  runTransition(() => {}, { doc, reduced: false });
  expect(handled).toBe(1);
});
