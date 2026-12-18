# Sudoku Mind — Release 0.5: Constellations and Last Light

Builds on the v2 design (`2026-12-17-sudoku-mind-v2-design.md`, sections *Learn*, *Trivia*,
*Winning, losing, lives and revival*, *Which games count where*) and the Observatory names
(`2026-12-17-sudoku-mind-observatory-design.md`). Where this document is silent, those govern.

## Why now

After 0.4 the owner wrote: "There is still no learning sections or practice sections nor any trivia
which came when I ran out of lives. Rework on it." All three were in the approved v2 design but
scheduled behind the Logbook and the XES export. They move forward; the release order becomes:

| Version | Content |
|---|---|
| 0.4.1 | iPhone sound fix (shipped) |
| **0.5** | **Constellations** (12 lessons: Learn, Practice, Trial) and **Last Light** (out-of-lives trivia), with the first 120 checked questions |
| 0.6 | Comets (mid-game trivia breathers), the Archive (rounds and collected cards, pool to ~240), Instrument drills |
| 0.7 | The Logbook, backup/restore/resets, observation-log (XES) export |
| 0.8 | Tonight's Sky and daily streak, skies and sound packs |
| 0.9 | Galaxy (12×12) with zoom |

## Goals

- A player who has never heard of a hidden pair can open its constellation, see it shown on a real
  board, make the move themselves, practise it on charts that need it, and prove it on a trial.
- Practice never runs dry: after a lesson's four practice charts, **Practice more** keeps serving
  charts that need that technique.
- Running out of lives with lives on offers **Last Light** once per game: pick a subject, answer one
  question, win back a life or let the chart end.

## Non-goals (this release)

Comets, the Archive, rounds, memory checks, drills, the Logbook, XES export, 12×12.

## Anti-goals

- A lesson that explains a technique with text only, or with a board where the technique isn't
  actually the move.
- A practice chart that can be solved without the technique it claims to teach, or that needs a
  technique the player hasn't been taught yet.
- Last Light as a free pass: reloading or leaving must not re-roll the question or skip the loss.
- Lesson charts cluttering Continue, Saved Charts or the Sky's stars.

## Constellations

### The twelve

| # | id | Constellation | Teaches | Board (practice / trial) |
|---|---|---|---|---|
| 1 | rules | The Lattice | Rules: rows, columns, boxes, no repeats | 6×6 / 6×6 |
| 2 | fullHouse | The Last Lamp | Full house | 6×6 / 9×9 |
| 3 | crosshair | The Crosshair | Hidden single in a box | 6×6 / 9×9 |
| 4 | ranger | The Ranger | Hidden single in a row or column | 6×6 / 9×9 |
| 5 | loneStar | The Lone Star | Naked single | 9×9 / 9×9 |
| 6 | quill | The Quill | Notes (candidates) | 9×9 / 9×9 |
| 7 | twins | The Twins | Naked pair | 9×9 / 9×9 |
| 8 | pointer | The Pointer | Pointing pair | 9×9 / 9×9 |
| 9 | anchor | The Anchor | Box/line reduction | 9×9 / 9×9 |
| 10 | hiddenTwins | The Hidden Twins | Hidden pair | 9×9 / 9×9 |
| 11 | trident | The Trident | Naked and hidden triples | 9×9 / 9×9 |
| 12 | wings | The Wings | X-Wing | 9×9 / 9×9 |

Constellation *i* uses the *i*-th shape in `src/content/constellations.ts` (not drawn on The Sky since 0.3.1).

### Where it lives

- The Sky gets a **Constellations** tile ("Constellations · 3 of 12 lit"). Each lit constellation's
  outline is drawn faintly on The Sky, behind the ring; dark ones aren't drawn.
- The **Constellations** screen lists all twelve in order: outline, name, what it teaches, and status
  (dark, in progress with practice count, lit ✦). All are open; the recommended next one is marked
  **Next** (the first not lit). The header shows the Open Sky suggestion once one exists:
  "Orrin suggests: Planet · Hard".
- A **lesson** screen shows the constellation, a two-line chapter opening from Orrin, and three
  parts, each always available, the recommended one highlighted:
  1. **Learn** (✓ once finished)
  2. **Practice** (n of 4) — Continue the open chart, or start the next one; after 4, **Practice more**
  3. **Trial** — the guardian chart; winning it lights the constellation

### Learn: the walkthrough

A short run of cards over a demo board, with Back / Next and a progress row. Typical shape:

1. **Look here** — the focus region lit. Orrin names the technique and the idea.
2. **Why it works** — the evidence cells lit, with the reason in concrete terms (which numbers,
   which cells).
3. **The result** — eliminations struck through in the notes (elimination techniques) and the
   proven number placed with a sparkle.
4. **Your turn** — a second board. Only the focus region can be tapped; the player picks a cell and a
   number. Right: sparkle and "Well charted." Wrong: "Not quite — look again at box 5." No penalty.

Lesson 1 (rules) walks a row, a column and a box, then a last-empty-cell "your turn". Lesson 6
(notes) shows candidates, Fill notes and auto-clear, then a naked-single "your turn" read from the
notes. Lesson 11 shows a naked triple and a hidden triple before its "your turn".

Demo boards show every empty cell's candidates as notes for elimination techniques (lessons 6–12)
and no notes for the single techniques (lessons 1–5).

Finishing the last card marks Learn done (`Settings.lessonsLearned`).

### Practice and Trial charts

- Played in the normal game screen with mode `lesson`. Lives are always off; hints are always on
  (whatever the Hints setting); Fill notes is always shown in lesson 6.
- **Trial:** Glimmer and Lens work, Reveal is disabled ("Reveal is closed in a trial").
- No Give Up; the menu offers **Restart chart** and **Back to the constellation**. A lesson chart
  can't be lost.
- Every practice chart needs the lesson's technique and nothing harder (its simplest-first solve
  uses that technique and only earlier ones). Lesson 1's charts need only full house.
- Starlight is earned as in Open Sky. Winning the trial adds **+250 Starlight** ("Constellation lit")
  and shows a full-screen moment: the outline drawing itself, "The Twins is lit", and, when it
  changes, the new Open Sky suggestion.
- A lesson chart in progress is resumed from its lesson, never from Continue or Saved Charts.
- Lesson wins don't add stars to The Sky (stars stay Open Sky wins).

### Lesson content source

`scripts/build-lessons.ts` (deterministic seeds) writes `src/content/lessons.json`:
per lesson, a demo position and a "your turn" position (grid plus the step chain), 10 practice
charts and 1 trial chart. Practice charts 1–4 are the lesson's set; 5–10 feed **Practice more**,
which then cycles, oldest first. Hand-written copy lives in `src/content/lessons.ts`.

### Open Sky suggestion

The highest level whose techniques all have lit constellations: Easy (2, 3, 4), Medium (+5),
Hard (+7, 8, 9, 10), Expert (+11, 12). Lessons 1 and 6 teach skills and don't gate levels.

## Last Light

- **When:** a game with lives on loses its last life and hasn't used Last Light. One per game; the
  second time lives run out, the game is lost as before.
- **Flow** (a full-screen sheet over the board; the timer is paused):
  1. "Last Light" — "Your lives are spent. Answer one question true and a light returns."
     Six subject chips: Tech, Business, Stand-up Comedy, The Office (US), Cricket, Geography.
     A quiet "Let the light fade" link.
  2. The question with three answers.
  3. Right: "A light returns." with the fact, then **Back to the chart** with 1 life.
     Wrong: the right answer is marked, the fact shown, then **See the chart**, and the game ends
     as lost (ending line unchanged).
  4. "Let the light fade" ends the game as lost.
- The question is one the player hasn't seen (per subject; when a subject runs out it reshuffles).
  Seen ids live in `Settings.triviaSeen`.
- The chosen question is stored in the game, so leaving or reloading shows the same question; the
  sheet comes back until it is answered or declined.
- A revived win counts as a win and is marked `revived` on the game.
- **Events:** `Out of Lives` (as now), `Revival Question Shown` (`triviaCategory`, `questionId`),
  then `Life Restored` or `Revival Failed` (`answered: false` when declined), then `Game Lost` on
  failure.

### Questions

`src/content/trivia.json`: `{ id, category, question, options: [3], answer: 0|1|2, fact }`, 20 per
subject for 0.5. Every item is checked against a reliable source; anything uncertain is left out.
Quotes are 15 words or fewer. Records and changing numbers carry "(as of 2026)". Answer positions
are spread across 0, 1 and 2.

## Changes to existing behaviour

- `Game.mode` becomes `'play' | 'lesson'`; lesson games carry `lesson: { id, part, index }`.
- Continue, Saved Charts and The Sky's stars use Open Sky games only.

## Verification

- Unit: lesson data (every practice/trial chart's hardest technique is the lesson's; every demo's
  chain uses the lesson's technique and ends in a placement in the "your turn" region); progress and
  suggestion rules; Last Light state machine including reload and one-per-game; question picker;
  trivia file shape.
- Browser (CDP): walk a lesson's Learn cards and "your turn"; win a practice chart; win a trial and
  see the lit moment; run out of lives, answer right, continue; run out again, game lost; reload
  mid-question keeps the question; 390 and 360 px layouts with no scroll in the sheet.
- The owner checks on the iPhone.

## Approaches considered

- **Two releases (Last Light first, Constellations second).** Faster first ship, but the owner named
  all three gaps together; one release answers them at once. Last Light is built first inside the
  plan so it is never blocked by lesson work.
- **Lessons from the existing Open Sky packs only.** No Full House charts exist there, and demo
  positions need the technique to be the next step; a lesson build script is needed anyway.
- **Hand-made demo boards.** Error-prone; generated positions are checked by the engine.

## Left to the builder

Lesson and Orrin copy, constellation-lit animation, chip and card styling, the exact demo
positions the script picks, question wording (within the checks above).
