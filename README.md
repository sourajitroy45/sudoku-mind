# Sudoku Mind

*The Quiet Observatory*: a Sudoku game with a story, running as an offline web app. No ads, no accounts,
no tracking: everything stays on your device.

> Long ago, the night sky was a grid. Every star held a number, and every number had its place.
> Then came the Scramble. You are apprentice to Orrin, the last Keeper, and every chart you set
> right relights a star.

**Play:** https://sourajitroy45.github.io/sudoku-mind/

## Install on iPhone

1. Open the link above in **Safari**.
2. Tap **Share** → **Add to Home Screen** → **Add**.
3. Launch it from the new icon. It opens full screen and works in airplane mode.

When a new version is published, a button reading **A new sky is ready · Tap** appears. Tap it to reload into the new version.

## What's in v0.4.1 — Sound on iPhone

- Sound now plays on iPhone. Web sounds were muted while the iPhone was on silent; a new setting,
  **Play when iPhone is on silent** (on by default), lets them through. It pauses music from other apps
  while Sudoku Mind has sound on; turn it off to keep your own music playing.
- Audio starts properly on the first tap, and comes back after you leave and return to the home-screen app.
- Effects are a little louder, so a phone speaker can carry them. **Sound check** in Settings plays a
  chime and says whether sound is on.

## What's in v0.4 — Hints, Starlight and Sound

- **Hints in three steps**: tap ✨ **Hint** once for a **Glimmer** (where to look), again for the
  **Lens** (the technique and the cells that prove it), and a third time to **Reveal** the number with
  Orrin's reasoning, step by step. Hints always reason from the true board, never from your mistakes.
- **Starlight**: every correct number earns light. 15 for one you could prove, less after a hint,
  nothing for a revealed one, plus a win bonus by level (more for a clean win with no hints or mistakes).
- **Streaks and ranks**: proven numbers in a row build a ✦ streak. Starlight raises your rank, from
  Stargazer through Apprentice, Navigator, Cartographer and Astronomer to Keeper, with a moment on
  screen each time you rise. The Sky's ring now shows your Starlight and the way to the next rank.
- **Sound**: soft, synthesized chimes for taps, correct numbers, streaks, hints and wins, and an
  optional slow ambient pad. Nothing plays until your first tap; volume is in Settings.
- **New settings**: Hints on or off, a **Fill notes** key, **Larger text**, **Keep screen awake**,
  Sound effects, Music and Volume.
- Everything from 0.3.1 stays: the Violet Tide look, the prologue, Moon (6×6) and Planet (9×9) charts at
  four levels, lives, Saved Charts, and a full event history per game.

## Coming next

| Version | What it adds |
|---|---|
| 0.5 | Constellations: Orrin's 12 technique lessons, each with a walkthrough, practice charts and a trial; Last Light: a trivia question that wins back a life when you run out |
| 0.6 | Comets (trivia breathers mid-game), the Archive (trivia rounds and collected cards), Instrument drills |
| 0.7 | The Logbook (stats and history), backup and restore, observation-log (XES) export for SAP Signavio |
| 0.8 | Tonight's Sky (daily) and streak, skies and sound packs |
| 0.9 | Galaxy charts (12×12) with zoom |

## Development

```bash
npm install
npm run dev        # local dev server
npm test           # engine, game logic, service-worker tests (Vitest)
npm run typecheck
npm run build      # production build into dist/ (includes sw.js)
npm run preview    # serve dist/ locally
npm run puzzles    # regenerate src/content/packs/*.json (deterministic, ~3 minutes)
npm run icons      # regenerate public/icons/*.png (the Violet Tide star)
```

Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`.

### Layout

- `src/engine/`: pure TypeScript Sudoku engine for 6×6, 9×9 and 12×12: candidates, 11 human-style
  techniques, solver and grader, backtracking uniqueness check, generator, move justification.
- `src/game/`: pure game model (entries, notes, undo, lives, timer, events), hints, Starlight and ranks,
  settings and puzzle picking.
- `src/storage/`: IndexedDB key-value store and the save/history repository.
- `src/ui/`: React screens and components; `src/ui/sound/` synthesizes effects and music with Web Audio.
- `scripts/`: puzzle-pack and icon generators.
- `vite-plugin-sw.ts`: writes the precaching service worker at build time.
