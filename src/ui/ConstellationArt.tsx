import { CONSTELLATIONS } from '../content/constellations';

/** A constellation's outline, scaled to fill its box. `lit` glows; `draw` animates the lines in. */
export function ConstellationArt({ n, lit, draw = false, className = '' }: { n: number; lit: boolean; draw?: boolean; className?: string }) {
  const c = CONSTELLATIONS[n - 1];
  const xs = c.points.map(p => p[0]), ys = c.points.map(p => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  const w = Math.max(...xs) - x0 || 1, h = Math.max(...ys) - y0 || 1;
  const k = 80 / Math.max(w, h);
  const pt = ([x, y]: [number, number]) => [10 + (x - x0) * k + (80 - w * k) / 2, 10 + (y - y0) * k + (80 - h * k) / 2];
  const pts = c.points.map(pt);
  return (
    <svg className={`constellation ${lit ? 'lit' : ''} ${draw ? 'draw' : ''} ${className}`} viewBox="0 0 100 100" aria-hidden="true">
      {c.lines.map(([a, b], i) => (
        <line key={i} x1={pts[a][0]} y1={pts[a][1]} x2={pts[b][0]} y2={pts[b][1]} pathLength={1} style={{ animationDelay: `${i * 120}ms` }} />
      ))}
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={lit ? 3.2 : 2.4} style={{ animationDelay: `${i * 90}ms` }} />)}
    </svg>
  );
}
