import { useState } from 'react';
import type { Level, Size } from '../engine/types';
import { LEVELS, PLAY_SIZES } from '../game/modes';
import { LEVEL_LABEL } from './format';
import type { Go } from './route';
import { startGame } from './startGame';
import { useStore } from './store';

const LEVEL_HINT: Record<Level, string> = {
  EASY: 'Hidden singles: scan for where a digit must go',
  MEDIUM: 'Naked singles: a cell with only one digit left',
  HARD: 'Pairs and box/line reductions',
  EXPERT: 'Triples and X-Wing',
};

export function PlayPicker({ go }: { go: Go }) {
  const { kv, settings, setSettings } = useStore();
  const [size, setSize] = useState<Size>(settings.lastSize);
  const [level, setLevel] = useState<Level>(settings.lastLevel);
  const [busy, setBusy] = useState(false);

  const start = async () => {
    setBusy(true);
    try {
      const game = await startGame(kv, settings, size, level);
      setSettings({ ...settings, lastSize: size, lastLevel: level });
      go({ name: 'game', id: game.id });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="screen picker">
      <header className="hud">
        <button className="hud-back" onClick={() => go({ name: 'home' })} aria-label="Back to title">◀</button>
        <span className="pixel glow hud-title">PLAY</span>
        <span className="hud-id" />
      </header>
      <section className="pick-group" aria-label="Board size">
        <h2 className="pixel pick-label">BOARD</h2>
        <div className="seg">
          {PLAY_SIZES.map(s => (
            <button key={s} className={`seg-btn mono ${s === size ? 'on' : ''}`} aria-pressed={s === size} onClick={() => setSize(s)}>
              {s}×{s}
            </button>
          ))}
        </div>
      </section>
      <section className="pick-group" aria-label="Level">
        <h2 className="pixel pick-label">LEVEL</h2>
        <div className="levels">
          {LEVELS.map(l => (
            <button key={l} className={`level-btn ${l === level ? 'on' : ''}`} aria-pressed={l === level} onClick={() => setLevel(l)}>
              <span className="pixel">{LEVEL_LABEL[l].toUpperCase()}</span>
              <span className="mono level-hint">{LEVEL_HINT[l]}</span>
            </button>
          ))}
        </div>
      </section>
      <button className="btn start" onClick={start} disabled={busy}>{busy ? 'LOADING…' : 'START'}</button>
    </main>
  );
}
