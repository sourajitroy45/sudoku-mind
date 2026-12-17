import { useEffect, useState } from 'react';
import { timeSoFar, type Game } from '../game/game';
import { starsFromHistory, type Star } from '../game/sky';
import { listHistory, listSaved } from '../storage/repo';
import { modeLabel } from './copy';
import { formatTime } from './format';
import type { Go } from './route';
import { SkyCanvas } from './SkyCanvas';
import { useStore } from './store';

/** The Sky: your relit stars over the dark constellations, and the way into everything else. */
export function Home({ go }: { go: Go }) {
  const { kv, persistent } = useStore();
  const [saved, setSaved] = useState<Game[]>([]);
  const [stars, setStars] = useState<Star[]>([]);
  useEffect(() => {
    void listSaved(kv).then(setSaved);
    void listHistory(kv).then(h => setStars(starsFromHistory(h)));
  }, [kv]);
  const latest = saved[0];
  const count = stars.length;

  return (
    <>
      <SkyCanvas stars={stars} />
      <main className="screen sky-home">
        <header className="sky-head">
          <h1 className="title-serif sky-title">Sudoku Mind</h1>
          <p className="sky-sub">The Quiet Observatory</p>
          <p className="sky-count">{count ? `${count} star${count === 1 ? '' : 's'} relit` : 'Your first star is waiting'}</p>
          <p className="sky-caption">Orrin will teach you these soon</p>
        </header>
        <div className="sky-menu">
          {!persistent && <p className="sky-warn">This browser is blocking storage, so progress won't be saved.</p>}
          {latest && (
            <button className="btn sky-continue" onClick={() => go({ name: 'game', id: latest.id })}>
              Continue
              <span className="sub">{modeLabel(latest.size, latest.level)} · {formatTime(timeSoFar(latest))}</span>
            </button>
          )}
          <button className={`btn ${latest ? 'ghost' : ''}`} onClick={() => go({ name: 'play' })}>Open Sky</button>
          {saved.length > 0 && (
            <button className="btn ghost" onClick={() => go({ name: 'saved' })}>Saved Charts ({saved.length})</button>
          )}
          <button className="btn ghost" onClick={() => go({ name: 'settings' })}>Settings</button>
          <footer className="sky-foot">v{__APP_VERSION__}</footer>
        </div>
      </main>
    </>
  );
}
