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
