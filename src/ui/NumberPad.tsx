type Props = { onDigit: (d: number) => void; onErase: () => void; onUndo: () => void };

export function NumberPad({ onDigit, onErase, onUndo }: Props) {
  const key = (d: number) => <button key={d} className="pad-key" onClick={() => onDigit(d)}>{d}</button>;
  return (
    <div className="pad">
      {[1, 2, 3, 4, 5].map(key)}
      <button className="pad-key tool" onClick={onErase}>ERASE</button>
      {[6, 7, 8, 9].map(key)}
      <button className="pad-key tool wide" onClick={onUndo}>UNDO</button>
    </div>
  );
}
