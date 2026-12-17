import { starsFromHistory } from '../sky';
import { CONSTELLATIONS } from '../../content/constellations';
const g = (id: string, status: string, level: string) => ({ id, status, level }) as never;

test('stars from 0.2 history records', () => {
  const stars = starsFromHistory([g('sm-a', 'won', 'EASY'), g('sm-b', 'lost', 'HARD'), g('sm-c', 'won', 'EXPERT')]);
  expect(stars.map(s => [s.id, s.magnitude])).toEqual([['sm-a', 1], ['sm-c', 4]]);
});
test('stars are deterministic, bounded and order-independent', () => {
  const many = Array.from({ length: 500 }, (_, i) => g(`sm-${i}`, 'won', 'MEDIUM'));
  const a = starsFromHistory(many), b = starsFromHistory([...many].reverse());
  expect(b).toEqual(a);
  expect(a.every(s => s.x >= 0.04 && s.x <= 0.96 && s.y >= 0.04 && s.y <= 0.96)).toBe(true);
  expect(new Set(a.map(s => `${s.x.toFixed(3)},${s.y.toFixed(3)}`)).size).toBeGreaterThan(450);
});
test('twelve well-formed constellations', () => {
  expect(CONSTELLATIONS.map(c => c.id)).toEqual(Array.from({ length: 12 }, (_, i) => `c${i + 1}`));
  for (const c of CONSTELLATIONS) {
    expect(c.points.length).toBeGreaterThanOrEqual(4); expect(c.points.length).toBeLessThanOrEqual(8);
    expect(c.points.flat().every(v => v >= 0 && v <= 1)).toBe(true);
    expect(c.lines.flat().every(i => i >= 0 && i < c.points.length)).toBe(true);
  }
});
