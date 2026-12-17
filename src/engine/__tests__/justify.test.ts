import { justify, nextStepChain } from '../justify';
import { SOLVED, withHoles } from './fixtures';
const g = withHoles([0, 1, 9, 10]);
const SINGLES = ['fullHouse', 'hiddenSingleBox', 'hiddenSingleLine', 'nakedSingle'] as const;

test('justified by unlocked technique', () => {
  const chain = justify(g, 0, 1, ['nakedSingle'])!;
  expect(chain).toHaveLength(1);
  expect(chain[0]).toMatchObject({ technique: 'nakedSingle', placement: { cell: 0, digit: 1 } });
});
test('locked technique → null', () => expect(justify(g, 0, 1, ['fullHouse'])).toBeNull());
test('wrong digit → null', () => expect(justify(g, 0, 2, [...SINGLES])).toBeNull());
test('filled cell → null', () => expect(justify(g, 2, SOLVED[2], [...SINGLES])).toBeNull());
test('nextStepChain gives the easiest placement', () => {
  const chain = nextStepChain(g, [...SINGLES])!;
  expect(chain.at(-1)!.technique).toBe('hiddenSingleBox');
});
