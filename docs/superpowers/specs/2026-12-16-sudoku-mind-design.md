# Sudoku Mind — Design

Date: 2026-12-16 · Status: revised for approval (stack changed to an
installable offline web app, and trivia added)

> **Superseded in part by `2026-12-17-sudoku-mind-v2-design.md`** (open Play, 3 board sizes, 4 levels, win/loss, saves, new trivia model). Where the two differ, v2 wins.

## Intent

A personal iPhone game that teaches Sudoku from zero and exercises working
memory, pattern recognition, focus and logical deduction. It should feel like
a retro arcade game, not a puzzle grid with a menu. The owner is the only
user. Success = the owner goes from "knows the rules" to solving medium
puzzles with candidate notes, understanding *why* every move works, and wants
to open it daily.

## Goals

- Story-like progression where each Sudoku technique is a "cartridge" you
  insert, learn through an interactive briefing, practise, then beat a boss.
- Hints that teach the reasoning step by step and only reveal the answer as a
  last resort.
- Rewards (XP, ranks, combos, unlocks) that pay for *deduction*, not guessing.
- 60–90 second cognitive drills tied to Sudoku skills.
- A trivia BONUS ROUND after each cleared level (Tech, Business, History, The
  Office (US), Cricket).
- On-device player analytics.
- All data stored on the phone. No account, no server, works offline.

## Non-goals (v1)

- Cloud sync, accounts, leaderboards, in-app purchases.
- **No in-app ads of any kind** (owner requirement).
- Third-party or cloud analytics/telemetry. Player analytics exist, but they
  are computed and stored on the phone only.
- A native App Store app. Expo/React Native is set aside (see Approaches).
- Sudoku variants (Killer, X-Sudoku, etc.).
- Techniques beyond naked pairs / pointing pairs (X-Wing etc. are v2 cartridges).

## Anti-goals (failure even if it works)

- Hints that just fill the cell without explaining.
- Rewarding lucky guesses or trial-and-error the same as deduction.
- Grind: XP walls that force repetition of mastered material.
- Claims that the drills medically or clinically improve cognition. Frame them
  as practice and track personal trends only.
- Pixel-font text that's unreadable. Use the pixel font for titles and the HUD
  only, and a readable monospace font for explanations.
- Trivia that's wrong. Every item must be checked as accurate; leave out
  anything uncertain.

## Constraints

- **An installable offline web app (PWA)** hosted on **GitHub Pages** from a
  **public** repo `sourajitroy45/sudoku-mind`, served at
  `https://sourajitroy45.github.io/sudoku-mind/`.
  - The repo must be public because free GitHub Pages requires it. The code is
    public; the owner's data never leaves the phone.
- On the iPhone: open the URL in Safari, choose **Share → Add to Home Screen**,
  and it launches full-screen and works offline.
- Stack: Vite + React + TypeScript, matching the owner's IELTS portal.
  - Deployed by the same GitHub Actions → Pages workflow (`deploy.yml`) on every
    push to `main`.
- No Xcode, Expo or native tooling.
- Project lives at `~/claude-code/projects/Sudoku Mind/`.
- No global installs. Project-local npm packages only, from the approved list;
  anything new needs the owner's approval first.
- Designed for iPhone portrait (min width 360 px), and it must also work on
  desktop browsers. Honour safe-area insets (`viewport-fit=cover`).

## Approaches considered

- **A. Offline web app (PWA) on GitHub Pages — chosen.** One codebase. Runs on
  the phone from the home screen with no Mac, no Xcode, no 7-day re-signing and
  no Expo Go. The cost: no haptics, because iOS Safari has no vibration API.
- B. Expo app plus an Expo web export on Pages — rejected: nothing would be
  playable until the play screen exists, and expo-sqlite's web build needs
  headers GitHub Pages can't send, so it would need a second storage layer.
- C. A throwaway web prototype alongside Expo — rejected: every screen would be
  built twice.
- Earlier, on the Expo path: a Skia dev build and a Phaser-in-WebView build were
  also rejected (they needed Xcode/EAS, and were poor for explanation text).

## The experience

### Hub ("the shelf")
Dark background, a glowing shelf of chapter cartridges (locked ones are dim
with a padlock), chunky buttons for DRILLS, ARCADE, DAILY, VAULT (trivia) and
STATS, and a HUD strip with rank, XP bar and daily streak. The title uses a
pixel font with a soft glow pulse, and "PRESS START" blinks on first launch.
The first tap also unlocks audio, which iOS requires before sound can play.

### Chapters (cartridges) — v1

| # | Cartridge | Technique ("power") | Board |
|---|-----------|--------------------|-------|
| 1 | BOOT UP | Rules: rows, columns, boxes; no repeats | 4×4 minis, then 9×9 |
| 2 | FULL HOUSE | Last empty cell in a row/col/box | 9×9 |
| 3 | CROSSHAIR | Scanning / cross-hatching → hidden single in a box | 9×9 |
| 4 | LONE RANGER | Hidden single in a row or column | 9×9 |
| 5 | LAST SURVIVOR | Naked single (only one candidate left in a cell) | 9×9 |
| 6 | GHOST NOTES | Candidate notes: how to pencil, update, read them | 9×9 |
| 7 | TWIN LOCK | Naked pairs + pointing pairs (box/line) | 9×9 |

Each cartridge has:
1. **Briefing** — 3–6 interactive cards. An animated demo board highlights the
   regions involved, then the player makes the move themselves on a staged board.
2. **Training** — 4 puzzles graded so that they need this technique and only
   earlier ones. Hints are available.
3. **Boss** — 1 puzzle with no "Reveal" hints. Beating it unlocks the next
   cartridge and awards a badge.

Arcade difficulty bands: puzzles are graded by the hardest technique they need.

| Band | Hardest technique needed | Unlocks after |
|------|--------------------------|---------------|
| EASY | Full house / hidden single (box, row or column) | Cartridge 4 |
| MEDIUM | Naked single | Cartridge 5 |
| HARD | Naked pair / pointing pair | Cartridge 7 |

Arcade opens after cartridge 4. The daily puzzle uses the highest unlocked
band; before cartridge 4 it is a training puzzle from the furthest cartridge
reached. *(Early-access exception: until the cartridges ship in plan 3, Arcade
EASY is open from the start so the first published build is playable.)*
The 4×4 BOOT UP boards are hand-authored, so the engine handles 9×9 only.

### Playing a puzzle
- Tap a cell, then tap a digit. A notes toggle switches to candidate entry
  (cartridge 6 onwards; earlier cartridges hide notes to keep focus).
- Peer highlighting: the selected cell's row, column and box glow faintly, and
  matching digits glow.
- **Wrong entry**: if it conflicts with a visible digit, the conflicting cells
  flash and the message names the rule ("Row 4 already has a 7"). If it doesn't
  conflict but is incorrect, it's marked and the message says "Not proven —
  what forces this?" Mistakes break the combo. No lives or game over.
- Undo, plus an optional auto-candidate fill in Arcade only, after cartridge 6.

### Hints (three tiers, driven by the engine's next easiest step)
1. **Nudge** — highlights the region to look at: "Look at box 5. Where can a 3 go?"
2. **Power** — names the technique and lights up the cells that eliminate
   options.
3. **Reveal** — shows the cell and digit with the full reasoning chain. In a
   boss puzzle, Reveal is disabled.

Each tier reduces that move's XP. Explanations are templated from the engine's
step data, so they are always accurate.

### Rewards and progression
- **XP**: +10 for each correct placement, ×1.5 if no hint was used. Bonus for
  clearing a puzzle cleanly. Drills and trivia also give XP.
- **Clean deduction**: a placement counts as "clean" only if the engine can
  justify it from the **true candidates** of the current board.
  - The justification is a chain of elimination steps using unlocked
    techniques, ending in this exact placement. Other placements are not
    allowed in between.
  - The player's notes don't affect scoring.
  - It is a pure function: `justify(board, cell, digit, unlocked) → Step[] | null`.
  - Unjustifiable correct placements count as "lucky": no combo, base XP only.
- **Combo streak**: consecutive clean placements. The combo meter glows hotter
  at ×3, ×5 and ×10, with escalating chiptune sounds. A mistake or hint resets
  it.
- **Ranks** (by total XP): ROOKIE → PLAYER ONE → CHALLENGER → HIGH SCORER →
  CHAMPION → GRANDMASTER, with a full-screen "LEVEL UP" moment.
- **Unlocks**:
  - Board skins: Phosphor Green (default), Amber CRT, Neon Synth, Handheld
    Olive, High-Contrast.
  - Sound packs: Chiptune (default), Soft Synth, Silent.
  - Each unlock is tied to a cartridge, rank or streak milestone.
- **Daily cartridge**: one Arcade puzzle at your current level plus one drill.
  Completing both extends the daily streak.

### Trivia BONUS ROUND (new)
- **When it appears**: after every cleared puzzle (training, boss, arcade,
  daily), a BONUS ROUND cartridge slides in. It is always skippable.
- **Format**: one multiple-choice question with 3 options, then a reveal card
  with a 1–2 line "did you know". A correct answer gives +15 XP and adds the
  card to the **Trivia Vault**.
- **Categories**: TECH, BUSINESS, HISTORY, THE OFFICE (US), CRICKET.
  - The game rotates through them, weighted by owner settings (default equal).
  - No item repeats until its category is exhausted, then the category
    reshuffles.
- **Recall check**: roughly 1 in 4 bonus rounds instead re-asks a card seen
  2–14 days ago, as a light working-memory exercise. It earns +5 XP and doesn't
  count toward the Vault.
- **Vault**: one shelf per category, showing collected cards out of the total.
  Tap a card to reread it.
- **Content**: about 40 items per category (around 200) in a bundled JSON file
  `trivia.json`.
  - Fields: `{ id, category, question, options[3], answer (index), fact }`.
  - Written and fact-checked during the build; uncertain items are left out.
  - The Office (US) items: episode and character facts, quotes of 15 words or
    fewer, no images.
  - Cricket items: history and records that don't change, or carry a "(as of
    2026)" note.

### Cognitive drills (60–90 s, adaptive difficulty, personal bests)
| Drill | Trains | Mechanic |
|-------|--------|----------|
| MEMORY GRID | Working memory | A 3×3 box flashes N digits; recall their positions. N goes up or down with accuracy. |
| MISSING DIGIT RUSH | Pattern recognition / speed | A row of 8 digits; tap the missing one. Timed streak. |
| SCAN SPRINT | Focus / visual search | Board with one box highlighted plus a target digit; tap every cell in the box where it could go. |
| SOLO CELL | Logical deduction | Small board region; tap the cell that has exactly one candidate. |

Drills unlock progressively: MEMORY GRID and MISSING DIGIT RUSH from the
start, SCAN SPRINT after cartridge 3, SOLO CELL after cartridge 5.

### Player analytics (the "STATS" cabinet)
- **Overview**: total play time, puzzles solved, streaks, and a 12-week activity
  heatmap.
- **Technique mastery**: for each technique, how often you used it, your
  clean-placement rate, your hint reliance by tier, and your median time to
  spot it. Each gets a level: LEARNING → SOLID → MASTERED.
- **Mistake breakdown**: rule conflicts vs "not proven" guesses over time, and
  the technique you were missing when you stalled.
- **Solve trends**: time and hint use per band across the last 30 puzzles.
- **Drill trends**: bests, rolling average, 30-day sparklines, and memory span.
- **Trivia**: accuracy per category and the recall-check hit rate.
- **Weak-spot suggestion**: one line on the Hub with a button to practise it.
- Charts are hand-drawn as inline SVG; no chart library. The figures are your
  personal trends only, with no population norms and no clinical claims.

## Architecture (decided parts)

- **Engine (`src/engine/`, pure TypeScript, no React or DOM)**
  - Grid model and candidate bitmasks.
  - Technique finders, easiest to hardest: full house, hidden single (box),
    hidden single (row/col), naked single, naked pair, pointing pair.
  - Human-style solver and grading.
  - Backtracking uniqueness check.
  - Seeded generator.
  - `justify` and `nextStepChain`.
  - Fully unit-tested with Vitest, test-first.
- **Puzzle content**
  - Chapter and arcade packs are generated **offline** by a `tsx` script using
    the engine, deterministically from a fixed seed.
  - They are bundled as JSON: at least 100 puzzles per band, plus 4 training
    and 1 boss per chapter.
  - The daily puzzle is picked deterministically from the date.
- **Storage**: IndexedDB through a small hand-written wrapper with versioned
  upgrades. No storage library.
  - Stores: `profile`, `chapterProgress`, `puzzleAttempts` (including the move
    log), `drillSessions`, `triviaSeen`, `unlocks`, `playSessions`.
  - Each move-log entry records: the time, the cell, the digit, whether it was
    correct, clean or lucky, the justifying technique, any hint tier used, and
    for mistakes, the engine's next-step technique at that moment.
  - Request `navigator.storage.persist()`.
  - **Backup**: Settings has Export (downloads a JSON file of all data) and
    Import. This guards against Safari clearing site data.
- **Offline / install**:
  - A web manifest (name, icons, `display: standalone`, dark theme colour) and
    apple-touch-icon plus meta tags.
  - A hand-written service worker that precaches the built assets, with a
    build-hash cache name so deploys update cleanly.
  - An "update available — tap to reload" toast.
- **UI**: React with state-driven screens (Hub, Cartridge, Puzzle, Drills,
  Arcade, Vault, Stats, Settings).
  - Hash-based navigation, so GitHub Pages deep links work.
  - CSS custom properties for each skin; glow comes from text-shadow,
    box-shadow and CSS animations.
  - Respect `prefers-reduced-motion`.
- **Fonts**: Press Start 2P (titles/HUD) and IBM Plex Mono (body), self-hosted
  via @fontsource so they work offline.
- **Sound**: synthesized live with the Web Audio API (chiptune bleeps and
  arpeggios). No audio files and no copyrighted audio. Silent pack = muted.
- **Deploy**: `vite build` with `base: '/sudoku-mind/'`, published by the GitHub
  Actions Pages workflow copied from the IELTS portal.

## Verification

- Engine: Vitest unit tests for every technique, the solver, uniqueness,
  grading and pack validity.
- UI: `vite build` must pass. Check screens in a desktop browser at iPhone
  size. The owner then checks the live Pages URL on their iPhone, including
  Add to Home Screen and offline launch in airplane mode.
- Trivia: every item reviewed for accuracy before it's committed.

## Left to the builder

Component structure, exact XP numbers and rank thresholds (tune so cartridge 7
lands around CHALLENGER), animation timings, skin palettes within the
retro-arcade brief, sound design, the exact wording of briefing cards (it must
explain *why*), and app icon art (pixel-style, generated as SVG/PNG in the
repo).
