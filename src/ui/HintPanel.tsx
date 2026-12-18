import { useEffect, useRef } from 'react';

/** Glimmer and Lens: a glass card in the message slot, under the board. */
export function HintPanel({ tier, text }: { tier: 'glimmer' | 'lens'; text: string }) {
  return (
    <p className="hint-panel" role="status" aria-live="polite">
      <span className="hint-tier">{tier === 'glimmer' ? 'Glimmer' : 'Lens'}</span>{text}
    </p>
  );
}

/** Reveal: the reasoning chain, one short line per step, in a sheet over the keypad. */
export function RevealSheet({ lines, onClose }: { lines: string[]; onClose: () => void }) {
  const ok = useRef<HTMLButtonElement>(null);
  useEffect(() => { ok.current?.focus(); }, []);
  return (
    <section className="sheet" role="dialog" aria-label="How Orrin found it">
      <p className="sheet-eyebrow">Reveal · how Orrin found it</p>
      <ol className="reveal-lines">{lines.map((l, i) => <li key={i}>{l}</li>)}</ol>
      <button ref={ok} className="btn" onClick={onClose}>Got it</button>
    </section>
  );
}
