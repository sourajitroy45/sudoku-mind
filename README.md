# Sudoku Mind

A retro-arcade Sudoku trainer that runs as an offline web app. No ads, no accounts, no tracking:
everything stays on your device.

**Play:** https://sourajitroy45.github.io/sudoku-mind/

## Install on iPhone

1. Open the link above in **Safari**.
2. Tap **Share** → **Add to Home Screen** → **Add**.
3. Launch it from the new icon. It opens full screen and works in airplane mode.

When a new version is published, an **UPDATE READY · TAP** button appears. Tap it to reload into the new version.

## What's in v0.2

- **Play** 6×6 or 9×9 Sudoku at four levels: **Easy** (hidden singles), **Medium** (naked
  singles), **Hard** (pairs and box/line reductions) and **Expert** (triples and X-Wing).
  150 checked puzzles per mode, each with exactly one solution and graded by the hardest
  technique it needs. A puzzle doesn't repeat until you've played the whole set.
- **Notes**, undo, erase, a timer, and optional **lives** (3 per game).
- Rule-breaking moves are flagged with the rule they break; a wrong digit that breaks no rule
  is flagged "Not proven — what forces this?".
- **Saves**: every game saves after each move. Continue from the title screen, or pick any
  unfinished game from **Saved Games**. Give Up shows the solution.
- **Settings**: timer, lives, highlights, how mistakes are shown, auto-clearing notes,
  symbols left, and input order (cell first or number first).
- Every game records its full event history, ready for the XES event-log export in 0.3.
- Installable, offline after the first visit.

## Development

```bash
npm install
npm run dev        # local dev server
npm test           # engine, game logic, service-worker tests (Vitest)
npm run typecheck
npm run build      # production build into dist/ (includes sw.js)
npm run preview    # serve dist/ locally
npm run puzzles    # regenerate src/content/packs/*.json (deterministic, ~3 minutes)
npm run icons      # regenerate public/icons/*.png
```

Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`.

### Layout

- `src/engine/`: pure TypeScript Sudoku engine for 6×6, 9×9 and 12×12: candidates, 11 human-style
  techniques, solver and grader, backtracking uniqueness check, generator, move justification.
- `src/game/`: pure game model (entries, notes, undo, lives, timer, events), settings and puzzle picking.
- `src/storage/`: IndexedDB key-value store and the save/history repository.
- `src/ui/`: React screens and components.
- `scripts/`: puzzle-pack and icon generators.
- `vite-plugin-sw.ts`: writes the precaching service worker at build time.
