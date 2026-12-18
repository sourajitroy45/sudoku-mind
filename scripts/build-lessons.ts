/**
 * Writes src/content/lessons.json: for each lesson, demo positions, a "your turn" position,
 * 10 practice charts and 1 trial chart. Deterministic. Run: npm run lessons
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mulberry32, hashString } from '../src/engine/rng';
import { generatePuzzle } from '../src/engine/generator';
import { gridToString, initState } from '../src/engine/grid';
import { applyStep, levelOf } from '../src/engine/solver';
import { findStep, PLACING, TECHNIQUE_ORDER } from '../src/engine/techniques';
import type { Grid, PuzzleRecord, Size, SolverState, Step, TechniqueId } from '../src/engine/types';
import { LESSONS, type Demo, type Lesson, type LessonData } from '../src/content/lessons';

const BASE_SEED = 20261218;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'content', 'lessons.json');
const PRACTICE = 10;
/** The rules lesson starts gently: few empty cells. */
const MAX_HOLES: Record<string, number> = { rules: 10 };

const upTo = (t: TechniqueId) => TECHNIQUE_ORDER.slice(0, TECHNIQUE_ORDER.indexOf(t) + 1);
const seen = new Set<string>();

function generator(key: string) {
  const rng = mulberry32((BASE_SEED ^ hashString(key)) >>> 0);
  return (size: Size, allowed: TechniqueId[], target: TechniqueId[], maxHoles?: number) => {
    for (let misses = 0; misses < 5000; misses++) {
      const g = generatePuzzle(rng, { size, allowed, target, maxHoles, maxAttempts: 200 });
      if (!g) continue;
      const puzzle = gridToString(g.puzzle);
      if (seen.has(puzzle)) continue;
      seen.add(puzzle);
      return { puzzle, solution: gridToString(g.solution), hardest: g.hardest, clues: g.puzzle.filter(v => v !== 0).length, grid: g.puzzle };
    }
    throw new Error(`${key}: generator keeps failing`);
  };
}

const toDemo = (size: Size, s: SolverState, steps: Step[]): Demo =>
  ({ size, grid: gridToString(s.grid), notes: s.cands.map((m, i) => (s.grid[i] ? 0 : m)), steps });

type Found = { demo: Demo; fresh: boolean; score: number };

/**
 * Every teachable position for `tech` along a simplest-first solve, best first.
 * A placing technique is its own move. An eliminating one must unlock a placement at once.
 * Best of all is a position read from the board alone: on the grid's own candidates (what Fill notes
 * shows), this technique is the very first step, so every note on the demo board can be checked by eye
 * and the placement it unlocks didn't exist before it. Positions on the solver's built-up candidates
 * (which hide notes removed by earlier steps) are a fallback.
 */
function positions(puzzle: Grid, size: Size, allowed: TechniqueId[], tech: TechniqueId): Found[] {
  const placing = PLACING.filter(t => allowed.includes(t));
  const found: Found[] = [];
  const looked = new Set<string>();
  let s = initState(puzzle);
  for (let k = 0; k < 1000 && s.grid.some(v => v === 0); k++) {
    const step = findStep(s, allowed);
    if (!step) break;
    if (step.technique === tech && step.placement) found.push({ demo: toDemo(size, s, [step]), fresh: true, score: 0 });
    if (!PLACING.includes(tech)) {
      const key = gridToString(s.grid);
      if (!looked.has(key)) {
        looked.add(key);
        const board = initState(s.grid);
        const first = findStep(board, allowed);
        if (first && first.technique === tech && !first.placement) {
          const place = findStep(applyStep(board, first), placing);
          if (place) {
            const cleared = new Set(first.eliminations.map(e => e.cell));
            found.push({ demo: toDemo(size, board, [first, place]), fresh: true, score: 10 + (cleared.has(place.placement!.cell) ? 2 : 1) });
          }
        }
      }
      if (step.technique === tech) {
        const place = findStep(applyStep(s, step), placing);
        if (place) {
          const cleared = new Set(step.eliminations.map(e => e.cell));
          found.push({ demo: toDemo(size, s, [step, place]), fresh: false, score: cleared.has(place.placement!.cell) ? 2 : 1 });
        }
      }
    }
    s = applyStep(s, step);
  }
  return found.sort((a, b) => b.score - a.score);
}

function build(lesson: Lesson): LessonData {
  const t0 = Date.now();
  const allowed = upTo(lesson.upTo);
  const make = generator(`lesson:${lesson.id}`);
  const rec = (d: ReturnType<ReturnType<typeof generator>>, size: Size, id: string): PuzzleRecord =>
    ({ id, size, level: levelOf(d.hardest), puzzle: d.puzzle, solution: d.solution, hardest: d.hardest, clues: d.clues });

  const practiceDrafts = Array.from({ length: PRACTICE }, () => make(lesson.practiceSize, allowed, lesson.techniques, MAX_HOLES[lesson.id]));
  const trialDraft = make(lesson.trialSize, allowed, lesson.techniques, MAX_HOLES[lesson.id]);

  // One demo per technique (two for a single-technique lesson: the walkthrough and the turn), each from a
  // different chart. Board-only positions first: from the lesson's charts, then extra generated puzzles,
  // and only then the solver's built-up notes.
  const wanted = lesson.techniques.length > 1 ? [...lesson.techniques, lesson.techniques[0]] : [lesson.techniques[0], lesson.techniques[0]];
  const picks: Demo[] = [];
  const used = new Set<number>();
  const extra = generator(`lesson-demo:${lesson.id}`);
  const extraPool: Grid[] = [];
  const pick = (tech: TechniqueId): Demo => {
    const charts = practiceDrafts.map((d, i) => ({ i, list: used.has(i) ? [] : positions(d.grid, lesson.practiceSize, allowed, tech) }));
    const freshChart = charts.find(c => c.list[0]?.fresh);
    if (freshChart) { used.add(freshChart.i); return freshChart.list[0].demo; }
    for (let tries = 0; tries < 120; tries++) {
      if (extraPool.length <= tries) extraPool.push(extra(lesson.practiceSize, allowed, [tech]).grid);
      const list = positions(extraPool[tries], lesson.practiceSize, allowed, tech);
      if (list[0]?.fresh) { extraPool.splice(tries, 1); return list[0].demo; }
    }
    const fallback = charts.find(c => c.list.length > 0);
    if (!fallback) throw new Error(`${lesson.id}: no demo for ${tech}`);
    console.log(`  ${lesson.id}: ${tech} demo uses the solver's built-up notes`);
    used.add(fallback.i);
    return fallback.list[0].demo;
  };
  for (const tech of wanted) picks.push(pick(tech));
  const turn = picks.pop()!;

  const pad = (n: number) => String(n).padStart(2, '0');
  const data: LessonData = {
    demos: picks,
    turn,
    practice: practiceDrafts.map((d, i) => rec(d, lesson.practiceSize, `L-${lesson.id}-p${pad(i + 1)}`)),
    trial: rec(trialDraft, lesson.trialSize, `L-${lesson.id}-trial`),
  };
  console.log(`${lesson.id.padEnd(12)} ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  return data;
}

const out: Record<string, LessonData> = {};
for (const lesson of LESSONS) out[lesson.id] = build(lesson);
writeFileSync(OUT, JSON.stringify(out));
console.log(`wrote ${OUT}`);
