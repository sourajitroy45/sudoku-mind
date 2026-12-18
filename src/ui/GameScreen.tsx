import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { digitOf } from '../engine/geometry';
import {
  START_LIVES, abandon, autoFillNotes, elapsed, enterSymbol, erase, giveUp, openForPlay, pause, remaining, resume, selectCell,
  syncSettings, toggleNotesMode, undo, visibleWrongCells, type Game,
} from '../game/game';
import { currentHint, glimmerText, lensText, revealHint, revealLines, useHint as applyHint } from '../game/hints';
import { answerLastLight, askLastLight, declineLastLight, resumeAfterLastLight } from '../game/lastLight';
import { pickQuestion, type TriviaQuestion } from '../game/trivia';
import { loadTrivia } from '../content/trivia';
import { lessonById } from '../content/lessons';
import type { Level } from '../engine/types';
import { litLessons, nextPracticeIndex, revealAllowed, suggestedLevel } from '../game/lessons';
import { ConstellationLit } from './ConstellationLit';
import { rankFor, rankUpToShow, totalStarlight } from '../game/score';
import { gameSettingsOf } from '../game/settings';
import { getGame, listHistory, listSaved, saveGame } from '../storage/repo';
import { Board } from './Board';
import { LOAD_ERROR, ending as endingOf, lessonHudTitle, litLine, modeLabel } from './copy';
import { formatTime } from './format';
import { NumberPad } from './NumberPad';
import type { Go } from './route';
import { Burst } from './Burst';
import { HintPanel, RevealSheet } from './HintPanel';
import { feedbackShown, hintHighlight, lastGain, nextTier, streakGlow } from './hintView';
import { LastLight, type LastLightResult } from './LastLight';
import { lastLightView } from './lastLightView';
import { LevelUp } from './LevelUp';
import { cacheGame, cachedGame } from './screenCache';
import { justStarted, nowClock, startGame, startLessonGame } from './startGame';
import { useStore } from './store';
import './board.css';

type Message = { text: string; tone: 'dim' | 'danger' | 'warn' };
const HINT: Message = { text: 'Tap a cell, then a symbol.', tone: 'dim' };
const QUIET: Message = { text: '', tone: 'dim' };
type Float = { cell: number; text: string; key: number };

/** Total Starlight across finished games, counting `g` once (it may or may not be in history yet). */
async function totalWith(kv: Parameters<typeof listHistory>[0], g: Game): Promise<number> {
  const history = await listHistory(kv).catch(() => [] as Game[]);
  return totalStarlight(history.filter(h => h.id !== g.id)) + (g.starlight ?? 0);
}

export function GameScreen({ id, go }: { id: string; go: Go }) {
  const { kv, settings, setSettings, sound } = useStore();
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
  /** The Glimmer/Lens card is showing; its board highlights clear on the next board tap. */
  const [hintOpen, setHintOpen] = useState(false);
  const [hintLit, setHintLit] = useState(false);
  const [reveal, setReveal] = useState<string[] | null>(null);
  const [float, setFloat] = useState<Float | null>(null);
  const [levelUp, setLevelUp] = useState<string | null>(null);
  /** Trivia questions, loaded when Last Light first needs them. */
  const [pool, setPool] = useState<TriviaQuestion[] | null>(null);
  /** The answer just given, shown until the player moves on (the game already recorded it). */
  const [llResult, setLlResult] = useState<LastLightResult | null>(null);
  /** A won trial: the constellation's lit moment (shown before any rank level-up). */
  const [litMoment, setLitMoment] = useState<{ n: number; name: string; suggestion: Level | null } | null>(null);
  const [lessonMenu, setLessonMenu] = useState(false);
  const floatTimer = useRef<number | undefined>(undefined);
  const levelTimer = useRef<number | undefined>(undefined);
  const wasPlaying = useRef<boolean | null>(null);
  /** The stored copy has been opened; until then settings sync happens in the load path. */
  const opened = useRef(false);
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
    opened.current = false;
    void getGame(kv, id).then(g => {
      if (!live) return;
      if (!g) { go({ name: 'home' }); return; }
      gameRef.current = g;
      setGame(g);
      // Settings changed since this game was last open apply now (lives stay fixed per game).
      const fresh = justStarted.delete(g.id);
      const loaded = openForPlay(g, gameSettingsOf(settingsRef.current), { fresh, hidden: document.hidden }, nowClock());
      pendingSitting.current = !fresh && document.hidden && g.status === 'playing';
      commit(loaded);
      opened.current = true;
      // The first time ranks exist, the current rank is stored silently: only ranks earned from now on are celebrated.
      if (settingsRef.current.lastRankShown === null) {
        void totalWith(kv, g).then(total => {
          const s = settingsRef.current;
          if (live && s.lastRankShown === null) setSettings({ ...s, lastRankShown: rankFor(total).name });
        });
      }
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
    if (g && opened.current) commit(syncSettings(g, gameSettingsOf(settings), nowClock()));
  }, [settings, commit]);

  // Timer redraw.
  useEffect(() => {
    if (!game || game.status !== 'playing' || !settings.showTimer) return;
    const t = window.setInterval(() => setTick(n => n + 1), 1000);
    return () => window.clearInterval(t);
  }, [game?.status, settings.showTimer]);

  useEffect(() => () => {
    window.clearTimeout(flashTimer.current); window.clearTimeout(floatTimer.current); window.clearTimeout(levelTimer.current);
  }, []);

  // A game that ends while open may cross a rank: celebrate the highest new one, once.
  const status = game?.status;
  useEffect(() => {
    const g = gameRef.current;
    if (!g || !status) return;
    const was = wasPlaying.current;
    wasPlaying.current = status === 'playing';
    if (was !== true || status === 'playing') return;
    const lesson = g.lesson ? lessonById(g.lesson.id) : undefined;
    if (status === 'won' && lesson && g.lesson?.part === 'trial' && g.lesson.firstLight) {
      void listHistory(kv).catch(() => [] as Game[]).then(history => {
        const before = litLessons(history.filter(h => h.id !== g.id));
        const after = new Set([...before, lesson.id]);
        const earlier = suggestedLevel(before), now = suggestedLevel(after);
        setLitMoment({ n: lesson.n, name: lesson.name, suggestion: now !== earlier ? now : null });
        sound.play('levelUp');
      });
    }
    void totalWith(kv, g).then(total => {
      const rank = rankUpToShow(total, settingsRef.current.lastRankShown);
      if (rank) levelTimer.current = window.setTimeout(() => { setLevelUp(rank); sound.play('levelUp'); }, 1100);
    });
  }, [status, kv, sound]);

  // Keep the screen awake while a game is open and visible (where supported).
  const playingNow = status === 'playing';
  useEffect(() => {
    if (!settings.keepAwake || !playingNow) return;
    type Lock = { release(): Promise<void> };
    const wl = (navigator as unknown as { wakeLock?: { request(type: 'screen'): Promise<Lock> } }).wakeLock;
    if (!wl) return;
    let lock: Lock | null = null, live = true;
    const drop = () => { const l = lock; lock = null; if (l) void l.release().catch(() => undefined); };
    const acquire = () => {
      if (document.hidden || lock) return;
      wl.request('screen').then(l => { if (live && !document.hidden) lock = l; else void l.release().catch(() => undefined); }, () => undefined);
    };
    const onVis = () => (document.hidden ? drop() : acquire());
    acquire();
    document.addEventListener('visibilitychange', onVis);
    return () => { live = false; document.removeEventListener('visibilitychange', onVis); drop(); };
  }, [settings.keepAwake, playingNow]);

  // Last Light needs the questions; they're a separate chunk.
  const llWaiting = !!game && lastLightView(game, []).stage !== 'closed';
  useEffect(() => {
    if (llWaiting && !pool) void loadTrivia().then(setPool, () => undefined);
  }, [llWaiting, pool]);

  const onChooseSubject = useCallback((category: string) => {
    const g = gameRef.current;
    if (!g || !pool) return;
    const { question, seen } = pickQuestion(pool, category, settingsRef.current.triviaSeen, Math.random);
    setSettings({ ...settingsRef.current, triviaSeen: seen });
    sound.play('tap');
    commit(askLastLight(g, category, question.id, nowClock()));
  }, [commit, pool, setSettings, sound]);

  const onAnswerLastLight = useCallback((question: TriviaQuestion, picked: number) => {
    const g = gameRef.current;
    if (!g) return;
    const correct = picked === question.answer;
    commit(answerLastLight(g, correct, nowClock()));
    setLlResult({ correct, picked, question });
    sound.play(correct ? 'levelUp' : 'conflict');
  }, [commit, sound]);

  const onDeclineLastLight = useCallback(() => {
    const g = gameRef.current;
    if (g) { sound.play('tap'); commit(declineLastLight(g, nowClock())); }
  }, [commit, sound]);

  const enter = useCallback((g: Game, d: number) => {
    const { game: next, result } = enterSymbol(g, d, nowClock());
    commit(next);
    const cell = next.selected!;
    const visible = visibleWrongCells(next).includes(cell);
    const shown = feedbackShown(next);
    if (result.kind === 'note' || result.kind === 'ignored') { sound.play('tap'); return; }
    setHintOpen(false);   // any placed number ends this move's hint
    if (result.kind === 'correct') {
      const streakUp = streakGlow(next.streak ?? 0) > streakGlow(g.streak ?? 0);
      sound.play(next.status === 'won' ? 'win' : !shown ? 'tap' : streakUp ? 'streak' : 'correct');
      const gain = lastGain(next);
      if (shown && gain > 0) {
        setFloat({ cell, text: `+${gain}`, key: Date.now() });
        window.clearTimeout(floatTimer.current);
        floatTimer.current = window.setTimeout(() => setFloat(null), 620);
      }
    } else {
      sound.play(visible ? 'conflict' : 'tap');
    }
    if (result.kind === 'conflict' && visible) {
      setMessage({ text: result.message, tone: 'danger' });
      setFlash([...result.cells, cell]);
      setShake(cell);
      window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => { setFlash([]); setShake(null); }, 600);
    } else if (result.kind === 'unproven' && visible) {
      setMessage({ text: result.message, tone: 'warn' });
    } else if (result.kind === 'correct') {
      setMessage(QUIET);
      if (shown) {
        setTwinkle(cell);
        window.setTimeout(() => setTwinkle(t => (t === cell ? null : t)), 400);
      }
    } else {
      setMessage(QUIET);
    }
  }, [commit, sound]);

  const onSelect = useCallback((cell: number) => {
    const g = gameRef.current;
    if (!g) return;
    setHintLit(false);   // the hint's highlights give way to the normal ones on the next board tap
    const selected = selectCell(g, cell, nowClock());
    if (g.settings.inputOrder === 'symbolFirst' && armed !== null) enter(selected, armed);
    else commit(selected);
  }, [armed, commit, enter]);

  const onSymbol = useCallback((d: number) => {
    const g = gameRef.current;
    if (!g) return;
    if (g.settings.inputOrder === 'symbolFirst') { sound.play('tap'); setArmed(a => (a === d ? null : d)); }
    else enter(g, d);
  }, [enter, sound]);

  const act = useCallback((f: (g: Game) => Game) => {
    const g = gameRef.current;
    if (g) { sound.play('tap'); commit(f(g)); setMessage(QUIET); }
  }, [commit, sound]);
  const onErase = useCallback(() => act(g => erase(g, nowClock())), [act]);
  const onUndo = useCallback(() => act(g => undo(g, nowClock())), [act]);
  const onNotes = useCallback(() => act(toggleNotesMode), [act]);
  const onFill = useCallback(() => act(g => autoFillNotes(g, nowClock())), [act]);

  /** Each tap goes one tier further: Glimmer, then Lens, then Reveal. A tier already used is shown again first. */
  const onHint = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;
    const chain = currentHint(g);
    if (!chain) return;
    sound.play('hint');
    setMessage(QUIET);
    if (!hintOpen && (g.pendingHint === 'glimmer' || g.pendingHint === 'lens')) { setHintOpen(true); setHintLit(true); return; }
    const tier = nextTier(g.pendingHint);
    if (tier === 'reveal' && !revealAllowed(g)) {
      // The message takes the Lens card's place; the next Hint tap brings the Lens back.
      setHintOpen(false);
      setMessage({ text: 'Reveal is closed in a trial. Use the Lens and prove it.', tone: 'warn' });
      return;
    }
    if (tier === 'reveal') {
      const lines = revealLines(chain, g.size);
      const next = revealHint(g, nowClock());
      commit(next);
      setHintOpen(false);
      setReveal(lines);
      if (next.status === 'won') sound.play('win');
      return;
    }
    commit(applyHint(g, tier, nowClock()));
    setHintOpen(true);
    setHintLit(true);
  }, [commit, hintOpen, sound]);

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
    go(g?.lesson ? { name: 'lesson', id: g.lesson.id } : { name: 'home' });
  };

  /** Lesson charts: the next practice chart, or the same chart again from the start. */
  const lessonChart = async (restart: boolean) => {
    const g = gameRef.current;
    if (!g?.lesson) return;
    setBusy(true);
    setLoadError(false);
    try {
      if (restart) commit(abandon(pause(g, nowClock()), nowClock()));
      await saves.current;
      const { id, part, index } = g.lesson;
      const games = restart ? [] : await Promise.all([listHistory(kv), listSaved(kv)]).then(([h, sv]) => [...h, ...sv]);
      const fresh = await startLessonGame(kv, settings, id, part, restart ? index : nextPracticeIndex(id, games));
      go({ name: 'game', id: fresh.id });
    } catch {
      setLoadError(true);
    } finally {
      setBusy(false);
    }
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

  const grid = game?.grid, solution = game?.solution, lastLightStage = game?.lastLight?.stage;
  // The chain is null while Last Light waits, so it must recompute when the sheet closes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const chain = useMemo(() => (gameRef.current ? currentHint(gameRef.current) : null), [grid, solution, status, lastLightStage]);

  if (!game) return <main className="screen center"><p className="title-serif loading">Opening the chart…</p></main>;

  const playing = game.status === 'playing';
  const lesson = game.lesson ? lessonById(game.lesson.id) : undefined;
  const isLesson = game.mode === 'lesson' && !!lesson && !!game.lesson;
  const baseEnding = playing ? null : endingOf(game.status as Exclude<typeof game.status, 'playing'>);
  const ending = baseEnding && isLesson && game.status === 'won'
    ? { ...baseEnding, line: game.lesson!.part === 'practice' ? 'Chart proven.' : game.lesson!.firstLight ? litLine(lesson!.name) : 'Trial proven.' }
    : baseEnding;
  /** Lesson charts always have hints; the notes lesson always has Fill notes. */
  const hintsOn = settings.hintsOn || isLesson;
  const fillOn = settings.autoFillNotes || game.lesson?.id === 'quill';
  const hearts = game.livesOn ? '♥'.repeat(game.livesLeft) + '♡'.repeat(Math.max(0, START_LIVES - game.livesLeft)) : '';
  const padRows = (game.size === 6 ? 1 : 2) + 1;
  const shown = feedbackShown(game);
  const streak = game.streak ?? 0;
  const hintTier = hintsOn && hintOpen && chain && (game.pendingHint === 'glimmer' || game.pendingHint === 'lens') ? game.pendingHint : null;
  const lit = hintTier && hintLit && chain ? hintHighlight(chain, hintTier, game.size) : null;
  const starlight = game.starlight ?? 0;

  return (
    <>
    <main className={`screen arcade size-${game.size}`} style={{ ['--pad-rows' as string]: padRows }}>
      <header className="hud">
        <button className="hud-back" onClick={back} aria-label="Back to The Sky">◀</button>
        <span className="hud-title">{isLesson ? lessonHudTitle(lesson!.name, game.lesson!) : modeLabel(game.size, game.level)}</span>
        <span className="hud-right">
          {saveFailed && <span className="save-warn" role="status">Not saved</span>}
          {playing && shown && streak >= 3 && (
            <span key={streakGlow(streak)} className={`glass chip streak glow-${streakGlow(streak)}`} aria-label={`Streak of ${streak}`}>✦×{streak}</span>
          )}
          {hearts && <span className="glass chip hearts" aria-label={`${game.livesLeft} lives left`}>{hearts}</span>}
          {settings.showTimer && <span className="glass chip timer">{formatTime(elapsed(game, Date.now()))}</span>}
          {playing && (isLesson
            ? <button className="glass hud-menu" onClick={() => setLessonMenu(true)} aria-label="Chart menu">⋯</button>
            : <button className="glass hud-menu" onClick={() => setConfirmGiveUp(true)} aria-label="Give up">⋯</button>)}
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
        hintRegion={lit?.region ?? []}
        hintEvidence={lit?.evidence ?? []}
        float={float}
        onSelect={onSelect}
      />

      {ending ? (
        <section className="glass ending" role="dialog" aria-label={ending.line}>
          {game.status === 'won' && <Burst />}
          {game.status === 'won' && <span className="star-rise" aria-hidden="true">✦</span>}
          <p className={`ending-title ${ending.tone}`}>{ending.line}</p>
          {(game.status === 'won' || starlight > 0) && <p className="ending-starlight">+{starlight} Starlight</p>}
          <p className="dim ending-stats">{formatTime(game.elapsedMs)} · {game.mistakes} mistake{game.mistakes === 1 ? '' : 's'}</p>
          {loadError && <p className="load-error" role="alert">{LOAD_ERROR}</p>}
          <div className="ending-actions">
            {isLesson && game.lesson!.part === 'practice' ? (
              <>
                <button className="btn" onClick={() => void lessonChart(false)} disabled={busy}>{busy ? 'Opening…' : 'Next chart'}</button>
                <button className="btn ghost" onClick={() => go({ name: 'lesson', id: game.lesson!.id })}>Back to the constellation</button>
              </>
            ) : isLesson ? (
              <>
                <button className="btn" onClick={() => go({ name: 'constellations' })}>Constellations</button>
                <button className="btn ghost" onClick={() => go({ name: 'home' })}>The Sky</button>
              </>
            ) : (
              <>
                <button className="btn" onClick={next} disabled={busy}>{busy ? 'Opening…' : 'Next chart'}</button>
                <button className="btn ghost" onClick={() => go({ name: 'home' })}>The Sky</button>
              </>
            )}
          </div>
        </section>
      ) : (
        <>
          <div className="msg-slot">
            {hintTier && chain
              ? <HintPanel tier={hintTier} text={hintTier === 'glimmer' ? glimmerText(chain, game.size) : lensText(chain, game.size)} />
              : <p className={`msg ${message.tone} ${message.text ? 'has-text' : ''}`} aria-live="polite">{message.text || ' '}</p>}
          </div>
          <NumberPad
            size={game.size}
            remaining={settings.showRemaining ? remaining(game) : null}
            notesOn={game.notesMode}
            armed={game.settings.inputOrder === 'symbolFirst' ? armed : null}
            onSymbol={onSymbol}
            onNotes={onNotes}
            onErase={onErase}
            onUndo={onUndo}
            hint={hintsOn ? { used: game.pendingHint === 'lens' ? 2 : game.pendingHint === 'glimmer' ? 1 : 0, disabled: !chain } : null}
            onHint={onHint}
            onFill={fillOn ? onFill : null}
          />
        </>
      )}

      {reveal && <RevealSheet lines={reveal} onClose={() => setReveal(null)} />}
      {(llResult || lastLightView(game, pool).stage !== 'closed') && (
        <LastLight view={lastLightView(game, pool)} result={llResult}
          onChoose={onChooseSubject} onAnswer={onAnswerLastLight} onDecline={onDeclineLastLight}
          onDone={() => {
            setLlResult(null); setMessage(QUIET);
            const g = gameRef.current;
            if (g) commit(resumeAfterLastLight(g, nowClock()));
          }} />
      )}
      {litMoment && (
        <ConstellationLit n={litMoment.n} name={litMoment.name} suggestion={litMoment.suggestion} onClose={() => setLitMoment(null)} />
      )}
      {levelUp && !litMoment && (
        <LevelUp rank={levelUp} onClose={() => { setLevelUp(null); setSettings({ ...settingsRef.current, lastRankShown: levelUp }); }} />
      )}

      {lessonMenu && (
        <div className="overlay" role="dialog" aria-label="Chart menu">
          <p className="overlay-title">{lesson?.name}</p>
          <p className="dim">Lesson charts can't be lost. Start this chart over, or step back to the constellation.</p>
          <button className="btn" disabled={busy} onClick={() => { setLessonMenu(false); void lessonChart(true); }}>Restart chart</button>
          <button className="btn ghost" onClick={() => { setLessonMenu(false); void back(); }}>Back to the constellation</button>
          <button className="btn ghost" onClick={() => setLessonMenu(false)}>Keep playing</button>
        </div>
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
