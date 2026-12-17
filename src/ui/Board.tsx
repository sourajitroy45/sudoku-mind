import { geometry } from '../engine/geometry';
import type { Game } from '../game/play';

type Props = { game: Game; flash: number[]; onSelect: (cell: number) => void };

const { boxOf, colOf, rowOf } = geometry(9);

export function Board({ game, flash, onSelect }: Props) {
  const sel = game.selected;
  const selDigit = sel !== null ? game.grid[sel] : 0;
  return (
    <div className="board" role="grid" aria-label="Sudoku board">
      {game.grid.map((v, i) => {
        const peer = sel !== null && i !== sel &&
          (rowOf(i) === rowOf(sel) || colOf(i) === colOf(sel) || boxOf(i) === boxOf(sel));
        const cls = [
          'cell',
          game.givens[i] ? 'given' : game.wrong[i] ? 'wrong' : v ? 'entry' : '',
          i === sel ? 'sel' : peer ? 'peer' : '',
          selDigit !== 0 && v === selDigit ? 'match' : '',
          flash.includes(i) ? 'flash' : '',
          colOf(i) % 3 === 2 && colOf(i) !== 8 ? 'br' : '',
          rowOf(i) % 3 === 2 && rowOf(i) !== 8 ? 'bb' : '',
        ].filter(Boolean).join(' ');
        return (
          <button key={i} className={cls} role="gridcell" onClick={() => onSelect(i)}
            aria-label={`Row ${rowOf(i) + 1} column ${colOf(i) + 1}${v ? `, ${v}` : ', empty'}`}>
            {v || ''}
          </button>
        );
      })}
    </div>
  );
}
