import { useEffect, useState } from 'react';
import { timeSoFar, type Game } from '../game/game';
import { listSaved } from '../storage/repo';
import { modeLabel } from './copy';
import { formatTime } from './format';
import type { Go } from './route';
import { useStore } from './store';

export function Home({ go }: { go: Go }) {
  const { kv } = useStore();
  const [saved, setSaved] = useState<Game[]>([]);
  useEffect(() => { void listSaved(kv).then(setSaved); }, [kv]);
  const latest = saved[0];

  return (
    <main className="screen center hub">
      <h1 className="pixel glow pulse title">SUDOKU<br />MIND</h1>
      <p className="pixel blink press">PRESS START</p>
      <nav className="menu">
        <button className="btn" onClick={() => go({ name: 'play' })}>PLAY</button>
        {latest && (
          <button className="btn ghost continue" onClick={() => go({ name: 'game', id: latest.id })}>
            CONTINUE
            <span className="mono sub">{modeLabel(latest.size, latest.level)} · {formatTime(timeSoFar(latest))}</span>
          </button>
        )}
        {saved.length > 0 && (
          <button className="btn ghost" onClick={() => go({ name: 'saved' })}>SAVED GAMES ({saved.length})</button>
        )}
        <button className="btn ghost" onClick={() => go({ name: 'settings' })}>SETTINGS</button>
      </nav>
      <footer className="mono dim foot">v{__APP_VERSION__}</footer>
    </main>
  );
}
