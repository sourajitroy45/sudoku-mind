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
};

/** Symbol rows of at most 6 keys (9×9 splits 5 + 4), then NOTES / ERASE / UNDO. */
export function NumberPad({ size, remaining, notesOn, armed, onSymbol, onNotes, onErase, onUndo }: Props) {
  const perRow = size === 9 ? 5 : Math.min(size, 6);
  const symbols = Array.from({ length: size }, (_, i) => i + 1);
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
      <div className="pad-tools">
        <button className={`glass pad-key tool ${notesOn ? 'on' : ''}`} onClick={onNotes} aria-pressed={notesOn}>Notes</button>
        <button className="glass pad-key tool" onClick={onErase}>Erase</button>
        <button className="glass pad-key tool" onClick={onUndo}>Undo</button>
      </div>
    </div>
  );
}
