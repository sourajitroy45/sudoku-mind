/** A decorative constellation: points in sky coordinates [0, 1] and lines joining point indices. */
export type Constellation = { id: string; points: [number, number][]; lines: [number, number][] };

type Shape = { points: [number, number][]; lines: [number, number][] };
const seq = (n: number): [number, number][] => Array.from({ length: n - 1 }, (_, i) => [i, i + 1]);

// Twelve hand-drawn shapes in a unit box. Learn (0.5) gives them names.
const SHAPES: Shape[] = [
  { points: [[0, 0.2], [0.25, 0.3], [0.45, 0.25], [0.65, 0.4], [0.7, 0.75], [1, 0.8], [0.95, 0.45]], lines: [...seq(6), [6, 3]] },
  { points: [[0.5, 0], [0.5, 0.5], [0.5, 1], [0, 0.45], [1, 0.55]], lines: [[0, 1], [1, 2], [3, 1], [1, 4]] },
  { points: [[0, 0.2], [0.25, 0.8], [0.5, 0.35], [0.75, 0.85], [1, 0.15]], lines: seq(5) },
  { points: [[0.1, 0.9], [0.5, 0.1], [0.9, 0.9], [0.5, 0.6], [0.25, 0.45]], lines: [[0, 1], [1, 2], [2, 0], [1, 3], [3, 4]] },
  { points: [[0.5, 0], [0.15, 0.4], [0.5, 0.7], [0.85, 0.4], [0.5, 1]], lines: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4]] },
  { points: [[0, 0.8], [0.2, 0.45], [0.45, 0.2], [0.7, 0.25], [0.9, 0.55], [1, 0.9]], lines: seq(6) },
  { points: [[0, 0], [1, 0], [0.5, 0.5], [0, 1], [1, 1]], lines: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 2]] },
  { points: [[0, 0.5], [0.2, 0.1], [0.4, 0.6], [0.6, 0.2], [0.8, 0.7], [1, 0.3]], lines: seq(6) },
  { points: [[0.15, 0.15], [0.85, 0.15], [0.85, 0.85], [0.15, 0.85], [0.5, 0.5]], lines: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [4, 2]] },
  { points: [[0.9, 0], [0.6, 0.15], [0.35, 0.35], [0.2, 0.65], [0.4, 0.95], [0.7, 0.85]], lines: seq(6) },
  { points: [[0, 0], [0.5, 0.45], [1, 0], [0.5, 1], [0.25, 0.75]], lines: [[0, 1], [1, 2], [1, 3], [3, 4]] },
  { points: [[0, 0.9], [0.1, 0.2], [0.35, 0.6], [0.5, 0.05], [0.65, 0.6], [0.9, 0.2], [1, 0.9]], lines: seq(7) },
];

// Spread over a 3 × 4 layout so they never overlap.
const COLS = [0.06, 0.39, 0.72], ROWS = [0.06, 0.3, 0.56, 0.8], W = 0.22, H = 0.12;
const round = (v: number) => Math.round(v * 1000) / 1000;

export const CONSTELLATIONS: Constellation[] = SHAPES.map((shape, i) => {
  const x0 = COLS[i % 3], y0 = ROWS[Math.floor(i / 3)];
  return {
    id: `c${i + 1}`,
    points: shape.points.map(([x, y]) => [round(x0 + x * W), round(y0 + y * H)] as [number, number]),
    lines: shape.lines,
  };
});
