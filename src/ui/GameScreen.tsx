import { useCallback, useEffect, useRef, useState } from 'react';
import { digitOf } from '../engine/geometry';
import {
  START_LIVES, elapsed, enterSymbol, erase, giveUp, openGame, pause, remaining, resume, selectCell,
  syncSettings, toggleNotesMode, undo, visibleWrongCells, type Game,
} from '../game/game';
import { gameSettingsOf } from '../game/settings';
import { getGame, saveGame } from '../storage/repo';
import { Board } from './Board';
import { LOAD_ERROR, ending as endingOf, modeLabel } from './copy';
import { formatTime } from './format';
import { NumberPad } from './NumberPad';
import type { Go } from './route';
import { Burst } from './Burst';
import { cacheGame, cachedGame } from './screenCache';
import { justStarted, nowClock, startGame } from './startGame';
import { useStore } from './store';
import './board.css';

type Message = { text: string; tone: 'dim' | 'danger' | 'warn' };
const HINT: Message = { text: 'Tap a cell, then a symbol.', tone: 'dim' };

export function GameScreen({ id, go }: { id: string; go: Go }) {
  const { kv, settings } = useStore();
  // The last-known copy renders the board on the first frame, so the Continue card can morph into it.
  const [game, setGame] = useState<Game | null>(() => cachedGame(id) ?? null);
  const [message, setMessage] = useState<Message>(HINT);
  const [flash, setFlash] = useState<number[]>([]);
  const [armed, setArmed] = useState<number | null>(null);
  const [confirmGiveUp, setConfirmGiveUp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [twinkle, setTwinkle] = useState<number | null>(null);
  const [shake, setShake] = useState<number | null>(null);
  const [loadError, setLoadError] = useState(false);
  /** Opened while hidden: the first visible moment starts a new sitting. */
  const pendingSitting = useRef(false);
  const [, setTick] = useState(0);
  const gameRef = useRef<Game | null>(cachedGame(id) ?? null);
  const saves = useRef<Promise<void>>(Promise.resolve());
  const flashTimer = useRef<number | undefined>(undefined);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  /** Every new game object is shown and saved, in order. */
  const commit = useCallback((next: Game | null) => {
    if (!next || next === gameRef.current) return;
    gameRef.current = next;
    setGame(next);
    cacheGame(next);
    // Saves run in order; a failure (after the store's own reopen-and-retry) shows NOT SAVED until one succeeds.
    saves.current = saves.current.then(() => saveGame(kv, next)).then(() => setSaveFailed(false), () => setSaveFailed(true));
  }, [kv]);

  // Load: apply current settings, then open (resume as a new sitting, or settle if hidden).
  useEffect(() => {
    let live = true;
    void getGame(kv, id).then(g => {
      if (!live) return;
      if (!g) { go({ name: 'home' }); return; }
      gameRef.current = g;
      setGame(g);
      // Settings changed since this game was last open apply now (lives stay fixed per game).
      let loaded = syncSettings(g, gameSettingsOf(settingsRef.current), nowClock());
      const fresh = justStarted.delete(g.id);
      loaded = openGame(loaded, { fresh, hidden: document.hidden }, nowClock());
      pendingSitting.current = !fresh && document.hidden && g.status === 'playing';
      commit(loaded);
    });
    return () => {
      live = false;
      const g = gameRef.current;
      if (g) {
        const p = pause(g, nowClock());
        if (p !== g) saves.current = saves.current.then(() => saveGame(kv, p)).catch(() => undefined);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kv, id]);

  // Pause while the app is hidden.
  useEffect(() => {
    const onVis = () => {
      const g = gameRef.current;
      if (!g) return;
      if (document.hidden) { commit(pause(g, nowClock())); return; }
      commit(resume(g, nowClock(), pendingSitting.current));
      pendingSitting.current = false;
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [commit]);

  // Settings changed elsewhere reach the open game.
  useEffect(() => {
    const g = gameRef.current;
    if (g) commit(syncSettings(g, gameSettingsOf(settings), nowClock()));
  }, [settings, commit]);

  // Timer redraw.
  useEffect(() => {
    if (!game || game.status !== 'playing' || !settings.showTimer) return;
    const t = window.setInterval(() => setTick(n => n + 1), 1000);
    return () => window.clearInterval(t);
  }, [game?.status, settings.showTimer]);

  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  const enter = useCallback((g: Game, d: number) => {
    const { game: next, result } = enterSymbol(g, d, nowClock());
    commit(next);
    const cell = next.selected!;
    const visible = visibleWrongCells(next).includes(cell);
    if (result.kind === 'conflict' && visible) {
      setMessage({ text: result.message, tone: 'danger' });
      setFlash([...result.cells, cell]);
      setShake(cell);
      window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => { setFlash([]); setShake(null); }, 600);
    } else if (result.kind === 'unproven' && visible) {
      setMessage({ text: result.message, tone: 'warn' });
    } else if (result.kind === 'correct') {
      setMessage({ text: '', tone: 'dim' });
      setTwinkle(cell);
      window.setTimeout(() => setTwinkle(t => (t === cell ? null : t)), 400);
    } else if (result.kind === 'conflict' || result.kind === 'unproven') {
      setMessage({ text: '', tone: 'dim' });
    }
  }, [commit]);

  const onSelect = useCallback((cell: number) => {
    const g = gameRef.current;
    if (!g) return;
    const selected = selectCell(g, cell, nowClock());
    if (g.settings.inputOrder === 'symbolFirst' && armed !== null) enter(selected, armed);
    else commit(selected);
  }, [armed, commit, enter]);

  const onSymbol = useCallback((d: number) => {
    const g = gameRef.current;
    if (!g) return;
    if (g.settings.inputOrder === 'symbolFirst') setArmed(a => (a === d ? null : d));
    else enter(g, d);
  }, [enter]);

  const act = useCallback((f: (g: Game) => Game) => {
    const g = gameRef.current;
    if (g) { commit(f(g)); setMessage({ text: '', tone: 'dim' }); }
  }, [commit]);
  const onErase = useCallback(() => act(g => erase(g, nowClock())), [act]);
  const onUndo = useCallback(() => act(g => undo(g, nowClock())), [act]);
  const onNotes = useCallback(() => act(toggleNotesMode), [act]);

  // Desktop keyboard: symbols, Backspace/Delete, N for notes, Ctrl/Cmd+Z, arrows.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const g = gameRef.current;
      if (!g || g.status !== 'playing') return;
      const d = e.key.length === 1 ? digitOf(e.key.toUpperCase()) : -1;
      if (d >= 1 && d <= g.size) onSymbol(d);
      else if (e.key === 'Backspace' || e.key === 'Delete') onErase();
      else if (e.key.toLowerCase() === 'z' && (e.metaKey || e.ctrlKey)) onUndo();
      else if (e.key.toLowerCase() === 'n') onNotes();
      else if (e.key.startsWith('Arrow')) {
        const s = g.selected ?? 0, n = g.size;
        const [dr, dc] = ({ ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] } as Record<string, number[]>)[e.key] ?? [0, 0];
        commit(selectCell(g, ((Math.floor(s / n) + dr + n) % n) * n + ((s % n) + dc + n) % n, nowClock()));
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commit, onErase, onNotes, onSymbol, onUndo]);

  const back = async () => {
    const g = gameRef.current;
    if (g) commit(pause(g, nowClock()));
    await saves.current;
    go({ name: 'home' });
  };

  const next = async () => {
    if (!game) return;
    setBusy(true);
    setLoadError(false);
    try {
      const fresh = await startGame(kv, settings, game.size, game.level);
      go({ name: 'game', id: fresh.id });
    } catch {
      setLoadError(true);
    } finally {
      setBusy(false);
    }
  };

  if (!game) return <main className="screen center"><p className="title-serif loading">Opening the chart…</p></main>;

  const playing = game.status === 'playing';
  const ending = playing ? null : endingOf(game.status as Exclude<typeof game.status, 'playing'>);
  const hearts = game.livesOn ? '♥'.repeat(game.livesLeft) + '♡'.repeat(Math.max(0, START_LIVES - game.livesLeft)) : '';
  const padRows = (game.size === 6 ? 1 : 2) + 1;

  return (
    <>
    <main className={`screen arcade size-${game.size}`} style={{ ['--pad-rows' as string]: padRows }}>
      <header className="hud">
        <button className="hud-back" onClick={back} aria-label="Back to The Sky">◀</button>
        <span className="hud-title">{modeLabel(game.size, game.level)}</span>
        <span className="hud-right">
          {saveFailed && <span className="save-warn" role="status">Not saved</span>}
          {hearts && <span className="glass chip hearts" aria-label={`${game.livesLeft} lives left`}>{hearts}</span>}
          {settings.showTimer && <span className="glass chip timer">{formatTime(elapsed(game, Date.now()))}</span>}
          {playing && <button className="glass hud-menu" onClick={() => setConfirmGiveUp(true)} aria-label="Give up">⋯</button>}
        </span>
      </header>

      <Board
        game={game}
        wrong={playing ? visibleWrongCells(game) : visibleWrongCells({ ...game, livesOn: true })}
        flash={flash}
        highlightPeers={settings.highlightPeers}
        highlightMatching={settings.highlightMatching}
        armed={armed}
        twinkle={twinkle}
        shake={shake}
        showSolution={!playing && game.status !== 'won'}
        onSelect={onSelect}
      />

      {ending ? (
        <section className="glass ending" role="dialog" aria-label={ending.line}>
          {game.status === 'won' && <Burst />}
          {game.status === 'won' && <span className="star-rise" aria-hidden="true">✦</span>}
          <p className={`ending-title ${ending.tone}`}>{ending.line}</p>
          <p className="dim ending-stats">{formatTime(game.elapsedMs)} · {game.mistakes} mistake{game.mistakes === 1 ? '' : 's'}</p>
          {loadError && <p className="load-error" role="alert">{LOAD_ERROR}</p>}
          <div className="ending-actions">
            <button className="btn" onClick={next} disabled={busy}>{busy ? 'Opening…' : 'Next chart'}</button>
            <button className="btn ghost" onClick={() => go({ name: 'home' })}>The Sky</button>
          </div>
        </section>
      ) : (
        <>
          <p className={`msg ${message.tone} ${message.text ? 'has-text' : ''}`} aria-live="polite">{message.text || ' '}</p>
          <NumberPad
            size={game.size}
            remaining={settings.showRemaining ? remaining(game) : null}
            notesOn={game.notesMode}
            armed={game.settings.inputOrder === 'symbolFirst' ? armed : null}
            onSymbol={onSymbol}
            onNotes={onNotes}
            onErase={onErase}
            onUndo={onUndo}
          />
        </>
      )}

      {confirmGiveUp && (
        <div className="overlay" role="dialog" aria-label="Give up?">
          <p className="overlay-title">Give up this chart?</p>
          <p className="dim">It counts as a loss, and Orrin shows you the solution.</p>
          <button className="btn" onClick={() => { setConfirmGiveUp(false); act(g => giveUp(g, nowClock())); }}>Give up</button>
          <button className="btn ghost" onClick={() => setConfirmGiveUp(false)}>Keep playing</button>
        </div>
      )}
    </main>
    </>
  );
}
