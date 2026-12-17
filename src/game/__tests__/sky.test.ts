import { starsFromHistory, ringProgress, starsToAnimate, splitLayers, newestWinIds, ambientStars } from '../sky';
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

test('ring counts toward the next ten', () => {
  expect(ringProgress(0)).toEqual({ fraction: 0, next: 10, remaining: 10 });
  expect(ringProgress(42)).toEqual({ fraction: 0.2, next: 50, remaining: 8 });
  expect(ringProgress(50)).toEqual({ fraction: 0, next: 60, remaining: 10 });
});
test('first view after upgrade animates no stars', () => {
  expect(starsToAnimate(42, null)).toBe(0);
  expect(starsToAnimate(42, 40)).toBe(2);
  expect(starsToAnimate(40, 42)).toBe(0);
});
test('stars split evenly and deterministically across layers', () => {
  const stars = Array.from({ length: 400 }, (_, i) => ({ id: `sm-20261217-${String(i).padStart(6, '0')}-ab${i % 10}c` }));
  const layers = splitLayers(stars);
  expect(layers).toHaveLength(4);
  expect(layers.flat()).toHaveLength(400);
  layers.forEach(l => expect(l.length).toBeGreaterThan(70));
  expect(splitLayers([...stars].reverse()).map(l => l.length)).toEqual(layers.map(l => l.length));
});
test('newest wins and ambient stars', () => {
  const h = [{ id: 'a', status: 'won', finishedAt: 1 }, { id: 'b', status: 'lost', finishedAt: 3 }, { id: 'c', status: 'won', finishedAt: 2 }] as never[];
  expect(newestWinIds(h, 1)).toEqual(['c']);
  expect(ambientStars(50, 7)).toEqual(ambientStars(50, 7));
  expect(ambientStars(50, 7).every(s => s.x >= 0 && s.x <= 1 && s.y >= 0 && s.y <= 1)).toBe(true);
});
