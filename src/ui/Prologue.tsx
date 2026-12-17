import { useState } from 'react';
import { PROLOGUE } from './copy';
import './story.css';

/** Orrin's four-card origin story in a glass card over the aurora. Begin or Skip both finish it. */
export function Prologue({ onDone }: { onDone: () => void }) {
  const [card, setCard] = useState(0);
  const last = card === PROLOGUE.length - 1;
  return (
    <main className="screen prologue" aria-label="Prologue">
      <div className="glass prologue-card">
        <div className="orrin" aria-hidden="true"><span className="orrin-orb" /><span className="orrin-ring" /></div>
        <p className="prologue-speaker">Orrin · Keeper of the Observatory</p>
        <div className="prologue-live" aria-live="polite">
          <p key={card} className="prologue-text">{PROLOGUE[card]}</p>
        </div>
        <div className="prologue-dots" aria-hidden="true">
          {PROLOGUE.map((_, i) => <span key={i} className={i === card ? 'on' : ''} />)}
        </div>
      </div>
      <div className="prologue-actions">
        {!last && <button className="btn ghost" onClick={onDone}>Skip</button>}
        <button className="btn" onClick={() => (last ? onDone() : setCard(card + 1))}>{last ? 'Begin' : 'Next'}</button>
      </div>
    </main>
  );
}
