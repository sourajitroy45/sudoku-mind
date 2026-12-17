# Sudoku Mind — Plan 01: Foundation, Engine and First Playable Release

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship v0.1 of Sudoku Mind as an installable offline web app on GitHub
Pages. It has a retro title hub and a playable Arcade EASY board, and it runs
on a fully tested pure-TypeScript engine. The engine solves puzzles the way a
person would, grades them, generates them and explains moves.

**Architecture:**
- `src/engine/` is pure TypeScript with no React or DOM. Its core is a set of
  technique finders, all sharing one `SolverState` (grid + candidate
  bitmasks). The solver, grader, justifier, hint chain and generator are built
  on top of them.
- An offline `tsx` script writes deterministic graded JSON packs.
- `src/game/` holds pure play-state logic, and `src/ui/` is React.
- A custom Vite plugin writes a precaching service worker at build time.
- GitHub Actions deploys `dist/` to Pages.

**Tech Stack:** Vite, React, TypeScript (strict), Vitest, tsx, @fontsource
fonts, GitHub Actions + Pages.

**Spec:** `docs/superpowers/specs/2026-12-16-sudoku-mind-design.md`

**Plan series (each written after the previous one ships):**
1. This plan: foundation, engine, Arcade EASY playable, PWA, deploy.
2. Three-tier hints, IndexedDB storage, XP/combo/ranks, export/import backup.
3. Cartridges: shelf, briefings, training/boss, 4×4 BOOT UP, unlocks.
4. Trivia BONUS ROUND and Vault, plus the ~200 checked items; cognitive drills.
5. Player analytics, skins, sound packs, daily cartridge.

## Global Constraints

- Approved packages only.
  - Runtime: `react`, `react-dom`, `@fontsource/press-start-2p`,
    `@fontsource/ibm-plex-mono`.
  - Dev: `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`,
    `@types/react-dom`, `vitest`, `tsx`.
  - Anything else needs the owner's approval first. No scaffolder packages
    (`create-vite`); hand-write the config.
- Project-local installs only. No connectors or MCP servers.
- No network calls at runtime, no ads, no analytics SDKs. All data stays on
  the device.
- `src/engine/**` and `src/game/**` must not import React or touch the DOM.
- TypeScript `strict: true`. Vitest with `globals: true`.
- Repo: **public** `sourajitroy45/sudoku-mind`, served at
  `https://sourajitroy45.github.io/sudoku-mind/`. Vite `base: '/sudoku-mind/'`.
- Project root: `~/claude-code/projects/Sudoku Mind/` (the path contains a
  space, so always quote it).
- Board indexing: `cell = row * 9 + col` (0–80). Box index:
  `Math.floor(row/3)*3 + Math.floor(col/3)`. Empty cell = `0`.
- Candidate masks: bit `d` (1–9) set means digit `d` is possible. Full mask
  `ALL = 1022`.
- Technique order, easiest to hardest:
  `fullHouse, hiddenSingleBox, hiddenSingleLine, nakedSingle, nakedPair, pointingPair`.
- Bands: `fullHouse | hiddenSingleBox | hiddenSingleLine` → `EASY`;
  `nakedSingle` → `MEDIUM`; `nakedPair | pointingPair` → `HARD`.
- Theme tokens (CSS custom properties on `:root`):
  - `--bg #0B0B14`, `--panel #141426`, `--glow #39FF88`, `--text #E6F7EE`
  - `--dim #5A6B62`, `--danger #FF4D6D`, `--warn #FFB000`
- Fonts:
  - `--font-pixel: 'Press Start 2P'`: titles and HUD only.
  - `--font-mono: 'IBM Plex Mono'`: all explanatory and body text.
- Layout: iPhone portrait first (min width 360 px), and it must also work on
  desktop. Use `viewport-fit=cover` and honour `env(safe-area-inset-*)`.
  Respect `prefers-reduced-motion`.

## Review Focus

1. **Elimination steps that eliminate nothing**: the solver would loop
   forever. Pair finders return only steps with at least one new elimination.
   Pinned in Tasks 4 and 5.
2. **Contradictory or invalid grids**: `parseGrid` throws on bad input, and
   `humanSolve` returns unsolved without hanging. Pinned in Tasks 2 and 5.
3. **Wrong digits and given cells on the board**:
   - `justify` returns `null` for a wrong digit or a filled cell.
   - `placeDigit` refuses to overwrite a given clue.
   - A wrong entry never counts toward completion.

   Pinned in Tasks 7 and 10.
4. **Determinism**: the same seed gives the same puzzle, so the packs rebuild
   identically. Pinned in Tasks 8 and 9.
5. **Stale offline cache after a deploy**: the service worker's cache name
   changes with every build, old caches are deleted on activate, and the
   "update ready" toast reloads into the new version. Pinned in Task 11 (test
   on the plugin output) and Task 12 (manual check on the phone).

---

### Task 1: Project scaffold, title hub and tests running

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`
- Create: `src/main.tsx`, `src/ui/App.tsx`, `src/ui/Hub.tsx`, `src/ui/theme.css`, `src/ui/route.ts`
- Test: `src/engine/__tests__/smoke.test.ts`

**Interfaces:**
- Produces from `src/ui/route.ts`:
  - `type Route = { name: 'hub' } | { name: 'arcade'; band: 'EASY' }`
  - `parseHash(hash: string): Route`: unknown hashes go to hub.
  - `useRoute(): [Route, (r: Route) => void]`: reads and writes
    `location.hash` (`#/`, `#/arcade/EASY`).
- Produces from `theme.css`: the tokens listed in Global Constraints, plus
  utility classes `.pixel`, `.glow`, `.btn` (chunky arcade button) and
  `.blink`.

- [ ] **Step 1: Initialise git and commit the docs**

```bash
cd "$HOME/claude-code/projects/Sudoku Mind" && git init -b main && git add docs && git commit -m "docs: design and plan 01"
```

- [ ] **Step 2: Hand-write the config and install packages**

- `package.json`:
  - `"name": "sudoku-mind"`, `"private": true`, `"type": "module"`.
  - Scripts:
    - `dev`: `vite`
    - `build`: `tsc --noEmit && vite build`
    - `preview`: `vite preview`
    - `test`: `vitest run`
    - `typecheck`: `tsc --noEmit`
    - `puzzles`: `tsx scripts/build-puzzles.ts`
    - `icons`: `tsx scripts/make-icons.ts`
- `tsconfig.json`:
  - `strict`, `jsx: react-jsx`, `module: ESNext`, `moduleResolution: bundler`.
  - `resolveJsonModule`, `types: ["vitest/globals"]`, `noEmit`.
  - `include: ["src", "scripts", "vite.config.ts"]`.
- `vite.config.ts`: `base: '/sudoku-mind/'`, the React plugin, and
  `test: { globals: true, environment: 'node' }`.
- `.gitignore`: `node_modules`, `dist`.

```bash
npm install react react-dom @fontsource/press-start-2p @fontsource/ibm-plex-mono
npm install -D vite @vitejs/plugin-react typescript @types/react @types/react-dom vitest tsx
```

- [ ] **Step 3: Write a smoke test and run it.** `test('vitest runs', () => expect(1 + 1).toBe(2))`. Run `npm test`. Expected: 1 passed.

- [ ] **Step 4: Build the title hub**

- `index.html`:
  - `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`
  - `<meta name="theme-color" content="#0B0B14">`
  - Title `Sudoku Mind`.
  - Body background `#0B0B14` inline, so nothing flashes white.
- `main.tsx` imports `@fontsource/press-start-2p` and
  `@fontsource/ibm-plex-mono/400.css` and `700.css`.
- `Hub`:
  - `SUDOKU MIND` in `.pixel.glow` at 22 px, with a slow glow pulse.
  - `PRESS START` blinking (600 ms; static when reduced motion is on).
  - One `.btn` labelled `ARCADE · EASY` that routes to `#/arcade/EASY`.
  - Footer in mono: `v0.1 · early access`.
- `App` switches on `useRoute()`. Arcade shows a placeholder until Task 10.

- [ ] **Step 5: Verify**

Run `npm run build`. Expected: exits 0 and writes `dist/`.

Run `npm run dev`, then check in a browser at 390×844: the hub renders in the
pixel font, the button glows, and nothing flashes white or in the system font.

- [ ] **Step 6: Commit.** Run `git add -A && git commit -m "chore: vite scaffold with retro title hub"`.

---

### Task 2: Grid primitives and candidates

**Files:**
- Create: `src/engine/types.ts`, `src/engine/grid.ts`, `src/engine/__tests__/fixtures.ts`
- Test: `src/engine/__tests__/grid.test.ts`

**Interfaces:**
- Produces from `types.ts`:
  - `type Grid = number[]`
  - `type TechniqueId = 'fullHouse'|'hiddenSingleBox'|'hiddenSingleLine'|'nakedSingle'|'nakedPair'|'pointingPair'`
  - `type Band = 'EASY'|'MEDIUM'|'HARD'`
  - `type Region = { kind: 'row'|'col'|'box'; index: number }`
  - `type Step = { technique: TechniqueId; placement?: { cell: number; digit: number }; eliminations: { cell: number; digit: number }[]; focusRegion: Region; evidenceCells: number[] }`
  - `type SolverState = { grid: Grid; cands: number[] }`
  - `type PuzzleRecord = { id: string; puzzle: string; solution: string; hardest: TechniqueId; clues: number }`
- Produces from `grid.ts`:
  - `ALL = 1022`
  - `parseGrid(s: string): Grid`: 81 chars, `.` or `0` means empty; otherwise
    throws `Error('Invalid grid')`.
  - `gridToString(g): string`: uses `.` for empty cells.
  - `rowOf`, `colOf`, `boxOf`: `(cell: number) => number`
  - `regionCells(r: Region): number[]`
  - `regionsOf(cell: number): Region[]`: the cell's row, column and box.
  - `ALL_REGIONS: Region[]`: 27 regions, ordered rows, columns, boxes.
  - `PEERS: number[][]`
  - `hasDigit(mask, d)`, `countMask(mask)`, `digitsOf(mask): number[]`
  - `computeCandidates(g): number[]`: 0 for filled cells.
  - `initState(g): SolverState`
- Produces from `fixtures.ts`: `SOLVED: Grid` (value =
  `((r*3 + floor(r/3) + c) % 9) + 1`) and
  `withHoles(holes: number[]): Grid`.

- [ ] **Step 1: Write the failing tests**

```ts
import { parseGrid, gridToString, PEERS, regionCells, ALL_REGIONS, computeCandidates, digitsOf, boxOf } from '../grid';
import { SOLVED, withHoles } from './fixtures';

test('parse/serialise round-trip', () => {
  expect(parseGrid(gridToString(SOLVED))).toEqual(SOLVED);
  expect(parseGrid('.'.repeat(81))).toEqual(Array(81).fill(0));
});
test('parseGrid rejects bad input', () => {
  expect(() => parseGrid('123')).toThrow('Invalid grid');
  expect(() => parseGrid('x'.repeat(81))).toThrow('Invalid grid');
});
test('geometry', () => {
  expect(PEERS[0]).toHaveLength(20); expect(PEERS[0]).not.toContain(0);
  expect(boxOf(40)).toBe(4);
  expect(regionCells({ kind: 'box', index: 8 })).toEqual([60, 61, 62, 69, 70, 71, 78, 79, 80]);
  expect(ALL_REGIONS).toHaveLength(27);
});
test('candidates', () => {
  const c = computeCandidates(withHoles([0]));
  expect(digitsOf(c[0])).toEqual([1]); expect(c[1]).toBe(0);
});
```

- [ ] **Step 2: Run the tests.** Run `npx vitest run grid`. Expected: FAIL, because the module isn't found.
- [ ] **Step 3: Implement** `types.ts`, `grid.ts` and `fixtures.ts`. Precompute `PEERS` and the region cells at module load.
- [ ] **Step 4: Run the tests.** Run `npx vitest run grid`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add src/engine && git commit -m "feat(engine): grid primitives and candidates"`.

---

### Task 3: Single-placement techniques

**Files:**
- Create: `src/engine/techniques/singles.ts`
- Test: `src/engine/__tests__/singles.test.ts`

**Interfaces:**
- Produces four functions, each `(s: SolverState) => Step[]`. Each returns all
  placements found, with `eliminations: []`:
  - `findFullHouse`: a region with exactly one empty cell. `evidenceCells` are
    the region's 8 filled cells.
  - `findHiddenSingleBox`: a digit whose candidate occurs in exactly one cell
    of a box. `evidenceCells`: for each other empty cell in the box, one filled
    peer holding the digit, where one exists.
  - `findHiddenSingleLine`: the same, for rows and then columns.
  - `findNakedSingle`: a cell whose mask has one bit. `focusRegion` is the
    cell's box. `evidenceCells`: one filled peer for each excluded digit.
- Hidden singles read `s.cands`; they must not recompute candidates.

- [ ] **Step 1: Write the failing tests**

```ts
import { initState, parseGrid } from '../grid';
import { findFullHouse, findHiddenSingleBox, findHiddenSingleLine, findNakedSingle } from '../techniques/singles';
import { SOLVED, withHoles } from './fixtures';

test('full house', () => {
  expect(findFullHouse(initState(parseGrid('12345678.' + '.'.repeat(72)))))
    .toContainEqual(expect.objectContaining({ technique: 'fullHouse', placement: { cell: 8, digit: 9 } }));
});
test('hidden single in box', () => {
  const g = Array(81).fill(0); g[14] = 1; g[25] = 1; g[45] = 1; g[64] = 1;
  expect(findHiddenSingleBox(initState(g)))
    .toContainEqual(expect.objectContaining({ placement: { cell: 2, digit: 1 }, focusRegion: { kind: 'box', index: 0 } }));
});
test('hidden single in row', () => {
  expect(findHiddenSingleLine(initState(withHoles([0, 1, 9, 10]))))
    .toContainEqual(expect.objectContaining({ placement: { cell: 0, digit: 1 } }));
});
test('naked single', () => {
  const g = Array(81).fill(0); g[3] = 2; g[4] = 3; g[5] = 4; g[6] = 5; g[27] = 6; g[36] = 7; g[10] = 8; g[20] = 9;
  expect(findNakedSingle(initState(g)))
    .toContainEqual(expect.objectContaining({ technique: 'nakedSingle', placement: { cell: 0, digit: 1 } }));
});
test('nothing on a solved grid', () => {
  const s = initState(SOLVED);
  expect([...findFullHouse(s), ...findHiddenSingleBox(s), ...findHiddenSingleLine(s), ...findNakedSingle(s)]).toEqual([]);
});
```

- [ ] **Step 2: Run the tests.** Run `npx vitest run singles`. Expected: FAIL.
- [ ] **Step 3: Implement the four finders.**
- [ ] **Step 4: Run the tests.** Run `npx vitest run singles`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add src/engine && git commit -m "feat(engine): single-placement techniques"`.

---

### Task 4: Pair techniques (eliminations only)

**Files:**
- Create: `src/engine/techniques/pairs.ts`
- Test: `src/engine/__tests__/pairs.test.ts`

**Interfaces:**
- Produces two functions, each `(s: SolverState) => Step[]`. Neither sets a
  placement. Both return only steps with at least one elimination whose bit
  is still set. Eliminations are sorted by cell, ascending.
  - `findNakedPair`: two empty cells in a region with the same 2-bit mask.
    Eliminate both digits from the region's other cells. One step per region.
    `evidenceCells` are the pair.
  - `findPointingPair`: in a box, all candidate cells for `d` lie in one row or
    column. Eliminate `d` from that line outside the box. `focusRegion` is the
    box.

- [ ] **Step 1: Write the failing tests**

```ts
import { ALL } from '../grid';
import { findNakedPair, findPointingPair } from '../techniques/pairs';
const blank = () => ({ grid: Array(81).fill(0), cands: Array(81).fill(ALL) });
const bits = (...d: number[]) => d.reduce((m, x) => m | (1 << x), 0);

test('naked pair in row 0', () => {
  const s = blank(); s.cands[0] = bits(1, 2); s.cands[1] = bits(1, 2);
  const row = findNakedPair(s).find(st => st.focusRegion.kind === 'row' && st.focusRegion.index === 0)!;
  expect(row.eliminations).toHaveLength(14);
  expect(row.eliminations).toContainEqual({ cell: 2, digit: 1 });
  expect(row.eliminations).toContainEqual({ cell: 8, digit: 2 });
  expect([...row.evidenceCells].sort((a, b) => a - b)).toEqual([0, 1]);
});
test('pointing pair: 5 confined to row 0 of box 0', () => {
  const s = blank(); [9, 10, 11, 18, 19, 20].forEach(c => (s.cands[c] &= ~(1 << 5)));
  const step = findPointingPair(s).find(st => st.focusRegion.index === 0)!;
  expect(step.eliminations).toEqual([3, 4, 5, 6, 7, 8].map(cell => ({ cell, digit: 5 })));
});
test('no step once eliminations already applied', () => {
  const s = blank(); s.cands[0] = bits(1, 2); s.cands[1] = bits(1, 2);
  for (let c = 2; c < 9; c++) s.cands[c] &= ~bits(1, 2);
  [9, 10, 11, 18, 19, 20].forEach(c => (s.cands[c] &= ~bits(1, 2)));
  expect(findNakedPair(s)).toEqual([]);
});
```

- [ ] **Step 2: Run the tests.** Run `npx vitest run pairs`. Expected: FAIL.
- [ ] **Step 3: Implement both finders.**
- [ ] **Step 4: Run the tests.** Run `npx vitest run pairs`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add src/engine && git commit -m "feat(engine): naked and pointing pairs"`.

---

### Task 5: Registry, applyStep, human solver and grading

**Files:**
- Create: `src/engine/techniques/index.ts`, `src/engine/solver.ts`
- Test: `src/engine/__tests__/solver.test.ts`

**Interfaces:**
- Produces from `techniques/index.ts`:
  - `TECHNIQUE_ORDER: TechniqueId[]`, and `ALL_TECHNIQUES` (the same list).
  - `PLACING: TechniqueId[]` (the four singles) and
    `ELIMINATING: TechniqueId[]` (`nakedPair`, `pointingPair`).
  - `TECHNIQUES: Record<TechniqueId, (s: SolverState) => Step[]>`
  - `findStep(s, allowed: TechniqueId[]): Step | null`: the first step of the
    easiest allowed technique that has one.
- Produces from `solver.ts`:
  - `applyStep(s, step): SolverState`: immutable. A placement sets the digit,
    clears that cell's mask, and removes the digit from its peers.
    Eliminations clear the matching bits.
  - `humanSolve(g, allowed): { solved: boolean; steps: Step[]; hardest: TechniqueId | null; final: Grid }`
    - Stops when the grid is full, when there's no step, or when an empty cell
      has mask `0` (a contradiction, so unsolved).
  - `bandOf(t: TechniqueId): Band`
  - `gradePuzzle(g): { solved: boolean; hardest: TechniqueId | null; band: Band | null }`:
    uses `ALL_TECHNIQUES`.

- [ ] **Step 1: Write the failing tests**

```ts
import { humanSolve, gradePuzzle, bandOf, applyStep } from '../solver';
import { ALL_TECHNIQUES } from '../techniques';
import { initState } from '../grid';
import { SOLVED, withHoles } from './fixtures';

test('solves a full-house puzzle', () => {
  const r = humanSolve(withHoles([0, 40, 80]), ['fullHouse']);
  expect(r).toMatchObject({ solved: true, hardest: 'fullHouse' }); expect(r.final).toEqual(SOLVED);
});
test('stuck when technique not allowed', () => expect(humanSolve(withHoles([0, 1, 9, 10]), ['fullHouse']).solved).toBe(false));
test('contradictory grid terminates unsolved', () => {
  const g = Array(81).fill(0); g[0] = 1; g[1] = 1;
  expect(humanSolve(g, ALL_TECHNIQUES).solved).toBe(false);
});
test('empty grid terminates unsolved', () => expect(gradePuzzle(Array(81).fill(0))).toEqual({ solved: false, hardest: null, band: null }));
test('bands', () => {
  expect(bandOf('hiddenSingleLine')).toBe('EASY'); expect(bandOf('nakedSingle')).toBe('MEDIUM'); expect(bandOf('pointingPair')).toBe('HARD');
});
test('applyStep immutable, updates peers', () => {
  const s = initState(withHoles([0, 1, 2]));
  const n = applyStep(s, { technique: 'nakedSingle', placement: { cell: 0, digit: 1 }, eliminations: [], focusRegion: { kind: 'box', index: 0 }, evidenceCells: [] });
  expect(s.grid[0]).toBe(0); expect(n.grid[0]).toBe(1);
  expect(s.cands[1] & (1 << 1)).not.toBe(0);   // 1 was a candidate of cell 1 before
  expect(n.cands[1] & (1 << 1)).toBe(0);
});
```

In `withHoles([0, 1, 2])`, row 0 is missing {1, 2, 3}, so cell 1 has 1 as a
candidate unless its column blocks it. If the fixture shows otherwise, choose
a peer cell that does have digit 1 as a candidate, and keep both assertions.

- [ ] **Step 2: Run the tests.** Run `npx vitest run solver`. Expected: FAIL.
- [ ] **Step 3: Implement** `techniques/index.ts` and `solver.ts`.
- [ ] **Step 4: Run the tests.** Run `npx vitest run solver`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add src/engine && git commit -m "feat(engine): human-style solver and grading"`.

---

### Task 6: Backtracking solver and uniqueness check

**Files:**
- Create: `src/engine/backtrack.ts`
- Test: `src/engine/__tests__/backtrack.test.ts`

**Interfaces:**
- Produces:
  - `countSolutions(g, limit = 2): number`
  - `solveGrid(g): Grid | null`
  - `fillRandom(rng: () => number): Grid`
- Approach: depth-first search on candidate masks, branching on the empty
  cell with the fewest candidates. Return 0 or `null` on a contradiction.
  `fillRandom` tries digits in an rng-shuffled order.

- [ ] **Step 1: Write the failing tests**

```ts
import { countSolutions, solveGrid } from '../backtrack';
import { SOLVED, withHoles } from './fixtures';
test('unique', () => { const g = withHoles([0, 40]); expect(countSolutions(g)).toBe(1); expect(solveGrid(g)).toEqual(SOLVED); });
test('empty grid capped at limit', () => expect(countSolutions(Array(81).fill(0), 2)).toBe(2));
test('invalid grid has none', () => { const g = Array(81).fill(0); g[0] = g[1] = 5; expect(countSolutions(g)).toBe(0); expect(solveGrid(g)).toBeNull(); });
```

- [ ] **Step 2: Run the tests.** Run `npx vitest run backtrack`. Expected: FAIL.
- [ ] **Step 3: Implement** `backtrack.ts`.
- [ ] **Step 4: Run the tests.** Run `npx vitest run backtrack`. Expected: PASS, with each test under 1 s.
- [ ] **Step 5: Commit.** Run `git add src/engine && git commit -m "feat(engine): backtracking solver"`.

---

### Task 7: justify and nextStepChain

**Files:**
- Create: `src/engine/justify.ts`
- Test: `src/engine/__tests__/justify.test.ts`

**Interfaces:**
- Produces:
  - `justify(g, cell, digit, unlocked: TechniqueId[]): Step[] | null`
  - `nextStepChain(g, unlocked: TechniqueId[]): Step[] | null`
- Rule from the spec: start from the true candidates of `g`. A chain is
  elimination-only steps followed by exactly one placement. Other placements
  are not allowed in between, otherwise almost any correct guess would count
  as "clean".

```
if justify and g[cell] !== 0 → null
state = initState(g); chain = []
repeat ≤ 30:
  placements = PLACING ∩ unlocked, in TECHNIQUE_ORDER, flat-mapped over TECHNIQUES[t](state)
  hit = justify ? placements.find(matches cell+digit) : placements[0]
  if hit → return [...chain, hit]
  elim = findStep(state, ELIMINATING ∩ unlocked); if !elim → return null
  chain.push(elim); state = applyStep(state, elim)
return null
```

- [ ] **Step 1: Write the failing tests**

```ts
import { justify, nextStepChain } from '../justify';
import { SOLVED, withHoles } from './fixtures';
const g = withHoles([0, 1, 9, 10]);
const SINGLES = ['fullHouse', 'hiddenSingleBox', 'hiddenSingleLine', 'nakedSingle'] as const;

test('justified by unlocked technique', () => {
  const chain = justify(g, 0, 1, ['nakedSingle'])!;
  expect(chain).toHaveLength(1);
  expect(chain[0]).toMatchObject({ technique: 'nakedSingle', placement: { cell: 0, digit: 1 } });
});
test('locked technique → null', () => expect(justify(g, 0, 1, ['fullHouse'])).toBeNull());
test('wrong digit → null', () => expect(justify(g, 0, 2, [...SINGLES])).toBeNull());
test('filled cell → null', () => expect(justify(g, 2, SOLVED[2], [...SINGLES])).toBeNull());
test('nextStepChain gives the easiest placement', () => {
  const chain = nextStepChain(g, [...SINGLES])!;
  expect(chain.at(-1)!.technique).toBe('hiddenSingleBox');
});
```

The fixture has four empty cells in box 0, so there's no full house; the
earliest placing technique is `hiddenSingleBox`. If a hand check of the
fixture disagrees, correct the expected value. Don't weaken the assertion.

- [ ] **Step 2: Run the tests.** Run `npx vitest run justify`. Expected: FAIL.
- [ ] **Step 3: Implement** `justify.ts`.
- [ ] **Step 4: Run the tests.** Run `npx vitest run justify`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add src/engine && git commit -m "feat(engine): justify and hint chains"`.

---

### Task 8: Seeded RNG and generator

**Files:**
- Create: `src/engine/rng.ts`, `src/engine/generator.ts`, `src/engine/index.ts` (re-exports the public API)
- Test: `src/engine/__tests__/generator.test.ts`

**Interfaces:**
- Produces:
  - `mulberry32(seed: number): () => number`
  - `shuffle<T>(arr: T[], rng): T[]` (returns a new array)
  - `type GenOptions = { allowed: TechniqueId[]; target: TechniqueId[]; maxHoles?: number; maxAttempts?: number }`
    (`maxAttempts` defaults to 50)
  - `type Generated = { puzzle: Grid; solution: Grid; hardest: TechniqueId }`
  - `generatePuzzle(rng, opts): Generated | null`
- Algorithm, per attempt:
  1. `solution = fillRandom(rng)`.
  2. Go through the cells in rng-shuffled order. Remove a cell only if all of
     these hold:
     - the hole count stays at or below `maxHoles`;
     - `countSolutions === 1`;
     - `humanSolve(puzzle, allowed).solved`.
  3. If `humanSolve(...).hardest` is in `target`, return. Otherwise start the
     next attempt with the same rng.

- [ ] **Step 1: Write the failing tests**

```ts
import { mulberry32 } from '../rng';
import { fillRandom, countSolutions } from '../backtrack';
import { generatePuzzle } from '../generator';
import { humanSolve } from '../solver';
import type { TechniqueId } from '../types';
const SINGLES: TechniqueId[] = ['fullHouse', 'hiddenSingleBox', 'hiddenSingleLine', 'nakedSingle'];

test('rng deterministic', () => { const a = mulberry32(7), b = mulberry32(7); expect([a(), a()]).toEqual([b(), b()]); });
test('fillRandom valid', () => { const g = fillRandom(mulberry32(1)); expect(g.includes(0)).toBe(false); expect(countSolutions(g)).toBe(1); });
test.each([
  ['hiddenSingleBox', ['fullHouse', 'hiddenSingleBox']],
  ['nakedSingle', SINGLES],
] as [TechniqueId, TechniqueId[]][])('unique puzzle graded %s', (target, allowed) => {
  const out = generatePuzzle(mulberry32(42), { allowed, target: [target] })!;
  expect(out).not.toBeNull(); expect(countSolutions(out.puzzle)).toBe(1);
  const r = humanSolve(out.puzzle, allowed);
  expect(r.solved).toBe(true); expect(r.hardest).toBe(target); expect(r.final).toEqual(out.solution);
}, 30000);
test('same seed → same puzzle', () => {
  const o: Parameters<typeof generatePuzzle>[1] = { allowed: ['fullHouse'], target: ['fullHouse'], maxHoles: 8 };
  expect(generatePuzzle(mulberry32(3), o)!.puzzle).toEqual(generatePuzzle(mulberry32(3), o)!.puzzle);
});
```

- [ ] **Step 2: Run the tests.** Run `npx vitest run generator`. Expected: FAIL.
- [ ] **Step 3: Implement** `rng.ts`, `generator.ts` and `index.ts`.
- [ ] **Step 4: Run the tests.** Run `npx vitest run generator`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add src/engine && git commit -m "feat(engine): seeded generator"`.

---

### Task 9: Puzzle pack build script and pack validity test

**Files:**
- Create: `scripts/build-puzzles.ts`
- Generated: `src/content/arcade.json`, `src/content/chapters.json`
- Test: `src/engine/__tests__/packs.test.ts`

**Interfaces:**
- Produces:
  - `arcade.json`: `{ EASY; MEDIUM; HARD: PuzzleRecord[] }`, 100 puzzles each,
    with ids `arc-E-001`, and so on.
  - `chapters.json`: `Record<'ch1'…'ch7', { training: PuzzleRecord[]; boss: PuzzleRecord }>`,
    with ids `ch3-t1`…`ch3-t4` and `ch3-boss`.
- Seed `20261216`. `SINGLES` = the four singles.

| Pack | allowed | target | maxHoles |
|------|---------|--------|----------|
| ch1 | fullHouse | fullHouse | 8 |
| ch2 | fullHouse | fullHouse | — |
| ch3 | fullHouse, hiddenSingleBox | hiddenSingleBox | — |
| ch4 | + hiddenSingleLine | hiddenSingleLine | — |
| ch5 | SINGLES | nakedSingle | — |
| ch6 | SINGLES | nakedSingle | — |
| ch7 | all six | nakedPair, pointingPair | — |
| EASY | fullHouse, hiddenSingleBox, hiddenSingleLine | hiddenSingleBox, hiddenSingleLine | — |
| MEDIUM | SINGLES | nakedSingle | — |
| HARD | all six | nakedPair, pointingPair | — |

- Chapters: 5 puzzles each, sorted by clue count with the most clues first.
  The first 4 are training and the last is the boss. Ch6 generates 6 and keeps
  the 5 with the fewest clues.
- Skip duplicate puzzle strings.
- Use `maxAttempts: 500` for ch7 and HARD, and log progress.

- [ ] **Step 1: Write the failing pack test**

```ts
import arcade from '../../content/arcade.json';
import chapters from '../../content/chapters.json';
import { parseGrid, gridToString } from '../grid';
import { countSolutions, solveGrid } from '../backtrack';
import { gradePuzzle, bandOf } from '../solver';
import type { PuzzleRecord, TechniqueId } from '../types';

const chs = chapters as Record<string, { training: PuzzleRecord[]; boss: PuzzleRecord }>;
const all = [...arcade.EASY, ...arcade.MEDIUM, ...arcade.HARD,
  ...Object.values(chs).flatMap(c => [...c.training, c.boss])] as PuzzleRecord[];

test('sizes', () => {
  (['EASY', 'MEDIUM', 'HARD'] as const).forEach(b => expect(arcade[b].length).toBeGreaterThanOrEqual(100));
  expect(Object.keys(chs).sort()).toEqual(['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7']);
  Object.values(chs).forEach(c => expect(c.training).toHaveLength(4));
});
test('ids unique', () => expect(new Set(all.map(p => p.id)).size).toBe(all.length));
test('valid, unique, correctly graded', () => {
  for (const p of all) {
    const g = parseGrid(p.puzzle);
    expect(countSolutions(g)).toBe(1);
    expect(gridToString(solveGrid(g)!)).toBe(p.solution);
    expect(gradePuzzle(g).hardest).toBe(p.hardest);
  }
}, 120000);
test('arcade band matches grade', () => {
  (['EASY', 'MEDIUM', 'HARD'] as const).forEach(b => arcade[b].forEach(p => expect(bandOf(p.hardest as TechniqueId)).toBe(b)));
});
```

`gradePuzzle` uses all six techniques. A puzzle generated with fewer allowed
techniques still grades the same, because the solver always takes the easiest
step first. If that fails, the generator is wrong, not the test.

- [ ] **Step 2: Run the test.** Run `npx vitest run packs`. Expected: FAIL, because the JSON doesn't exist yet.
- [ ] **Step 3: Implement the script.**
- [ ] **Step 4: Generate the packs.** Run `npm run puzzles`. Expected: both files are written.
- [ ] **Step 5: Commit the JSON, then check determinism.** Run `npm run puzzles && git diff --stat src/content`. Expected: no diff.
- [ ] **Step 6: Run everything.** Run `npm test && npm run typecheck`. Expected: all pass.
- [ ] **Step 7: Commit.** Run `git add scripts src && git commit -m "feat: graded puzzle packs"`.

---

### Task 10: Arcade EASY play screen

**Files:**
- Create: `src/game/play.ts`, `src/ui/Board.tsx`, `src/ui/NumberPad.tsx`, `src/ui/ArcadeScreen.tsx`, `src/ui/board.css`
- Test: `src/game/__tests__/play.test.ts`

**Interfaces:**
- Consumes: `PuzzleRecord`, `parseGrid`, `PEERS`, `rowOf`, `colOf`, `boxOf`.
- Produces from `src/game/play.ts` (all pure and immutable):
  - `type Game = { id: string; givens: boolean[]; grid: Grid; solution: Grid; wrong: boolean[]; selected: number | null; history: Grid[] }`
  - `type PlaceResult = { kind: 'correct' } | { kind: 'conflict'; cells: number[]; message: string } | { kind: 'unproven'; message: 'Not proven — what forces this?' } | { kind: 'ignored' }`
  - `newGame(p: PuzzleRecord): Game`
  - `select(g: Game, cell: number): Game`
  - `findConflicts(grid: Grid, cell: number, digit: number): number[]`: peers
    holding `digit`.
  - `conflictMessage(cell: number, conflictCell: number, digit: number): string`
    - Same row: `Row ${r+1} already has a ${d}`
    - Otherwise same column: `Column ${c+1} already has a ${d}`
    - Otherwise: `Box ${b+1} already has a ${d}`
  - `placeDigit(g: Game, digit: number): { game: Game; result: PlaceResult }`
    - No selection, or the selected cell is a given → `ignored`.
    - Conflict → the digit is placed, `wrong` is set, and the result is
      `conflict`.
    - Not the solution digit but no conflict → placed, `wrong` is set, and the
      result is `unproven`.
    - Otherwise → `correct`, and `wrong` is cleared.
    - Pushes the previous grid onto `history`.
  - `erase(g)`: never erases givens. `undo(g)`: no-op on an empty history.
  - `isComplete(g)`: every cell is filled and none is wrong.
- UI:
  - **ArcadeScreen**: picks a random `arcade.EASY` puzzle and shows a HUD (back
    to hub, `ARCADE · EASY`, puzzle id).
  - **Board**:
    - Bold 3×3 box borders; givens in `--text`, entries in `--glow`, wrong
      entries in `--danger`.
    - The selected cell's row, column and box have a faint highlight, and
      matching digits glow.
    - Conflict cells flash for 600 ms.
  - **NumberPad**: buttons 1–9 plus ERASE and UNDO, all at least 44 px tap
    targets.
  - A one-line message bar in mono shows the `PlaceResult` message.
  - On completion, a `CLEARED!` overlay (pixel, glow) with a `NEXT PUZZLE`
    button.
  - Fits a 360×640 viewport without scrolling.
  - In-progress games are not saved in v0.1. Persistence comes in plan 2.

- [ ] **Step 1: Write the failing tests**

```ts
import { newGame, select, placeDigit, erase, undo, isComplete, findConflicts, conflictMessage } from '../play';
import { gridToString } from '../../engine/grid';
import { SOLVED, withHoles } from '../../engine/__tests__/fixtures';
const rec = { id: 't', puzzle: gridToString(withHoles([0, 1])), solution: gridToString(SOLVED), hardest: 'fullHouse' as const, clues: 79 };

test('given cells cannot be changed', () => {
  const g = select(newGame(rec), 5);
  const { game, result } = placeDigit(g, 1);
  expect(result.kind).toBe('ignored'); expect(game.grid[5]).toBe(SOLVED[5]);
  expect(erase(g).grid[5]).toBe(SOLVED[5]);
});
test('correct placement', () => {
  expect(placeDigit(select(newGame(rec), 0), 1).result.kind).toBe('correct');
});
test('conflict names the rule', () => {
  const { game, result } = placeDigit(select(newGame(rec), 0), 3);
  expect(result).toMatchObject({ kind: 'conflict', message: 'Row 1 already has a 3' });
  expect(game.wrong[0]).toBe(true);
  expect(findConflicts(game.grid, 0, 3)).toContain(2);
});
test('wrong but non-conflicting is unproven', () => {
  // rows 0–1 empty: cell 0 can visibly be 1 or 4 (col 0 and box 0 lack both); the solution is 1
  const g = newGame({ ...rec, puzzle: gridToString(withHoles([...Array(18).keys()])) });
  const { game, result } = placeDigit(select(g, 0), 4);
  expect(result.kind).toBe('unproven'); expect(game.wrong[0]).toBe(true);
});
test('complete only with no wrong cells; undo restores', () => {
  let g = select(newGame(rec), 0);
  g = placeDigit(g, 3).game; expect(isComplete(g)).toBe(false);
  g = undo(g); expect(g.grid[0]).toBe(0);
  g = placeDigit(select(g, 0), 1).game; g = placeDigit(select(g, 1), 2).game;
  expect(isComplete(g)).toBe(true);
});
test('message wording', () => {
  expect(conflictMessage(0, 4, 7)).toBe('Row 1 already has a 7');
  expect(conflictMessage(0, 36, 7)).toBe('Column 1 already has a 7');
  expect(conflictMessage(0, 10, 7)).toBe('Box 1 already has a 7');
});
```

- [ ] **Step 2: Run the tests.** Run `npx vitest run play`. Expected: FAIL.
- [ ] **Step 3: Implement `play.ts`**, then the three UI components and the screen.
- [ ] **Step 4: Run the tests.** Run `npx vitest run play`. Expected: PASS.
- [ ] **Step 5: Check in the browser.** Run `npm run dev` at 390×844 and at 360×640, then:
  - Select a cell and see the peers highlight.
  - Enter a conflicting digit and see the red flash and the "Row … already has" message.
  - Solve the puzzle and see `CLEARED!` with NEXT PUZZLE.
- [ ] **Step 6: Commit.** Run `git add src && git commit -m "feat: arcade easy play screen"`.

---

### Task 11: Installable offline app (manifest, icons, service worker, update toast)

**Files:**
- Create: `scripts/make-icons.ts`, `public/icons/icon-180.png`, `public/icons/icon-192.png`, `public/icons/icon-512.png` (generated)
- Create: `public/manifest.webmanifest`, `vite-plugin-sw.ts`, `src/ui/UpdateToast.tsx`, `src/sw-register.ts`
- Modify: `index.html`, `vite.config.ts`, `src/main.tsx`
- Test: `scripts/__tests__/sw.test.ts`

**Interfaces:**
- `make-icons.ts`: writes PNGs with only Node's `zlib`, with no image library.
  - Icon art: a 16×16 pixel-art "9" in a box, glow green `#39FF88` on
    `#0B0B14`, scaled up with nearest-neighbour scaling.
- `manifest.webmanifest`:
  - `name: "Sudoku Mind"`, `short_name: "Sudoku Mind"`.
  - `start_url: "/sudoku-mind/"`, `scope: "/sudoku-mind/"`.
  - `display: "standalone"`, `background_color` and `theme_color`
    `#0B0B14`.
  - Icons at 192 and 512.
- `index.html` adds:
  - `<link rel="manifest">` and `<link rel="apple-touch-icon" href="icons/icon-180.png">`.
  - `<meta name="apple-mobile-web-app-capable" content="yes">`.
  - `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`.
  - `<meta name="apple-mobile-web-app-title" content="Sudoku Mind">`.
- `vite-plugin-sw.ts` exports `swPlugin(): Plugin` and
  `renderServiceWorker(files: string[], version: string): string`.
  - At `generateBundle`, it emits `sw.js`. The precache list is every emitted
    file plus `./`, `index.html`, the manifest and the icons.
  - Cache name: `sudoku-mind-${version}`, where `version` is a hash of the
    sorted file list.
  - `install`: precache. Don't skip waiting automatically.
  - `activate`: delete every cache whose name starts with `sudoku-mind-` and
    isn't the current one, then `clients.claim()`.
  - `fetch` (GET only): cache-first, falling back to the network. Navigation
    requests fall back to cached `index.html`.
  - `message 'SKIP_WAITING'` → `self.skipWaiting()`.
- `sw-register.ts`: `registerSW(onUpdate: (apply: () => void) => void): void`.
  - Production only, at `import.meta.env.BASE_URL + 'sw.js'`.
  - Calls `onUpdate` when a new worker is waiting.
  - `apply` posts `SKIP_WAITING`, then reloads on `controllerchange`.
- `UpdateToast`: a pixel-font toast that reads `UPDATE READY · TAP`.
- Also call `navigator.storage?.persist?.()` once on startup.

- [ ] **Step 1: Write the failing service-worker test**

```ts
import { renderServiceWorker } from '../../vite-plugin-sw';
test('precache list and versioned cache name', () => {
  const sw = renderServiceWorker(['assets/index-abc.js', 'index.html'], 'v123');
  expect(sw).toContain("'sudoku-mind-v123'");
  expect(sw).toContain('assets/index-abc.js');
  expect(sw).toMatch(/startsWith\('sudoku-mind-'\)/);
  expect(sw).toContain('SKIP_WAITING');
});
```

- [ ] **Step 2: Run the test.** Run `npx vitest run sw`. Expected: FAIL.
- [ ] **Step 3: Implement** `vite-plugin-sw.ts` and wire it into `vite.config.ts`.
- [ ] **Step 4: Run the test.** Run `npx vitest run sw`. Expected: PASS.
- [ ] **Step 5: Implement the rest.** Write `make-icons.ts` and run `npm run icons`, then add the manifest, the `index.html` tags, `sw-register.ts` and `UpdateToast`.
- [ ] **Step 6: Verify the build.** Run `npm run build && ls dist` to confirm `sw.js`, `manifest.webmanifest` and the icons are present. Then run `npm run preview` and check in the browser devtools:
  - the manifest is valid;
  - the service worker is activated;
  - after one load, with the network off, a reload still renders the hub and
    the arcade.
- [ ] **Step 7: Commit.** Run `git add -A && git commit -m "feat: installable offline PWA with update toast"`.

---

### Task 12: Publish to GitHub Pages

**Files:**
- Create: `.github/workflows/deploy.yml` (copy the IELTS portal's workflow
  unchanged: Node 22, `npm ci`, `npm run build`, upload `dist`, `deploy-pages`)
- Create: `README.md` (what it is, the live URL, the iPhone install steps
  (Safari → Share → Add to Home Screen), and the dev commands)

- [ ] **Step 1: Run the full check locally.** Run `npm test && npm run build`. Expected: all pass.
- [ ] **Step 2: Create the repo and push.** The owner approved a public repo:

```bash
gh repo create sourajitroy45/sudoku-mind --public --source . --remote origin --push --description "Retro arcade Sudoku trainer — offline PWA"
```

- [ ] **Step 3: Turn on Pages with Actions as the source**

```bash
gh api -X POST repos/sourajitroy45/sudoku-mind/pages -f build_type=workflow
```

If Pages already exists, use `-X PUT` instead.

- [ ] **Step 4: Watch the deploy.** Run `gh run watch --repo sourajitroy45/sudoku-mind --exit-status` on the latest run. Expected: success.
- [ ] **Step 5: Check it's live.** Run `curl -sI https://sourajitroy45.github.io/sudoku-mind/ | head -1` and `curl -s https://sourajitroy45.github.io/sudoku-mind/sw.js | head -3`. Expected: `200`, and the service worker source.
- [ ] **Step 6: Owner check on the iPhone.**
  - Open the URL in Safari, choose Share → Add to Home Screen, and launch from the icon. It opens full screen with no Safari bars.
  - Play a puzzle.
  - Turn on airplane mode and relaunch. The hub and arcade still work.

---

## Done when

- `npm test` and `npm run build` pass.
- The packs hold 300 arcade puzzles and 35 chapter puzzles, all unique and
  correctly graded.
- `https://sourajitroy45.github.io/sudoku-mind/` serves the app.
- The owner has installed it on their iPhone, played an Arcade EASY puzzle,
  and relaunched it offline.
