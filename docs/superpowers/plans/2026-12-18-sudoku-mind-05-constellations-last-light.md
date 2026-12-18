# Constellations and Last Light Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Release 0.5 — twelve technique lessons (Learn walkthrough, Practice charts, Trial) and Last Light (one trivia question wins back a life once per game).

**Architecture:** Pure rules in `src/game/` (lesson progress, Last Light state machine, question picker) with tests; generated lesson data (`scripts/build-lessons.ts` → `src/content/lessons.json`) checked by the engine; hand-written lesson copy and 120 checked questions in `src/content/`; React screens in `src/ui/` reusing Board and GameScreen.

**Tech Stack:** Vite 8, React 19, TypeScript strict, Vitest, tsx. No new packages.

**Spec:** `docs/superpowers/specs/2026-12-18-sudoku-mind-05-design.md` (with the v2 and Observatory specs it cites).

## Global Constraints

- No new packages. `src/engine/**` and `src/game/**` stay pure (no React, DOM, storage, audio).
- Every new event uses `withEvent` so it carries the common attributes.
- Activity names exactly: `Revival Question Shown`, `Life Restored`, `Revival Failed`.
- Trivia subjects exactly: `Tech`, `Business`, `Stand-up Comedy`, `The Office (US)`, `Cricket`, `Geography`; 20 questions each; quotes ≤ 15 words; "(as of 2026)" on records.
- Lesson charts: lives off, hints on, never lost; Trial has Reveal disabled; +250 Starlight on Trial win (`LESSON_BONUS`).
- Continue, Saved Charts and The Sky's stars count Open Sky games only (`mode !== 'lesson'`).
- Old saves (no `mode: 'lesson'`, no `lastLight`, no `revived`) keep working unchanged.
- Layout works at 360×640 and 390×844 with no page scroll in sheets; touch targets ≥ 44 px.
- Commit trailer: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Reload or leave during Last Light: the same question returns, the timer stays stopped, no second offer, no re-roll.
2. A lesson chart left mid-way must not appear in Continue or Saved Charts, yet must resume from its lesson.
3. Practice charts genuinely need their technique: a chart solvable with only easier techniques would teach nothing.
4. Running out of lives a second time after a revival ends the game; a revived win still counts as a win with `revived: true`.
5. Old 0.4 games in saved/history (mode 'play', no new fields) still open, score and count on The Sky.

---

### Task 1: Lesson mode on games and Open Sky filters

**Files:**
- Modify: `src/game/game.ts`, `src/game/sky.ts`, `src/ui/Hub.tsx`, `src/ui/SavedGames.tsx`
- Test: `src/game/__tests__/lessonMode.test.ts`

**Interfaces:**
- Produces: `type LessonPart = 'practice' | 'trial'`; `type LessonRef = { id: string; part: LessonPart; index: number }`; `Game.mode: 'play' | 'lesson'`; `Game.lesson?: LessonRef`; `newGame(rec, { ...opts, lesson?: LessonRef }, clock)` (a lesson forces `livesOn: false`); `isOpenSky(g: Pick<Game, 'mode'>): boolean`; `LESSON_BONUS = 250` exported from `src/game/score.ts`; Trial win adds it to the win bonus (`Game Won` attr `starlight` includes it).

- [ ] **Step 1: Write failing tests** in `lessonMode.test.ts`:
  - `newGame with a lesson is a lesson game without lives` — `newGame(rec, { id, livesOn: true, settings, lesson: { id: 'twins', part: 'practice', index: 0 } }, clock)` → `mode === 'lesson'`, `livesOn === false`, `lesson` equals the ref.
  - `isOpenSky tells Open Sky games from lesson games` — `{mode:'play'}` true, `{mode:'lesson'}` false.
  - `stars come from Open Sky wins only` — `starsFromHistory([{id:'a',status:'won',level:'EASY',mode:'lesson'}, {id:'b',status:'won',level:'EASY',mode:'play'}])` has one star with id `'b'`.
  - `a trial win adds the lesson bonus` — solve a lesson trial game to completion via `enterSymbol`; last event `Game Won` has `attrs.starlight === winBonus(level, true, true) + LESSON_BONUS`; a practice win has no bonus.
- [ ] **Step 2: Run** `npx vitest run src/game/__tests__/lessonMode.test.ts` — Expected: FAIL (no `lesson` option / `isOpenSky`).
- [ ] **Step 3: Implement** the interfaces above; `starsFromHistory` and `newestWinIds` filter with `isOpenSky`; Hub's `saved` and SavedGames' list filter with `isOpenSky`.
- [ ] **Step 4: Run** the test file, then `npx vitest run` and `npx tsc -b` — Expected: PASS, no type errors.
- [ ] **Step 5: Commit** `feat(game): lesson games, Open Sky filters, lesson bonus`.

### Task 2: Last Light rules

**Files:**
- Create: `src/game/lastLight.ts`
- Modify: `src/game/game.ts` (Activity union, EventAttrs, wrong-entry path, `resume`, input guards)
- Test: `src/game/__tests__/lastLight.test.ts`

**Interfaces:**
- Produces: `type LastLight = { stage: 'choosing' } | { stage: 'asking'; category: string; questionId: string } | { stage: 'done' }`; `Game.lastLight?: LastLight`; `Game.revived?: boolean`; `lastLightOpen(g): boolean` (stage choosing or asking); `askLastLight(g, category, questionId, clock): Game`; `answerLastLight(g, correct: boolean, clock): Game`; `declineLastLight(g, clock): Game`. EventAttrs gain `triviaCategory?: string; questionId?: string; answered?: boolean`.

- [ ] **Step 1: Write failing tests:**
  - `losing the last life offers Last Light instead of a loss` — lives-on game, three wrong entries → `status === 'playing'`, `lastLight.stage === 'choosing'`, `runningSince === null`, last two activities `Life Lost`, `Out of Lives`; no `Game Lost`.
  - `the board ignores input while Last Light is open` — `enterSymbol`, `selectCell`, `erase`, `undo`, `autoFillNotes`, `useHint` return the same game object.
  - `asking records the question` — `askLastLight(g,'Cricket','cr-03',clock)` → stage asking with those values; event `Revival Question Shown` with `triviaCategory: 'Cricket'`, `questionId: 'cr-03'`.
  - `a right answer restores one life and restarts the clock` — `answerLastLight(asked, true, clock)` → `livesLeft === 1`, `revived === true`, `lastLight.stage === 'done'`, `runningSince === clock.now`, event `Life Restored`.
  - `a wrong answer ends the game` — event `Revival Failed` with `answered: true`, then `Game Lost`, `status === 'lost'`.
  - `declining ends the game` — `Revival Failed` with `answered: false`, then `Game Lost`.
  - `Last Light is offered once per game` — after a revival, one more wrong entry (1 life) → `status === 'lost'` directly.
  - `resume and openGame keep the clock stopped while Last Light is open` — `resume(g, clock, true)` and `openGame(g, {fresh:false, hidden:false}, clock)` return a game with `runningSince === null` and no `Game Resumed` event added.
  - `elapsed time does not grow while Last Light is open` — `elapsed(g, later)` equals `g.elapsedMs`.
- [ ] **Step 2: Run** `npx vitest run src/game/__tests__/lastLight.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement.** On the last life: `Out of Lives`, then if `!g.revived` set `lastLight: {stage:'choosing'}`, stop the clock (`elapsedMs = elapsed`, `runningSince = null`, no Paused event); otherwise `finish(..., 'lost')`. Guards: every input function returns `g` when `lastLightOpen(g)` (one helper, `canPlay(g) = g.status === 'playing' && !lastLightOpen(g)`, replaces the `status !== 'playing'` checks in input functions in `game.ts` and `hints.ts`). `resume`/`openGame` return `g` unchanged while open.
- [ ] **Step 4: Run** the file, then `npx vitest run`, `npx tsc -b` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(game): Last Light — one revival question per game`.

### Task 3: Trivia questions and picker

**Files:**
- Create: `src/game/trivia.ts`, `src/content/trivia.json`, `src/content/trivia.ts`
- Modify: `src/game/settings.ts` (`triviaSeen: string[]`, default `[]`)
- Test: `src/game/__tests__/trivia.test.ts`

**Interfaces:**
- Produces: `TRIVIA_CATEGORIES` (the six, in spec order); `type TriviaQuestion = { id: string; category: TriviaCategory; question: string; options: [string, string, string]; answer: 0 | 1 | 2; fact: string }`; `pickQuestion(pool, category, seen: string[], rng): { question: TriviaQuestion; seen: string[] }` — returns a question of that category not in `seen` and `seen` plus its id; when the category is used up, drops that category's ids from `seen` first; `validateTrivia(pool): string[]` (empty when valid); `loadTrivia(): Promise<TriviaQuestion[]>` (dynamic import of the JSON).

- [ ] **Step 1: Write failing tests:**
  - `pickQuestion never repeats until a subject is used up` — pool of 3 Tech + 1 Cricket; picking Tech 3 times yields 3 distinct ids; the 4th pick succeeds and returned `seen` holds no other Tech ids, Cricket ids kept.
  - `validateTrivia catches bad items` — duplicate id, 2 options, answer 3, empty fact, unknown category each produce an error.
  - `the bundled questions are valid` — `validateTrivia(json) === []`.
  - `twenty questions per subject` — counts equal 20 for each category.
  - `answers are spread` — per category, each answer index 0/1/2 appears at least 5 times.
  - `options are distinct and short` — no duplicate options in an item; every option ≤ 40 chars; question ≤ 140 chars; fact ≤ 200 chars.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** `trivia.ts`; write the 120 questions. Use stable, well-documented facts; check each uncertain one with a web search and leave out what can't be confirmed; ids `te-01…`, `bu-`, `su-`, `of-`, `cr-`, `ge-`. Add `triviaSeen` to Settings.
- [ ] **Step 4: Run** the file, `npx vitest run`, `npx tsc -b` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(trivia): 120 checked questions and an unseen-first picker`.

### Task 4: Last Light screen

**Files:**
- Create: `src/ui/LastLight.tsx`, `src/ui/lastlight.css`
- Modify: `src/ui/GameScreen.tsx`, `src/ui/copy.ts`
- Test: `src/ui/__tests__/lastLight.test.ts` (copy and view helpers)

**Interfaces:**
- Consumes: Task 2 functions, Task 3 `loadTrivia`, `pickQuestion`, `Settings.triviaSeen`.
- Produces: `LAST_LIGHT` copy object (`title`, `line`, `choose`, `decline`, `right`, `wrong`, `back`, `see`); `lastLightView(g, pool)` → `{ stage, question?: TriviaQuestion }` (question found by id; `null` if the id is missing, which shows the subject chips again).

- [ ] **Step 1: Write failing tests:** `LAST_LIGHT.line === 'Your lives are spent. Answer one question true and a light returns.'`; `lastLightView` returns the stored question for an asking game and `{stage:'choosing'}` when the id isn't in the pool.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** the sheet: choosing (six chips, decline link) → asking (question, three answers) → result (right: fact + "Back to the chart"; wrong: correct option marked + fact + "See the chart"). Choosing a subject calls `pickQuestion`, saves `triviaSeen`, commits `askLastLight`. Tapping an answer commits `answerLastLight` at once (a reload can't re-answer); the result view is local state shown until its button is pressed. Sounds: `correct`/`conflict` on answer, `levelUp` when a life returns. Timer HUD shows the stopped time.
- [ ] **Step 4: Verify** `npx vitest run`, `npx tsc -b`, `npm run build`; CDP: lives-on chart, 3 wrong entries → sheet; reload → sheet; choose Cricket → question; reload → same question; answer right → 1 heart, board playable; 1 wrong → lost ending. 360 and 390: sheet fits, no scroll. Expected: all checks PASS, no page errors.
- [ ] **Step 5: Commit** `feat(ui): Last Light sheet`.

### Task 5: Lesson definitions and generated lesson data

**Files:**
- Create: `src/content/lessons.ts`, `scripts/build-lessons.ts`, `src/content/lessons.json`
- Modify: `package.json` (`"lessons": "tsx scripts/build-lessons.ts"`)
- Test: `src/content/__tests__/lessons.test.ts`

**Interfaces:**
- Produces: `type Lesson = { id; n; name; teaches; techniques: TechniqueId[]; upTo: TechniqueId; practiceSize: Size; trialSize: Size; opening: [string, string] }`; `LESSONS: Lesson[]` (spec table order; rules/fullHouse use `['fullHouse']`, quill uses `['nakedSingle']`, trident `['nakedTriple','hiddenTriple']`); `type Demo = { size: Size; grid: string; notes: number[]; steps: Step[] }` (`steps` = `[placingStep]` for placing techniques, `[eliminatingStep, placementItUnlocked]` otherwise); `type LessonData = { demos: Demo[]; turn: Demo; practice: PuzzleRecord[]; trial: PuzzleRecord }`; `loadLessonData(): Promise<Record<string, LessonData>>`.
- Algorithm (script): for each lesson, generate puzzles with `generatePuzzle(rng, { size, allowed: upTo(lesson.upTo), target: lesson.techniques })` from seed `hashString('lesson:'+id+':'+size)`; 10 practice (practiceSize) + 1 trial (trialSize), all distinct. Demos: walk `findStep`/`applyStep` with `allowed` on practice charts; a placing demo is the state before a step whose technique is the lesson's; an eliminating demo is the state before such a step where, after it, `findStep(after, PLACING)` places in a cell it eliminated from or in a region containing one. `notes` = the solver state's candidate masks (0 for filled). Trident: one demo per technique. `turn` = a second such state from a different chart. Ids `L-<id>-p01…p10`, `L-<id>-trial`; `level = levelOf(hardest)`.

- [ ] **Step 1: Write failing tests** (over the generated JSON):
  - `twelve lessons in spec order with their boards` — ids and practice/trial sizes as the spec table.
  - `every lesson chart needs the lesson's technique and nothing harder` — for each practice and trial record: `humanSolve(puzzle, upTo(lesson.upTo))` solves and `hardest ∈ lesson.techniques`; ids unique across all lessons.
  - `every demo shows the lesson's technique and ends in a placement` — `steps[0].technique ∈ techniques`; last step has a placement; with `state = {grid, cands: notes}`, `TECHNIQUES[steps[0].technique](state)` contains an equal step; after applying it, the placement step is found by `TECHNIQUES[last.technique](after)`.
- [ ] **Step 2: Run** — Expected: FAIL (no file).
- [ ] **Step 3: Implement** `lessons.ts`, the script; run `npm run lessons` (log timings).
- [ ] **Step 4: Run** the tests, `npx vitest run`, `npx tsc -b` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(content): twelve lessons with generated demos, practice and trial charts`.

### Task 6: Lesson progress rules

**Files:**
- Create: `src/game/lessons.ts`
- Modify: `src/game/settings.ts` (`lessonsLearned: string[]`, default `[]`), `src/game/hints.ts` (Reveal disabled in a trial)
- Test: `src/game/__tests__/lessons.test.ts`

**Interfaces:**
- Produces: `type LessonStatus = { learned: boolean; practiceWon: number; lit: boolean; open: Game | null; next: 'learn' | 'practice' | 'trial' | null }`; `lessonStatus(id, games: Game[] /* history + saved */, learned: string[]): LessonStatus`; `litLessons(history): Set<string>`; `nextLessonId(lit): string | null`; `suggestedLevel(lit): Level | null`; `nextPracticeIndex(id, games): number`; `revealAllowed(g): boolean`.

- [ ] **Step 1: Write failing tests:**
  - `practiceWon counts distinct practice charts 0–3 won` (a repeat win of index 1 counts once; index 5 not counted).
  - `a won trial lights the lesson`; `next` is `learn` → `practice` → `trial` → `null` as parts finish.
  - `open is the saved lesson chart for this lesson` (status playing, mode lesson, same id).
  - `nextPracticeIndex` — fresh: 0; after 0,1 won: 2; after 0–3 won: 4; after 0–9 played: the least recently finished.
  - `suggestedLevel` — none lit: null; 2,3,4 lit: EASY; +5: MEDIUM; +7,8,9,10: HARD; +11,12: EXPERT; 1 and 6 never needed.
  - `nextLessonId` — first not lit in order; all lit: null.
  - `revealHint does nothing in a trial` — returns the same game; `revealAllowed` false for trial, true otherwise.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the file, `npx vitest run`, `npx tsc -b` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(game): lesson progress, Open Sky suggestion, no Reveal in trials`.

### Task 7: Learn walkthrough

**Files:**
- Create: `src/ui/lessonView.ts`, `src/ui/Walkthrough.tsx`, `src/ui/lessons.css`
- Modify: `src/ui/Board.tsx` (props `struck?: { cell: number; digit: number }[]`, `only?: number[]` — cells outside are dimmed and ignore taps)
- Test: `src/ui/__tests__/lessonView.test.ts`

**Interfaces:**
- Consumes: Task 5 `Lesson`, `Demo`, `LessonData`; hints' `TECHNIQUE_LABEL`, `regionName`.
- Produces: `type Card = { title: string; text: string; demo: Demo; region: number[]; evidence: number[]; struck: {cell,digit}[]; placed: {cell,digit} | null; turn: { only: number[]; target: {cell,digit} } | null }`; `walkthroughCards(lesson, data): Card[]`; `demoGame(demo): Game` (a playing Game for Board: puzzle = demo grid, notes = demo notes); `stepText(step, size): string` (concrete "why" naming cells and numbers).

- [ ] **Step 1: Write failing tests:**
  - `a placing lesson walks look, why, result, your turn` — crosshair: 4 cards; card 0 region = focus region cells, evidence empty; card 1 evidence non-empty; card 2 `placed` = the step's placement; last card `turn.target` = turn demo's placement, `turn.only` = cells of its focus region.
  - `an eliminating lesson strikes the eliminated notes` — twins: the result card's `struck` equals step 0's eliminations and `placed` = the unlocked placement.
  - `rules walks a row, a column and a box` — first three cards' regions are a row, a column and a box (sizes 6) of the demo.
  - `trident shows both triples` — cards include a naked triple and a hidden triple title.
  - `stepText for a naked pair names both cells and both numbers` — contains "row" and both digits.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** the builders and the Walkthrough screen (card text over the board; Back/Next; progress dots; "your turn": tap a cell in `only`, then a number from a 1..N row; right → sparkle + "Well charted." + Finish; wrong → "Not quite — look again at <region>."). Finish adds the lesson id to `lessonsLearned` and returns to the lesson.
- [ ] **Step 4: Run** `npx vitest run`, `npx tsc -b`; CDP at 390 and 360: every card of lessons 3, 7 and 12 renders the board without page scroll; "your turn" accepts the right move and rejects a wrong one. Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): Learn walkthrough with demo boards and your turn`.

### Task 8: Constellations screens, lesson charts in play, The Sky

**Files:**
- Create: `src/ui/Constellations.tsx`, `src/ui/LessonScreen.tsx`, `src/ui/ConstellationLit.tsx`
- Modify: `src/ui/route.ts`, `src/ui/App.tsx`, `src/ui/Hub.tsx`, `src/ui/StarLayers.tsx` (lit outlines), `src/ui/startGame.ts` (`startLessonGame`), `src/ui/GameScreen.tsx`, `src/ui/NumberPad.tsx` (reveal-closed state), `src/ui/copy.ts`
- Test: `src/ui/__tests__/route.test.ts` (new routes), `src/ui/__tests__/lessonCopy.test.ts`

**Interfaces:**
- Consumes: Tasks 1, 5, 6, 7.
- Produces: routes `{name:'constellations'}` (`#/constellations`), `{name:'lesson', id}` (`#/lesson/<id>`), `{name:'learn', id}` (`#/learn/<id>`); `startLessonGame(kv, settings, lessonId, part, index): Promise<Game>`; copy `litLine(name)` = `"The <name> is lit"` (name without "The ": `The Twins` → `"The Twins is lit"`), `suggestionLine(level)` = `"Orrin suggests: Planet · Hard"`, `constellationsTile(n)` = `"Constellations · n of 12 lit"`.

- [ ] **Step 1: Write failing tests:** route parse/format round-trips for the three routes; `litLine('The Twins') === 'The Twins is lit'`; `suggestionLine('HARD') === 'Orrin suggests: Planet · Hard'`; `constellationsTile(3) === 'Constellations · 3 of 12 lit'`.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement.** Hub tile → Constellations; Constellations list (outline SVG from `CONSTELLATIONS[n-1]`, name, teaches, status, Next badge, suggestion header); LessonScreen (opening lines, Learn / Practice n of 4 / Trial with Continue for an open chart); GameScreen in lesson mode: hints forced on, Fill notes forced on in quill, the ⋯ menu offers "Restart chart" (abandons and starts the same record) and "Back to the constellation"; endings: practice → "Next chart" and "Back to the constellation", trial → `ConstellationLit` moment (outline draws, `litLine`, suggestion when it changed, +250) then "Back to the constellations"; the Hint key's third tier in a trial shows "Reveal is closed in a trial". The Sky draws lit outlines faintly behind the ring.
- [ ] **Step 4: Verify** `npx vitest run`, `npx tsc -b`, `npm run build`; CDP: Sky tile → Constellations → lesson → Learn → Practice chart (leave: not in Continue/Saved Charts; reopen from lesson resumes it) → win → Next chart; Trial: Reveal closed; win → lit moment → list shows ✦ and the outline on The Sky. 360 and 390 layouts, no scroll on list items, no page errors. Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): Constellations, lessons in play, lit outlines on The Sky`.

### Task 9: Release 0.5.0

**Files:** `package.json`, `package-lock.json`, `README.md`

- [ ] **Step 1:** `npm version 0.5.0 --no-git-tag-version`; README "What's in v0.5" and the Coming next table (spec order).
- [ ] **Step 2: Verify** `npm test`, `npx tsc -b`, `npm run build`; upgrade check from 0.4.1 on the same origin: saved 0.4 chart continues, history stars unchanged, update toast shown. Expected: PASS.
- [ ] **Step 3: Commit** `chore: release 0.5`.
