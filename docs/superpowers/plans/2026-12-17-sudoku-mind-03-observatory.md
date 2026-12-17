# Sudoku Mind — Plan 03: The Observatory (release 0.3)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship v0.3. It replaces the retro-arcade look with the Observatory
theme, adds the origin-story prologue, and turns Home into The Sky, where every
won game relights a star. Areas get their story names, and the Plan-02 minors
listed in the spec are fixed. Gameplay rules don't change.

**Architecture:**
- The look comes from CSS tokens in `src/ui/theme.css` and system font stacks.
  The two `@fontsource` packages are removed.
- New pure modules hold everything the screens need to decide:
  - `src/game/sky.ts`: stars from won games;
  - `src/content/constellations.ts`: decorative constellation data;
  - `src/ui/copy.ts`: names, level hints and ending lines;
  - `openGame` in `src/game/game.ts`: how a stored game opens.
- React screens consume those modules: Prologue, The Sky, Open Sky, Saved
  Charts, Settings and the game screen.
- Tests cover the pure modules and the CSS rules that matter: contrast and
  reduced motion. The look itself is checked in a headless browser.

**Tech Stack:** Vite, React, TypeScript (strict), Vitest, tsx, GitHub Actions + Pages.

**Spec:** `docs/superpowers/specs/2026-12-17-sudoku-mind-observatory-design.md`
(amends `docs/superpowers/specs/2026-12-17-sudoku-mind-v2-design.md`).

## Global Constraints

- **Packages:**
  - No new packages.
  - Remove `@fontsource/press-start-2p` and `@fontsource/ibm-plex-mono` with
    `npm uninstall`. That is allowed; it installs nothing.
  - Still approved: `react`, `react-dom`, `vite`, `@vitejs/plugin-react`,
    `typescript`, `@types/react`, `@types/react-dom`, `vitest`, `tsx`.
- **Purity:** `src/engine/**` and `src/game/**` stay free of React, the DOM
  and browser storage. No runtime network calls.
- **Data:** every 0.2 saved game, history record and setting must still load
  and work. The storage schema version doesn't change.
- **Palette** (CSS custom properties on `:root`, exact values):
  `--bg #0B1026`, `--panel #141B3A`, `--panel-2 #1C2550`, `--star #F5C76B`,
  `--moon #8FB8FF`, `--text #EAE6F7`, `--dim #8A90B8`, `--danger #FF6B6B`,
  `--ok #7FE0B0`.
- **Fonts:**
  - `--font-title: ui-serif, 'New York', Georgia, serif`
  - `--font-body: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`
  - Digits use `font-variant-numeric: tabular-nums`.
- **Contrast:** WCAG AA. Body text and digits must reach ≥ 4.5 : 1 against
  the background they sit on.
- **Motion:**
  - Every animation is ≤ 600 ms, except the slow star-field twinkle.
  - Everything is disabled under `prefers-reduced-motion: reduce`.
- **Layout:** iPhone portrait first (360×640 minimum, no page scroll on The Sky
  or in a game), safe-area insets, every tap target at least 44 px.
- **Names:**

  | Area | Name |
  |---|---|
  | Home | **The Sky** |
  | Play | **Open Sky** |
  | Board sizes | **Moon** (6×6), **Planet** (9×9), **Galaxy** (12×12) |
  | A puzzle | a **chart** |
  | Saved Games | **Saved Charts** |
  | Levels | Easy / Medium / Hard / Expert, unchanged |

  `modeLabel(9, 'HARD')` returns `"Planet · 9×9 · Hard"`.
- **Ending lines:**

  | Ending | Line |
  |---|---|
  | Won | "A star is relit." |
  | Lost | "The light fades. Try another chart." |
  | Gave up | "Orrin shows you the chart." |
  | Abandoned | "This chart was set aside." |

- **Prologue copy:** exactly the four cards in the spec, ending with BEGIN.
  SKIP is available on every card.
- **Theme colour:** `#0B1026` in `index.html` (`theme-color` and the body
  background) and in `manifest.webmanifest` (`theme_color`,
  `background_color`).
- **Version:** `0.3.0` in both `package.json` and `package-lock.json`.

## Review Focus

1. **An existing 0.2 player upgrades.** Their saved charts, history and
   settings load unchanged. The prologue shows once, because their stored
   settings have no `prologueSeen`, and never again. Stars appear for their
   0.2 wins. Pinned in Task 3 by `0.2 settings upgrade: prologue once, others
   kept`, and in Task 4 by `stars from 0.2 history records`.
2. **Low contrast on the new palette.** Digits, body text, dim text, gold
   entries and button labels must stay readable. Pinned in Task 1 by
   `palette meets WCAG AA`.
3. **Reduced motion.** The twinkle, the star-rise and the cell twinkle must
   all stop. Pinned in Task 1 by `reduced motion disables all animation`.
4. **A saved chart is opened while the page is hidden** (for example, the app
   was restored in the background). An open run from a crash is closed, and
   the timer doesn't start until the page is visible. Pinned in Task 6 by
   `opening a game while hidden settles it without starting the timer`.
5. **Hundreds of wins.** Star positions stay inside the sky, are stable for a
   given game, and never depend on order. Pinned in Task 4 by `stars are
   deterministic, bounded and order-independent`.

---

### Task 1: Palette, fonts and motion rules

**Files:**
- Rewrite: `src/ui/theme.css`. The new tokens and fonts, the star-field `body`
  background, button styles, and one global reduced-motion rule.
- Modify:
  - `src/main.tsx`: drop the `@fontsource` imports.
  - `index.html` and `public/manifest.webmanifest`: the colours.
  - `package.json` and `package-lock.json`: run `npm version 0.3.0
    --no-git-tag-version`, then `npm uninstall @fontsource/press-start-2p
    @fontsource/ibm-plex-mono`.
- Test: `src/ui/__tests__/theme.test.ts`

**Interfaces:**
- Produces:
  - The CSS tokens from Global Constraints.
  - Shared classes `.screen`, `.btn` (gold filled), `.btn.ghost` (gold
    outline) and `.title-serif`, which later tasks use.
  - Every later `animation:` must be one the global reduced-motion rule turns
    off.
- `.pixel`, `.mono` and `.glow` are removed. Tasks 5–7 replace their uses, and
  until then the screens fall back to the body font.
- **Temporary aliases** keep the existing screens readable until they're
  restyled:
  - `--glow: var(--star)`
  - `--warn: var(--star)`
  - `--font-pixel: var(--font-title)`
  - `--font-mono: var(--font-body)`

  Task 7 deletes them.

- [ ] **Step 1: Write the failing tests**

```ts
import css from '../theme.css?raw';
const token = (name: string) => new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(css)?.[1];
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('tokens match the spec', () => {
  expect(['bg', 'panel', 'panel-2', 'star', 'moon', 'text', 'dim', 'danger', 'ok'].map(token))
    .toEqual(['#0B1026', '#141B3A', '#1C2550', '#F5C76B', '#8FB8FF', '#EAE6F7', '#8A90B8', '#FF6B6B', '#7FE0B0']);
});
test('palette meets WCAG AA', () => {
  const [bg, panel, panel2] = [token('bg')!, token('panel')!, token('panel-2')!];
  for (const fg of ['text', 'dim', 'star', 'moon', 'danger', 'ok']) {
    for (const back of [bg, panel, panel2]) expect(ratio(token(fg)!, back)).toBeGreaterThanOrEqual(4.5);
  }
  expect(ratio(bg, token('star')!)).toBeGreaterThanOrEqual(4.5);   // indigo label on a gold button
});
test('reduced motion disables all animation', () => {
  expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\*,\s*\*::before,\s*\*::after\s*\{[^}]*animation:\s*none !important/);
});
test('fonts are system stacks', () => {
  expect(css).toContain("--font-title: ui-serif, 'New York', Georgia, serif");
  expect(css).not.toMatch(/Press Start|IBM Plex/);
});
```

- [ ] **Step 2: Run the tests.** Run `npx vitest run theme`. Expected: FAIL.
- [ ] **Step 3: Implement.** Rewrite `theme.css`, update the files listed above, and bump the version and uninstall as listed. If `?raw` needs typing, it's already covered by `vite/client`.
- [ ] **Step 4: Run the checks.** Run `npx vitest run theme && npm test && npm run typecheck && npm run build`. Expected: all pass. `grep -c fontsource package.json` prints 0, and `node -p "require('./package-lock.json').version"` prints `0.3.0`.
- [ ] **Step 5: Commit.** Run `git add src index.html public/manifest.webmanifest package.json package-lock.json && git commit -m "feat(theme): Observatory palette, system fonts, reduced motion"`.

---

### Task 2: Names, hints and ending lines

**Files:**
- Create: `src/ui/copy.ts`. It replaces `LEVEL_LABEL` and `modeLabel` in
  `format.ts`; keep `formatTime` there and update the importers.
- Modify: `src/game/game.ts` (`remaining` never goes below 0)
- Test: `src/ui/__tests__/copy.test.ts`; add to `src/game/__tests__/game.test.ts`

**Interfaces:**
- Produces from `copy.ts`:
  - `SIZE_NAME: Record<Size, string>`, which is
    `{ 6: 'Moon', 9: 'Planet', 12: 'Galaxy' }`.
  - `LEVEL_LABEL: Record<Level, string>`
  - `modeLabel(size, level): string`
  - `levelHint(size, level): string`
  - `ending(status: Exclude<GameStatus, 'playing'>): { line: string; tone: 'star' | 'danger' | 'dim' }`
  - `PROLOGUE: string[]`, the four cards verbatim.
- **Level hints:**

  | Level | Hint |
  |---|---|
  | EASY | `'Hidden singles: scan for where a number must go'` |
  | MEDIUM | `'Naked singles: a cell with only one number left'` |
  | HARD | `'Pairs and box/line reductions'` |
  | EXPERT on a 6×6 (Moon) | `'Pairs with fewer clues, or X-Wing'` |
  | EXPERT otherwise | `'Triples and X-Wing'` |

- **Ending tones:** won → `star`; lost → `danger`; gave up and abandoned →
  `dim`.

- [ ] **Step 1: Write the failing tests**

```ts
// copy.test.ts
import { modeLabel, levelHint, ending, PROLOGUE, SIZE_NAME } from '../copy';
test('names', () => {
  expect(modeLabel(9, 'HARD')).toBe('Planet · 9×9 · Hard');
  expect(modeLabel(6, 'EASY')).toBe('Moon · 6×6 · Easy');
  expect(SIZE_NAME[12]).toBe('Galaxy');
});
test('6×6 Expert hint tells the truth', () => {
  expect(levelHint(6, 'EXPERT')).toBe('Pairs with fewer clues, or X-Wing');
  expect(levelHint(9, 'EXPERT')).toBe('Triples and X-Wing');
});
test('ending lines', () => {
  expect(ending('won')).toEqual({ line: 'A star is relit.', tone: 'star' });
  expect(ending('lost').line).toBe('The light fades. Try another chart.');
  expect(ending('gaveUp').line).toBe('Orrin shows you the chart.');
});
test('prologue is the four cards', () => {
  expect(PROLOGUE).toHaveLength(4);
  expect(PROLOGUE[0]).toBe('Long ago, the night sky was a grid. Every star held a number, and every number had its place.');
  expect(PROLOGUE[3]).toBe('Logic is our only instrument. No guessing: every number must be proven. Shall we begin, apprentice?');
});
// game.test.ts
test('remaining never goes below zero', () => {
  let g = selectCell(start([...Array(18).keys()]), 0, clock());
  for (const cell of [0, 1, 2]) g = enterSymbol(selectCell(g, cell, clock()), 9, clock()).game;   // overfill 9s
  expect(Math.min(...remaining(g))).toBe(0);
});
```

- [ ] **Step 2: Run the tests.** Run `npx vitest run copy game.test`. Expected: FAIL.
- [ ] **Step 3: Implement** `copy.ts` and the clamp. Switch the existing UI imports to `copy.ts`.
- [ ] **Step 4: Run the checks.** Run `npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add src && git commit -m "feat(copy): Observatory names, honest hints, ending lines"`.

---

### Task 3: Prologue

**Files:**
- Modify:
  - `src/game/settings.ts`: `prologueSeen: boolean`, default `false`.
  - `src/ui/route.ts`: `{ name: 'prologue' }` ↔ `#/prologue`.
  - `src/ui/App.tsx`: render the prologue before anything else while
    `!settings.prologueSeen`, or on the prologue route.
- Create: `src/ui/Prologue.tsx`
- Test: add to `src/storage/__tests__/repo.test.ts` and `src/ui/__tests__/route.test.ts`

**Interfaces:**
- **Prologue:**
  - One card at a time over the sky, with the serif text and Orrin's name as
    the speaker.
  - **NEXT** advances; on the last card it becomes **BEGIN**. **SKIP** is
    available on every card.
  - BEGIN and SKIP both save `prologueSeen: true` and go to The Sky.
  - Cards fade in over ≤ 400 ms.
- **Settings** gains "Replay the prologue" (Task 6), which links to
  `#/prologue`.

- [ ] **Step 1: Write the failing tests**

```ts
// repo.test.ts
test('0.2 settings upgrade: prologue once, others kept', async () => {
  const kv = memoryKV();
  const v02 = { ...DEFAULT_SETTINGS, livesOn: true } as Partial<typeof DEFAULT_SETTINGS>;
  delete v02.prologueSeen;
  await kv.put('settings', 'settings', v02);
  expect(await loadSettings(kv)).toMatchObject({ livesOn: true, prologueSeen: false });
});
// route.test.ts
test('prologue route', () => expect(parseHash('#/prologue')).toEqual({ name: 'prologue' }));
```

- [ ] **Step 2: Run the tests.** Run `npx vitest run repo route`. Expected: FAIL.
- [ ] **Step 3: Implement the setting, the route, `Prologue.tsx` and the App gate.**
- [ ] **Step 4: Run the checks.** Run `npm test && npm run typecheck && npm run build`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add src && git commit -m "feat: prologue"`.

---

### Task 4: Sky data: your stars and the constellations

**Files:**
- Create: `src/game/sky.ts`, `src/content/constellations.ts`
- Test: `src/game/__tests__/sky.test.ts`

**Interfaces:**
- Produces from `sky.ts`:
  - `Star = { id: string; x: number; y: number; magnitude: 1 | 2 | 3 | 4 }`
  - `starsFromHistory(history: Pick<Game, 'id' | 'status' | 'level'>[]): Star[]`
  - Only `status === 'won'` games count.
  - Magnitude: EASY 1, MEDIUM 2, HARD 3, EXPERT 4.
  - `x` comes from `hashString(id + ':x')` and `y` from `hashString(id + ':y')`,
    each mapped into `[0.04, 0.96]`.
  - The output is sorted by `id`.
- Produces from `constellations.ts`:
  - `Constellation = { id: string; points: [number, number][]; lines: [number, number][] }`
  - `CONSTELLATIONS: Constellation[]`: 12 entries, ids `'c1'`…`'c12'`, with
    4–8 points each in sky coordinates `[0, 1]`. The lines join point indices.
    They are hand-placed, spread across the sky and not overlapping. Learn
    (0.5) attaches names.

- [ ] **Step 1: Write the failing tests**

```ts
import { starsFromHistory } from '../sky';
import { CONSTELLATIONS } from '../../content/constellations';
const g = (id: string, status: string, level: string) => ({ id, status, level }) as never;

test('stars from 0.2 history records', () => {
  const stars = starsFromHistory([g('sm-a', 'won', 'EASY'), g('sm-b', 'lost', 'HARD'), g('sm-c', 'won', 'EXPERT')]);
  expect(stars.map(s => [s.id, s.magnitude])).toEqual([['sm-a', 1], ['sm-c', 4]]);
});
test('stars are deterministic, bounded and order-independent', () => {
  const many = Array.from({ length: 500 }, (_, i) => g(`sm-${i}`, 'won', 'MEDIUM'));
  const a = starsFromHistory(many), b = starsFromHistory([...many].reverse());
  expect(b).toEqual(a);
  expect(a.every(s => s.x >= 0.04 && s.x <= 0.96 && s.y >= 0.04 && s.y <= 0.96)).toBe(true);
  expect(new Set(a.map(s => `${s.x.toFixed(3)},${s.y.toFixed(3)}`)).size).toBeGreaterThan(450);
});
test('twelve well-formed constellations', () => {
  expect(CONSTELLATIONS.map(c => c.id)).toEqual(Array.from({ length: 12 }, (_, i) => `c${i + 1}`));
  for (const c of CONSTELLATIONS) {
    expect(c.points.length).toBeGreaterThanOrEqual(4); expect(c.points.length).toBeLessThanOrEqual(8);
    expect(c.points.flat().every(v => v >= 0 && v <= 1)).toBe(true);
    expect(c.lines.flat().every(i => i >= 0 && i < c.points.length)).toBe(true);
  }
});
```

- [ ] **Step 2: Run the tests.** Run `npx vitest run sky`. Expected: FAIL.
- [ ] **Step 3: Implement both modules.**
- [ ] **Step 4: Run the checks.** Run `npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add src && git commit -m "feat(sky): stars from wins, constellation data"`.

---

### Task 5: The Sky (Home)

**Files:**
- Rewrite: `src/ui/Hub.tsx` (still exports `Home`)
- Create: `src/ui/SkyCanvas.tsx`, `src/ui/sky.css`

**Interfaces:**
- Consumes: `listHistory`, `listSaved`, `starsFromHistory`, `CONSTELLATIONS`,
  `modeLabel`, `formatTime`, `timeSoFar`, and `useStore().persistent`.
- **`SkyCanvas`** is a full-screen fixed SVG:
  - `viewBox="0 0 1000 1600"`, `preserveAspectRatio="xMidYMid slice"`, and
    `aria-hidden`.
  - It draws the faint constellation lines and points (`--dim` at about 35%
    opacity) and your stars (`--star`, radius 1.6 + magnitude × 0.9).
  - Stars twinkle slowly; the twinkle is off under reduced motion via
    Task 1's rule.
  - Later screens reuse it as their background.
- **The Sky's content**, centred over the canvas:
  - The title "Sudoku Mind" in `--font-title`, with the subtitle "The Quiet
    Observatory".
  - "N stars relit" (or "Your first star is waiting" when there are none).
  - The caption "Orrin will teach you these soon", near the constellations.
  - **CONTINUE**, showing mode and time.
  - **OPEN SKY**, **SAVED CHARTS (n)** (only when n > 0) and **SETTINGS**.
  - A storage warning when `!persistent`: "This browser is blocking storage, so
    progress won't be saved."
  - The version footer.

- [ ] **Step 1: Implement.** This is presentation over Task 4's tested data. There's no unit test.
- [ ] **Step 2: Run the checks.** Run `npm test && npm run build`. Expected: PASS.
- [ ] **Step 3: Check in the browser.** Use CDP against `npm run dev`, at 360×640 and 390×844. Expected:
  - No page scroll, and every button is at least 44 px.
  - With 3 won games in history (written through the app by solving, or put
    into IndexedDB before loading), 3 gold stars are drawn and the line reads
    "3 stars relit".
  - Screenshots of both sizes.
- [ ] **Step 4: Commit.** Run `git add src && git commit -m "feat(ui): The Sky home"`.

---

### Task 6: Open a game safely, and reskin the game screen

**Files:**
- Modify: `src/game/game.ts` (add `openGame`), `src/ui/GameScreen.tsx`, `src/ui/Board.tsx`, `src/ui/NumberPad.tsx`, `src/ui/board.css`
- Test: add to `src/game/__tests__/review.test.ts`

**Interfaces:**
- Produces `openGame(g, opts: { fresh: boolean; hidden: boolean }, clock): Game`.
  - Not playing, or `fresh`: return `g` unchanged.
  - `hidden`: close any open run at the last event (the existing private
    `closeOpenRun`), without starting the timer and without a new sitting.
  - Otherwise: `resume(g, clock, true)`.
- **GameScreen:**
  - Loading becomes `syncSettings`, then `openGame` with
    `hidden: document.hidden`. If it opened hidden, the first visible event
    calls `resume(g, clock, true)`, a new sitting; later visible events call
    `resume(g, clock, false)`.
  - The pause-save on unmount joins `saves.current`, instead of a separate
    `void saveGame`.
  - START and NEXT PUZZLE failures show "Couldn't load that chart. Check your
    connection and try again." instead of failing silently.
- **Reskin:**
  - Board: indigo panel, moonlight lines and brighter box lines. Givens in
    `--text`, entries in `--star`, wrong entries in `--danger`, revealed
    solution digits in `--moon`, notes in `--dim`, selection with a moonlight
    glow.
  - A correctly entered cell gets a 400 ms `twinkle` class.
  - The HUD uses `modeLabel`.
  - The ending panel shows `ending(status).line` in the title font. A won game
    first shows a 600 ms star rising.
  - The pad uses body-font digits and gold outlines. Every key is at least
    44 px.

- [ ] **Step 1: Write the failing test**

```ts
test('opening a game while hidden settles it without starting the timer', async () => {
  const { openGame } = await import('../game');
  resetClock(0); const g = selectCell(start([0, 1]), 0, clock());          // running since 1000, last event 2000
  const hidden = openGame(g, { fresh: false, hidden: true }, { now: 9_999_000, tzOffsetMin: 0 });
  expect(hidden.runningSince).toBeNull(); expect(hidden.elapsedMs).toBe(1_000); expect(hidden.sitting).toBe(1);
  const shown = openGame(g, { fresh: false, hidden: false }, { now: 9_999_000, tzOffsetMin: 0 });
  expect(shown.runningSince).toBe(9_999_000); expect(shown.sitting).toBe(2);
  expect(openGame(g, { fresh: true, hidden: false }, clock())).toBe(g);
});
```

- [ ] **Step 2: Run the test.** Run `npx vitest run review`. Expected: FAIL.
- [ ] **Step 3: Implement `openGame`, then the GameScreen wiring and the reskin.**
- [ ] **Step 4: Run the checks.** Run `npm test && npm run typecheck && npm run build`. Expected: PASS.
- [ ] **Step 5: Check in the browser.** Use CDP at 360×640 and 390×844, on Moon and Planet. Expected:
  - No scroll, and every key is at least 44 px.
  - The digit colours match the rules above.
  - A win shows "A star is relit.", Give Up shows "Orrin shows you the chart.",
    and the 0.2 behaviours (notes, lives, resume after reload) still work.
  - Screenshots.
- [ ] **Step 6: Commit.** Run `git add src && git commit -m "feat(ui): Observatory game screen; safe open; visible load errors"`.

---

### Task 7: Open Sky, Saved Charts and Settings

**Files:**
- Modify: `src/ui/PlayPicker.tsx`, `src/ui/SavedGames.tsx`, `src/ui/SettingsScreen.tsx`, `src/ui/screens.css`

**Interfaces:**
- Consumes: `SIZE_NAME`, `LEVEL_LABEL`, `levelHint` and `modeLabel` from
  Task 2, and `SkyCanvas` from Task 5 as the background.
- **Open Sky:**
  - The heading reads "Open Sky".
  - Size cards read "Moon · 6×6" and "Planet · 9×9".
  - Level cards show `levelHint(size, level)`, so the Expert text changes with
    the size.
  - START, with the Task 6 error message on failure.
- **Saved Charts:**
  - The heading reads "Saved Charts". Rows use `modeLabel`.
  - The delete confirm reads "Delete this chart? It counts as a loss."
  - The empty state reads "No unfinished charts." with an OPEN SKY button.
- **Settings:**
  - The same settings, restyled.
  - A "Replay the prologue" button opens `#/prologue`.
  - The storage warning stays.

- [ ] **Step 1: Implement.** It's presentation over tested helpers. Then delete Task 1's temporary aliases.
- [ ] **Step 2: Run the checks.** Run `npm test && npm run build && ! grep -rE "var\(--(glow|warn|font-pixel|font-mono)\)|class(Name)?=\"[^\"]*\b(pixel|mono|glow)\b" src`. Expected: tests and build pass, and the grep finds nothing.
- [ ] **Step 3: Check in the browser.** Use CDP at 360×640. Expected:
  - The picker reads "Pairs with fewer clues, or X-Wing" for Moon Expert and
    "Triples and X-Wing" for Planet Expert.
  - Saved Charts lists and deletes charts.
  - "Replay the prologue" shows card 1.
  - No scroll on the picker.
  - Screenshots.
- [ ] **Step 4: Commit.** Run `git add src && git commit -m "feat(ui): Open Sky, Saved Charts, Settings in the Observatory style"`.

---

### Task 8: Icon

**Files:**
- Modify: `scripts/make-icons.ts`
- Regenerate: `public/icons/icon-{180,192,512}.png`

**Interfaces:**
- **The art:** a gold (`#F5C76B`) four-point star, centred and about 60% of
  the icon. Behind it, a faint 3×3 grid (`#2A3366`, lines about 2% of the
  size). Everything sits on `#0B1026`.
- **Drawing:** render at full resolution with 4×4 supersampling per pixel for
  smooth edges. Use point-in-polygon for the star, a concave 8-vertex polygon
  with an inner radius of about 0.38 of the outer. Still use only `node:zlib`.

- [ ] **Step 1: Implement and run.** Run `npm run icons`. Expected: three PNGs are written.
- [ ] **Step 2: Check visually.** Read `public/icons/icon-192.png` as an image. Expected: a smooth gold star on indigo with a faint grid.
- [ ] **Step 3: Run the checks.** Run `npm test && npm run build`. Expected: PASS. A content change to the icons changes the service worker's cache name.
- [ ] **Step 4: Commit.** Run `git add scripts public/icons && git commit -m "feat: Observatory app icon"`.

---

### Task 9: Release 0.3

**Files:**
- Modify: `README.md`. Describe The Observatory, the story, and the renumbered
  release list from the spec.

- [ ] **Step 1: Run the full local check.** Run `npm test && npm run typecheck && npm run build`. Expected: all pass.
- [ ] **Step 2: Check the upgrade from 0.2 in the browser.**
  1. Build commit `b675ec0` (0.2) into a scratch copy: `git worktree add <scratchpad>/v02 b675ec0`, then `npm ci && npm run build` there.
  2. Serve it with `vite preview` on a spare port.
  3. In a fresh headless Chrome profile, win one 6×6 game and leave one game unfinished.
  4. Point the same profile at a preview of this branch's build on the same origin and port. Stop the 0.2 server first, then serve this build on that port.
  5. Expected:
     - The update toast appears, and tapping it shows the prologue once.
     - BEGIN leads to The Sky, showing 1 star and CONTINUE for the unfinished
       chart.
     - The chart resumes intact.
     - Reloading shows no prologue.
     - Going offline, The Sky and a new chart still work.
  6. Remove the worktree afterwards.
- [ ] **Step 3: Commit.** Run `git add README.md && git commit -m "chore: release 0.3"`.
- [ ] **Step 4: Publish, after the final review and with the owner's OK.** Run `git push origin main`, watch the run with `gh run watch --exit-status`, and check that the live URL returns 200 and shows `v0.3.0`.
- [ ] **Step 5: The owner checks on the iPhone.**
  - Update and see the prologue.
  - The Sky shows stars for 0.2 wins.
  - Play Moon and Planet charts.
  - Saved charts are intact.
  - Airplane mode still works.

---

## Done when

- `npm test`, `npm run typecheck` and `npm run build` pass, and CI runs them.
- Every screen uses the Observatory palette and fonts, and the old fonts are
  gone.
- The palette passes the contrast test, and reduced motion stops all
  animation.
- A 0.2 player upgrades with every saved chart, history record and setting
  intact, sees the prologue exactly once, and sees a star for each 0.2 win.
- The plan-02 minors the spec folds into 0.3 are fixed:
  - the 6×6 Expert hint;
  - "left" counts never below 0;
  - visible pack-load errors;
  - the storage warning on The Sky;
  - the hidden-load timer;
  - the pause-save joins the save chain;
  - the lockfile version.
