# Sudoku Mind — Design v2 (releases 0.2 to 0.7)

Date: 2026-12-17 · Status: draft for owner approval

> **Amended by `2026-12-17-sudoku-mind-observatory-design.md`:** new story, names and
> look (the retro-arcade theme is replaced), and the releases below are renumbered
> (0.3 is the Observatory; v2's 0.3–0.7 become 0.4–0.8).

This document supersedes `2026-12-16-sudoku-mind-design.md` wherever the two
differ. Parts that carry over unchanged are named here and point back to that
document ("the original design") for detail.

## Intent

A personal Sudoku game for one player, the owner, on their iPhone (and desktop
browsers). The owner opens it most days to **solve puzzles** and to **learn
real solving techniques**, treating the logic as brain exercise. Trivia is a
light breather during play and a section of its own.

v0.1 is live at `https://sourajitroy45.github.io/sudoku-mind/`. It has a title
screen, a 9×9 Arcade Easy board and offline install. Nothing is saved yet.

The owner also wants to study their own play with **process mining**. Every
game can be exported as an XES event log and imported into SAP Signavio Process
Intelligence. There the owner analyses the flow of each game, rework, wrong
answers, life revivals and their in-game behaviour across many games.

**Success:**
- The owner plays most days, mainly on 6×6 and 9×9.
- They work through the lessons up to the Expert techniques and can explain why
  each move works.
- They use the stats to watch their times, win rate and technique mastery
  improve.

## What changed from the original design

| Topic | Original design | Now |
|---|---|---|
| Access | Harder levels locked behind lessons ("cartridges") | **Play is open from day one.** Learn recommends; nothing is locked. |
| Board sizes | 9×9 only, plus hand-made 4×4 minis | **6×6, 9×9 and 12×12** |
| Difficulty | 3 bands (Easy, Medium, Hard) | **4 levels: Easy, Medium, Hard, Expert**, with 5 new techniques |
| Winning and losing | No losing; mistakes are only flagged | **Win/loss model** with optional **lives** (3) and one **trivia revival** per game |
| Event logs | None | **XES export** of finished games for process mining in Signavio |
| Saves | One attempt record per puzzle | **Any number of unfinished games**, resumable |
| Trivia timing | A bonus round after every cleared puzzle | **Mid-game breather** after a streak of correct moves, capped. No after-puzzle round. |
| Trivia categories | Tech, Business, History, The Office (US), Cricket | **Tech, Business, Stand-up Comedy, The Office (US), Cricket, Geography** |
| Trivia section | The Vault only | **Rounds of 10 questions** plus the Vault |
| Lessons | 7 cartridges, boss unlocks the next | **12 lessons**, open in any order. The first ones use 6×6. |
| Settings | Skins and sounds | A full **settings** screen (gameplay, look and sound, data) |
| Stats | Learning analytics | Adds **per-mode records and game history** |

## Goals

- Play: 6×6, 9×9 and 12×12 boards, each at 4 difficulty levels, all open.
- Saves: continue any unfinished game; start new ones freely.
- Stats and history: past games list, best and average times per mode, win
  streaks, win %, clean wins, plus the learning analytics from the original
  design.
- Learn: one lesson per technique, each with a briefing, practice rounds and a
  test puzzle.
- Hints that teach the reasoning before revealing anything (carried over).
- Rewards for deduction rather than luck: XP, ranks, a streak ("combo") meter,
  unlockable skins and sound packs (carried over).
- Trivia breathers during play and a trivia section with a Vault.
- Brain drills and a daily puzzle with a daily streak (carried over).
- Wide customization through settings.
- Downloadable XES event logs of finished games, rich enough for process
  mining and in-game behaviour analysis in Signavio.

## Non-goals

- **Making your own puzzles and importing puzzle files.** These are deferred to
  a future release (see Future).
- Cloud sync, accounts, leaderboards, in-app purchases, ads of any kind,
  third-party analytics or telemetry (carried over).
- Sudoku variants (Killer, X-Sudoku, etc.).
- Techniques beyond X-Wing (Swordfish, XY-Wing, chains and so on).
- Generating puzzles on the phone. All puzzles are made in advance.
- A landscape-specific layout.

## Anti-goals (failure even if it works)

Carried over from the original design:
- Hints that just fill the cell without explaining.
- Rewarding lucky guesses the same as deduction.
- Grind: XP walls that force repetition of mastered material.
- Claims that drills medically or clinically improve cognition.
- Unreadable pixel-font text: the pixel font is for titles and the HUD only.
- Wrong trivia. Leave out anything uncertain.

New:
- Trivia that breaks concentration: a breather that pops up too often, or that
  affects the puzzle or the streak.
- Punishing learners: lives are off by default.
- A 12×12 board that can't be played comfortably on a phone.
- Losing the owner's data: every unfinished game, stat and collected card must
  survive app restarts and updates, and be backed up on request.
- An event log Signavio can't import, or one that silently drops events or
  blanks a game's details on re-upload.
- Event logs that leave the phone except through the owner's own share action.

## Constraints

Carried over unchanged from the original design:
- An installable offline web app on GitHub Pages from the public repo
  `sourajitroy45/sudoku-mind`, built with Vite + React + TypeScript (strict) and
  deployed by GitHub Actions on every push to `main`.
- Approved packages only. Anything new needs the owner's approval first.
  Current list: runtime `react`, `react-dom`, `@fontsource/press-start-2p`,
  `@fontsource/ibm-plex-mono`; dev `vite`, `@vitejs/plugin-react`,
  `typescript`, `@types/react`, `@types/react-dom`, `vitest`, `tsx`.
- No network calls at runtime. All data stays on the device.
- `src/engine/**` and `src/game/**` stay pure TypeScript, with no React or DOM.
- iPhone portrait first (min width 360 px), and it must also work on desktop.
  Honour safe-area insets and `prefers-reduced-motion`.
- Retro-arcade look: theme tokens, fonts and glow as in v0.1.

## Approaches considered

- **A. Board sizes first — chosen.** Release 0.2 rebuilds the engine so it works
  for any board size, adds the new techniques and the 4 levels, and ships 6×6
  and 9×9 at every level with saves. Everything after that works on every size
  from the start. The cost: 0.2 feels like "new boards and levels" more than new
  features.
- B. Features first on 9×9, other sizes at the end — rejected. Every screen,
  stat and lesson would need reworking when the sizes arrive, and the first
  lessons couldn't use 6×6 until the end.
- One big release — rejected. Shipping each release to the phone lets the owner
  steer as it goes.

For the event logs there was one sensible way: the phone writes the XES file
itself from the saved event history and hands it to the share sheet. CSV was
rejected because Signavio needs separate event and case-attribute files, so
every export would be two uploads. Sending logs to a server was rejected
because the owner's data never leaves the phone.

## The experience

### Home

Areas: **Play, Learn, Trivia, Stats, Drills, Daily, Settings**. A HUD strip
shows rank, XP bar and daily streak (from 0.3 and 0.6, as each arrives). A
**Continue** button appears when an unfinished game exists and resumes the most
recent one. Areas that haven't shipped yet don't appear.

### Boards

| Size | Box shape | Symbols | Typical time |
|---|---|---|---|
| 6×6 | 2 rows × 3 columns | 1–6 | 2–5 minutes |
| 9×9 | 3 × 3 | 1–9 | 10–25 minutes |
| 12×12 | 3 rows × 4 columns | 1–9, A, B, C | 30–60 minutes |

- 6×6 is the quick game and the gentlest place to learn.
- 9×9 is the main game. All levels and most lessons centre here.
- 12×12 is the marathon, usually played over several sittings.
  - On a 360 px phone its cells are about 27 px, too small to tap reliably.
    **Tapping a box zooms the board** so that box and its neighbours fill the
    screen; tapping outside or a zoom-out control returns to the full board.
  - The number pad needs 12 symbol keys plus tools, each at least 44 px.

### Difficulty levels

A puzzle's level is set by the hardest technique the human-style solver needs
(the solver always takes the easiest available step).

| Level | Techniques allowed (hardest decides the level) |
|---|---|
| Easy | Full house, hidden single (box), hidden single (row/column) |
| Medium | + naked single |
| Hard | + naked pair, pointing pair, box/line reduction, hidden pair |
| Expert | + naked triple, hidden triple, X-Wing |

- The five new techniques: box/line reduction (also called claiming), hidden
  pair, naked triple, hidden triple, X-Wing.
- **6×6 exception:** 6×6 puzzles rarely need the harder techniques. On 6×6,
  Hard means "needs at least one Hard technique", and Expert means "needs a Hard
  or Expert technique and starts with fewer clues than any 6×6 Hard puzzle".
  The clue thresholds are the builder's call, but Expert must be visibly harder.
  Any 6×6 puzzle that does need an Expert technique counts as Expert.
- The same rule applies to any size and level where generation can't find
  enough puzzles by technique alone: say so in the plan and use clue count to
  separate the levels.

### Play

- Pick a size and a level. The last pick is remembered.
- Each mode (size + level) draws from its own bundled pack. A puzzle isn't
  repeated until every puzzle in that mode's pack has been played.
- On the board (as in v0.1, extended):
  - Tap a cell, then a symbol, or a symbol, then cells (a setting).
  - Notes (candidate) mode, undo, erase.
  - Peer and matching-symbol highlights (settings).
  - Wrong entries: a conflict flashes and names the rule ("Row 4 already has a
    7"); a wrong entry that breaks no rule says "Not proven — what forces
    this?". How much is shown is a setting.
  - A timer, shown or hidden by a setting. It runs only while the game is on
    screen, the app is visible and no breather is open.
  - **Give Up** (with a confirm step) ends the game as a loss and shows the
    solution.
- Hints (from 0.3): the three tiers from the original design (Nudge, Power,
  Reveal), driven by the engine's next easiest step. Reveal is disabled in
  lesson test puzzles. Hints can be turned off in settings.
- Finishing shows the "CLEARED!" screen with time, mistakes, hints used, XP
  (from 0.3), and Next Puzzle / Home.

### Winning, losing, lives and revival

- **Win:** the board is full and every entry is correct.
- **Loss:** tapping Give Up, deleting an unfinished game from Saved Games, or
  running out of lives without a successful revival.
- **Starting a new game is never a loss.** The old one stays saved.
- **Lives (the mistake limit):** a setting, off (default) or on.
  - When on, a game starts with **3 lives** (shown as hearts). Each wrong entry
    costs one, whether it breaks a rule or not.
  - The setting is fixed for a game when the game starts. Each game records
    whether lives were on.
  - A lost life stays lost after undo.
  - *(Builder's call, for the owner to check.)* While lives are on, the hearts
    are always shown and every wrong entry is marked, whatever the
    mistake-feedback setting. The settings screen says so. This prevents a loss
    the player had no way to see coming.
- **Revival (from 0.5, when trivia ships):** when the last life is lost, a
  revival screen appears instead of the loss.
  - The player picks one of the six trivia categories and answers one question
    with 3 choices.
  - Correct: 1 life is restored and play continues. Wrong or skipped: the game
    ends as a loss and shows the solution.
  - **One revival per game** (owner-approved proposal). Running out of lives a
    second time ends the game.
  - The revival question is always one the player hasn't seen (never a memory
    check) and doesn't count toward the breather caps.
  - Before 0.5, running out of lives ends the game as a loss.
- **Clean win:** a win with no hints used. Mistakes don't stop a win from being
  clean.
- **Revived win:** a win after a revival. It counts as a win and is marked as
  revived in stats and history.

### Which games count where

*(Builder's call, for the owner to check.)*

| | Play | Daily | Lesson puzzles |
|---|---|---|---|
| Source | The mode's pack | A daily pool reserved in each 9×9 pack, never used in Play | Their own lesson packs |
| Can be lost | Yes | Yes | No: finish or restart only, no lives |
| Event log export | Yes | Yes | Yes, once the puzzle is finished |
| Continue and Saved Games | Yes | Yes (tagged Daily) | No; resumed from the lesson in Learn |
| Game history and per-mode stats | Yes | Yes (tagged Daily) | No |
| Technique mastery stats | Yes | Yes | Yes |

This keeps the per-mode records a true measure of free play, while lesson work
still feeds the learning stats.

### Saves

- Every unfinished game saves after every move: board, notes, timer, mistakes,
  hints, the full event history (see Event logs), whether lives are on, lives
  left, whether the revival was used, and breathers already shown.
- **Continue** on Home resumes the most recent game.
- **Saved Games** lists every unfinished game: size, level, time so far and how
  full the board is, newest first. Resume, or delete (a loss, after a confirm
  step).
- No limit on the number of unfinished games.
- Lesson progress saves too (see Learn).

### Learn

Twelve lessons, one per technique. They can be opened in any order; the next
recommended lesson is highlighted.

| # | Lesson | Technique | Board |
|---|---|---|---|
| 1 | Rules | Rows, columns, boxes; no repeats | 6×6 |
| 2 | Full House | Last empty cell in a row, column or box | 6×6, test on 9×9 |
| 3 | Crosshair | Hidden single in a box (scanning) | 6×6, test on 9×9 |
| 4 | Lone Ranger | Hidden single in a row or column | 6×6, test on 9×9 |
| 5 | Last Survivor | Naked single | 9×9 |
| 6 | Ghost Notes | Using candidate notes | 9×9 |
| 7 | Twin Lock | Naked pair | 9×9 |
| 8 | Pointer | Pointing pair | 9×9 |
| 9 | Claim | Box/line reduction | 9×9 |
| 10 | Hidden Twins | Hidden pair | 9×9 |
| 11 | Triple Threat | Naked and hidden triples | 9×9 |
| 12 | X-Wing | X-Wing | 9×9 |

(Lesson names are placeholders; the builder may rename them in the same style.)

Each lesson has:
1. **Briefing:** 3–6 interactive cards. A demo board highlights the cells
   involved and explains *why* the move works, then the player makes the move
   on a staged board.
2. **Practice:** 4 puzzles that need this technique and only earlier ones.
   Hints are available.
3. **Test:** 1 puzzle where Reveal is disabled.

Finishing the test earns the lesson's badge and suggests a Play level: the
highest level whose techniques the player has completed lessons for.

Lesson 6 (notes) teaches a skill rather than a technique. Its practice puzzles
are Medium puzzles played with notes, and auto-fill notes is shown as an option
there.

### Trivia

**Mid-game breather.**
- **Trigger:** 3 correct placements in a row. A wrong entry resets the count.
  Placements made by a Reveal hint don't count.
- **Caps per puzzle:** 1 on 6×6, 2 on 9×9, 3 on 12×12, and at least 3 minutes of
  game time apart.
- Never in lesson test puzzles. Can be turned off in settings, and the
  categories it draws from are set there too.
- **Format:** one question with 3 choices, then a 1–2 line "did you know".
- Always skippable. The timer pauses while it's open.
- Answering never breaks the streak meter and never affects the puzzle.
- A correct answer gives XP (once XP exists) and adds the card to the Vault.

**Trivia section.**
- **Play a round:** 10 questions from one category or mixed.
- **Vault:** every correctly answered question becomes a card, with a shelf per
  category showing collected / total. Tap a card to reread it.
- **Memory checks:** about 1 in 4 questions, in rounds or breathers, re-asks a
  card first seen 2–14 days ago. It gives a smaller XP amount and doesn't add to
  the Vault.
- Within a category, no question repeats until the category is used up, then it
  reshuffles.

**Revival questions** come from the same pool; see "Winning, losing, lives and
revival".

**Content.**
- Six categories: **Tech, Business, Stand-up Comedy, The Office (US), Cricket,
  Geography.** About 40 questions each, roughly 240 in total, in a bundled
  `trivia.json`.
- Fields: `{ id, category, question, options[3], answer (index), fact }`.
- Every item is checked against a reliable source during the build. Anything
  uncertain is left out.
- The Office (US) and Stand-up Comedy: facts about people, episodes, specials
  and history. Any quote is 15 words or fewer. No images.
- Cricket and Geography: stable facts, or facts with an "(as of 2026)" note
  (records, populations).

### Rewards (carried over)

XP, clean-deduction scoring, combos, ranks and the "LEVEL UP" moment work as in
the original design ("Rewards and progression"), with these changes:
- *(Builder's call, for the owner to check.)* With nothing locked, a placement
  is **clean** if the engine can justify it using **any of the 11
  techniques**. Reasoning is rewarded whether or not its lesson has been done.
  Lessons pay through completion XP, badges and unlocks.
- `justify` and `nextStepChain` must be given the solution, so a player's wrong
  entry can never help "prove" a move (fixed in v0.1's engine; callers must pass
  it).
- Re-entering the same correct digit in the same cell earns nothing extra.
- XP numbers and rank thresholds are tuned so the owner reaches about CHALLENGER
  around lesson 8.

**Unlockable skins and sound packs:** five skins (Phosphor Green default, Amber
CRT, Neon Synth, Handheld Olive, High-Contrast) and three sound packs (Chiptune
default, Soft Synth, Silent), each tied to a lesson, rank or streak milestone.
High-Contrast and Silent are available from the start, for readability and
quiet use. Sound is synthesized with the Web Audio API, as in the original
design.

### Brain drills (carried over)

The four drills from the original design (Memory Grid, Missing Digit Rush, Scan
Sprint, Solo Cell): 60–90 seconds, adaptive difficulty, personal bests. All four
are open from the start, in keeping with open Play.

### Daily (carried over)

One 9×9 puzzle at the recommended level, plus one drill. The daily puzzle is
picked deterministically from the date. Finishing both extends the daily streak.

### Event logs (XES for Signavio)

**Purpose:** let the owner run process mining and in-game behaviour analysis on
their own games in SAP Signavio Process Intelligence: game flow, rework, wrong
answers, revivals, hint use, think time.

**The section.** An **Event Logs** area (reached from Stats) lists every
finished game, newest first, with date, mode, result and time.
- Download one game, or a **filtered set as one file**: by date range, size,
  level, mode (Play, Daily, Lesson) and result.
- Only **finished** games can be exported (won, lost, given up or abandoned;
  lesson puzzles once completed). Exporting an unfinished game and later the
  finished one would give Signavio the early moves twice under the same case.
- **Getting the file out:** on the phone, the file goes to the share sheet (Save
  to Files, AirDrop and so on) via the Web Share API. Where file sharing isn't
  available (desktop), it downloads. Nothing is ever sent anywhere
  automatically.
- File name: `sudoku-mind_<date>_<n>-games.xes`.

**Format.** XES (IEEE 1849) XML, using the standard Concept, Time and Lifecycle
extensions, with global attribute declarations for every attribute used.
- **Case:** one game. The trace's `concept:name` is a permanent unique game ID
  created when the game starts (for example `sm-20261217-143205-k3f9`).
- **Every file carries every game's full case attributes**, so a re-upload never
  blanks them in Signavio (a known Signavio behaviour). Exporting the same game
  twice gives identical content, so re-uploading it is harmless.
- **Event:** `concept:name` is the activity, `time:timestamp` is the moment to
  the millisecond with the device's time-zone offset, and `lifecycle:transition`
  is `complete`.

**Activities.**

| Group | Activities |
|---|---|
| Game | Game Started, Game Paused, Game Resumed, Game Won, Game Lost, Game Given Up, Game Abandoned |
| Looking | Cell Selected |
| Entries | Correct Entry, Wrong Entry: Rule Break, Wrong Entry: Not Proven, Erase, Undo |
| Notes | Note Added, Note Removed, Notes Auto-filled |
| Hints | Hint: Nudge, Hint: Power, Hint: Reveal |
| Lives | Life Lost, Out of Lives, Revival Question Shown, Life Restored, Revival Failed |
| Trivia | Breather Shown, Breather Answered Correctly, Breather Answered Wrongly, Breather Skipped |

- Game Paused / Resumed cover leaving the game, the app going to the
  background, and coming back to a saved game later.
- **Rework:** any entry into a cell that already held a symbol, or that the
  player erased or undid earlier, is flagged `rework = true` and carries the
  previous value. The activity name stays the same, so the map stays readable
  and rework can be filtered or highlighted in Signavio.

**Event attributes** (where they apply):
- position: `cell` (e.g. `r4c7`), `row`, `column`, `box`
- `symbol`, `previousValue`, `rework`
- reasoning: `technique` (the technique that justifies an entry, if any),
  `deduction` (`clean`, `lucky` or `n/a`), `nextTechnique` (the engine's next
  easiest step at the moment of a mistake)
- state: `streak`, `mistakesSoFar`, `livesLeft`, `emptyCellsLeft`,
  `notesMode`, `elapsedGameSeconds`, `secondsSincePreviousEvent`, `sitting`
  (1 for the first sitting, 2 after the first resume, and so on)
- hints and trivia: `hintTier`, `triviaCategory`, `questionId`

**Case attributes:** `size`, `level`, `mode`, `puzzleId`, `clues`, `result`,
`startedAt`, `finishedAt`, `totalGameSeconds`, `mistakes`, `hintsUsed`,
`cleanWin`, `revived`, `livesOn`, `sittings`, `appVersion`, and the gameplay
settings in force (`mistakeFeedback`, `autoClearNotes`, `inputOrder`).

**Where the data comes from.** Every event is recorded in the game's saved
event history from 0.2 onwards. Fields the engine derives (`technique`,
`deduction`, `nextTechnique`) can be computed at export time by replaying the
history against the puzzle, so games played before 0.3 export with full detail.

### Settings

All free to change at any time.
- **Gameplay:**
  - show or hide the timer
  - lives (off / 3)
  - highlight matching symbols, and highlight the selected row, column and box
  - mistake feedback: every wrong entry, only rule breaks, or none
  - clear notes automatically when a symbol is placed
  - show how many of each symbol are left
  - auto-fill notes (off by default)
  - input order: cell first or symbol first
  - hints on or off
  - trivia breathers on or off, and their categories
- **Look and sound:** skin, sound pack, volume, larger text, keep the screen
  awake (Wake Lock API where the browser supports it).
- **Data:** back up to a file, restore from a file, and two reset options, each
  with a confirm step that suggests a backup first. *(Builder's call, for the
  owner to check.)*
  - **Reset play records:** clears game history and per-mode records only. XP,
    rank, badges, unlocks, the Vault, drill bests, streaks and unfinished games
    are kept.
  - **Erase all data:** wipes everything.

Settings that arrive with a later release appear in that release.

### Stats

- **Per mode (size + level):** played, won, win %, current and best win streak,
  best and average time (wins only), clean wins, revived wins. Split into games
  with and without lives.
- **Game history:** every finished game (win or loss), newest first: date,
  mode, result, time, hints, mistakes. Tap one to see the final board.
- **Learning** (from the original design's analytics): mastery per technique
  (Learning, Solid, Mastered), mistake breakdown (rule breaks vs not proven),
  hint use by tier, and a one-line "practise this next" suggestion on Home.
- **Drills and trivia:** bests, trends, trivia accuracy per category, Vault
  totals, memory-check hit rate.
- **Overall:** total play time, daily streak, a 12-week activity calendar.
- Charts are hand-drawn SVG; no chart library. Personal trends only, with no
  population norms or clinical claims.

## Release plan

Each release ends live on GitHub Pages and checked on the owner's iPhone. Each
gets its own implementation plan, written after the previous one ships.

| Version | What it adds | Done when |
|---|---|---|
| 0.2 | Size-generic engine; 5 new techniques; 4 levels; packs for 6×6 and 9×9 at every level; Play picker; notes; timer; saves, Continue and Saved Games; Give Up; lives (without revival); the settings that apply (timer, lives, highlights, mistake feedback, auto-clear notes, symbols left, input order); storage; finished games recorded (so 0.3's stats start with history); each save stores its own puzzle and solution, so updates to packs can't break it; every in-game event the Event Logs section needs is recorded from 0.2 | The owner can start, leave, resume and finish 6×6 and 9×9 games at all 4 levels, and an unfinished game survives closing the app and an update |
| 0.3 | Three-tier hints; XP, ranks, combo meter; stats (per mode, history, learning); remaining gameplay settings (hints on/off, auto-fill notes), larger text, keep screen awake; backup, restore and the two reset options; **Event Logs section with XES export** | A finished game appears in history and per-mode stats; a backup file restores everything on a cleared browser; an exported XES file (one game and a filtered set) imports into Signavio with all activities and attributes |
| 0.4 | Learn: 12 lessons with briefings, practice and tests | All 12 lessons can be completed on the phone |
| 0.5 | Trivia breathers, trivia section and Vault, about 240 checked questions; **revival** when out of lives; trivia and revival activities in the event log | Breathers follow the trigger and caps; a revival restores one life once per game; every question has been fact-checked |
| 0.6 | Brain drills, daily puzzle and daily streak, unlockable skins and sound packs, sound | Daily streak extends on completing both; unlocks fire at their milestones |
| 0.7 | 12×12 packs at all 4 levels, zoom, 12-symbol pad | A 12×12 game can be played comfortably on the phone, using zoom |

## Architecture (decided parts)

- **Engine (`src/engine/`):** generalized from 9×9 to a board geometry
  `{ size, boxRows, boxCols }` with symbols mapped to digits 1–size.
  - Candidate bitmasks keep bit `d` = digit `d` (up to 12 bits). Cell index
    stays `row * size + col`. Peers, regions and all techniques derive from the
    geometry.
  - The existing techniques, solver, grader, backtracker, generator and
    `justify` become size-generic, with the existing 9×9 tests kept green.
  - New technique finders: box/line reduction, hidden pair, naked triple,
    hidden triple, X-Wing. Each returns only steps that eliminate at least one
    candidate.
- **Puzzle packs:** generated offline by the `tsx` script, deterministically
  from a fixed seed.
  - One JSON file per mode, loaded when that mode is first opened and
    precached by the service worker for offline play.
  - At least 150 puzzles per mode for 6×6 and 9×9, and at least 40 per level
    for 12×12. Every puzzle has exactly one solution and the grade it claims.
  - Records gain a `size` field. The v0.1 arcade pack is replaced.
- **Storage:** IndexedDB through a small hand-written wrapper with versioned
  upgrades, as in the original design. No storage library.
  - It holds settings, unfinished games, finished-game history (with move
    logs), played-puzzle records per mode, lesson progress, drill sessions,
    trivia seen and Vault, unlocks, profile (XP, rank, streaks).
  - `navigator.storage.persist()` is requested (already done in v0.1).
  - Backup is one versioned JSON file containing everything; restore replaces
    all data after a confirm step.
- **Offline and updates:** the v0.1 service worker stays (content-hashed cache
  name, fresh precache, update toast). Pack files join the precache list.
- **Event history and XES export:** each game stores an append-only list of
  events (activity, timestamp, attributes) in IndexedDB. The XES writer is pure
  TypeScript in `src/game/` (hand-written XML with correct escaping and typed
  attributes), with no new package. Sharing uses the Web Share API with a file,
  falling back to a download link.
- **UI:** React, hash-based routes for each area, CSS custom properties per
  skin. Fonts and the retro look as in v0.1.

## Verification

- Engine: test-first unit tests for every technique on every size, the solver,
  uniqueness, grading, and pack validity per mode (unique solution, correct
  grade, ids unique, minimum counts).
- Game logic: tests for win, loss, Give Up, lives and revival, saves and resume,
  the breather trigger and caps, and stats calculations.
- Storage: tests for upgrades and backup round-trips (as far as the test
  environment allows), plus a manual check in the browser.
- Trivia: a schema test, and a fact check of every item before it's committed.
- Event logs: tests that the XES output is well-formed XML, escapes text
  correctly, declares every attribute, includes full case attributes in every
  file, is identical when the same game is exported twice, and that replaying a
  history reproduces the stored game. The owner then uploads a small file (one
  game) and a larger one (many games) to Signavio and checks activities,
  rework, case attributes and a re-upload.
- UI: `npm run build` passes; browser checks at 360×640 and 390×844; the
  owner's phone check for each release.
- CI: the deploy workflow runs `npm test` before building (deferred from v0.1).

## Future (not in 0.2–0.7)

- Make your own puzzle: enter a grid, check it has exactly one solution, grade
  it and play it.
- Import puzzle files: plain text or pasted puzzle strings, and formats used by
  other Sudoku apps (for example .sdm, OpenSudoku, GSudoku).
- Techniques beyond X-Wing.

## Left to the builder

- Component structure and screen layouts within the retro-arcade brief.
- Exact pack sizes above the minimums, clue ranges per level, and the 6×6
  Expert clue threshold.
- XP amounts, rank thresholds, animation timings, skin palettes, sound design.
- Lesson wording (it must explain *why*), and lesson names.
- Storage schema details and the backup file format.
- The zoom interaction details for 12×12.
- The order of work inside each release.
- Game ID format, XES global-attribute declarations and attribute types,
  within the Event logs rules.
