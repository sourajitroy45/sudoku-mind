import type { Level, Size } from '../engine/types';

export type Settings = {
  showTimer: boolean;
  livesOn: boolean;
  highlightMatching: boolean;
  highlightPeers: boolean;
  mistakeFeedback: 'all' | 'rules' | 'none';
  autoClearNotes: boolean;
  showRemaining: boolean;
  inputOrder: 'cellFirst' | 'symbolFirst';
  lastSize: Size;
  lastLevel: Level;
  /** Orrin's prologue has been seen (shown once on first launch, replayable from Settings). */
  prologueSeen: boolean;
  /** Stars on The Sky when it was last shown (null until first shown), so new stars can animate in. */
  lastSkyStarCount: number | null;
  /** 0.4 additions */
  hintsOn: boolean;
  autoFillNotes: boolean;
  largerText: boolean;
  keepAwake: boolean;
  soundEffects: boolean;
  music: boolean;
  volume: number;
  /** 0.4.1: iPhone sound plays even with the silent switch on (pauses other apps' music while sound is on). */
  playOnSilent: boolean;
  /** 0.5: trivia question ids already shown (Last Light picks unseen ones first). */
  triviaSeen: string[];
  /** 0.5: lessons whose Learn walkthrough is finished. */
  lessonsLearned: string[];
  /** Highest rank already celebrated (null until first set, so upgrades don't pop a level-up). */
  lastRankShown: string | null;
};

export const DEFAULT_SETTINGS: Settings = {
  showTimer: true,
  livesOn: false,
  highlightMatching: true,
  highlightPeers: true,
  mistakeFeedback: 'all',
  autoClearNotes: true,
  showRemaining: true,
  inputOrder: 'cellFirst',
  lastSize: 9,
  lastLevel: 'EASY',
  prologueSeen: false,
  lastSkyStarCount: null,
  hintsOn: true,
  autoFillNotes: false,
  largerText: false,
  keepAwake: false,
  soundEffects: true,
  music: false,
  volume: 0.6,
  playOnSilent: true,
  triviaSeen: [],
  lessonsLearned: [],
  lastRankShown: null,
};

/** The settings a game carries with it (and reports in its event log). */
export type GameSettings = Pick<Settings, 'mistakeFeedback' | 'autoClearNotes' | 'inputOrder'>;

export const gameSettingsOf = (s: Settings): GameSettings =>
  ({ mistakeFeedback: s.mistakeFeedback, autoClearNotes: s.autoClearNotes, inputOrder: s.inputOrder });
