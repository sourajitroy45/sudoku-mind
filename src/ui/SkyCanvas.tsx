import { useEffect, useState } from 'react';
import { CONSTELLATIONS } from '../content/constellations';
import type { Star } from '../game/sky';
import './sky.css';

const W = 1000;

/** viewBox height that matches the window's shape, so nothing is ever cropped off screen. */
function useSkyHeight(): number {
  const measure = () => Math.round((W * window.innerHeight) / Math.max(1, window.innerWidth));
  const [h, setH] = useState(measure);
  useEffect(() => {
    const onResize = () => setH(measure());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return h;
}

/** The night sky behind every screen: faint constellations plus the stars the player has relit. */
export function SkyCanvas({ stars = [], constellations = true }: { stars?: Star[]; constellations?: boolean }) {
  const H = useSkyHeight();
  return (
    <svg className="sky-canvas" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <defs>
        <radialGradient id="star-halo">
          <stop offset="0%" className="sky-halo-stop" stopOpacity="0.55" />
          <stop offset="100%" className="sky-halo-stop" stopOpacity="0" />
        </radialGradient>
      </defs>
      {constellations && (
        <g className="sky-constellations">
          {CONSTELLATIONS.map(c => (
            <g key={c.id}>
              {c.lines.map(([a, b], i) => (
                <line key={i} x1={c.points[a][0] * W} y1={c.points[a][1] * H} x2={c.points[b][0] * W} y2={c.points[b][1] * H} />
              ))}
              {c.points.map(([x, y], i) => <circle key={i} cx={x * W} cy={y * H} r={3.2} />)}
            </g>
          ))}
        </g>
      )}
      <g className="sky-stars">
        {stars.map((s, i) => {
          const r = (1.6 + s.magnitude * 0.9) * 2.6;
          return (
            <g key={s.id} className="sky-star" style={{ animationDelay: `${(i * 0.37) % 6}s` }}>
              <circle cx={s.x * W} cy={s.y * H} r={r * 2.2} fill="url(#star-halo)" />
              <circle cx={s.x * W} cy={s.y * H} r={r} className="sky-star-core" />
            </g>
          );
        })}
      </g>
    </svg>
  );
}
