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

## What's in v0.3.1 — Violet Tide

- **A new look**: a slowly drifting violet and teal aurora, frosted-glass panels, crisp SF Pro type and
  rounded numbers, with smooth animated transitions between screens and springy taps.
- **The Sky**: your home screen. A glowing progress ring with an orbiting star counts the stars you've
  relit; new stars fade into the sky the first time you see them.
- **Orrin's prologue** on first launch (replay it any time from Settings).
- **Open Sky**: play a **Moon** (6×6) or **Planet** (9×9) chart at **Easy**, **Medium**, **Hard** or
  **Expert**. 150 checked charts per mode, each with exactly one solution; none repeats until you've
  played the whole set.
- **In a chart**: notes, undo, erase, a timer and optional **lives**. Correct numbers sparkle, rule
  breaks shake and name the rule, and a win bursts into light.
- **Saved Charts** and **Settings**, as before. Every game records its full event history, ready for
  the observation-log (XES) export.

## Coming next

| Version | What it adds |
|---|---|
| 0.4 | Glimmer / Lens / Reveal hints, Starlight and ranks, the Logbook (stats and history), backup, observation-log (XES) export for SAP Signavio |
| 0.5 | Constellations: Orrin's 12 technique lessons with practice trials and a guardian chart |
| 0.6 | Comets (trivia breathers), the Archive, Last Light revival |
| 0.7 | Instrument drills, Tonight's Sky (daily) and streak, skies and sound packs |
| 0.8 | Galaxy charts (12×12) with zoom |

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
- `src/game/`: pure game model (entries, notes, undo, lives, timer, events), settings and puzzle picking.
- `src/storage/`: IndexedDB key-value store and the save/history repository.
- `src/ui/`: React screens and components.
- `scripts/`: puzzle-pack and icon generators.
- `vite-plugin-sw.ts`: writes the precaching service worker at build time.
