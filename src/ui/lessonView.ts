import type { Demo, Lesson, LessonData } from '../content/lessons';
import { geometry, symbolOf } from '../engine/geometry';
import { parseGrid } from '../engine/grid';
import { applyStep } from '../engine/solver';
import { PLACING, TECHNIQUES } from '../engine/techniques';
import type { Region, SolverState, Step, TechniqueId } from '../engine/types';
import { newGame, type Game } from '../game/game';
import { TECHNIQUE_LABEL, regionName } from '../game/hints';

export type Mark = { cell: number; digit: number };

/** One card of a Learn walkthrough: text over a demo board, with what to light, strike and place. */
export type Card = {
  title: string;
  text: string;
  demo: Demo;
  /** Show the demo's notes (candidates). */
  notes: boolean;
  region: number[];
  evidence: number[];
  struck: Mark[];
  placed: Mark | null;
  /** The player's move: only these cells take taps; any placement in `accept` is right. */
  turn: { only: number[]; target: Mark; accept: Mark[] } | null;
};

/** Lessons whose boards show notes: the notes lesson and every elimination technique. */
const SHOWS_NOTES = new Set(['quill', 'twins', 'pointer', 'anchor', 'hiddenTwins', 'trident', 'wings']);

const stateOf = (demo: Demo): SolverState => ({ geo: geometry(demo.size), grid: parseGrid(demo.grid), cands: demo.notes });
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const cellName = (demo: Demo, cell: number) => {
  const geo = geometry(demo.size);
  return `row ${geo.rowOf(cell) + 1}, column ${geo.colOf(cell) + 1}`;
};
const where = (demo: Demo, r: Region) => regionName(demo.size, r);
const digitsOf = (mask: number, size: number) => Array.from({ length: size }, (_, i) => i + 1).filter(d => mask & (1 << d));
const unique = (xs: number[]) => [...new Set(xs)];

/**
 * Several cells, readably: positions within the region when it is a line ("columns 4, 8 and 9"),
 * "the cells in rows 8 and 9 of column 9" when they share a line, else a semicolon list.
 */
function cellsPhrase(demo: Demo, cells: number[], within?: Region): string {
  const geo = geometry(demo.size);
  const rows = unique(cells.map(geo.rowOf)).sort((a, b) => a - b), cols = unique(cells.map(geo.colOf)).sort((a, b) => a - b);
  const nums = (xs: number[]) => list(xs.map(x => String(x + 1)));
  if (within?.kind === 'row') return `columns ${nums(cols)}`;
  if (within?.kind === 'col') return `rows ${nums(rows)}`;
  if (rows.length === 1) return `the cells in columns ${nums(cols)} of row ${rows[0] + 1}`;
  if (cols.length === 1) return `the cells in rows ${nums(rows)} of column ${cols[0] + 1}`;
  const names = cells.map(c => cellName(demo, c));
  return names.length <= 2 ? list(names) : `${names.slice(0, -1).join('; ')}; and ${names[names.length - 1]}`;
}
/** "a naked pair", "an X-Wing". */
function named(t: TechniqueId): string {
  const label = t === 'xWing' ? TECHNIQUE_LABEL[t] : TECHNIQUE_LABEL[t].toLowerCase();
  return `${/^[aeiouxAEIOUX]/.test(label) ? 'an' : 'a'} ${label}`;
}

/** Where to look, in a sentence. */
function lookText(step: Step, demo: Demo): string {
  const at = where(demo, step.focusRegion);
  const d = symbolOf(step.placement?.digit ?? step.eliminations[0]?.digit ?? 0);
  switch (step.technique) {
    case 'fullHouse': return `Look at ${at}. Only one of its cells is empty.`;
    case 'hiddenSingleBox': return `Look at ${at}. Where can a ${d} go?`;
    case 'hiddenSingleLine': return `Look along ${at}. Where can a ${d} go?`;
    case 'nakedSingle': return `Look at ${at}. One of its cells can only be one number.`;
    case 'nakedPair': return `Look at ${at}: two cells hold only the same two notes.`;
    case 'nakedTriple': return `Look at ${at}: three cells share just three notes between them.`;
    case 'hiddenPair': return `Look at ${at}: two numbers fit in only two of its cells.`;
    case 'hiddenTriple': return `Look at ${at}: three numbers fit in only three of its cells.`;
    case 'pointingPair': return `Look at the ${d} notes in ${at}.`;
    case 'boxLineReduction': return `Look at the ${d} notes along ${at}.`;
    case 'xWing': return `Look at the ${d} notes in ${at} and in one more ${step.focusRegion.kind === 'row' ? 'row' : 'column'}.`;
  }
}

/** Why a step works, naming its cells and numbers. */
export function stepText(step: Step, demo: Demo): string {
  const geo = geometry(demo.size), grid = parseGrid(demo.grid), at = where(demo, step.focusRegion);
  const p = step.placement;
  const d = p?.digit ?? step.eliminations[0]?.digit ?? 0;
  const s = symbolOf(d);
  switch (step.technique) {
    case 'fullHouse':
      return `${cap(at)} has one empty cell, and the only number it is missing is ${s}.`;
    case 'hiddenSingleBox':
      return `Every other empty cell in ${at} already sees a ${s} in its row or column, so just one cell is left for it.`;
    case 'hiddenSingleLine':
      return `Every other empty cell in ${at} already sees a ${s} in its ${step.focusRegion.kind === 'row' ? 'column' : 'row'} or box, so just one cell is left for it.`;
    case 'nakedSingle': {
      const seen = new Set(geo.peers[p!.cell].map(c => grid[c]).filter(Boolean));
      const all = Array.from({ length: demo.size }, (_, i) => i + 1).filter(x => seen.has(x)).map(symbolOf);
      return `${cap(cellName(demo, p!.cell))} already sees ${list(all)} in its row, column and box. Only ${s} is left.`;
    }
    case 'nakedPair':
    case 'nakedTriple': {
      const ds = unique(step.evidenceCells.flatMap(c => digitsOf(demo.notes[c], demo.size))).sort((a, b) => a - b).map(symbolOf);
      return `${cap(cellsPhrase(demo, step.evidenceCells))} can only hold ${list(ds)}. Those numbers must fill those cells, so no other cell in ${at} can hold them.`;
    }
    case 'hiddenPair':
    case 'hiddenTriple': {
      const others = geo.cellsOf(step.focusRegion).filter(c => !step.evidenceCells.includes(c) && grid[c] === 0);
      const elsewhere = new Set(others.flatMap(c => digitsOf(demo.notes[c], demo.size)));
      const ds = unique(step.evidenceCells.flatMap(c => digitsOf(demo.notes[c], demo.size))).filter(x => !elsewhere.has(x)).sort((a, b) => a - b).map(symbolOf);
      return `In ${at}, the numbers ${list(ds)} fit only in ${cellsPhrase(demo, step.evidenceCells, step.focusRegion)}. Those cells must take them, so every other note in them goes.`;
    }
    case 'pointingPair': {
      const ev = step.evidenceCells;
      const line: Region = ev.every(c => geo.rowOf(c) === geo.rowOf(ev[0])) ? { kind: 'row', index: geo.rowOf(ev[0]) } : { kind: 'col', index: geo.colOf(ev[0]) };
      return `In ${at}, every ${s} note sits in ${where(demo, line)}. So ${where(demo, line)} can't have a ${s} outside that box.`;
    }
    case 'boxLineReduction': {
      const box: Region = { kind: 'box', index: geo.boxOf(step.evidenceCells[0]) };
      return `Along ${at}, every ${s} note sits inside ${where(demo, box)}. So the rest of ${where(demo, box)} can't have a ${s}.`;
    }
    case 'xWing': {
      const byRow = step.focusRegion.kind === 'row';
      const lines = unique(step.evidenceCells.map(byRow ? geo.rowOf : geo.colOf)).sort((a, b) => a - b);
      const crosses = unique(step.evidenceCells.map(byRow ? geo.colOf : geo.rowOf)).sort((a, b) => a - b);
      const [lk, ck] = byRow ? ['rows', 'columns'] : ['columns', 'rows'];
      return `In ${lk} ${lines[0] + 1} and ${lines[1] + 1}, the ${s} fits only in ${ck} ${crosses[0] + 1} and ${crosses[1] + 1}. Either way it takes one cell in each of those ${ck}, so the rest of them drop the ${s}.`;
    }
  }
}

function resultText(steps: Step[], demo: Demo): string {
  const last = steps[steps.length - 1].placement!;
  const so = `${cellName(demo, last.cell)} must be ${symbolOf(last.digit)}`;
  if (steps.length === 1) return `So ${so}.`;
  const n = steps[0].eliminations.length;
  return `${n} note${n === 1 ? '' : 's'} struck out. Now ${so}: ${named(steps[steps.length - 1].technique)}.`;
}

function turnText(lesson: Lesson, demo: Demo): string {
  const first = demo.steps[0], last = demo.steps[demo.steps.length - 1];
  const at = where(demo, last.focusRegion), s = symbolOf(last.placement!.digit);
  switch (lesson.id) {
    case 'rules':
    case 'fullHouse': return `Your turn. ${cap(at)} has one empty cell. Tap it, then the missing number.`;
    case 'crosshair': return `Your turn. Where does the ${s} go in ${at}? Tap the cell, then the number.`;
    case 'ranger': return `Your turn. Where does the ${s} go along ${at}? Tap the cell, then the number.`;
    case 'loneStar': return `Your turn. One cell in ${at} can only be one number. Find it and place it.`;
    case 'quill': return `Your turn. One cell in ${at} has a single note left. Place it.`;
    default: {
      const from = where(demo, first.focusRegion);
      return `Your turn. ${cap(named(first.technique))} in ${from} proves a number ${from === at ? 'there' : `in ${at}`}. Place it.`;
    }
  }
}

const card = (c: Partial<Card> & Pick<Card, 'title' | 'text' | 'demo' | 'notes'>): Card =>
  ({ region: [], evidence: [], struck: [], placed: null, turn: null, ...c });

function turnCard(lesson: Lesson, demo: Demo, notes: boolean): Card {
  const geo = geometry(demo.size);
  const first = demo.steps[0], last = demo.steps[demo.steps.length - 1];
  const only = geo.cellsOf(last.focusRegion);
  const state = demo.steps.length > 1 ? applyStep(stateOf(demo), first) : stateOf(demo);
  const seen = new Set<string>();
  const accept = PLACING.flatMap(t => TECHNIQUES[t](state))
    .map(st => st.placement!)
    .filter(p => only.includes(p.cell) && !seen.has(`${p.cell}:${p.digit}`) && seen.add(`${p.cell}:${p.digit}`));
  return card({ title: 'Your turn', text: turnText(lesson, demo), demo, notes, turn: { only, target: last.placement!, accept } });
}

/** The Learn walkthrough for a lesson: look, why, result (per demo), then the player's turn. */
export function walkthroughCards(lesson: Lesson, data: LessonData): Card[] {
  const notes = SHOWS_NOTES.has(lesson.id);
  const out: Card[] = [];
  if (lesson.id === 'rules') {
    const demo = data.demos[0], step = demo.steps[0], p = step.placement!, geo = geometry(demo.size);
    out.push(
      card({ title: 'Rows', text: `A row runs across the chart. Each row holds 1 to ${demo.size} exactly once.`, demo, notes,
        region: geo.cellsOf({ kind: 'row', index: geo.rowOf(p.cell) }) }),
      card({ title: 'Columns', text: `A column runs down. Each column holds 1 to ${demo.size} once, too.`, demo, notes,
        region: geo.cellsOf({ kind: 'col', index: geo.colOf(p.cell) }) }),
      card({ title: 'Boxes', text: `The bold outlines mark boxes of ${geo.boxRows} by ${geo.boxCols}. Each box holds 1 to ${demo.size} once.`, demo, notes,
        region: geo.cellsOf({ kind: 'box', index: geo.boxOf(p.cell) }) }),
      card({ title: 'A proof', text: `${stepText(step, demo)} ${resultText([step], demo)}`, demo, notes,
        region: geo.cellsOf(step.focusRegion), placed: p }),
    );
  } else if (lesson.id === 'quill') {
    const demo = data.demos[0], step = demo.steps[0], p = step.placement!, geo = geometry(demo.size);
    out.push(
      card({ title: 'Notes', text: 'The small numbers are notes: what each empty cell could still be. Tap Notes, then numbers, to pencil your own.', demo, notes }),
      card({ title: 'Fill notes', text: 'The Fill notes key writes every cell\'s possibilities at once. In this lesson\'s charts it is always on the keypad.', demo, notes }),
      card({ title: 'Read them', text: `${cap(cellName(demo, p.cell))} has one note left: ${symbolOf(p.digit)}. A cell with a single note is proven.`, demo, notes,
        region: geo.cellsOf(step.focusRegion), evidence: [p.cell] }),
      card({ title: 'The result', text: `So it is ${symbolOf(p.digit)}. Placing it clears ${symbolOf(p.digit)} from the notes around it, and new singles appear.`, demo, notes,
        placed: p }),
    );
  } else {
    for (const demo of data.demos) {
      const geo = geometry(demo.size), step = demo.steps[0];
      const prefix = data.demos.length > 1 ? `${TECHNIQUE_LABEL[step.technique]}: ` : '';
      const look = step.technique === 'xWing'
        ? unique(step.evidenceCells.map(c => step.focusRegion.kind === 'row' ? geo.rowOf(c) : geo.colOf(c)))
          .flatMap(i => geo.cellsOf({ kind: step.focusRegion.kind, index: i }))
        : geo.cellsOf(step.focusRegion);
      out.push(
        card({ title: `${prefix}Look here`, text: lookText(step, demo), demo, notes, region: look }),
        card({ title: `${prefix}Why it works`, text: stepText(step, demo), demo, notes, region: look, evidence: step.evidenceCells }),
        card({ title: `${prefix}The result`, text: resultText(demo.steps, demo), demo, notes,
          evidence: step.evidenceCells, struck: step.eliminations, placed: demo.steps[demo.steps.length - 1].placement! }),
      );
    }
  }
  out.push(turnCard(lesson, data.turn, notes));
  return out;
}

/**
 * A playing Game holding a demo position, for the Board. A placed number clears itself from the notes in
 * its row, column and box (as auto-clear does in play), except notes shown struck through (`keep`).
 */
export function demoGame(demo: Demo, placed: Mark | null, showNotes = true, keep: Mark[] = []): Game {
  const rec = { id: 'demo', size: demo.size, level: 'EASY' as const, puzzle: demo.grid, solution: demo.grid, hardest: 'fullHouse' as const, clues: 0 };
  const g = newGame(rec, { id: 'demo', livesOn: false, settings: { mistakeFeedback: 'all', autoClearNotes: true, inputOrder: 'cellFirst' } }, { now: 0, tzOffsetMin: 0 });
  const grid = [...g.grid];
  const notes = showNotes ? [...demo.notes] : demo.notes.map(() => 0);
  if (placed) {
    grid[placed.cell] = placed.digit;
    notes[placed.cell] = 0;
    const kept = new Set(keep.map(m => `${m.cell}:${m.digit}`));
    for (const c of geometry(demo.size).peers[placed.cell]) {
      if (!kept.has(`${c}:${placed.digit}`)) notes[c] &= ~(1 << placed.digit);
    }
  }
  return { ...g, grid, notes };
}
