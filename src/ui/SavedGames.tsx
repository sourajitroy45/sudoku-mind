import { useCallback, useEffect, useState } from 'react';
import { abandon, progress, timeSoFar, type Game } from '../game/game';
import { listSaved, saveGame } from '../storage/repo';
import { modeLabel } from './copy';
import { formatTime } from './format';
import type { Go } from './route';
import { nowClock } from './startGame';
import { SkyCanvas } from './SkyCanvas';
import { useStore } from './store';

const lastPlayed = (g: Game) =>
  new Date(g.events[g.events.length - 1]?.at ?? g.startedAt)
    .toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function SavedGames({ go }: { go: Go }) {
  const { kv } = useStore();
  const [games, setGames] = useState<Game[] | null>(null);
  const [confirm, setConfirm] = useState<Game | null>(null);
  const reload = useCallback(() => listSaved(kv).then(setGames), [kv]);
  useEffect(() => { void reload(); }, [reload]);

  const remove = async (g: Game) => {
    setConfirm(null);
    await saveGame(kv, abandon(g, nowClock()));
    await reload();
  };

  return (
    <>
    <SkyCanvas constellations={false} />
    <main className="screen picker">
      <header className="hud">
        <button className="hud-back" onClick={() => go({ name: 'home' })} aria-label="Back to The Sky">◀</button>
        <h1 className="hud-title">Saved Charts</h1>
        <span className="hud-id" />
      </header>
      {games && games.length === 0 && (
        <div className="center empty">
          <p className="dim">No unfinished charts.</p>
          <button className="btn" onClick={() => go({ name: 'play' })}>Open Sky</button>
        </div>
      )}
      <ul className="saved-list">
        {games?.map(g => (
          <li key={g.id} className="saved-row">
            <button className="saved-open" onClick={() => go({ name: 'game', id: g.id })}>
              <span className="saved-mode">{modeLabel(g.size, g.level)}</span>
              <span className="saved-meta">
                {formatTime(timeSoFar(g))} · {Math.round(progress(g) * 100)}% filled · {lastPlayed(g)}
              </span>
            </button>
            <button className="saved-del" onClick={() => setConfirm(g)} aria-label={`Delete ${modeLabel(g.size, g.level)} chart`}>✕</button>
          </li>
        ))}
      </ul>
      {confirm && (
        <div className="overlay" role="dialog" aria-label="Delete chart?">
          <p className="title-serif overlay-title">Delete this chart?</p>
          <p className="dim">Delete this chart? It counts as a loss.</p>
          <button className="btn" onClick={() => remove(confirm)}>Delete</button>
          <button className="btn ghost" onClick={() => setConfirm(null)}>Keep it</button>
        </div>
      )}
    </main>
    </>
  );
}
