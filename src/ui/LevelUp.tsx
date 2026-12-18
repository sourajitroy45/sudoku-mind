import { useEffect, useRef } from 'react';
import { Burst } from './Burst';

/** The full-screen rank-up moment. Any tap dismisses it. */
export function LevelUp({ rank, onClose }: { rank: string; onClose: () => void }) {
  const ok = useRef<HTMLButtonElement>(null);
  useEffect(() => { ok.current?.focus(); }, []);
  const article = /^[AEIOU]/.test(rank) ? 'an' : 'a';
  return (
    <div className="levelup" role="dialog" aria-modal="true" aria-label={`You are now ${article} ${rank}`} onClick={onClose}>
      <Burst />
      <span className="star-rise levelup-star" aria-hidden="true">✦</span>
      <p className="levelup-eyebrow">New rank</p>
      <p className="levelup-title">You are now {article} <span className="accent">{rank}</span></p>
      <button ref={ok} type="button" className="btn">Continue</button>
    </div>
  );
}
