import { geometry, symbolOf } from '../engine/geometry';
import { parseGrid } from '../engine/grid';
import { isGiven, type Game } from '../game/game';

type Props = {
  game: Game;
  wrong: number[];
  flash: number[];
  highlightPeers: boolean;
  highlightMatching: boolean;
  /** Symbol to glow when nothing is selected (symbol-first input). */
  armed: number | null;
  /** A cell just filled correctly: sparkles briefly. */
  twinkle: number | null;
  /** A cell whose entry broke a rule: shakes briefly. */
  shake: number | null;
  showSolution: boolean;
  onSelect: (cell: number) => void;
};

export function Board({ game, wrong, flash, highlightPeers, highlightMatching, armed, twinkle, shake, showSolution, onSelect }: Props) {
  const geo = geometry(game.size);
  const solution = showSolution ? parseGrid(game.solution) : null;
  const sel = game.selected;
  const matchDigit = sel !== null && game.grid[sel] ? game.grid[sel] : armed ?? 0;
  const wrongSet = new Set(wrong);

  return (
    <div className={`board size-${game.size}`} role="grid" aria-label="Sudoku board" style={{ ['--n' as string]: game.size }}>
      {game.grid.map((v, i) => {
        const r = geo.rowOf(i), c = geo.colOf(i);
        const peer = highlightPeers && sel !== null && i !== sel &&
          (r === geo.rowOf(sel) || c === geo.colOf(sel) || geo.boxOf(i) === geo.boxOf(sel));
        const revealed = solution && (v === 0 || wrongSet.has(i)) ? solution[i] : 0;
        const shown = revealed || v;
        const cls = [
          'cell',
          isGiven(game, i) ? 'given' : revealed ? 'revealed' : wrongSet.has(i) ? 'wrong' : v ? 'entry' : '',
          i === sel ? 'sel' : peer ? 'peer' : '',
          highlightMatching && matchDigit !== 0 && shown === matchDigit ? 'match' : '',
          flash.includes(i) ? 'flash' : '',
          twinkle === i ? 'spark' : '',
          shake === i ? 'shake' : '',
          (Math.floor(r / geo.boxRows) + Math.floor(c / geo.boxCols)) % 2 === 1 ? 'alt' : '',
          c > 0 && c % geo.boxCols === 0 ? 'bx' : '',
          r > 0 && r % geo.boxRows === 0 ? 'by' : '',
        ].filter(Boolean).join(' ');
        const notes = !shown && game.notes[i];
        return (
          <button key={i} className={cls} role="gridcell" onClick={() => onSelect(i)}
            aria-label={`Row ${r + 1} column ${c + 1}${shown ? `, ${symbolOf(shown)}` : ', empty'}`}>
            {shown ? <span className="digit">{symbolOf(shown)}</span> : notes ? (
              <span className="notes" style={{ gridTemplateColumns: `repeat(${geo.boxCols}, 1fr)` }} aria-hidden="true">
                {Array.from({ length: game.size }, (_, k) => (
                  <span key={k}>{notes & (1 << (k + 1)) ? symbolOf(k + 1) : ''}</span>
                ))}
              </span>
            ) : ''}
          </button>
        );
      })}
    </div>
  );
}
