# Sudoku Mind — Plan 02: Board Sizes, Levels and Saves (release 0.2)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship v0.2: open Play at 6×6 and 9×9 in four levels (Easy, Medium,
Hard, Expert). Games have notes, a timer, optional lives and Give Up. Every game
saves after each move, can be continued from Home or Saved Games, records its
full event history, and moves to history when finished.

**Architecture:**
- The engine (`src/engine/`) stops assuming 9×9. A memoized `Geometry` (size,
  box shape, regions, peers) is derived from the grid's length and carried in
  `SolverState`. Every technique, the solver, the backtracker, the generator
  and `justify` read it.
- Five new elimination techniques extend the human-style solver, so it can
  grade four levels.
- The offline `tsx` script writes one deterministic JSON pack per mode
  (size + level). The app lazy-loads a pack when that mode is first played.
  The service worker precaches every pack.
- `src/game/` holds a pure, serializable `Game` model. Every action takes a
  `Clock` and appends `GameEvent`s.
- `src/storage/` keeps settings, saved games, history and played-puzzle records
  in IndexedDB behind a small key-value interface. An in-memory version of that
  interface is used for tests.
- React screens: Home, Play picker, Game, Saved Games, Settings.

**Tech Stack:** Vite, React, TypeScript (strict), Vitest, tsx, IndexedDB (no
library), GitHub Actions + Pages.

**Spec:** `docs/superpowers/specs/2026-12-17-sudoku-mind-v2-design.md`
(release plan row 0.2). Carried-over detail lives in
`docs/superpowers/specs/2026-12-16-sudoku-mind-design.md`.

## Global Constraints

- **Packages:** approved only, and no new ones in this plan.
  - Runtime: `react`, `react-dom`, `@fontsource/press-start-2p`,
    `@fontsource/ibm-plex-mono`.
  - Dev: `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`,
    `@types/react-dom`, `vitest`, `tsx`.
  - Node built-ins used by scripts get typed in `scripts/node-shims.d.ts`, not
    by installing `@types/node`.
- **Privacy:** no network calls at runtime, and all data stays on the device.
- **Purity:** `src/engine/**` and `src/game/**` must not import React or touch
  the DOM or browser storage.
- **TypeScript** `strict: true`; Vitest with `globals: true`; tests written
  first.
- **Project root:** `~/claude-code/projects/Sudoku Mind/`. The path contains a
  space, so always quote it.
- **Repo and hosting:** repo `sourajitroy45/sudoku-mind`, served at
  `https://sourajitroy45.github.io/sudoku-mind/` with Vite `base: '/sudoku-mind/'`.
  A push to `main` deploys.
- **Board sizes:**

  | Size | Box shape | Symbols | In 0.2 |
  |---|---|---|---|
  | 6×6 | 2 rows × 3 columns | 1–6 | Yes |
  | 9×9 | 3 × 3 | 1–9 | Yes |
  | 12×12 | 3 rows × 4 columns | 1–9, A, B, C (digits 10–12) | Engine only; no packs or UI until 0.7 |

- **Board indexing:** `cell = row * size + col`. Empty = `0`. Grid strings use
  `.` for empty, `1`–`9`, then `A` = 10, `B` = 11, `C` = 12.
- **Box index:** `Math.floor(row / boxRows) * (size / boxCols) + Math.floor(col / boxCols)`.
- **Candidate masks:** bit `d` set means digit `d` is possible. The full mask
  is `((1 << (size + 1)) - 1) & ~1`, so 126 for 6×6, 1022 for 9×9 and 8190 for
  12×12.
- **Technique order, easiest to hardest:** `fullHouse`, `hiddenSingleBox`,
  `hiddenSingleLine`, `nakedSingle`, `nakedPair`, `pointingPair`,
  `boxLineReduction`, `hiddenPair`, `nakedTriple`, `hiddenTriple`, `xWing`.
- **Levels:**

  | Level | Techniques |
  |---|---|
  | `EASY` | `fullHouse`, `hiddenSingleBox`, `hiddenSingleLine` |
  | `MEDIUM` | `nakedSingle` |
  | `HARD` | `nakedPair`, `pointingPair`, `boxLineReduction`, `hiddenPair` |
  | `EXPERT` | `nakedTriple`, `hiddenTriple`, `xWing` |

  UI labels: Easy, Medium, Hard, Expert.
- **6×6 rule:**
  - 6×6 Hard means the puzzle needs at least one Hard technique.
  - 6×6 Expert means it needs a Hard or Expert technique **and** starts with
    fewer clues than any 6×6 Hard puzzle.
  - Any 6×6 puzzle that needs an Expert technique is Expert.
- **Packs:** at least **150 puzzles per mode** for 6×6 and 9×9. Every puzzle has
  exactly one solution and the grade it claims. Packs are generated offline and
  deterministically.
- **Lives:** a setting, off by default. When it's on, a game starts with
  **3 lives**, and each wrong entry costs one. A lost life stays lost after
  undo. While lives are on, hearts are always shown and every wrong entry is
  marked, whatever the mistake-feedback setting. Running out of lives ends the
  game as a loss (no revival in 0.2).
- **Results:**
  - Win: the board is full and every entry is correct.
  - Loss: Give Up, deleting an unfinished game, or running out of lives.
  - Starting a new game is never a loss.
- **Settings in 0.2, with defaults:**
  - show timer: on
  - lives: off
  - highlight matching symbols: on
  - highlight the selected row, column and box: on
  - mistake feedback: `all` (choices `all`, `rules`, `none`)
  - auto-clear notes: on
  - show symbols left: on
  - input order: `cellFirst` (choices `cellFirst`, `symbolFirst`)
- **Event activities recorded in 0.2** (exact strings): `Game Started`,
  `Game Paused`, `Game Resumed`, `Game Won`, `Game Lost`, `Game Given Up`,
  `Game Abandoned`, `Cell Selected`, `Correct Entry`,
  `Wrong Entry: Rule Break`, `Wrong Entry: Not Proven`, `Erase`, `Undo`,
  `Note Added`, `Note Removed`, `Life Lost`, `Out of Lives`.
- **Theme:**
  - Tokens: `--bg #0B0B14`, `--panel #141426`, `--glow #39FF88`,
    `--text #E6F7EE`, `--dim #5A6B62`, `--danger #FF4D6D`, `--warn #FFB000`.
  - Fonts: Press Start 2P for titles and the HUD only; IBM Plex Mono for body
    text.
- **Layout:**
  - iPhone portrait first (min 360 px wide), and it must also work on desktop.
  - Honour `env(safe-area-inset-*)` and `prefers-reduced-motion`.
  - Tap targets at least 44 px.
  - 6×6 and 9×9 games fit 360×640 without scrolling.

## Review Focus

These are the five failure modes the spec implies but no feature test would
naturally hit. Each is pinned by a named test in the task that owns the code.

1. **The app is killed mid-game, with no pause recorded.** On reopening, the
   game resumes with its board, notes and lives intact, and the timer has not
   counted the time the app was closed. Pinned in Task 7 by
   `resume after a crash closes the open run at the last event`.
2. **A new release replaces the packs while a game is saved.** The saved game
   still loads and plays from its own copy of the puzzle and solution. A
   played-record for a puzzle ID that no longer exists does no harm. Pinned in
   Task 8 by `saved game survives a pack change`.
3. **Undo after a wrong entry with lives on doesn't give the life back.** No
   action changes a finished game. Pinned in Task 7 by
   `undo never restores a life; finished games ignore actions`.
4. **Playing through a whole mode's pack.** No puzzle repeats until every one
   has been played. The next cycle doesn't open with the puzzle that ended the
   last one. Pinned in Task 8 by `pack cycles without immediate repeat`.
5. **An old v0.1 home-screen link or bookmark (`#/arcade/EASY`), or a link to a
   deleted game.** These land on the Play picker or Home, not a blank screen.
   Pinned in Task 9 by `old and dead routes fall back`.

---

### Task 1: Geometry and size-generic grid primitives

**Files:**
- Create: `src/engine/geometry.ts`
- Modify: `src/engine/types.ts`, `src/engine/grid.ts`,
  `src/engine/techniques/singles.ts`, `src/engine/techniques/pairs.ts`,
  `src/engine/solver.ts` (`applyStep` carries `geo`; peers from it),
  `src/engine/backtrack.ts` (peers and cell count from `geometryOf`),
  `src/game/play.ts`, `src/ui/Board.tsx`
- Test: `src/engine/__tests__/geometry.test.ts`; update
  `src/engine/__tests__/fixtures.ts`, `grid.test.ts`, `pairs.test.ts`

**Interfaces:**
- Produces from `types.ts`:
  - `Size = 6 | 9 | 12`.
  - `SolverState = { geo: Geometry; grid: Grid; cands: number[] }`.
- Produces from `geometry.ts`:
  - `Geometry = { size: Size; boxRows: number; boxCols: number; cells: number; all: number; regions: Region[]; cellsOf(r: Region): number[]; rowOf(cell: number): number; colOf(cell: number): number; boxOf(cell: number): number; peers: number[][] }`
  - `regions` are ordered rows 0…n−1, then columns, then boxes.
  - `geometry(size: Size): Geometry` is memoized: the same object every call.
  - `geometryOf(g: Grid): Geometry` picks the size from the length (36, 81 or
    144) and throws `Error('Invalid grid')` otherwise.
  - `symbolOf(d: number): string` and `digitOf(ch: string): number` map
    `.` ↔ 0, `1`–`9`, `A`–`C` ↔ 10–12.
- Produces from `grid.ts` (all size-generic):
  - `parseGrid(s)`: the size comes from the length, and each symbol must be at
    most the size (`.` or `0` means empty). Otherwise it throws
    `Error('Invalid grid')`.
  - `gridToString`, `hasDigit`, `countMask(mask)`, `digitsOf(mask)`, `computeCandidates(g)`, `initState(g)`, `hasConflict(g)`.
  - `countMask` and `digitsOf` scan bits 1–12.
- **Removed:** the module-level `ALL`, `PEERS`, `ALL_REGIONS`, `regionCells`,
  `regionsOf`, `rowOf`, `colOf` and `boxOf`. Callers use `geometry(…)`, or
  `s.geo` inside techniques.
- Produces from `fixtures.ts`:
  - `solvedGrid(size: Size): Grid`, where
    `value(r, c) = ((r % boxRows) * boxCols + Math.floor(r / boxRows) + c) % size + 1`.
  - `SOLVED = solvedGrid(9)`.
  - `withHoles(holes: number[], size: Size = 9): Grid`.

- [ ] **Step 1: Write the failing tests**

```ts
// geometry.test.ts
import { geometry, geometryOf, symbolOf, digitOf } from '../geometry';
import { parseGrid, gridToString, computeCandidates, digitsOf, hasConflict } from '../grid';
import { solvedGrid } from './fixtures';

test('6×6 has 2×3 boxes', () => {
  const g = geometry(6);
  expect([g.cells, g.all, g.regions.length]).toEqual([36, 126, 18]);
  expect(g.cellsOf({ kind: 'box', index: 1 })).toEqual([3, 4, 5, 9, 10, 11]);
  expect(g.boxOf(35)).toBe(5);
  expect(g.peers[0]).toHaveLength(12);
});
test('9×9 unchanged', () => {
  const g = geometry(9);
  expect(g.peers[0]).toHaveLength(20);
  expect(g.cellsOf({ kind: 'box', index: 8 })).toEqual([60, 61, 62, 69, 70, 71, 78, 79, 80]);
});
test('12×12 has 3×4 boxes', () => {
  const g = geometry(12);
  expect([g.cells, g.all]).toEqual([144, 8190]);
  expect(g.boxOf(4 * 12 + 5)).toBe(4);
  expect(g.cellsOf({ kind: 'box', index: 4 })[0]).toBe(40);
  expect(g.peers[0]).toHaveLength(28);
});
test('memoized and inferred', () => {
  expect(geometry(9)).toBe(geometry(9));
  expect(geometryOf(Array(36).fill(0)).size).toBe(6);
  expect(() => geometryOf(Array(80).fill(0))).toThrow('Invalid grid');
});
test('symbols', () => {
  expect([symbolOf(0), symbolOf(9), symbolOf(10), symbolOf(12)]).toEqual(['.', '9', 'A', 'C']);
  expect([digitOf('.'), digitOf('B')]).toEqual([0, 11]);
});
test.each([6, 9, 12] as const)('solved %i×%i grid round-trips and is valid', size => {
  const s = solvedGrid(size);
  expect(parseGrid(gridToString(s))).toEqual(s);
  expect(hasConflict(s)).toBe(false);
});
test('parseGrid rejects symbols beyond the size and bad lengths', () => {
  expect(() => parseGrid('7' + '.'.repeat(35))).toThrow('Invalid grid');
  expect(() => parseGrid('D' + '.'.repeat(143))).toThrow('Invalid grid');
  expect(() => parseGrid('.'.repeat(80))).toThrow('Invalid grid');
  expect(parseGrid('C' + '.'.repeat(143))[0]).toBe(12);
});
test('candidates on 12×12 include A–C', () => {
  const g = solvedGrid(12); g[0] = 0;
  expect(digitsOf(computeCandidates(g)[0])).toEqual([1]);
  expect(digitsOf(computeCandidates(Array(144).fill(0))[0])).toHaveLength(12);
});
```

Update `grid.test.ts` to use `geometry(9).peers`, `.cellsOf` and `.boxOf`, with
the same assertions. Update `pairs.test.ts`'s `blank()` to
`({ geo: geometry(9), grid: Array(81).fill(0), cands: Array(81).fill(geometry(9).all) })`.

- [ ] **Step 2: Run the tests.** Run `npx vitest run geometry grid pairs singles`. Expected: FAIL (the `geometry` module is missing).
- [ ] **Step 3: Implement `geometry.ts`, then convert every engine module that used the removed globals** (`grid.ts`, `singles.ts`, `pairs.ts`, `solver.ts`, `backtrack.ts`). The behaviour stays 9×9-identical.
  - Every loop over digits runs from 1 to `geo.size`, and every loop over cells
    or regions comes from `s.geo` or `geometryOf(g)`.
  - Delete the dead `seen` set in `findNakedPair` (a deferred minor from
    plan 01).
  - In `play.ts` and `Board.tsx`, replace the removed globals with
    `geometry(9)` so the app still builds. Task 10 replaces both files.
- [ ] **Step 4: Run the tests.** Run `npm test && npm run typecheck`. Expected: all pass, including every pre-existing engine test, unchanged apart from the API updates above.
- [ ] **Step 5: Commit.** Run `git add src && git commit -m "feat(engine): size-generic geometry"`.

---

### Task 2: Size-generic solver, backtracker and generator, and levels

**Files:**
- Modify: `src/engine/types.ts`, `src/engine/solver.ts`, `src/engine/backtrack.ts`, `src/engine/generator.ts`, `src/engine/rng.ts`, `src/engine/index.ts`
- Test: `src/engine/__tests__/sizes.test.ts`; update `solver.test.ts`, `generator.test.ts`, `backtrack.test.ts`

**Interfaces:**
- Consumes: `Geometry`, `geometryOf` and `initState` from Task 1.
- Produces:
  - `Level = 'EASY' | 'MEDIUM' | 'HARD' | 'EXPERT'`. It replaces `Band`.
  - `levelOf(t: TechniqueId): Level`. It replaces `bandOf`.
  - `gradePuzzle(g): { solved: boolean; hardest: TechniqueId | null; level: Level | null }`.
  - `applyStep(s, step)` keeps `s.geo`.
  - `fillRandom(rng: () => number, size: Size): Grid`.
  - `countSolutions` and `solveGrid` work on any size.
  - `GenOptions = { size: Size; allowed: TechniqueId[]; target: TechniqueId[]; maxHoles?: number; maxAttempts?: number }`.
    `generatePuzzle(rng, opts)` keeps its algorithm.
  - `hashString(s: string): number` (FNV-1a, 32-bit unsigned) in `rng.ts`.
  - `PuzzleRecord = { id: string; size: Size; level: Level; puzzle: string; solution: string; hardest: TechniqueId; clues: number }`.

- [ ] **Step 1: Write the failing tests**

```ts
// sizes.test.ts
import { humanSolve, gradePuzzle, levelOf } from '../solver';
import { countSolutions, fillRandom } from '../backtrack';
import { generatePuzzle } from '../generator';
import { mulberry32, hashString } from '../rng';
import { ALL_TECHNIQUES } from '../techniques';
import { solvedGrid, withHoles } from './fixtures';

test('6×6 and 12×12 solve by full house', () => {
  expect(humanSolve(withHoles([0, 14, 35], 6), ['fullHouse']).final).toEqual(solvedGrid(6));
  expect(humanSolve(withHoles([0, 77, 143], 12), ['fullHouse']).final).toEqual(solvedGrid(12));
});
test('uniqueness on 6×6', () => {
  expect(countSolutions(withHoles([0, 1], 6))).toBe(1);
  expect(countSolutions(Array(36).fill(0))).toBe(2);
});
test.each([6, 12] as const)('fillRandom(%i) is a valid full grid', size => {
  const g = fillRandom(mulberry32(5), size);
  expect(g.every(v => v >= 1 && v <= size)).toBe(true);
  expect(countSolutions(g)).toBe(1);
});
test('levels', () => {
  expect(levelOf('hiddenSingleLine')).toBe('EASY'); expect(levelOf('nakedSingle')).toBe('MEDIUM');
  expect(levelOf('boxLineReduction')).toBe('HARD'); expect(levelOf('xWing')).toBe('EXPERT');
  expect(gradePuzzle(withHoles([0, 14, 35], 6))).toEqual({ solved: true, hardest: 'fullHouse', level: 'EASY' });
});
test('6×6 generator gives a unique Easy puzzle', () => {
  const out = generatePuzzle(mulberry32(42), { size: 6, allowed: ALL_TECHNIQUES, target: ['hiddenSingleBox', 'hiddenSingleLine'] })!;
  expect(out.puzzle).toHaveLength(36); expect(countSolutions(out.puzzle)).toBe(1);
  expect(gradePuzzle(out.puzzle).level).toBe('EASY');
});
test('hashString is stable', () => expect(hashString('9-HARD')).toBe(hashString('9-HARD')));
```

`levelOf('boxLineReduction')` and `levelOf('xWing')` need the `TechniqueId`
union to include all 11 ids (see Global Constraints). Add the five new ids to
the union now. Their finders arrive in Tasks 3 and 4; until then, register them
in `TECHNIQUES` as `() => []`. Update the existing tests:
- `bandOf` becomes `levelOf`, and `band` becomes `level`.
- `generatePuzzle` options gain `size: 9`.
- `fillRandom(rng)` becomes `fillRandom(rng, 9)`.

- [ ] **Step 2: Run the tests.** Run `npx vitest run sizes solver generator backtrack`. Expected: FAIL.
- [ ] **Step 3: Implement.** Use `geometryOf` or `geometry(size)` everywhere a 9 or an 81 appears. `ELIMINATING` lists every non-placing technique in technique order.
  Also apply the same renames to the v0.1 `packs.test.ts` and
  `scripts/build-puzzles.ts`, so they keep passing until Task 5 replaces both.
- [ ] **Step 4: Run the tests.** Run `npm test && npm run typecheck`. Expected: all pass, with every new test under 1 s.
- [ ] **Step 5: Commit.** Run `git add src scripts && git commit -m "feat(engine): any board size, four levels"`.

---

### Task 3: Box/line reduction and hidden pair

**Files:**
- Create: `src/engine/techniques/lines.ts` (`findBoxLineReduction`), `src/engine/techniques/hidden.ts` (`findHiddenPair`)
- Modify: `src/engine/techniques/index.ts`
- Test: `src/engine/__tests__/advanced.test.ts`

**Interfaces:**
- Consumes: `SolverState` with `geo`.
- Produces: `findBoxLineReduction(s): Step[]` and `findHiddenPair(s): Step[]`,
  both registered in `TECHNIQUES`.
- **Rule for both:** every step removes at least one candidate. Iteration order
  is regions in `geo.regions` order, then digits ascending.
- **Box/line reduction:** for each row or column L, and each digit d not
  placed in L, take the empty cells of L that have d as a candidate. If there
  are at least two and they all sit in one box B, eliminate d from B's cells
  outside L. `focusRegion` = L; `evidenceCells` = those cells.
- **Hidden pair:** in a region, take two unplaced digits a < b whose candidate
  cells are the same two cells x and y, and only those. Eliminate every other
  candidate from x and y. `evidenceCells` = [x, y].

- [ ] **Step 1: Write the failing tests**

```ts
import { geometry } from '../geometry';
import { findBoxLineReduction, } from '../techniques/lines';
import { findHiddenPair } from '../techniques/hidden';
export const blank = (size: 6 | 9 | 12 = 9) => {
  const geo = geometry(size); return { geo, grid: Array(geo.cells).fill(0), cands: Array(geo.cells).fill(geo.all) };
};
export const bits = (...d: number[]) => d.reduce((m, x) => m | (1 << x), 0);

test('box/line: 7 confined to box 0 within row 0', () => {
  const s = blank(); for (let c = 2; c < 9; c++) s.cands[c] &= ~bits(7);
  const steps = findBoxLineReduction(s);
  expect(steps).toHaveLength(1);
  expect(steps[0].focusRegion).toEqual({ kind: 'row', index: 0 });
  expect(steps[0].eliminations).toEqual([9, 10, 11, 18, 19, 20].map(cell => ({ cell, digit: 7 })));
});
test('hidden pair: 3 and 8 only in cells 0 and 1 of row 0', () => {
  const s = blank(); for (let c = 2; c < 9; c++) s.cands[c] &= ~bits(3, 8);
  const steps = findHiddenPair(s);
  expect(steps).toHaveLength(1);
  expect(steps[0].evidenceCells).toEqual([0, 1]);
  expect(steps[0].eliminations).toHaveLength(14);
  expect(steps[0].eliminations).not.toContainEqual({ cell: 0, digit: 3 });
});
test('no steps once applied, on 6×6 too', () => {
  const s = blank(6); for (let c = 2; c < 6; c++) s.cands[c] &= ~bits(3, 5);
  s.cands[0] = bits(3, 5); s.cands[1] = bits(3, 5);
  expect(findHiddenPair(s)).toEqual([]);
});
```

- [ ] **Step 2: Run the tests.** Run `npx vitest run advanced`. Expected: FAIL.
- [ ] **Step 3: Implement both finders and register them**, replacing the Task 2 stubs.
- [ ] **Step 4: Run the tests.** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add src && git commit -m "feat(engine): box/line reduction and hidden pair"`.

---

### Task 4: Naked triple, hidden triple and X-Wing

**Files:**
- Create: `src/engine/techniques/triples.ts` (`findNakedTriple`, `findHiddenTriple`), `src/engine/techniques/fish.ts` (`findXWing`)
- Modify: `src/engine/techniques/index.ts`
- Test: add to `src/engine/__tests__/advanced.test.ts`

**Interfaces:**
- Produces: `findNakedTriple`, `findHiddenTriple` and `findXWing`, all
  `(s: SolverState) => Step[]` and registered in `TECHNIQUES`. Every step
  removes at least one candidate.
- **Naked triple:** in a region, take three empty cells, each with 2–3
  candidates, whose candidates together are exactly three digits. Eliminate
  those digits from the region's other empty cells.
- **Hidden triple:** in a region, take three unplaced digits, each with at
  least 2 candidate cells, whose candidate cells together are exactly three
  cells. Eliminate every other candidate from those cells.
- **X-Wing:** for digit d, take two rows where d's candidate cells are exactly
  two cells each, in the same two columns. Eliminate d from those columns in
  every other row. The same applies with rows and columns swapped.
  `focusRegion` = the first base line; `evidenceCells` = the four corners.

- [ ] **Step 1: Write the failing tests**

```ts
import { findNakedTriple, findHiddenTriple } from '../techniques/triples';
import { findXWing } from '../techniques/fish';

test('naked triple {1,2},{2,3},{1,3} in row 0', () => {
  const s = blank(); s.cands[0] = bits(1, 2); s.cands[1] = bits(2, 3); s.cands[2] = bits(1, 3);
  const row = findNakedTriple(s).find(st => st.focusRegion.kind === 'row')!;
  expect(row.eliminations).toHaveLength(18);
  expect(row.eliminations).toContainEqual({ cell: 3, digit: 1 });
});
test('hidden triple: 4, 5, 6 confined to cells 0–2 of row 0', () => {
  const s = blank(); for (let c = 3; c < 9; c++) s.cands[c] &= ~bits(4, 5, 6);
  const row = findHiddenTriple(s).find(st => st.focusRegion.kind === 'row')!;
  expect(row.eliminations).toHaveLength(18);
  expect(row.eliminations.every(e => e.cell <= 2 && ![4, 5, 6].includes(e.digit))).toBe(true);
});
test('X-Wing on 5 in rows 1 and 4, columns 2 and 6', () => {
  const s = blank();
  for (const r of [1, 4]) for (let c = 0; c < 9; c++) if (c !== 2 && c !== 6) s.cands[r * 9 + c] &= ~bits(5);
  const steps = findXWing(s);
  expect(steps).toHaveLength(1);
  expect(steps[0].evidenceCells.sort((a, b) => a - b)).toEqual([11, 15, 38, 42]);
  expect(steps[0].eliminations).toHaveLength(14);
  expect(steps[0].eliminations).not.toContainEqual({ cell: 11, digit: 5 });
});
```

- [ ] **Step 2: Run the tests.** Run `npx vitest run advanced`. Expected: FAIL.
- [ ] **Step 3: Implement the three finders and register them.**
- [ ] **Step 4: Run the tests.** Run `npm test`. Expected: PASS, including the existing `justify` tests, which now search all elimination techniques.
- [ ] **Step 5: Commit.** Run `git add src && git commit -m "feat(engine): triples and X-Wing"`.

---

### Task 5: Per-mode puzzle packs

**Files:**
- Rewrite: `scripts/build-puzzles.ts`
- Create: `src/content/packs/{6,9}-{EASY,MEDIUM,HARD,EXPERT}.json` (generated),
  `src/content/packs.ts`, `src/game/modes.ts`
- Delete: `src/content/arcade.json` and `src/content/chapters.json` (nothing
  uses them in 0.2; lesson packs come with lessons in 0.4)
- Rewrite: `src/engine/__tests__/packs.test.ts`

**Interfaces:**
- Produces:
  - `modeId(size: Size, level: Level): string` → `"9-HARD"`, in
    `src/game/modes.ts`. Also create `LEVELS: Level[]` and
    `PLAY_SIZES: Size[] = [6, 9]` there.
  - Pack files are JSON arrays of `PuzzleRecord`. IDs are
    `"<mode>-<nnn>"`, for example `"6-EXPERT-007"`.
  - `loadPack(size: Size, level: Level): Promise<PuzzleRecord[]>`, in
    `src/content/packs.ts`, via
    `import.meta.glob('./packs/*.json', { import: 'default' })`, which loads
    lazily.
- **Seeds:** each mode is seeded with
  `mulberry32((20261217 ^ hashString(modeId)) >>> 0)`. Adding a mode later
  never changes an existing pack.
- **Targets** (`allowed` is every technique up to and including the level):

  | Level | Target (the hardest technique must be one of these) |
  |---|---|
  | EASY | `hiddenSingleBox`, `hiddenSingleLine` |
  | MEDIUM | `nakedSingle` |
  | HARD | the HARD techniques |
  | EXPERT | the EXPERT techniques |

- **6×6 HARD and EXPERT** come from one pool instead:
  1. Generate a pool whose hardest technique is a HARD or EXPERT technique.
  2. Choose a clue threshold T.
  3. EXPERT = (hardest is a HARD technique and clues < T), plus every puzzle
     whose hardest is an EXPERT technique.
  4. HARD = hardest is a HARD technique and clues ≥ T.
  5. Choose T so each side has at least 150, and print T.

  If the pool's clue counts can't be split that way, enlarge the pool. If that
  still fails, stop and ledger a ruling.
- **Rules:** skip duplicate puzzle strings across all modes. Log progress. Raise
  `maxAttempts` as needed for EXPERT. Within each mode, sort puzzles by clues
  descending, so the easiest come first.

- [ ] **Step 1: Write the failing pack test**

```ts
import { parseGrid, gridToString } from '../grid';
import { countSolutions, solveGrid } from '../backtrack';
import { gradePuzzle, levelOf } from '../solver';
import type { PuzzleRecord } from '../types';
const files = import.meta.glob('../../content/packs/*.json', { eager: true, import: 'default' }) as Record<string, PuzzleRecord[]>;
const pack = (m: string) => files[`../../content/packs/${m}.json`];
const MODES = ['6', '9'].flatMap(s => ['EASY', 'MEDIUM', 'HARD', 'EXPERT'].map(l => `${s}-${l}`));

test('every mode has at least 150', () => MODES.forEach(m => expect(pack(m)?.length ?? 0).toBeGreaterThanOrEqual(150)));
test('ids and puzzles unique', () => {
  const all = MODES.flatMap(pack);
  expect(new Set(all.map(p => p.id)).size).toBe(all.length);
  expect(new Set(all.map(p => p.puzzle)).size).toBe(all.length);
});
test('valid, unique and graded as claimed', () => {
  for (const p of MODES.flatMap(pack)) {
    const g = parseGrid(p.puzzle);
    expect(countSolutions(g)).toBe(1);
    expect(gridToString(solveGrid(g)!)).toBe(p.solution);
    expect(gradePuzzle(g).hardest).toBe(p.hardest);
    expect(p.clues).toBe(g.filter(v => v !== 0).length);
  }
}, 180000);
test('levels match (9×9 by technique; 6×6 by the 6×6 rule)', () => {
  MODES.filter(m => m.startsWith('9-')).forEach(m => pack(m).forEach(p => expect(`9-${levelOf(p.hardest)}`).toBe(m)));
  ['EASY', 'MEDIUM'].forEach(l => pack(`6-${l}`).forEach(p => expect(levelOf(p.hardest)).toBe(l)));
  const hard = pack('6-HARD'), expert = pack('6-EXPERT');
  hard.forEach(p => expect(levelOf(p.hardest)).toBe('HARD'));
  const minHardClues = Math.min(...hard.map(p => p.clues));
  expert.forEach(p => expect(levelOf(p.hardest) === 'EXPERT' || p.clues < minHardClues).toBe(true));
});
```

- [ ] **Step 2: Run the test.** Run `npx vitest run packs`. Expected: FAIL, because the pack files don't exist yet.
- [ ] **Step 3: Implement the script and `loadPack`.** If the script needs `rmSync` or `readdirSync`, extend `node-shims.d.ts`.
- [ ] **Step 4: Generate the packs.** Run `npm run puzzles`. Expected: 8 files are written, and T is printed.
- [ ] **Step 5: Commit the packs, then check determinism.** Commit the JSON. Then run `npm run puzzles && git diff --stat src/content`. Expected: no diff.
- [ ] **Step 6: Run everything.** Run `npm test && npm run typecheck`. Expected: PASS. Record the generation time and T in the ledger.
- [ ] **Step 7: Commit.** Run `git add scripts src && git commit -m "feat: per-mode puzzle packs for 6×6 and 9×9"`.

---

### Task 6: Game model: entries, notes, undo and events

**Files:**
- Create: `src/game/game.ts` (replaces `src/game/play.ts`; delete that file
  and its test once nothing imports it), `src/game/settings.ts`
- Test: `src/game/__tests__/game.test.ts`, plus `src/game/__tests__/helpers.ts`
  (shared by Tasks 6–8)

**Interfaces:**
- Consumes: `PuzzleRecord`, `geometryOf`, `parseGrid`.
- Produces from `settings.ts`:
  - `Settings = { showTimer: boolean; livesOn: boolean; highlightMatching: boolean; highlightPeers: boolean; mistakeFeedback: 'all' | 'rules' | 'none'; autoClearNotes: boolean; showRemaining: boolean; inputOrder: 'cellFirst' | 'symbolFirst'; lastSize: Size; lastLevel: Level }`
  - `DEFAULT_SETTINGS` uses the Global Constraints defaults, plus
    `lastSize: 9` and `lastLevel: 'EASY'`.
  - `GameSettings = Pick<Settings, 'mistakeFeedback' | 'autoClearNotes' | 'inputOrder'>`.
- Produces from `game.ts`:
  - `Clock = { now: number; tzOffsetMin: number }`. `tzOffsetMin` is minutes
    east of UTC.
  - `Activity`: the union of the 17 activity strings in Global Constraints.
  - `EventAttrs = Partial<{ cell: number; symbol: number; previousValue: number; rework: boolean; mistakesSoFar: number; livesLeft: number; emptyCellsLeft: number; notesMode: boolean; elapsedMs: number; sitting: number }>`
  - `GameEvent = { activity: Activity; at: number; tzOffsetMin: number; attrs: EventAttrs }`
  - `GameStatus = 'playing' | 'won' | 'lost' | 'gaveUp' | 'abandoned'`
  - `Snapshot = { grid: Grid; notes: number[]; cell: number }`
  - `Game = { id; puzzleId; size: Size; level: Level; mode: 'play'; puzzle: string; solution: string; grid: Grid; notes: number[]; selected: number | null; notesMode: boolean; touched: boolean[]; undoStack: Snapshot[]; mistakes: number; livesOn: boolean; livesLeft: number; status: GameStatus; startedAt: number; finishedAt: number | null; elapsedMs: number; runningSince: number | null; sitting: number; settings: GameSettings; events: GameEvent[] }`
    - It's plain JSON, so it is stored as-is.
    - `notes` holds candidate bitmasks.
    - `touched[cell]` is true once the player has entered a symbol in that cell.
  - `EntryResult = { kind: 'correct' } | { kind: 'conflict'; cells: number[]; message: string } | { kind: 'unproven'; message: 'Not proven — what forces this?' } | { kind: 'note' } | { kind: 'ignored' }`
  - `newGameId(clock: Clock, rand: () => number): string` returns
    `sm-YYYYMMDD-HHMMSS-xxxx`, built from local time (`now` shifted by
    `tzOffsetMin`) plus 4 base-36 characters from `rand`.
  - `newGame(rec, opts: { id: string; livesOn: boolean; settings: GameSettings }, clock): Game`
    emits `Game Started`, sets `sitting: 1`, starts the timer, and sets
    `livesLeft` to 3 when lives are on and 0 when they're off.
  - `selectCell(g, cell, clock)` emits `Cell Selected` with `{ cell }`. It does
    nothing if that cell is already selected or the game isn't playing.
  - `toggleNotesMode(g)`
  - `enterSymbol(g, d, clock): { game: Game; result: EntryResult }`
  - `erase(g, clock)`
  - `undo(g, clock)`
  - `withSettings(g, s: GameSettings)`
  - `findConflicts(g, cell, d): number[]`, size-generic.
  - `conflictMessage(size, cell, other, d)` uses the v0.1 wording, with
    letters for 10–12.
  - `isComplete(g)`
  - `visibleWrongCells(g): number[]`:
    - With lives on, or feedback `all`: every wrong cell.
    - With `rules`: the wrong cells that conflict with a peer.
    - With `none`: none.
  - `remaining(g): number[]`, where index d holds `size` minus the count of d
    on the board.
- **`enterSymbol` rules, in order:**
  1. It returns `ignored` if the game isn't playing, nothing is selected, the
     cell is a given, or (in normal mode) the cell already holds `d`. This
     fixes plan 01's re-entry minor.
  2. **In notes mode**, a filled cell is `ignored`. Otherwise it toggles bit d,
     emits `Note Added` or `Note Removed`, and returns `note`.
  3. **Otherwise it places the symbol:**
     - Push a `Snapshot`.
     - Set the cell, with `rework = touched[cell]` and `previousValue` = the
       old value. Set `touched[cell] = true`.
     - Clear the cell's notes. If `autoClearNotes` is on, clear bit d in
       every peer's notes.
  4. **If the symbol is wrong:**
     - Add 1 to `mistakes`.
     - Emit `Wrong Entry: Rule Break` if a peer holds d, otherwise
       `Wrong Entry: Not Proven`.
     - Lives are handled in Task 7.
  5. **If it's correct,** emit `Correct Entry`.
- **Every event's attrs** include `notesMode`, `elapsedMs`, `sitting`,
  `mistakesSoFar` and `emptyCellsLeft`. They also include `livesLeft` when
  lives are on, and `cell`, `symbol`, `previousValue` and `rework` where they
  apply.
- **`erase`** clears the selected non-given cell's value. With no value, it
  clears that cell's notes instead. Either way it pushes a snapshot and emits
  `Erase` with `{ cell, previousValue }`. If nothing changes, it does nothing.
- **`undo`** pops a snapshot, restores the grid and notes, and emits `Undo`
  with `{ cell, symbol: <value after undo>, previousValue: <value before undo> }`.
  `mistakes` and `livesLeft` stay as they are. If the stack is empty, it does
  nothing.

- [ ] **Step 1: Write the failing tests**

```ts
// helpers.ts
import { newGame } from '../game';
import { gridToString } from '../../engine/grid';
import { solvedGrid, withHoles } from '../../engine/__tests__/fixtures';
export const S = { mistakeFeedback: 'all', autoClearNotes: true, inputOrder: 'cellFirst' } as const;
export const rec = (holes: number[], size: 6 | 9 = 9) => ({ id: 'p', size, level: 'EASY' as const, hardest: 'fullHouse' as const,
  puzzle: gridToString(withHoles(holes, size)), solution: gridToString(solvedGrid(size)), clues: size * size - holes.length });
let t = 1_000;
export const resetClock = (ms: number) => { t = ms; };
export const clock = () => ({ now: (t += 1000), tzOffsetMin: 330 });   // each call is 1 s later
export const start = (holes: number[], livesOn = false, size: 6 | 9 = 9) => newGame(rec(holes, size), { id: 'g1', livesOn, settings: S }, clock());
export const acts = (g: { events: { activity: string }[] }) => g.events.map(e => e.activity);

// game.test.ts
import { selectCell, enterSymbol, erase, undo, toggleNotesMode, visibleWrongCells, remaining, newGameId, isComplete } from '../game';
import { DEFAULT_SETTINGS } from '../settings';
import { S, clock, start, acts } from './helpers';

test('id format uses local time', () => expect(newGameId({ now: Date.UTC(2026, 11, 17, 8, 30, 5), tzOffsetMin: 330 }, () => 0.5)).toMatch(/^sm-20261217-140005-[0-9a-z]{4}$/));
test('correct entry, then win', () => {
  let g = selectCell(start([0]), 0, clock());
  const r = enterSymbol(g, 1, clock()); g = r.game;
  expect(r.result.kind).toBe('correct'); expect(isComplete(g)).toBe(true);
  expect(acts(g).slice(0, 3)).toEqual(['Game Started', 'Cell Selected', 'Correct Entry']);
});
test('rule break vs not proven', () => {
  const g = selectCell(start([...Array(18).keys()]), 0, clock());
  expect(acts(enterSymbol(g, 4, clock()).game).at(-1)).toBe('Wrong Entry: Not Proven');
  const g2 = selectCell(start([0, 1]), 0, clock());
  const r2 = enterSymbol(g2, 3, clock());
  expect(r2.result).toMatchObject({ kind: 'conflict', message: 'Row 1 already has a 3' });
  expect(r2.game.mistakes).toBe(1);
});
test('givens and same-symbol re-entry are ignored', () => {
  expect(enterSymbol(selectCell(start([0]), 5, clock()), 1, clock()).result.kind).toBe('ignored');
  let g = selectCell(start([0, 1]), 0, clock()); g = enterSymbol(g, 1, clock()).game;
  const again = enterSymbol(g, 1, clock());
  expect(again.result.kind).toBe('ignored'); expect(again.game.events.length).toBe(g.events.length);
});
test('rework flags re-entry into a touched cell', () => {
  let g = selectCell(start([0, 1]), 0, clock());
  g = enterSymbol(g, 3, clock()).game; g = erase(g, clock()); g = enterSymbol(g, 1, clock()).game;
  expect(g.events.at(-1)!.attrs).toMatchObject({ rework: true, previousValue: 0, cell: 0, symbol: 1 });
});
test('notes toggle, auto-clear on placement', () => {
  let g = selectCell(start([0, 1, 2]), 1, clock()); g = toggleNotesMode(g);
  g = enterSymbol(g, 1, clock()).game; expect(acts(g).at(-1)).toBe('Note Added');
  g = toggleNotesMode(selectCell(g, 0, clock())); g = enterSymbol(g, 1, clock()).game;
  expect(g.notes[1] & (1 << 1)).toBe(0);
});
test('undo restores the grid and records what it reverted', () => {
  let g = selectCell(start([0, 1]), 0, clock()); g = enterSymbol(g, 3, clock()).game; g = undo(g, clock());
  expect(g.grid[0]).toBe(0); expect(g.mistakes).toBe(1);
  expect(g.events.at(-1)).toMatchObject({ activity: 'Undo', attrs: { cell: 0, symbol: 0, previousValue: 3 } });
});
test('feedback setting filters visible wrong cells', () => {
  let g = selectCell(start([...Array(18).keys()]), 0, clock()); g = enterSymbol(g, 4, clock()).game;
  expect(visibleWrongCells(g)).toEqual([0]);
  expect(visibleWrongCells({ ...g, settings: { ...S, mistakeFeedback: 'rules' } })).toEqual([]);
  expect(visibleWrongCells({ ...g, settings: { ...S, mistakeFeedback: 'none' }, livesOn: true })).toEqual([0]);
});
test('6×6 remaining counts', () => expect(remaining(start([0, 1], false, 6)).slice(1, 3)).toEqual([1, 1]));
test('settings defaults', () => expect(DEFAULT_SETTINGS).toMatchObject({ livesOn: false, mistakeFeedback: 'all', inputOrder: 'cellFirst', showTimer: true }));
```

- [ ] **Step 2: Run the tests.** Run `npx vitest run game`. Expected: FAIL.
- [ ] **Step 3: Implement `settings.ts` and `game.ts`.** Use one private `stamp(g, activity, attrs, clock)` helper, so every event gets the common attrs.
- [ ] **Step 4: Run the tests.** Run `npx vitest run game && npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add src && git commit -m "feat(game): game model with notes, undo and events"`.

---

### Task 7: Lives, timer, sittings, ending a game, and replay

**Files:**
- Modify: `src/game/game.ts`
- Test: `src/game/__tests__/lifecycle.test.ts`

**Interfaces:**
- Produces:
  - `pause(g, clock)`: if the timer is running, adds `now − runningSince` to
    `elapsedMs`, sets `runningSince = null` and emits `Game Paused`.
  - `resume(g, clock, newSitting: boolean)`: if the game is playing and the
    timer isn't running, sets `runningSince = now`. With `newSitting`, it adds 1
    to `sitting`. It emits `Game Resumed` with `{ sitting }`.
    - **Crash recovery:** if `runningSince` is still set when called with
      `newSitting`, the app was killed. First close that run at the last
      event's `at`, and emit `Game Paused` stamped with that time.
  - `elapsed(g, now): number`
  - `giveUp(g, clock)` and `abandon(g, clock)` end the game with status
    `gaveUp` or `abandoned`, emitting `Game Given Up` or `Game Abandoned`.
  - Ending a game always stops the timer and sets `finishedAt`.
  - `replayGrid(g): Grid` rebuilds the grid from `puzzle` plus the events: entry
    events set `cell` = `symbol`, `Erase` sets `cell` = 0, and `Undo` sets
    `cell` = `symbol`.
- **Lives, in `enterSymbol` after a wrong entry:** if lives are on, subtract 1
  from `livesLeft` and emit `Life Lost`. At 0, emit `Out of Lives`, then end the
  game as `lost` with `Game Lost`. A correct entry that completes the board ends
  the game as `won` with `Game Won`.
- Every action except `pause` and `resume` returns the game unchanged when
  `status !== 'playing'`.

- [ ] **Step 1: Write the failing tests**

```ts
// lifecycle.test.ts
import { selectCell, enterSymbol, erase, undo, pause, resume, elapsed, giveUp, abandon, replayGrid } from '../game';
import { clock, resetClock, start, acts } from './helpers';

test('three wrong entries with lives on lose the game', () => {
  let g = selectCell(start([...Array(18).keys()], true), 0, clock());
  for (const d of [4, 4, 4]) { g = enterSymbol(g, d, clock()).game; g = erase(g, clock()); }
  expect(g.status).toBe('lost');
  expect(acts(g).slice(-3)).toEqual(['Life Lost', 'Out of Lives', 'Game Lost']);
});
test('undo never restores a life; finished games ignore actions', () => {
  let g = selectCell(start([0, 1], true), 0, clock());
  g = enterSymbol(g, 3, clock()).game; g = undo(g, clock());
  expect(g.livesLeft).toBe(2);
  let w = enterSymbol(g, 1, clock()).game;               // cell 0 correct
  w = enterSymbol(selectCell(w, 1, clock()), 2, clock()).game;   // cell 1 correct → board full
  expect(w.status).toBe('won');
  expect(enterSymbol(selectCell(w, 0, clock()), 5, clock()).game).toBe(w);
  expect(undo(w, clock())).toBe(w);
});
test('timer counts only running time', () => {
  resetClock(0); let g = start([0, 1]);    // starts at t=1000
  g = pause(g, { now: 5_000, tzOffsetMin: 0 });
  g = resume(g, { now: 60_000, tzOffsetMin: 0 }, false);
  expect(elapsed(g, 61_000)).toBe(5_000);
});
test('resume after a crash closes the open run at the last event', () => {
  resetClock(0); let g = selectCell(start([0, 1]), 0, clock());   // last event at t=2000, still running
  g = resume(g, { now: 999_999, tzOffsetMin: 0 }, true);
  expect(g.elapsedMs).toBe(1_000); expect(g.sitting).toBe(2);
  expect(acts(g).slice(-2)).toEqual(['Game Paused', 'Game Resumed']);
  expect(g.events.at(-2)!.at).toBe(2_000);
});
test('give up and abandon end the game', () => {
  expect(giveUp(start([0]), clock())).toMatchObject({ status: 'gaveUp' });
  expect(acts(abandon(start([0]), clock())).at(-1)).toBe('Game Abandoned');
});
test('replaying the events reproduces the grid', () => {
  let g = selectCell(start([0, 1, 2]), 0, clock());
  g = enterSymbol(g, 3, clock()).game; g = undo(g, clock()); g = enterSymbol(g, 1, clock()).game;
  g = selectCell(g, 1, clock()); g = enterSymbol(g, 5, clock()).game; g = erase(g, clock());
  expect(replayGrid(g)).toEqual(g.grid);
});
```

- [ ] **Step 2: Run the tests.** Run `npx vitest run lifecycle`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the tests.** Run `npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add src && git commit -m "feat(game): lives, timer, sittings and endings"`.

---

### Task 8: Storage

**Files:**
- Create: `src/storage/kv.ts` (the interface plus `memoryKV`), `src/storage/idb.ts` (the IndexedDB adapter), `src/storage/repo.ts`, `src/game/pick.ts`
- Test: `src/storage/__tests__/repo.test.ts`, `src/game/__tests__/pick.test.ts`

**Interfaces:**
- Produces from `kv.ts`:
  - `StoreName = 'settings' | 'saved' | 'history' | 'played'`
  - `KV = { get<T>(s: StoreName, key: string): Promise<T | undefined>; put<T>(s: StoreName, key: string, v: T): Promise<void>; del(s: StoreName, key: string): Promise<void>; all<T>(s: StoreName): Promise<T[]> }`
  - `memoryKV(): KV` stores and returns `structuredClone` copies, so tests see
    the same copy-on-save behaviour as IndexedDB.
- Produces from `idb.ts`:
  - `openIdbKV(name = 'sudoku-mind'): Promise<KV>`: database version 1, one
    object store per `StoreName` with out-of-line keys.
  - An `upgrade(db, oldVersion)` switch, ready for later versions.
- Produces from `repo.ts`:
  - `loadSettings(kv): Promise<Settings>` merges `DEFAULT_SETTINGS` with the
    stored record, so new fields get their defaults.
  - `saveSettings(kv, s)`
  - `saveGame(kv, g)`: a playing game goes to `saved`. A finished one goes to
    `history`, and is deleted from `saved`.
  - `listSaved(kv): Promise<Game[]>`, newest last event first.
  - `latestSaved(kv): Promise<Game | undefined>`
  - `getGame(kv, id): Promise<Game | undefined>` looks in `saved` first, then
    `history`.
  - `listHistory(kv): Promise<Game[]>`, newest `finishedAt` first.
  - `playedIds(kv, mode): Promise<string[]>`, `markPlayed(kv, mode, id)` and
    `resetPlayed(kv, mode, keep: string[])`.
- Produces from `pick.ts`:
  - `pickPuzzle(pack: PuzzleRecord[], played: string[], rand: () => number): { record: PuzzleRecord; newCycle: boolean }`
  - It picks at random from the unplayed puzzles. When every puzzle has been
    played, it picks from the whole pack except the last-played ID and returns
    `newCycle: true`. The caller then calls `resetPlayed(kv, mode, [record.id])`.
  - Played IDs that aren't in the pack are ignored.

- [ ] **Step 1: Write the failing tests**

```ts
// repo.test.ts
test('settings default and merge', async () => {
  const kv = memoryKV();
  expect(await loadSettings(kv)).toEqual(DEFAULT_SETTINGS);
  await kv.put('settings', 'settings', { livesOn: true });
  expect(await loadSettings(kv)).toEqual({ ...DEFAULT_SETTINGS, livesOn: true });
});
test('playing games are saved; finished ones move to history', async () => {
  const kv = memoryKV(); const g = start([0, 1]);
  await saveGame(kv, g); expect((await latestSaved(kv))!.id).toBe('g1');
  await saveGame(kv, giveUp(g, clock()));
  expect(await listSaved(kv)).toEqual([]); expect((await listHistory(kv))[0].status).toBe('gaveUp');
});
test('saved game survives a pack change', async () => {
  const kv = memoryKV(); await saveGame(kv, selectCell(start([0, 1]), 0, clock()));
  const back = (await latestSaved(kv))!;
  expect(enterSymbol(back, 1, clock()).result.kind).toBe('correct');   // uses its own solution, no pack needed
});
// pick.test.ts
const P = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `m-${i}` }) as PuzzleRecord);
test('pack cycles without immediate repeat', () => {
  const pack = P(3); const played = ['m-0', 'm-1', 'm-2', 'gone-9'];
  const r = pickPuzzle(pack, played, () => 0);
  expect(r.newCycle).toBe(true); expect(r.record.id).not.toBe('m-2');
  expect(pickPuzzle(pack, ['m-0', 'gone-9'], () => 0).record.id).not.toBe('m-0');
});
```

- [ ] **Step 2: Run the tests.** Run `npx vitest run repo pick`. Expected: FAIL.
- [ ] **Step 3: Implement `kv.ts`, `repo.ts`, `pick.ts` and `idb.ts`.** `idb.ts` is not unit-tested, since no fake-IndexedDB package is approved. Keep it thin: open the database, run the upgrade, and wrap each request in a promise. Task 12 verifies it in the browser.
- [ ] **Step 4: Run the tests.** Run `npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add src && git commit -m "feat(storage): settings, saves, history, played records"`.

---

### Task 9: App shell, routes, Home and the Play picker

**Files:**
- Modify: `src/ui/route.ts`, `src/ui/App.tsx`, `src/ui/Hub.tsx` (it becomes Home), `vite.config.ts` (define `__APP_VERSION__` from `package.json`)
- Create: `src/env.d.ts` (`declare const __APP_VERSION__: string`), `src/ui/PlayPicker.tsx`, `src/ui/store.tsx` (a React context holding the `KV`, plus settings state and `setSettings`), `src/ui/startGame.ts`
- Delete: `src/ui/ArcadeScreen.tsx` (Task 10 replaces it)
- Test: `src/ui/__tests__/route.test.ts`

**Interfaces:**
- Produces:
  - `Route = { name: 'home' } | { name: 'play' } | { name: 'game'; id: string } | { name: 'saved' } | { name: 'settings' }`
  - `parseHash(hash): Route`: `#/play`, `#/game/<id>`, `#/saved` and
    `#/settings`. v0.1's `#/arcade/EASY` maps to `play`; anything else maps to
    `home`.
  - `useStore(): { kv: KV; settings: Settings; setSettings(s: Settings): void }`.
    The app shows the title screen until IndexedDB opens.
  - `startGame(kv, settings, size, level): Promise<Game>`, in `startGame.ts`,
    runs steps 1–4 of START below. The picker and Task 10's NEXT PUZZLE both
    use it.
- **Home:**
  - The title, with "PRESS START" blinking as in v0.1.
  - **PLAY**.
  - **CONTINUE**, only when a saved game exists. It shows the mode and time so
    far, and opens `#/game/<id>`.
  - **SAVED GAMES (n)**, when n > 0.
  - **SETTINGS**.
  - A footer reading `v<__APP_VERSION__>`.
- **Play picker:**
  - Size buttons `6×6` and `9×9`.
  - Level buttons Easy, Medium, Hard and Expert, each with a one-line
    description of its hardest technique.
  - Preselect `lastSize` and `lastLevel`.
  - **START:**
    1. Load the pack.
    2. `pickPuzzle`, using the played IDs.
    3. `newGame`, with `livesOn` and `GameSettings` taken from the settings.
    4. `markPlayed`, `saveGame`, and save `lastSize` and `lastLevel`.
    5. Navigate to `#/game/<id>`.
- **Game route:** until Task 10, `#/game/<id>` renders a placeholder that shows
  the game's mode and has a HOME button.
- **Version:** bump `package.json` to `0.2.0`.

- [ ] **Step 1: Write the failing test**

```ts
import { parseHash } from '../route';
test('old and dead routes fall back', () => {
  expect(parseHash('#/arcade/EASY')).toEqual({ name: 'play' });
  expect(parseHash('#/nonsense')).toEqual({ name: 'home' });
  expect(parseHash('#/game/sm-20261217-140005-ab12')).toEqual({ name: 'game', id: 'sm-20261217-140005-ab12' });
});
```

- [ ] **Step 2: Run the test.** Run `npx vitest run route`. Expected: FAIL.
- [ ] **Step 3: Implement the routes, the store, Home and the picker.**
- [ ] **Step 4: Run the tests and the build.** Run `npm test && npm run build`. Expected: PASS. The build output has one chunk per pack.
- [ ] **Step 5: Commit.** Run `git add src vite.config.ts package.json && git commit -m "feat(ui): home, play picker, routes"`.

---

### Task 10: The game screen

**Files:**
- Create: `src/ui/GameScreen.tsx`, `src/ui/format.ts`
- Rewrite: `src/ui/Board.tsx`, `src/ui/NumberPad.tsx`, `src/ui/board.css`
- Test: `src/ui/__tests__/format.test.ts`

**Interfaces:**
- Consumes: the Task 6 and 7 game actions, `saveGame`, `getGame`, `startGame`,
  `useStore`, and `symbolOf`.
- **Loading:** the screen loads the route's ID with `getGame`.
  - Unknown ID: go to Home.
  - Finished game: show the board with its ending overlay.
- Produces: `formatTime(ms): string` returns `m:ss` under an hour and `h:mm:ss`
  from an hour.
- **Board:**
  - A CSS grid with `size` columns. Thick box borders sit every `boxCols`
    columns and every `boxRows` rows.
  - Givens use `--text`, entries `--glow`, and visible wrong cells `--danger`.
  - Peer highlights and matching-symbol glow follow the settings.
  - Notes appear as a mini-grid in the box's shape (2×3 on 6×6, 3×3 on 9×9).
  - Conflict cells flash for 600 ms.
  - The message colour doesn't drop back to dim while the message is still
    shown (a plan 01 minor).
- **Number pad:**
  - Symbols run in rows of at most 6. Tools are NOTES (lit when on), ERASE and
    UNDO.
  - Every key is at least 44 px.
  - With `showRemaining` on, each key shows how many of its symbol are left,
    and a key with 0 left is dimmed.
- **Symbol-first input:** tapping a symbol arms it. Tapping a cell then selects
  it and enters the armed symbol.
- **HUD:**
  - ◀ goes back: pause, save, then Home.
  - The mode label, for example `9×9 · HARD`.
  - A `m:ss` timer, when shown, updated every second from `elapsed(g, Date.now())`.
  - Hearts when lives are on.
  - A `⋯` menu with GIVE UP, behind a confirm step.
- **Message bar:** mono text showing each entry's result message, only when
  its cell is in `visibleWrongCells`.
- **Endings:**
  - Win: a **CLEARED!** overlay showing time and mistakes, with NEXT PUZZLE
    (same mode, via the picker's START logic) and HOME.
  - Lost or gave up: a **GAME OVER** overlay (lost) or **SOLUTION** overlay
    (gave up) with the solution filled in on the board, plus NEXT PUZZLE and
    HOME.
- **Persistence:**
  - After every action that returns a new game object, `saveGame`. Run saves
    one at a time, in order, on a promise chain.
  - On `visibilitychange` to hidden: `pause` and save. On visible: `resume(…, false)`.
  - On mount with a stored playing game: `resume(…, true)`. Skip this for the
    game START just created.
  - Settings changes reach the open game through `withSettings`.

- [ ] **Step 1: Write the failing test**

```ts
import { formatTime } from '../format';
test('formatTime', () => {
  expect(formatTime(0)).toBe('0:00'); expect(formatTime(65_000)).toBe('1:05'); expect(formatTime(3_726_000)).toBe('1:02:06');
});
```

- [ ] **Step 2: Run the test.** Run `npx vitest run format`. Expected: FAIL.
- [ ] **Step 3: Implement the screen and components.**
- [ ] **Step 4: Run the tests and the build.** Run `npm test && npm run build`. Expected: PASS.
- [ ] **Step 5: Check in the browser.** Run `npm run dev`. Drive it with the CDP approach from plan 01's Task 10 (headless Chrome, emulated at 390×844 and 360×640, controlled from a scratchpad script). Expected:
  - 6×6 and 9×9 games fit with no scrolling, and every key is at least 44 px.
  - Notes show as mini-grids.
  - A wrong entry with lives on costs a heart.
  - Reloading mid-game resumes the same board.
  - Solving shows CLEARED!
  - Give Up shows the solution.
- [ ] **Step 6: Commit.** Run `git add src && git commit -m "feat(ui): game screen with notes, timer, lives, saves"`.

---

### Task 11: Saved Games and Settings screens

**Files:**
- Create: `src/ui/SavedGames.tsx`, `src/ui/SettingsScreen.tsx`
- Modify: `src/ui/App.tsx`

**Interfaces:**
- Consumes: `listSaved`, `saveGame`, `abandon`, `useStore`, `formatTime`, and
  `elapsed`.
- **Saved Games:**
  - One row per unfinished game, newest first: mode, time so far, % filled and
    last played date.
  - Tapping a row opens `#/game/<id>`.
  - ✕ shows a confirm: "Delete this game? It counts as a loss." Confirming
    calls `abandon`, then `saveGame`, which moves the game to history.
  - With no games, the screen shows an empty state with a PLAY button.
- **Settings:**
  - Toggles and choices for the 0.2 settings, labelled in plain words, saved on
    every change.
  - Under lives: "Applies to new games. While lives are on, every wrong entry is
    marked."

- [ ] **Step 1: Implement both screens and wire up the routes.** These are pure presentation over tested functions, so there's no new unit test.
- [ ] **Step 2: Run the tests and the build.** Run `npm test && npm run build`. Expected: PASS.
- [ ] **Step 3: Check in the browser.** Use CDP at 360×640. Expected:
  - Start two games and leave both: Saved Games lists 2, and CONTINUE opens
    the newest.
  - Deleting one removes it.
  - Switching lives on means the next new game shows hearts, while the open
    game is unchanged.
  - Turning the timer off hides it.
- [ ] **Step 4: Commit.** Run `git add src && git commit -m "feat(ui): saved games and settings"`.

---

### Task 12: Release 0.2

**Files:**
- Modify: `.github/workflows/deploy.yml` (add `- run: npm test` after
  `npm ci`), `README.md` (describe 0.2: sizes, levels, saves, lives, settings)

- [ ] **Step 1: Run the full local check.** Run `npm test && npm run typecheck && npm run build`. Expected: all pass, and `dist/sw.js`'s precache list includes every pack chunk.
- [ ] **Step 2: Check offline and storage in the browser.** Run CDP against `vite preview`. Expected:
  - The service worker activates.
  - Start a 6×6 game, enter two symbols, then reload: the same board comes
    back from IndexedDB.
  - Go offline and reload: Home, the picker, and a new game in each of the 8
    modes all work.
  - Rebuild with a trivial change: the update toast appears, and tapping it
    keeps the saved game.
- [ ] **Step 3: Commit.** Run `git add .github README.md && git commit -m "chore: release 0.2"`.
- [ ] **Step 4: Ask the owner before publishing.** Pushing to `main` deploys to the public site. With their OK, run `git push origin main`, watch the run with `gh run watch --repo sourajitroy45/sudoku-mind --exit-status`, then `curl -sI https://sourajitroy45.github.io/sudoku-mind/ | head -1`. Expected: success and `200`.
- [ ] **Step 5: The owner checks on the iPhone.**
  - The update toast appears; tap it.
  - Play a 6×6 game and a 9×9 game, with notes.
  - Leave one unfinished, close the app fully, reopen it, and CONTINUE.
  - Turn lives on and lose a game.
  - Airplane mode still works.

---

## Done when

- `npm test`, `npm run typecheck` and `npm run build` pass, and CI runs the
  tests before deploying.
- There are 8 packs of at least 150 puzzles each. Every puzzle is unique and
  graded correctly, and the 6×6 Hard/Expert split follows the 6×6 rule.
- On the phone, the owner can start, leave, resume and finish 6×6 and 9×9 games
  at all 4 levels. An unfinished game survives closing the app and an update.
- Every game action is recorded as an event. Replaying a game's events
  reproduces its board.
