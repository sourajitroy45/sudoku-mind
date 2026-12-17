# Sudoku Mind — Violet Tide (release 0.3.1)

Date: 2026-12-17 · Status: draft for owner approval

This replaces the **look and motion** in
`2026-12-17-sudoku-mind-observatory-design.md`. The story, the names, the
screens and every gameplay rule stay exactly as they are. Release 0.4 (hints,
Starlight, the Logbook, backup, XES export) follows unchanged.

## Why

The owner found the 0.3 look and animations "extremely old and outdated". They
asked for a smooth, graphics-rich, modern front end.

In the mockups they chose **Aurora Glass**, then its **Violet Tide** theme
(option 1). The reference mockups are in `docs/design/`:
- `2026-12-17-design-directions.html` shows the three directions considered.
- `2026-12-17-aurora-glass-variants.html` shows the four themes; Violet Tide is
  option 1.

## Approaches considered

- **A. Built-in browser features, no new packages — chosen by the owner.**
  - The View Transitions API gives animated screen-to-screen transitions.
  - CSS `linear()` spring easing gives physical-feeling taps.
  - `backdrop-filter` gives frosted glass.
  - A lightweight canvas draws the stars, and the aurora is GPU-composited CSS.
  - The cost: devices older than iOS 18 change screens without the transition;
    everything else still works.
- B. Add an animation library — not chosen. It needs a new package (~35 KB)
  and uses a little more battery, for slightly smoother springs and gestures.
- C. A real-time WebGL shader sky — not chosen for now. It is the most
  graphics-rich option but heavier on battery, and it would need a Low Power
  Mode fallback. It may come later as an optional "Live Sky" setting.

## The look

### Palette (CSS tokens)

| Token | Value |
|---|---|
| Background `--bg` | `#05060F` |
| Aurora `--aurora-1` | `#7B5CFF` (violet) |
| Aurora `--aurora-2` | `#18D4C1` (teal) |
| Aurora `--aurora-3` | `#2F6BFF` (blue) |
| `--accent` | `linear-gradient(90deg, #7B5CFF, #18D4C1)` (buttons, the ring, the progress bar, the title accent) |
| Player entries `--entry` | `#5EF2DC` (teal, with a soft glow) |
| Wrong entries `--danger` | `#FF6B8B` |
| Text `--text` | `#FFFFFF` |
| Secondary text `--text-2` | `rgba(255,255,255,0.68)` |

**Glass panels:**
- A dark-tinted fill, about `rgba(12,14,34,0.45)`, plus a 1 px border of
  `rgba(255,255,255,0.16)` and a faint top highlight.
- `backdrop-filter: blur(18px) saturate(150%)`, with the `-webkit-` prefix
  too.
- Corner radius 18–20 px on cards and 12–16 px on keys and buttons.
- The dark tint keeps text readable where the aurora is brightest. The
  mockup's pure-white glass looks good but fails contrast over teal.

### Typography

System fonts only, so nothing is added to download.
- **Titles:** `-apple-system, 'SF Pro Display', system-ui`, weight 700–800,
  letter-spacing −0.6 px. "Sudoku **Mind**" has "Mind" in the accent gradient.
- **Eyebrow labels:** 10–11 px, uppercase, letter-spacing 1.4 px, in
  secondary text.
- **Board and keypad digits:** `ui-rounded` (SF Pro Rounded), falling back to
  system-ui, weight 600–700, with tabular figures.

### Background

- **Aurora:** three large blurred colour blobs (violet, teal, blue) with
  `mix-blend-mode: screen`, drifting slowly. Each loops over 14–22 s, uses
  transform-only animation, and runs at about 55% opacity.
- **Stars:** a canvas starfield of ambient stars plus **your relit stars**
  (from won games, as in 0.3; they are slightly brighter and teal-tinted). The
  stars are split across four stacked canvas layers, each twinkling through
  CSS opacity on a different delay. Nothing redraws every frame.
- The constellation outlines leave The Sky home. They return with the
  Constellations screen in 0.5.

## Screens (as in the Violet Tide mockup)

### The Sky (home)

From top to bottom:
1. The eyebrow "The Quiet Observatory".
2. The title "Sudoku **Mind**".
3. **The progress ring:**
   - A conic-gradient ring (violet to teal), with a small glowing star
     orbiting it (one turn every 6 s).
   - Centre: the number of stars relit, with "stars relit" beneath.
   - The ring fills toward the next multiple of 10, with a caption such as
     "8 to 50".
   - In 0.4 the ring switches to rank progress.
4. **The Continue glass card**, shown when an unfinished chart exists:
   - a size tile ("9×9" on the gradient);
   - "Continue · Planet Hard";
   - time and "% charted";
   - a thin gradient progress bar.
5. **Two glass tiles:** Saved Charts (n) and Settings. In 0.4 and 0.5 they
   become Logbook and Constellations as those ship.
6. **The Open Sky** primary button: a full-width gradient pill with a soft
   teal glow.

The storage warning and the version footer stay.

### Prologue

Orrin's four cards sit in a glass card over the aurora, with a small glowing orb
and orbit ring as Orrin's emblem. Cards change with a spring slide-and-fade.
Next, Begin and Skip keep their behaviour from 0.3.

### Open Sky (picker)

Glass segmented cards for Moon · 6×6 and Planet · 9×9, and glass level cards
with the existing hints. The selected card gets a gradient border and glow.
Start is the gradient pill.

### Game

- **HUD:** a glass back button, the title, glass chips (hearts and timer) and
  a ⋯ menu.
- **Board:** a glass panel with each cell a softly rounded tile (radius 5) and
  a 2 px gap.
  - Box boundaries get slightly larger gaps, so the 3×3 (or 2×3) boxes read
    clearly.
  - Givens are white. Entries are teal with a glow. Wrong entries use
    `--danger`.
  - The selected cell gets a violet fill with a glow. Its peers get a faint
    wash. Matching numbers glow.
- **Keypad:** square glass keys with rounded corners, plus NOTES, ERASE and
  UNDO.
- **Ending panel:** a glass card. On a win, a ring of particles bursts and a
  star rises before the ending line.

### Saved Charts and Settings

Glass rows and glass switches. Switches that are on show the gradient fill.

## Motion

- **Screen transitions (View Transitions API):**
  - Every route change cross-fades and slides about 8 px.
  - Shared elements morph between screens: the Continue card into the board,
    and the Open Sky button into the picker heading.
  - If the API is unsupported, screens change instantly.
- **Springs:** taps scale to 0.96 and spring back. Glass cards and keys enter
  with a short spring rise, staggered by 30 ms. The easing comes from a CSS
  `linear()` spring curve.
- **Moments:**
  - A correct entry pulses the cell and sends a short sparkle (≤ 400 ms).
  - A conflict shakes the cell gently and flashes red (≤ 400 ms).
  - A win: particles burst from the board's centre, then a star rises
    (≤ 900 ms).
  - New stars on The Sky: when the count has grown since the Sky was last
    shown, the new stars fade and scale in. This uses a stored
    `lastSkyStarCount` setting.
- **Reduced motion:** every animation and view transition is off. The static
  cues stay (the conflict wash, the selected-cell fill).
- **Performance:** only `transform` and `opacity` are animated. No layout
  thrash, and no per-frame canvas redraws.

## Icon and theme colour

- **Icon:** the four-point star filled with the violet-to-teal gradient, with a
  soft aurora glow, on `#05060F`. Generated by the existing script.
- `theme_color`, `background_color` and the `index.html` theme-color become
  `#05060F`.

## Constraints

- **Packages:** no new packages.
- **Unchanged:** gameplay rules, data, saves, the story text and the names. No
  0.2 or 0.3 data migration is needed. The `lastSkyStarCount` setting defaults
  to the current count on first view, so nothing "pops" for existing stars.
- **Layout:** iPhone portrait first (360×640 minimum, no scroll on The Sky or
  a game), with tap targets of at least 44 px.
- **Contrast:**
  - WCAG AA (≥ 4.5 : 1) for digits and body text, measured as a composite:
    against glass, over the brightest aurora colour, over the background.
  - Tests check this worst case.

## Anti-goals

- Glass and glow that make numbers harder to read.
- Animations that slow input. Taps register instantly, and animation never
  blocks the next tap.
- Battery drain on The Sky from per-frame redraws or many independent
  animations.
- Mixing the old gold Observatory styling with the new theme.

## Left to the builder

- Exact blob shapes and drift paths.
- The particle look.
- The exact spring curve values.
- Which shared elements morph, beyond the two named.
- Small spacing values, within the mockup's proportions.
