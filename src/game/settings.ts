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
};

/** The settings a game carries with it (and reports in its event log). */
export type GameSettings = Pick<Settings, 'mistakeFeedback' | 'autoClearNotes' | 'inputOrder'>;

export const gameSettingsOf = (s: Settings): GameSettings =>
  ({ mistakeFeedback: s.mistakeFeedback, autoClearNotes: s.autoClearNotes, inputOrder: s.inputOrder });
