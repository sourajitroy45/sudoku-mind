import { symbolOf } from '../engine/geometry';

type Props = {
  size: number;
  remaining: number[] | null;
  notesOn: boolean;
  armed: number | null;
  onSymbol: (d: number) => void;
  onNotes: () => void;
  onErase: () => void;
  onUndo: () => void;
  /** Shown when hints are on: `used` = tiers already used for this move (0–2); disabled when there's nothing to hint. */
  hint: { used: number; disabled: boolean } | null;
  onHint: () => void;
  /** Shown when the auto-fill notes setting is on. */
  onFill: (() => void) | null;
};

/** Symbol rows of at most 6 keys (9×9 splits 5 + 4), then Notes / Erase / Undo, plus Fill notes and Hint when enabled. */
export function NumberPad({ size, remaining, notesOn, armed, onSymbol, onNotes, onErase, onUndo, hint, onHint, onFill }: Props) {
  const perRow = size === 9 ? 5 : Math.min(size, 6);
  const symbols = Array.from({ length: size }, (_, i) => i + 1);
  const tools = 3 + (onFill ? 1 : 0) + (hint ? 1 : 0);
  return (
    <div className="pad">
      <div className="pad-symbols" style={{ gridTemplateColumns: `repeat(${perRow}, 1fr)` }}>
        {symbols.map(d => {
          const left = remaining?.[d];
          return (
            <button key={d} className={`glass pad-key ${armed === d ? 'armed' : ''} ${left === 0 ? 'done' : ''}`} onClick={() => onSymbol(d)}
              aria-label={`${symbolOf(d)}${left !== undefined ? `, ${left} left` : ''}`}>
              {symbolOf(d)}
              {left !== undefined && <span className="left">{left}</span>}
            </button>
          );
        })}
      </div>
      <div className="pad-tools" style={{ ['--tools' as string]: tools }}>
        <button className={`glass pad-key tool ${notesOn ? 'on' : ''}`} onClick={onNotes} aria-pressed={notesOn}>Notes</button>
        <button className="glass pad-key tool" onClick={onErase}>Erase</button>
        <button className="glass pad-key tool" onClick={onUndo}>Undo</button>
        {onFill && <button className="glass pad-key tool" onClick={onFill}>Fill notes</button>}
        {hint && (
          <button className="glass pad-key tool hint" onClick={onHint} disabled={hint.disabled}
            aria-label={hint.used === 0 ? 'Hint' : hint.used === 1 ? 'Hint: show the Lens' : 'Hint: reveal the number'}>
            <span className="hint-icon" aria-hidden="true">✨</span>Hint
            <span className="tier-dots" aria-hidden="true">{[0, 1, 2].map(k => <i key={k} className={k < hint.used ? 'on' : ''} />)}</span>
          </button>
        )}
      </div>
    </div>
  );
}
