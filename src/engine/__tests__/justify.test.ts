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

test('a wrong user entry on the board cannot help "prove" a wrong digit', async () => {
  const { parseGrid } = await import('../grid');
  // v0.1 pack puzzle arc-E-001, inlined so the test doesn't depend on pack contents.
  const p = {
    puzzle: '5.6.1..79.......1.......64..2.93...1....6.....892.......5.48.....8..63..4.23...6.',
    solution: '536412879847693215291587643624935781753861492189274536365148927918726354472359168',
  };
  const solution = parseGrid(p.solution);
  const board = parseGrid(p.puzzle);
  expect(board[1]).toBe(0); expect(solution[1]).not.toBe(4); expect(solution[3]).not.toBe(8);
  board[1] = 4; // wrong, but conflicts with nothing
  expect(justify(board, 3, 8, [...SINGLES], solution)).toBeNull();
  expect(nextStepChain(board, [...SINGLES], solution)!.at(-1)!.placement)
    .toSatisfy((pl: { cell: number; digit: number }) => solution[pl.cell] === pl.digit);
});
