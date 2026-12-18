import { geometry, symbolOf } from '../engine/geometry';
import { computeCandidates, parseGrid } from '../engine/grid';
import { justify } from '../engine/justify';
import { ALL_TECHNIQUES } from '../engine/techniques';
import type { Grid, Level, PuzzleRecord, Size } from '../engine/types';
import { LESSON_BONUS, placementStarlight, winBonus, type Deduction, type HintTier } from './score';
import type { GameSettings } from './settings';

export const START_LIVES = 3;

export type Clock = { now: number; tzOffsetMin: number };

export type Activity =
  | 'Game Started' | 'Game Paused' | 'Game Resumed' | 'Game Won' | 'Game Lost' | 'Game Given Up' | 'Game Abandoned'
  | 'Cell Selected' | 'Correct Entry' | 'Wrong Entry: Rule Break' | 'Wrong Entry: Not Proven' | 'Erase' | 'Undo'
  | 'Note Added' | 'Note Removed' | 'Notes Auto-filled' | 'Life Lost' | 'Out of Lives'
  | 'Hint: Glimmer' | 'Hint: Lens' | 'Hint: Reveal' | 'Setting Changed'
  | 'Revival Question Shown' | 'Life Restored' | 'Revival Failed';

export type EventAttrs = Partial<{
  cell: number; symbol: number; previousValue: number; rework: boolean; mistakesSoFar: number;
  livesLeft: number; emptyCellsLeft: number; notesMode: boolean; elapsedMs: number; sitting: number;
  technique: string; deduction: Deduction; starlight: number; streak: number; hintTier: HintTier;
  revealed: boolean; setting: string; value: string;
  triviaCategory: string; questionId: string; answered: boolean;
}>;

export type GameEvent = { activity: Activity; at: number; tzOffsetMin: number; attrs: EventAttrs };
export type GameStatus = 'playing' | 'won' | 'lost' | 'gaveUp' | 'abandoned';
export type Snapshot = { grid: Grid; notes: number[]; cell: number };

/** Last Light: offered once when the last life is lost; 'done' once answered (or never offered again). */
export type LastLight =
  | { stage: 'choosing' }
  | { stage: 'asking'; category: string; questionId: string }
  | { stage: 'done' };

export type LessonPart = 'practice' | 'trial';
/** Which lesson chart a game is: its lesson, part and chart index in that lesson's data. */
export type LessonRef = {
  id: string; part: LessonPart; index: number;
  /** A trial started before its constellation was lit: winning it lights it and pays the lesson bonus. */
  firstLight?: boolean;
};

/** Plain JSON: stored as-is. Each game keeps its own puzzle and solution. */
export type Game = {
  id: string; puzzleId: string; size: Size; level: Level; mode: 'play' | 'lesson';
  /** 0.5: set on lesson charts (practice or trial). */
  lesson?: LessonRef;
  puzzle: string; solution: string;
  grid: Grid; notes: number[]; selected: number | null; notesMode: boolean;
  /** touched[cell]: the player has entered a symbol there at some point (for rework). */
  touched: boolean[];
  undoStack: Snapshot[];
  mistakes: number; livesOn: boolean; livesLeft: number;
  status: GameStatus; startedAt: number; finishedAt: number | null;
  elapsedMs: number; runningSince: number | null; sitting: number;
  settings: GameSettings; events: GameEvent[];
  /** Added in 0.4; absent on older saves (treated as 0 / null). */
  starlight?: number; streak?: number; bestStreak?: number; hintsUsed?: number;
  pendingHint?: HintTier | null; appVersion?: string;
  /** Added in 0.5. */
  lastLight?: LastLight; revived?: boolean;
};

export type EntryResult =
  | { kind: 'correct' }
  | { kind: 'conflict'; cells: number[]; message: string }
  | { kind: 'unproven'; message: 'Not proven — what forces this?' }
  | { kind: 'note' }
  | { kind: 'ignored' };

const parsed = new Map<string, Grid>();
function gridOf(s: string): Grid {
  let g = parsed.get(s);
  if (!g) { g = parseGrid(s); parsed.set(s, g); }
  return g;
}
export const solutionOf = (g: Game) => gridOf(g.solution);
export const isGiven = (g: Game, cell: number) => g.puzzle[cell] !== '.';

/** The Last Light sheet is up: the board waits for the question. */
export const lastLightOpen = (g: Pick<Game, 'lastLight'>): boolean =>
  g.lastLight?.stage === 'choosing' || g.lastLight?.stage === 'asking';

/** The board takes input: the game is on and Last Light isn't waiting. */
export const canPlay = (g: Game): boolean => g.status === 'playing' && !lastLightOpen(g);

const pad = (n: number) => String(n).padStart(2, '0');

/** `sm-YYYYMMDD-HHMMSS-xxxx` from local time plus 4 base-36 characters. */
export function newGameId(clock: Clock, rand: () => number): string {
  const d = new Date(clock.now + clock.tzOffsetMin * 60_000);
  const stamp = `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}-${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}`;
  let suffix = '';
  for (let i = 0; i < 4; i++) suffix += Math.floor(rand() * 36).toString(36);
  return `sm-${stamp}-${suffix}`;
}

export const elapsed = (g: Game, now: number): number =>
  g.elapsedMs + (g.runningSince !== null ? Math.max(0, now - g.runningSince) : 0);

/** Appends an event carrying the common attributes of the (already updated) game. */
export function withEvent(g: Game, activity: Activity, attrs: EventAttrs, clock: Clock, at = clock.now): Game {
  const common: EventAttrs = {
    notesMode: g.notesMode,
    elapsedMs: elapsed(g, at),
    sitting: g.sitting,
    mistakesSoFar: g.mistakes,
    emptyCellsLeft: g.grid.filter(v => v === 0).length,
    ...(g.livesOn ? { livesLeft: g.livesLeft } : {}),
  };
  return { ...g, events: [...g.events, { activity, at, tzOffsetMin: clock.tzOffsetMin, attrs: { ...common, ...attrs } }] };
}

/** Open Sky games (not lesson charts): the ones Continue, Saved Charts and The Sky's stars count. */
export const isOpenSky = (g: Pick<Game, 'mode'>): boolean => g.mode !== 'lesson';

export function newGame(rec: PuzzleRecord, opts: { id: string; livesOn: boolean; settings: GameSettings; appVersion?: string; lesson?: LessonRef }, clock: Clock): Game {
  const livesOn = opts.livesOn && !opts.lesson;   // a lesson chart can't be lost
  const grid = [...gridOf(rec.puzzle)];
  const cells = grid.length;
  const g: Game = {
    id: opts.id, puzzleId: rec.id, size: rec.size, level: rec.level, mode: opts.lesson ? 'lesson' : 'play',
    ...(opts.lesson ? { lesson: opts.lesson } : {}),
    puzzle: rec.puzzle, solution: rec.solution,
    grid, notes: Array(cells).fill(0), selected: null, notesMode: false,
    touched: Array(cells).fill(false), undoStack: [],
    mistakes: 0, livesOn, livesLeft: livesOn ? START_LIVES : 0,
    status: 'playing', startedAt: clock.now, finishedAt: null,
    elapsedMs: 0, runningSince: clock.now, sitting: 1,
    settings: opts.settings, events: [],
    starlight: 0, streak: 0, bestStreak: 0, hintsUsed: 0, pendingHint: null,
    ...(opts.appVersion ? { appVersion: opts.appVersion } : {}),
  };
  return withEvent(g, 'Game Started', {}, clock);
}

export function selectCell(g: Game, cell: number, clock: Clock): Game {
  if (!canPlay(g) || g.selected === cell) return g;
  return withEvent({ ...g, selected: cell }, 'Cell Selected', { cell }, clock);
}

export const toggleNotesMode = (g: Game): Game => (canPlay(g) ? { ...g, notesMode: !g.notesMode } : g);

export const withSettings = (g: Game, s: GameSettings): Game => ({ ...g, settings: s });

const SETTING_KEYS = ['mistakeFeedback', 'autoClearNotes', 'inputOrder'] as const;

/** Applies changed gameplay settings and records one `Setting Changed` event per changed key. */
export function changeSettings(g: Game, s: GameSettings, clock: Clock): Game {
  if (g.status !== 'playing') return g;
  const changed = SETTING_KEYS.filter(k => g.settings[k] !== s[k]);
  if (changed.length === 0) return g;
  let next = withSettings(g, s);
  for (const k of changed) next = withEvent(next, 'Setting Changed', { setting: k, value: String(s[k]) }, clock);
  return next;
}

/** The game with the current gameplay settings applied; the same object if nothing changed. Records events when given a clock. */
export function syncSettings(g: Game, s: GameSettings, clock?: Clock): Game {
  if (clock) return changeSettings(g, s, clock);
  const same = SETTING_KEYS.every(k => g.settings[k] === s[k]);
  return same || g.status !== 'playing' ? g : withSettings(g, s);
}

export const findConflicts = (g: Game, cell: number, d: number): number[] =>
  geometry(g.size).peers[cell].filter(p => g.grid[p] === d);

export function conflictMessage(size: Size, cell: number, other: number, d: number): string {
  const geo = geometry(size), s = symbolOf(d);
  if (geo.rowOf(cell) === geo.rowOf(other)) return `Row ${geo.rowOf(cell) + 1} already has a ${s}`;
  if (geo.colOf(cell) === geo.colOf(other)) return `Column ${geo.colOf(cell) + 1} already has a ${s}`;
  return `Box ${geo.boxOf(cell) + 1} already has a ${s}`;
}

const snapshot = (g: Game, cell: number): Snapshot => ({ grid: g.grid, notes: g.notes, cell });

export function enterSymbol(g: Game, d: number, clock: Clock): { game: Game; result: EntryResult } {
  const ignored = { game: g, result: { kind: 'ignored' } as const };
  if (!canPlay(g) || g.selected === null) return ignored;
  const cell = g.selected;
  if (isGiven(g, cell)) return ignored;

  if (g.notesMode) {
    if (g.grid[cell] !== 0) return ignored;
    const notes = [...g.notes];
    const adding = (notes[cell] & (1 << d)) === 0;
    notes[cell] ^= 1 << d;
    const next = { ...g, notes, undoStack: [...g.undoStack, snapshot(g, cell)] };
    return { game: withEvent(next, adding ? 'Note Added' : 'Note Removed', { cell, symbol: d }, clock), result: { kind: 'note' } };
  }

  if (g.grid[cell] === d) return ignored;
  return placeDigit(g, cell, d, clock, false);
}

/** A hint's Reveal: places the digit as a revealed (unscored) entry and selects the cell. */
export function placeRevealed(g: Game, cell: number, d: number, clock: Clock): Game {
  if (!canPlay(g) || isGiven(g, cell) || g.grid[cell] === d) return g;
  return placeDigit({ ...g, selected: cell }, cell, d, clock, true).game;
}

/**
 * Places `d` in `cell` (already validated as editable). Scores correct placements: clean if the
 * engine can justify them from the true board, lucky otherwise, revealed when a hint placed it.
 * A cell earns Starlight once per game: placing it again after an undo or erase earns nothing
 * and leaves the streak as it was.
 */
function placeDigit(g: Game, cell: number, d: number, clock: Clock, revealed: boolean): { game: Game; result: EntryResult } {
  const geo = geometry(g.size);
  const grid = [...g.grid]; grid[cell] = d;
  const notes = [...g.notes]; notes[cell] = 0;
  if (g.settings.autoClearNotes) for (const p of geo.peers[cell]) notes[p] &= ~(1 << d);
  const touched = [...g.touched]; touched[cell] = true;
  const conflicts = findConflicts(g, cell, d);
  const correct = d === solutionOf(g)[cell];
  const attrs: EventAttrs = { cell, symbol: d, previousValue: g.grid[cell], rework: g.touched[cell] };
  const base: Game = {
    ...g, grid, notes, touched,
    undoStack: [...g.undoStack, snapshot(g, cell)],
    mistakes: correct ? g.mistakes : g.mistakes + 1,
    pendingHint: null,
  };

  if (correct) {
    const hint = g.pendingHint ?? null;
    // Judged as if the cell were empty: typing over a wrong entry is still a deduction.
    const before = [...g.grid]; before[cell] = 0;
    const chain = revealed ? null : justify(before, cell, d, ALL_TECHNIQUES, solutionOf(g));
    const deduction: Deduction = revealed ? 'revealed' : chain ? 'clean' : 'lucky';
    const scoredBefore = g.events.some(e => e.activity === 'Correct Entry' && e.attrs.cell === cell);
    const gained = scoredBefore ? 0 : placementStarlight(deduction, revealed ? 'reveal' : hint);
    const streak = scoredBefore ? (g.streak ?? 0) : deduction === 'clean' && !hint ? (g.streak ?? 0) + 1 : 0;
    const scored: Game = { ...base, starlight: (g.starlight ?? 0) + gained, streak, bestStreak: Math.max(g.bestStreak ?? 0, streak) };
    let game = withEvent(scored, 'Correct Entry', {
      ...attrs, deduction, starlight: gained, streak,
      ...(chain ? { technique: chain[chain.length - 1].technique } : {}),
      ...(hint ? { hintTier: hint } : {}),
      ...(revealed ? { revealed: true, hintTier: 'reveal' as const } : {}),
    }, clock);
    if (isComplete(game)) {
      const bonus = winBonus(game.level, (game.hintsUsed ?? 0) === 0, game.mistakes === 0) + (game.lesson?.part === 'trial' && game.lesson.firstLight ? LESSON_BONUS : 0);
      game = finish({ ...game, starlight: (game.starlight ?? 0) + bonus }, 'won', 'Game Won', clock, { starlight: bonus });
    }
    return { game, result: { kind: 'correct' } };
  }

  const next: Game = { ...base, streak: 0 };
  const ruleBreak = conflicts.length > 0;
  let game = withEvent(next, ruleBreak ? 'Wrong Entry: Rule Break' : 'Wrong Entry: Not Proven', attrs, clock);
  if (game.livesOn) {
    game = withEvent({ ...game, livesLeft: game.livesLeft - 1 }, 'Life Lost', { cell }, clock);
    if (game.livesLeft <= 0) {
      game = withEvent(game, 'Out of Lives', {}, clock);
      // Last Light, once per game: the clock stops while the question waits.
      game = game.lastLight
        ? finish(game, 'lost', 'Game Lost', clock)
        : { ...game, elapsedMs: elapsed(game, clock.now), runningSince: null, lastLight: { stage: 'choosing' } };
    }
  }
  return {
    game,
    result: ruleBreak
      ? { kind: 'conflict', cells: conflicts, message: conflictMessage(g.size, cell, conflicts[0], d) }
      : { kind: 'unproven', message: 'Not proven — what forces this?' },
  };
}

export function erase(g: Game, clock: Clock): Game {
  if (!canPlay(g) || g.selected === null || isGiven(g, g.selected)) return g;
  const cell = g.selected;
  if (g.grid[cell] !== 0) {
    const grid = [...g.grid]; grid[cell] = 0;
    return withEvent({ ...g, grid, undoStack: [...g.undoStack, snapshot(g, cell)] }, 'Erase', { cell, previousValue: g.grid[cell] }, clock);
  }
  if (g.notes[cell] !== 0) {
    const notes = [...g.notes]; notes[cell] = 0;
    return withEvent({ ...g, notes, undoStack: [...g.undoStack, snapshot(g, cell)] }, 'Erase', { cell, previousValue: 0 }, clock);
  }
  return g;
}

/** Fills every empty cell's notes with its true candidates (wrong entries ignored). One undo step. */
export function autoFillNotes(g: Game, clock: Clock): Game {
  if (!canPlay(g)) return g;
  const sol = solutionOf(g);
  const trueBoard = g.grid.map((v, i) => (v !== 0 && v !== sol[i] ? 0 : v));
  const cands = computeCandidates(trueBoard);
  const notes = g.grid.map((v, i) => (v === 0 ? cands[i] : 0));
  return withEvent({ ...g, notes, undoStack: [...g.undoStack, snapshot(g, -1)] }, 'Notes Auto-filled', {}, clock);
}

export function undo(g: Game, clock: Clock): Game {
  if (!canPlay(g) || g.undoStack.length === 0) return g;
  const snap = g.undoStack[g.undoStack.length - 1];
  if (snap.cell < 0) {
    // A whole-board change (fill notes): restore notes; no cell or selection change.
    return withEvent({ ...g, grid: snap.grid, notes: snap.notes, undoStack: g.undoStack.slice(0, -1) }, 'Undo', {}, clock);
  }
  const before = g.grid[snap.cell];
  const next = { ...g, grid: snap.grid, notes: snap.notes, selected: snap.cell, undoStack: g.undoStack.slice(0, -1) };
  const undone = withEvent(next, 'Undo', { cell: snap.cell, symbol: snap.grid[snap.cell], previousValue: before }, clock);
  // Undo moves the selection back to the changed cell; record that like any other selection.
  return snap.cell !== g.selected ? withEvent(undone, 'Cell Selected', { cell: snap.cell }, clock) : undone;
}

/** Stops the timer, stamps the end and records the ending activity. */
export function finish(g: Game, status: Exclude<GameStatus, 'playing'>, activity: Activity, clock: Clock, attrs: EventAttrs = {}): Game {
  const stopped: Game = { ...g, elapsedMs: elapsed(g, clock.now), runningSince: null, finishedAt: clock.now, status, undoStack: [] };
  return withEvent(stopped, activity, attrs, clock);
}

export function pause(g: Game, clock: Clock): Game {
  if (g.status !== 'playing' || g.runningSince === null) return g;
  return withEvent({ ...g, elapsedMs: elapsed(g, clock.now), runningSince: null }, 'Game Paused', {}, clock);
}

/**
 * Restarts the timer. `newSitting` marks coming back to a saved game. If the timer is
 * still running then, the app was killed without a pause: the open run is closed at the
 * last recorded event so closed time never counts.
 */
/**
 * A stored game whose timer is still running was left without a pause (the app was
 * killed). Closes that run at the last recorded event, so closed time never counts.
 */
function closeOpenRun(g: Game, clock: Clock): Game {
  if (g.runningSince === null) return g;
  const closeAt = Math.max(g.runningSince, g.events[g.events.length - 1]?.at ?? g.runningSince);
  return withEvent({ ...g, elapsedMs: elapsed(g, closeAt), runningSince: null }, 'Game Paused', {}, clock, closeAt);
}

export function resume(g: Game, clock: Clock, newSitting: boolean): Game {
  if (g.status !== 'playing' || lastLightOpen(g)) return g;
  if (g.runningSince !== null && !newSitting) return g;
  let next = closeOpenRun(g, clock);
  next = { ...next, runningSince: clock.now, sitting: newSitting ? next.sitting + 1 : next.sitting };
  return withEvent(next, 'Game Resumed', { sitting: next.sitting }, clock);
}

/**
 * How a stored game opens on screen. A game START just created (`fresh`) opens as-is.
 * If the page is hidden (e.g. restored in the background), an open run left by a crash is
 * closed but the timer doesn't start; the caller resumes with a new sitting once visible.
 */
export function openGame(g: Game, opts: { fresh: boolean; hidden: boolean }, clock: Clock): Game {
  if (g.status !== 'playing' || opts.fresh) return g;
  return opts.hidden ? closeOpenRun(g, clock) : resume(g, clock, true);
}

/**
 * A stored game opening on screen. It opens first (a run left open by a crash closes at its last
 * event), then settings changed since it was last open apply, so closed time never counts.
 */
export function openForPlay(g: Game, s: GameSettings, opts: { fresh: boolean; hidden: boolean }, clock: Clock): Game {
  return syncSettings(openGame(g, opts, clock), s, clock);
}

export const giveUp = (g: Game, clock: Clock): Game => (g.status === 'playing' ? finish(g, 'gaveUp', 'Game Given Up', clock) : g);
/** Deleting from Saved Games: the game isn't on screen, so an open run closes at its last event. */
export const abandon = (g: Game, clock: Clock): Game =>
  (g.status === 'playing' ? finish(closeOpenRun(g, clock), 'abandoned', 'Game Abandoned', clock) : g);

const ENTRY_ACTIVITIES: Activity[] = ['Correct Entry', 'Wrong Entry: Rule Break', 'Wrong Entry: Not Proven'];

/** Rebuilds the board from the puzzle plus the recorded events (proves the log is complete). */
export function replayGrid(g: Game): Grid {
  const grid = [...gridOf(g.puzzle)];
  for (const e of g.events) {
    const { cell, symbol } = e.attrs;
    if (cell === undefined) continue;
    if (ENTRY_ACTIVITIES.includes(e.activity) || e.activity === 'Undo') grid[cell] = symbol ?? 0;
    else if (e.activity === 'Erase') grid[cell] = 0;
  }
  return grid;
}

export function isComplete(g: Game): boolean {
  const sol = solutionOf(g);
  return g.grid.every((v, i) => v === sol[i]);
}

export function visibleWrongCells(g: Game): number[] {
  const sol = solutionOf(g);
  const wrong = g.grid.flatMap((v, i) => (v !== 0 && v !== sol[i] ? [i] : []));
  if (g.livesOn || g.settings.mistakeFeedback === 'all') return wrong;
  if (g.settings.mistakeFeedback === 'none') return [];
  return wrong.filter(c => findConflicts(g, c, g.grid[c]).length > 0);
}

/** remaining[d] = size − occurrences of d on the board, never below 0 (wrong entries can overfill). */
export function remaining(g: Game): number[] {
  const out = Array(g.size + 1).fill(g.size);
  out[0] = 0;
  for (const v of g.grid) if (v) out[v] = Math.max(0, out[v] - 1);
  return out;
}

/** Play time of a stored game, counted up to its last recorded event (never time the app was closed). */
export const timeSoFar = (g: Game): number => elapsed(g, g.events[g.events.length - 1]?.at ?? g.startedAt);

/** Share of the non-given cells the player has filled, 0..1. */
export function progress(g: Game): number {
  let open = 0, filled = 0;
  g.grid.forEach((v, i) => { if (!isGiven(g, i)) { open++; if (v) filled++; } });
  return open ? filled / open : 1;
}
