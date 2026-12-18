import { currentHint, glimmerText, lensText, revealLines, useHint, revealHint } from '../hints';
import { selectCell, enterSymbol } from '../game';
import { clock, start, acts } from './helpers';

test('glimmer points at a region', () => {
  const g = start([0, 1]);                       // row 0: two holes → hidden single / full house nearby
  const chain = currentHint(g)!;
  expect(glimmerText(chain, 9)).toMatch(/^Look at (row|column|box) \d\. (Where can a \d go\?|Something can be ruled out\.)$/);
  expect(lensText(chain, 9).length).toBeGreaterThan(10);
  expect(revealLines(chain, 9).at(-1)).toMatch(/^So row \d, column \d must be \d\.$/);
});
test('hint tiers lower starlight and break the streak', () => {
  let g = useHint(selectCell(start([0, 1]), 0, clock()), 'lens', clock());
  expect(acts(g).at(-1)).toBe('Hint: Lens');
  g = enterSymbol(g, 1, clock()).game;
  expect(g.events.at(-1)!.attrs).toMatchObject({ starlight: 5, hintTier: 'lens', streak: 0 });
});
test('reveal places the number for no starlight', () => {
  const g = revealHint(start([0, 1]), clock());
  expect(acts(g).slice(-2)).toEqual(['Hint: Reveal', 'Correct Entry']);
  expect(g.events.at(-1)!.attrs).toMatchObject({ deduction: 'revealed', revealed: true, starlight: 0 });
});
test('hints ignore the player\'s wrong entries', () => {
  let g = selectCell(start([0, 1, 9, 10]), 0, clock()); g = enterSymbol(g, 2, clock()).game;   // wrong entry left on the board
  const chain = currentHint(g)!;
  expect(chain.every(st => !st.evidenceCells.includes(0))).toBe(true);
  expect(chain.at(-1)!.placement).toBeDefined();
});
test('no hint on a finished or unsolvable board', () => {
  let g = selectCell(start([0]), 0, clock()); g = enterSymbol(g, 1, clock()).game;   // won
  expect(currentHint(g)).toBeNull();
  expect(revealHint(g, clock())).toBe(g);
});
