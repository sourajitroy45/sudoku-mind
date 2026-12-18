import { useEffect, useRef } from 'react';
import type { Level } from '../engine/types';
import { LESSON_BONUS } from '../game/score';
import { Burst } from './Burst';
import { ConstellationArt } from './ConstellationArt';
import { litLine, suggestionLine } from './copy';
import './constellations.css';

/** Winning a trial: the constellation draws itself in. Any tap dismisses it. */
export function ConstellationLit({ n, name, suggestion, onClose }: { n: number; name: string; suggestion: Level | null; onClose: () => void }) {
  const ok = useRef<HTMLButtonElement>(null);
  useEffect(() => { ok.current?.focus(); }, []);
  return (
    <div className="levelup cons-lit" role="dialog" aria-modal="true" aria-label={litLine(name)} onClick={onClose}>
      <Burst />
      <ConstellationArt n={n} lit draw className="cons-lit-art" />
      <p className="levelup-eyebrow">Constellation lit</p>
      <p className="levelup-title"><span className="accent">{litLine(name)}</span></p>
      <p className="cons-lit-bonus">+{LESSON_BONUS} Starlight</p>
      {suggestion && <p className="cons-lit-suggest">{suggestionLine(suggestion)}</p>}
      <button ref={ok} type="button" className="btn">Continue</button>
    </div>
  );
}
