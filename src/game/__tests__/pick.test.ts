import { pickPuzzle } from '../pick';
import type { PuzzleRecord } from '../../engine/types';
const P = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `m-${i}` }) as PuzzleRecord);

test('pack cycles without immediate repeat', () => {
  const pack = P(3); const played = ['m-0', 'm-1', 'm-2', 'gone-9'];
  const r = pickPuzzle(pack, played, () => 0);
  expect(r.newCycle).toBe(true); expect(r.record.id).not.toBe('m-2');
  expect(pickPuzzle(pack, ['m-0', 'gone-9'], () => 0).record.id).not.toBe('m-0');
});
