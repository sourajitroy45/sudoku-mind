import { useCallback, useEffect, useState } from 'react';
import { abandon, progress, timeSoFar, type Game } from '../game/game';
import { listSaved, saveGame } from '../storage/repo';
import { modeLabel } from './copy';
import { formatTime } from './format';
import type { Go } from './route';
import { nowClock } from './startGame';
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
    <main className="screen picker">
      <header className="hud">
        <button className="hud-back" onClick={() => go({ name: 'home' })} aria-label="Back to title">◀</button>
        <span className="pixel glow hud-title">SAVED GAMES</span>
        <span className="hud-id" />
      </header>
      {games && games.length === 0 && (
        <div className="center empty">
          <p className="mono dim">No unfinished games.</p>
          <button className="btn" onClick={() => go({ name: 'play' })}>PLAY</button>
        </div>
      )}
      <ul className="saved-list">
        {games?.map(g => (
          <li key={g.id} className="saved-row">
            <button className="saved-open" onClick={() => go({ name: 'game', id: g.id })}>
              <span className="pixel saved-mode">{modeLabel(g.size, g.level)}</span>
              <span className="mono saved-meta">
                {formatTime(timeSoFar(g))} · {Math.round(progress(g) * 100)}% filled · {lastPlayed(g)}
              </span>
            </button>
            <button className="saved-del" onClick={() => setConfirm(g)} aria-label={`Delete ${modeLabel(g.size, g.level)} game`}>✕</button>
          </li>
        ))}
      </ul>
      {confirm && (
        <div className="overlay" role="dialog" aria-label="Delete game?">
          <p className="pixel glow">DELETE?</p>
          <p className="mono dim">Delete this game? It counts as a loss.</p>
          <button className="btn" onClick={() => remove(confirm)}>DELETE</button>
          <button className="btn ghost" onClick={() => setConfirm(null)}>KEEP IT</button>
        </div>
      )}
    </main>
  );
}
