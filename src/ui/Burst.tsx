import { useEffect, useState } from 'react';

const DOTS = 24;

/** A one-off ring of light particles for a win; removes itself after 900 ms. Decorative only. */
export function Burst() {
  const [on, setOn] = useState(true);
  useEffect(() => { const t = window.setTimeout(() => setOn(false), 900); return () => window.clearTimeout(t); }, []);
  if (!on) return null;
  return (
    <span className="burst" aria-hidden="true">
      {Array.from({ length: DOTS }, (_, i) => {
        const a = (i / DOTS) * Math.PI * 2, d = 70 + (i % 3) * 22;
        return <i key={i} style={{ ['--dx' as string]: `${Math.cos(a) * d}px`, ['--dy' as string]: `${Math.sin(a) * d}px`, animationDelay: `${(i % 4) * 25}ms` }} />;
      })}
    </span>
  );
}
