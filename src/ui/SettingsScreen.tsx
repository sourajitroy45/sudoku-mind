import type { ReactNode } from 'react';
import type { Settings } from '../game/settings';
import type { Go } from './route';
import { SkyCanvas } from './SkyCanvas';
import { useStore } from './store';

type BoolKey = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];

function Row({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <div className="set-row">
      <div className="set-text">
        <span className="set-label">{label}</span>
        {note && <span className="set-note">{note}</span>}
      </div>
      {children}
    </div>
  );
}

export function SettingsScreen({ go }: { go: Go }) {
  const { settings, setSettings, persistent } = useStore();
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
      <div className="set-row column">
        <span className="set-label">{label}</span>
        <div className="seg" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
          {options.map(([value, text]) => (
            <button key={value} className={`seg-btn small ${settings[key] === value ? 'on' : ''}`} aria-pressed={settings[key] === value}
              onClick={() => setSettings({ ...settings, [key]: value })}>{text}</button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
    <SkyCanvas constellations={false} />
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
      <h2 className="pick-label">The story</h2>
      <button className="btn ghost replay" onClick={() => go({ name: 'prologue' })}>Replay the prologue</button>
    </main>
    </>
  );
}
