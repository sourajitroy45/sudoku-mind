# Sudoku Mind

A retro-arcade Sudoku trainer that runs as an offline web app. No ads, no accounts, no tracking:
everything stays on your device.

**Play:** https://sourajitroy45.github.io/sudoku-mind/

## Install on iPhone

1. Open the link above in **Safari**.
2. Tap **Share** → **Add to Home Screen** → **Add**.
3. Launch it from the new icon. It opens full screen and works in airplane mode.

When a new version is published, an **UPDATE READY · TAP** button appears. Tap it to reload into the new version.

## What's in v0.1

- Glowing retro title screen.
- **Arcade · Easy**: 100 checked puzzles, each with exactly one solution and solvable with
  singles only. Rule-breaking moves are flagged with the rule they break; a wrong digit that
  breaks no rule is flagged "Not proven — what forces this?".
- Installable, offline after the first visit.

## Development

```bash
npm install
npm run dev        # local dev server
npm test           # engine, game logic, service-worker tests (Vitest)
npm run typecheck
npm run build      # production build into dist/ (includes sw.js)
npm run preview    # serve dist/ locally
npm run puzzles    # regenerate src/content/*.json (deterministic, seed 20261216)
npm run icons      # regenerate public/icons/*.png
```

Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`.

### Layout

- `src/engine/`: pure TypeScript Sudoku engine: candidates, human-style techniques, solver and
  grader, backtracking uniqueness check, generator, move justification.
- `src/game/`: pure play-state logic (placing, conflicts, undo, completion).
- `src/ui/`: React screens and components.
- `scripts/`: puzzle-pack and icon generators.
- `vite-plugin-sw.ts`: writes the precaching service worker at build time.
