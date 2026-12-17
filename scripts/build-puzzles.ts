/**
 * Writes deterministic graded puzzle packs to src/content/.
 * Run: npm run puzzles
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mulberry32 } from '../src/engine/rng';
import { generatePuzzle, type GenOptions } from '../src/engine/generator';
import { gridToString } from '../src/engine/grid';
import { levelOf } from '../src/engine/solver';
import { ALL_TECHNIQUES } from '../src/engine/techniques';
import type { Level as Band, PuzzleRecord, TechniqueId } from '../src/engine/types';

const SEED = 20261216;
const SINGLES: TechniqueId[] = ['fullHouse', 'hiddenSingleBox', 'hiddenSingleLine', 'nakedSingle'];
const HARD_TARGET: TechniqueId[] = ['nakedPair', 'pointingPair'];
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'content');

const rng = mulberry32(SEED);
const seen = new Set<string>();

/** Generate `n` distinct puzzles (without ids yet). */
function make(label: string, n: number, opts: Omit<GenOptions, 'size'>): Omit<PuzzleRecord, 'id'>[] {
  const out: Omit<PuzzleRecord, 'id'>[] = [];
  let failures = 0;
  while (out.length < n) {
    const g = generatePuzzle(rng, { size: 9, ...opts });
    if (!g) {
      if (++failures > 20) throw new Error(`${label}: generator keeps failing`);
      continue;
    }
    const puzzle = gridToString(g.puzzle);
    if (seen.has(puzzle)) continue;
    seen.add(puzzle);
    out.push({ size: 9, level: levelOf(g.hardest), puzzle, solution: gridToString(g.solution), hardest: g.hardest, clues: g.puzzle.filter(v => v !== 0).length });
    if (out.length % 10 === 0 || n <= 6) console.log(`  ${label}: ${out.length}/${n}`);
  }
  return out;
}

type ChapterSpec = { allowed: TechniqueId[]; target: TechniqueId[]; maxHoles?: number; generate?: number; maxAttempts?: number };
const CHAPTERS: Record<string, ChapterSpec> = {
  ch1: { allowed: ['fullHouse'], target: ['fullHouse'], maxHoles: 8 },
  ch2: { allowed: ['fullHouse'], target: ['fullHouse'] },
  ch3: { allowed: ['fullHouse', 'hiddenSingleBox'], target: ['hiddenSingleBox'] },
  ch4: { allowed: ['fullHouse', 'hiddenSingleBox', 'hiddenSingleLine'], target: ['hiddenSingleLine'] },
  ch5: { allowed: SINGLES, target: ['nakedSingle'] },
  ch6: { allowed: SINGLES, target: ['nakedSingle'], generate: 6 },
  ch7: { allowed: ALL_TECHNIQUES, target: HARD_TARGET, maxAttempts: 500 },
};

const ARCADE: Record<'EASY' | 'MEDIUM' | 'HARD', Omit<GenOptions, 'size'>> = {
  EASY: { allowed: ['fullHouse', 'hiddenSingleBox', 'hiddenSingleLine'], target: ['hiddenSingleBox', 'hiddenSingleLine'] },
  MEDIUM: { allowed: SINGLES, target: ['nakedSingle'] },
  HARD: { allowed: ALL_TECHNIQUES, target: HARD_TARGET, maxAttempts: 500 },
};

const byCluesDesc = (a: { clues: number }, b: { clues: number }) => b.clues - a.clues;

const chapters: Record<string, { training: PuzzleRecord[]; boss: PuzzleRecord }> = {};
for (const [ch, spec] of Object.entries(CHAPTERS)) {
  console.log(ch);
  let ps = make(ch, spec.generate ?? 5, spec).sort(byCluesDesc);
  if (spec.generate) ps = ps.slice(-5); // keep the 5 with the fewest clues
  const training = ps.slice(0, 4).map((p, i) => ({ id: `${ch}-t${i + 1}`, ...p }));
  chapters[ch] = { training, boss: { id: `${ch}-boss`, ...ps[4] } };
}

const arcade = {} as Record<string, PuzzleRecord[]>;
for (const band of ['EASY', 'MEDIUM', 'HARD'] as const) {
  console.log(band);
  arcade[band] = make(band, 100, ARCADE[band]).map((p, i) => ({ id: `arc-${band[0]}-${String(i + 1).padStart(3, '0')}`, ...p }));
}

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'chapters.json'), JSON.stringify(chapters, null, 1) + '\n');
writeFileSync(join(OUT, 'arcade.json'), JSON.stringify(arcade, null, 1) + '\n');
console.log('wrote src/content/chapters.json and src/content/arcade.json');
