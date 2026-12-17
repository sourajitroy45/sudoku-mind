import { useCallback, useEffect, useRef, useState } from 'react';
import EASY_PACK from '../content/packs/9-EASY.json'; // temporary bridge; screen removed in plan 02 Task 9
import type { PuzzleRecord } from '../engine/types';
import { type Game, erase, isComplete, newGame, placeDigit, select, undo } from '../game/play';
import { Board } from './Board';
import { NumberPad } from './NumberPad';
import './board.css';

const EASY = EASY_PACK as PuzzleRecord[];

function randomGame(exceptId?: string): Game {
  const pool = EASY.length > 1 ? EASY.filter(p => p.id !== exceptId) : EASY;
  return newGame(pool[Math.floor(Math.random() * pool.length)]);
}

export function ArcadeScreen({ onBack }: { onBack: () => void }) {
  const [game, setGame] = useState<Game>(() => randomGame());
  const [message, setMessage] = useState('Tap a cell, then a number.');
  const [flash, setFlash] = useState<number[]>([]);
  const flashTimer = useRef<number | undefined>(undefined);
  const done = isComplete(game);

  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  const onDigit = useCallback((d: number) => {
    const { game: next, result } = placeDigit(game, d);
    setGame(next);
    if (result.kind === 'conflict') {
      setMessage(result.message);
      setFlash([...result.cells, next.selected!]);
      window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setFlash([]), 600);
    } else if (result.kind === 'unproven') setMessage(result.message);
    else if (result.kind === 'correct') setMessage('');
  }, [game]);

  const onErase = useCallback(() => { setGame(erase(game)); setMessage(''); }, [game]);
  const onUndo = useCallback(() => { setGame(undo(game)); setMessage(''); }, [game]);

  // Desktop keyboard: digits, Backspace/Delete, Ctrl/Cmd+Z, arrows.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (done) return;
      if (/^[1-9]$/.test(e.key)) onDigit(Number(e.key));
      else if (e.key === 'Backspace' || e.key === 'Delete') onErase();
      else if (e.key === 'z' && (e.metaKey || e.ctrlKey)) onUndo();
      else if (e.key.startsWith('Arrow')) {
        const s = game.selected ?? 40;
        const r = Math.floor(s / 9), c = s % 9;
        const [dr, dc] = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key] ?? [0, 0];
        setGame(select(game, ((r + dr + 9) % 9) * 9 + ((c + dc + 9) % 9)));
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game, done, onDigit, onErase, onUndo]);

  const next = () => { setGame(randomGame(game.id)); setMessage('Tap a cell, then a number.'); setFlash([]); };

  return (
    <main className="screen arcade">
      <header className="hud">
        <button className="hud-back" onClick={onBack} aria-label="Back to title">◀</button>
        <span className="pixel glow hud-title">ARCADE · EASY</span>
        <span className="mono dim hud-id">{game.id}</span>
      </header>
      <Board game={game} flash={flash} onSelect={c => setGame(select(game, c))} />
      <p className={`msg mono ${flash.length ? 'danger' : message.startsWith('Not proven') ? 'warn' : 'dim'}`} aria-live="polite">
        {message || ' '}
      </p>
      <NumberPad onDigit={onDigit} onErase={onErase} onUndo={onUndo} />
      {done && (
        <div className="overlay" role="dialog" aria-label="Puzzle cleared">
          <p className="pixel glow pulse cleared">CLEARED!</p>
          <button className="btn" onClick={next} autoFocus>NEXT PUZZLE</button>
          <button className="btn ghost" onClick={onBack}>TITLE</button>
        </div>
      )}
    </main>
  );
}
