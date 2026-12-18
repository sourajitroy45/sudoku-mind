import { useEffect, useRef } from 'react';
import { CONSTELLATIONS } from '../content/constellations';
import { ambientStars, splitLayers, type Star } from '../game/sky';
import './stars.css';

const LAYERS = 4;
const AMBIENT = ambientStars(90, 20261217).map((s, i) => ({ ...s, id: `a${i}` }));

type Dot = { id: string; x: number; y: number };

function draw(canvas: HTMLCanvasElement, ambient: { x: number; y: number; size: number }[], mine: Star[]) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth, h = window.innerHeight;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);
  for (const s of ambient) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.size, 0, Math.PI * 2); ctx.fill();
  }
  for (const s of mine) {
    const r = 1.2 + s.magnitude * 0.45, x = s.x * w, y = s.y * h;
    const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 5);
    halo.addColorStop(0, 'rgba(94,242,220,0.45)'); halo.addColorStop(1, 'rgba(94,242,220,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y, r * 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#E9FFFB'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
}

/**
 * Ambient stars plus the player's relit stars, drawn once into four stacked canvases whose CSS
 * opacity twinkles on different delays (no per-frame redraws). Fresh stars get a one-off fade-in layer.
 */
export function StarLayers({ stars, fresh = [], lit = [] }: { stars: Star[]; fresh?: string[]; lit?: number[] }) {
  const refs = useRef<(HTMLCanvasElement | null)[]>([]);
  const freshRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const freshSet = new Set(fresh);
    const steady = stars.filter(s => !freshSet.has(s.id));
    const mineByLayer = splitLayers(steady, LAYERS);
    const ambientByLayer = splitLayers<Dot & { size: number }>(AMBIENT, LAYERS);
    const paint = () => {
      refs.current.forEach((c, i) => c && draw(c, ambientByLayer[i], mineByLayer[i]));
      if (freshRef.current) draw(freshRef.current, [], stars.filter(s => freshSet.has(s.id)));
    };
    paint();
    window.addEventListener('resize', paint);
    return () => window.removeEventListener('resize', paint);
  }, [stars, fresh]);

  return (
    <div className="star-layers" aria-hidden="true">
      {Array.from({ length: LAYERS }, (_, i) => (
        <canvas key={i} ref={el => { refs.current[i] = el; }} className={`star-layer l${i}`} />
      ))}
      <canvas ref={freshRef} className={`star-layer fresh ${fresh.length ? 'on' : ''}`} />
      {lit.length > 0 && (
        <svg className="sky-constellations" viewBox="0 0 1 1" preserveAspectRatio="none">
          {lit.map(n => {
            const c = CONSTELLATIONS[n - 1];
            return (
              <g key={n}>
                {c.lines.map(([a, b], i) => <line key={i} x1={c.points[a][0]} y1={c.points[a][1]} x2={c.points[b][0]} y2={c.points[b][1]} />)}
                {c.points.map(([x, y], i) => <line key={`d${i}`} className="dot" x1={x} y1={y} x2={x} y2={y} />)}
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
