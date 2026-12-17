import { useState } from 'react';
import type { Level, Size } from '../engine/types';
import { LEVELS, PLAY_SIZES } from '../game/modes';
import { LEVEL_LABEL, LOAD_ERROR, SIZE_NAME, levelHint } from './copy';
import type { Go } from './route';
import { SkyCanvas } from './SkyCanvas';
import { startGame } from './startGame';
import { useStore } from './store';

/** Open Sky: free play at any size and level. */
export function PlayPicker({ go }: { go: Go }) {
  const { kv, settings, setSettings } = useStore();
  const [size, setSize] = useState<Size>(settings.lastSize);
  const [level, setLevel] = useState<Level>(settings.lastLevel);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const start = async () => {
    setBusy(true);
    setError(false);
    try {
      const game = await startGame(kv, settings, size, level);
      setSettings({ ...settings, lastSize: size, lastLevel: level });
      go({ name: 'game', id: game.id });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SkyCanvas constellations={false} />
      <main className="screen picker">
        <header className="hud">
          <button className="hud-back" onClick={() => go({ name: 'home' })} aria-label="Back to The Sky">◀</button>
          <h1 className="hud-title">Open Sky</h1>
          <span className="hud-id" />
        </header>
        <p className="picker-intro">Choose a chart. Every one you set right relights a star.</p>
        <section className="pick-group" aria-label="Board">
          <h2 className="pick-label">Board</h2>
          <div className="seg">
            {PLAY_SIZES.map(s => (
              <button key={s} className={`seg-btn ${s === size ? 'on' : ''}`} aria-pressed={s === size} onClick={() => setSize(s)}>
                <span className="seg-name">{SIZE_NAME[s]}</span>
                <span className="seg-size">{s}×{s}</span>
              </button>
            ))}
          </div>
        </section>
        <section className="pick-group" aria-label="Level">
          <h2 className="pick-label">Level</h2>
          <div className="levels">
            {LEVELS.map(l => (
              <button key={l} className={`level-btn ${l === level ? 'on' : ''}`} aria-pressed={l === level} onClick={() => setLevel(l)}>
                <span className="level-name">{LEVEL_LABEL[l]}</span>
                <span className="level-hint">{levelHint(size, l)}</span>
              </button>
            ))}
          </div>
        </section>
        {error && <p className="load-error" role="alert">{LOAD_ERROR}</p>}
        <button className="btn start" onClick={start} disabled={busy}>{busy ? 'Opening…' : 'Start'}</button>
      </main>
    </>
  );
}
