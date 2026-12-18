import { useState, type ReactNode } from 'react';
import type { Settings } from '../game/settings';
import type { Go } from './route';
import { soundCheckNote } from './copy';
import { useStore } from './store';

/** Only Safari (iOS 17+) can choose whether sound plays through the silent switch. */
const hasAudioSession = typeof navigator !== 'undefined' && 'audioSession' in navigator;

type BoolKey = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];

function Row({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <div className="glass set-row">
      <div className="set-text">
        <span className="set-label">{label}</span>
        {note && <span className="set-note">{note}</span>}
      </div>
      {children}
    </div>
  );
}

export function SettingsScreen({ go }: { go: Go }) {
  const { settings, setSettings, persistent, sound } = useStore();
  const volume = Math.round(settings.volume * 100);
  const [check, setCheck] = useState<string | null>(null);
  const toggle = (key: BoolKey, label: string, note?: string) => (
    <Row label={label} note={note}>
      <button className={`switch ${settings[key] ? 'on' : ''}`} role="switch" aria-checked={settings[key]} aria-label={label}
        onClick={() => setSettings({ ...settings, [key]: !settings[key] })}>
        <span>{settings[key] ? 'On' : 'Off'}</span>
      </button>
    </Row>
  );
  function choice<K extends 'mistakeFeedback' | 'inputOrder'>(key: K, label: string, options: [Settings[K], string][]) {
    return (
      <div className="glass set-row column">
        <span className="set-label">{label}</span>
        <div className="seg" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
          {options.map(([value, text]) => (
            <button key={value} className={`glass seg-btn small ${settings[key] === value ? 'on' : ''}`} aria-pressed={settings[key] === value}
              onClick={() => setSettings({ ...settings, [key]: value })}>{text}</button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
    <main className="screen picker settings">
      <header className="hud">
        <button className="hud-back" onClick={() => go({ name: 'home' })} aria-label="Back to The Sky">◀</button>
        <h1 className="hud-title">Settings</h1>
        <span className="hud-id" />
      </header>
      {!persistent && <p className="set-warn">This browser is blocking storage, so progress won't be saved.</p>}
      <h2 className="pick-label">Gameplay</h2>
      {toggle('showTimer', 'Show timer')}
      {toggle('livesOn', 'Lives (3 per game)', 'Applies to new games. While lives are on, every wrong entry is marked.')}
      {toggle('highlightMatching', 'Highlight matching numbers')}
      {toggle('highlightPeers', 'Highlight row, column and box')}
      {choice('mistakeFeedback', 'Show mistakes', [['all', 'Every wrong entry'], ['rules', 'Only rule breaks'], ['none', 'None']])}
      {toggle('autoClearNotes', 'Clear notes automatically')}
      {toggle('showRemaining', 'Show how many of each are left')}
      {choice('inputOrder', 'Input order', [['cellFirst', 'Cell, then number'], ['symbolFirst', 'Number, then cells']])}
      <h2 className="pick-label">Hints and help</h2>
      {toggle('hintsOn', 'Hints', 'A Hint key: Glimmer, then Lens, then Reveal. Each lowers that move\'s Starlight.')}
      {toggle('autoFillNotes', 'Fill notes', 'A key that pencils every empty cell\'s candidates into its notes.')}
      <h2 className="pick-label">Comfort</h2>
      {toggle('largerText', 'Larger text')}
      {toggle('keepAwake', 'Keep screen awake', 'While a game is open, where the browser allows it.')}
      <h2 className="pick-label">Sound</h2>
      {toggle('soundEffects', 'Sound effects')}
      {toggle('music', 'Music', 'A slow, quiet ambient pad.')}
      <Row label="Volume" note={`${volume}%`}>
        <input type="range" className="volume" min={0} max={100} step={5} value={volume} aria-label="Volume"
          style={{ ['--v' as string]: `${volume}%` }}
          onChange={e => setSettings({ ...settings, volume: Number(e.target.value) / 100 })}
          onPointerUp={() => sound.play('correct')} onKeyUp={() => sound.play('correct')} />
      </Row>
      {hasAudioSession && toggle('playOnSilent', 'Play when iPhone is on silent', 'Pauses music from other apps while Sudoku Mind has sound on.')}
      <Row label="Sound check" note={check ?? 'Plays a chime.'}>
        <button className="glass seg-btn small sound-check" onClick={() => {
          sound.play('correct');
          setTimeout(() => setCheck(soundCheckNote(sound.status())), 300);
        }}>Play</button>
      </Row>
      <h2 className="pick-label">The story</h2>
      <button className="btn ghost replay" onClick={() => go({ name: 'prologue' })}>Replay the prologue</button>
    </main>
    </>
  );
}
