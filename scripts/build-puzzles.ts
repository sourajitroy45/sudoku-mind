/**
 * Writes one deterministic graded puzzle pack per mode (size + level) to src/content/packs/.
 * Run: npm run puzzles
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mulberry32, hashString } from '../src/engine/rng';
import { generatePuzzle } from '../src/engine/generator';
import { gridToString } from '../src/engine/grid';
import { levelOf } from '../src/engine/solver';
import { TECHNIQUE_ORDER } from '../src/engine/techniques';
import { LEVELS, modeId } from '../src/game/modes';
import type { Level, PuzzleRecord, Size, TechniqueId } from '../src/engine/types';

const BASE_SEED = 20261217;
const COUNT = 150;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'content', 'packs');

type Draft = Omit<PuzzleRecord, 'id' | 'level'>;

const techsOf = (level: Level) => TECHNIQUE_ORDER.filter(t => levelOf(t) === level);
const allowedUpTo = (level: Level) => TECHNIQUE_ORDER.filter(t => LEVELS.indexOf(levelOf(t)) <= LEVELS.indexOf(level));
const TARGET: Record<Level, TechniqueId[]> = {
  EASY: ['hiddenSingleBox', 'hiddenSingleLine'],
  MEDIUM: ['nakedSingle'],
  HARD: techsOf('HARD'),
  EXPERT: techsOf('EXPERT'),
};

const seen = new Set<string>();
const seedFor = (key: string) => mulberry32((BASE_SEED ^ hashString(key)) >>> 0);

/** Yields distinct puzzles from one seeded stream until `stop` says enough. */
function generate(key: string, size: Size, allowed: TechniqueId[], target: TechniqueId[], stop: (pool: Draft[]) => boolean, cap: number): Draft[] {
  const rng = seedFor(key);
  const pool: Draft[] = [];
  let misses = 0;
  const t0 = Date.now();
  while (!stop(pool)) {
    if (pool.length >= cap) throw new Error(`${key}: no usable split after ${cap} puzzles`);
    const g = generatePuzzle(rng, { size, allowed, target, maxAttempts: 200 });
    if (!g) {
      if (++misses > 5000) throw new Error(`${key}: generator keeps failing (${pool.length} found)`);
      continue;
    }
    const puzzle = gridToString(g.puzzle);
    if (seen.has(puzzle)) continue;
    seen.add(puzzle);
    pool.push({ size, puzzle, solution: gridToString(g.solution), hardest: g.hardest, clues: g.puzzle.filter(v => v !== 0).length });
    if (pool.length % 25 === 0) console.log(`  ${key}: ${pool.length} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  }
  return pool;
}

function finish(mode: string, level: Level, drafts: Draft[]): PuzzleRecord[] {
  return [...drafts]
    .sort((a, b) => b.clues - a.clues)
    .map((d, i) => ({ id: `${mode}-${String(i + 1).padStart(3, '0')}`, level, ...d }));
}

/**
 * 6×6 rule: Hard = needs a Hard technique and has at least T clues; Expert = needs a Hard
 * technique with fewer than T clues, or needs an Expert technique. Returns T and both sides,
 * or null if no T gives each side COUNT.
 */
function split6(pool: Draft[]): { t: number; hard: Draft[]; expert: Draft[] } | null {
  const hardTech = pool.filter(p => levelOf(p.hardest) === 'HARD');
  const expertTech = pool.filter(p => levelOf(p.hardest) === 'EXPERT');
  const clueValues = [...new Set(hardTech.map(p => p.clues))].sort((a, b) => a - b);
  let best: { t: number; hard: Draft[]; expert: Draft[] } | null = null;
  for (const t of clueValues) {
    const hard = hardTech.filter(p => p.clues >= t);
    const expert = [...hardTech.filter(p => p.clues < t), ...expertTech];
    if (hard.length < COUNT || expert.length < COUNT) continue;
    if (!best || Math.min(hard.length, expert.length) > Math.min(best.hard.length, best.expert.length)) best = { t, hard, expert };
  }
  return best;
}

const packs: Record<string, PuzzleRecord[]> = {};
const t0 = Date.now();
for (const size of [6, 9] as Size[]) {
  for (const level of ['EASY', 'MEDIUM'] as Level[]) {
    const mode = modeId(size, level);
    console.log(mode);
    packs[mode] = finish(mode, level, generate(mode, size, allowedUpTo(level), TARGET[level], p => p.length >= COUNT, COUNT));
  }
  if (size === 9) {
    for (const level of ['HARD', 'EXPERT'] as Level[]) {
      const mode = modeId(size, level);
      console.log(mode);
      packs[mode] = finish(mode, level, generate(mode, size, allowedUpTo(level), TARGET[level], p => p.length >= COUNT, COUNT));
    }
  } else {
    console.log('6-HARD + 6-EXPERT (shared pool)');
    const pool = generate('6-HARD', 6, allowedUpTo('EXPERT'), [...TARGET.HARD, ...TARGET.EXPERT], p => split6(p) !== null, 4000);
    const { t, hard, expert } = split6(pool)!;
    console.log(`  6×6 clue threshold T = ${t} (pool ${pool.length}: ${hard.length} hard, ${expert.length} expert)`);
    // Keep the COUNT hardest-looking of each side: lowest clues for Expert, highest for Hard.
    packs['6-HARD'] = finish('6-HARD', 'HARD', [...hard].sort((a, b) => b.clues - a.clues).slice(0, COUNT));
    packs['6-EXPERT'] = finish('6-EXPERT', 'EXPERT', [...expert].sort((a, b) => a.clues - b.clues).slice(0, COUNT));
  }
}

mkdirSync(OUT, { recursive: true });
for (const [mode, records] of Object.entries(packs)) {
  writeFileSync(join(OUT, `${mode}.json`), JSON.stringify(records) + '\n');
  console.log(`wrote packs/${mode}.json (${records.length})`);
}
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
