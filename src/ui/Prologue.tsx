import { useState } from 'react';
import { PROLOGUE } from './copy';
import { SkyCanvas } from './SkyCanvas';
import './story.css';

/** Orrin's four-card origin story. BEGIN or SKIP both finish it. */
export function Prologue({ onDone }: { onDone: () => void }) {
  const [card, setCard] = useState(0);
  const last = card === PROLOGUE.length - 1;
  return (
    <>
    <SkyCanvas />
    <main className="screen prologue" aria-label="Prologue">
      <div className="prologue-body">
        <p className="prologue-speaker">Orrin · Keeper of the Observatory</p>
        <p key={card} className="prologue-text title-serif" aria-live="polite">{PROLOGUE[card]}</p>
        <div className="prologue-dots" aria-hidden="true">
          {PROLOGUE.map((_, i) => <span key={i} className={i === card ? 'on' : ''} />)}
        </div>
      </div>
      <div className="prologue-actions">
        {!last && <button className="btn ghost" onClick={onDone}>Skip</button>}
        <button className="btn" onClick={() => (last ? onDone() : setCard(card + 1))}>{last ? 'Begin' : 'Next'}</button>
      </div>
    </main>
    </>
  );
}
