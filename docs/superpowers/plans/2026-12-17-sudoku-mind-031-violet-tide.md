# Sudoku Mind — Plan 03.1: Violet Tide (release 0.3.1)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the whole app in the owner-chosen Violet Tide look. That
means a drifting aurora, dark-tinted frosted glass, SF Pro type and a progress
ring on The Sky. It also adds smooth screen transitions, springy motion and
small celebratory moments. Gameplay, story and data stay unchanged.

**Architecture:**
- **CSS:** tokens and glass utilities in `theme.css`. Aurora blobs come from a
  CSS-only `<Aurora/>` component.
- **Stars:** drawn once into four stacked canvases (`<StarLayers/>`) whose CSS
  opacity twinkles.
- **Screen transitions:** the router wraps route changes in the View
  Transitions API, using `flushSync` so React updates inside the transition.
- **Pure helpers, all unit-tested:**
  - `src/ui/motion.ts`: transition support check;
  - `src/game/sky.ts`: ring progress, newest stars, ambient stars, layer split;
  - contrast checks against the real CSS.

**Tech Stack:** Vite, React, TypeScript (strict), Vitest. No new packages.

**Spec:** `docs/superpowers/specs/2026-12-17-sudoku-mind-violet-tide-design.md`
(look and motion). It amends `docs/superpowers/specs/2026-12-17-sudoku-mind-observatory-design.md`
(story, names and screens, all unchanged). Reference mockup:
`docs/design/2026-12-17-aurora-glass-variants.html`, option 1.

## Global Constraints

- **No packages:** nothing added and nothing removed. No gameplay, data, story
  or name changes. Every 0.2 and 0.3 save, history record and setting loads
  unchanged.
- **Tokens** (exact):

  | Token | Value |
  |---|---|
  | `--bg` | `#05060F` |
  | `--aurora-1` | `#7B5CFF` |
  | `--aurora-2` | `#18D4C1` |
  | `--aurora-3` | `#2F6BFF` |
  | `--accent` | `linear-gradient(90deg, #7B5CFF, #18D4C1)` |
  | `--entry` | `#5EF2DC` |
  | `--danger` | `#FF6B8B` |
  | `--text` | `#FFFFFF` |
  | `--text-2` | `rgba(255,255,255,0.68)` |
  | `--glass-fill` | `rgba(12,14,34,0.45)` |
  | `--glass-border` | `rgba(255,255,255,0.16)` |

- **Glass:** `backdrop-filter: blur(18px) saturate(150%)`, with the
  `-webkit-` prefix too. Radius 18–20 px on cards and 12–16 px on keys and
  buttons.
- **Fonts:**
  - `--font-display: -apple-system, 'SF Pro Display', system-ui, sans-serif`
  - `--font-digits: ui-rounded, -apple-system, system-ui, sans-serif`
  - Digits use tabular figures.
- **Contrast:** WCAG AA (≥ 4.5 : 1), measured as a composite: text over glass
  over the brightest aurora colour (`--aurora-2` at 0.55 over `--bg`).
- **Motion:**
  - Animate only `transform` and `opacity`. Nothing redraws every frame.
  - Animations last ≤ 400 ms, except the win (≤ 900 ms) and the ambient
    aurora drift and twinkle.
  - Under `prefers-reduced-motion: reduce`, all animation and view transitions
    are off, and static cues stay.
- **Layout:** iPhone portrait first, 360×640 minimum, with no page scroll on
  The Sky or in a game. Tap targets at least 44 px.
- **Theme colour:** `#05060F` in `index.html` (theme-color and the body
  background) and in the manifest (`theme_color`, `background_color`).
- **Version:** `0.3.1` in `package.json` and `package-lock.json`.

## Review Focus

1. **Text over the brightest aurora.** Glass panels must keep white and
   secondary text, teal entries and red mistakes readable. Pinned in Task 1 by
   `text on glass stays readable over the brightest aurora`, and in Task 6 by
   `selected cell keeps digits and mistakes readable`.
2. **Devices without View Transitions, or with reduced motion.** Navigation
   must change screens instantly and never break. Pinned in Task 2 by
   `navigates without a transition when unsupported or reduced`.
3. **A returning 0.3 player.** Their existing stars must not all "pop in" as
   new on the first Violet Tide visit. Pinned in Task 3 by
   `first view after upgrade animates no stars`.
4. **Hundreds of stars.** Drawing must be one-off and split evenly across the
   four twinkle layers, with no per-frame work. Pinned in Task 3 by
   `stars split evenly and deterministically across layers`.
5. **Fast taps during an animation.** A second tap must register even while a
   sparkle or shake is still running. Animations are decorative classes only
   and never gate input. Covered by the Task 6 browser check ("rapid entries
   all land").

---

### Task 1: Violet Tide tokens, glass, type and aurora

**Files:**
- Rewrite: `src/ui/theme.css`. It holds:
  - the tokens;
  - the base type;
  - the utilities `.glass`, `.btn` (a gradient pill) and `.btn.ghost` (glass);
  - `.eyebrow`, `.title` and `.grad-text`;
  - the global reduced-motion rule from 0.3, kept;
  - a `--spring` token holding a `linear()` spring curve.
- Create: `src/ui/Aurora.tsx` and `src/ui/aurora.css`. The Aurora is three
  `position: fixed` blurred blobs with `mix-blend-mode: screen`, opacity 0.55,
  using transform-only drift keyframes of 14, 18 and 22 s.
- Modify:
  - `src/ui/App.tsx`: render `<Aurora/>` once, behind every screen.
  - `index.html` and `public/manifest.webmanifest`: the colours.
  - `package.json`: version 0.3.1. Then run `npm install --package-lock-only`.
- Rewrite: `src/ui/__tests__/theme.test.ts` for the new tokens, replacing the
  Observatory assertions.
- The temporary aliases `--star: var(--entry)`, `--moon: var(--aurora-1)`,
  `--panel` and `--dim` keep the old CSS rendering until Tasks 4–6 restyle
  their screens. Task 7 deletes them.

- [ ] **Step 1: Write the failing tests** (same file-reading helpers as the 0.3 theme test)

```ts
test('Violet Tide tokens', () => {
  expect(['bg', 'aurora-1', 'aurora-2', 'aurora-3', 'entry', 'danger', 'text'].map(token))
    .toEqual(['#05060F', '#7B5CFF', '#18D4C1', '#2F6BFF', '#5EF2DC', '#FF6B8B', '#FFFFFF']);
  expect(css).toContain('--accent: linear-gradient(90deg, #7B5CFF, #18D4C1)');
  expect(css).toContain('--glass-fill: rgba(12,14,34,0.45)');
});
test('text on glass stays readable over the brightest aurora', () => {
  const worstSky = over(hex('#18D4C1'), 0.55, hex('#05060F'));
  const glass = over([12, 14, 34], 0.45, worstSky);
  expect(ratio([255, 255, 255], glass)).toBeGreaterThanOrEqual(4.5);
  expect(ratio(over([255, 255, 255], 0.68, glass), glass)).toBeGreaterThanOrEqual(4.5);
  expect(ratio(hex('#FF6B8B'), over([12, 14, 34], 0.45, hex('#05060F')))).toBeGreaterThanOrEqual(4.5);
});
test('reduced motion disables all animation and transitions', () => {
  expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\*,\s*\*::before,\s*\*::after\s*\{[^}]*animation:\s*none !important/);
  expect(css).toMatch(/::view-transition-group\(\*\)[^}]*animation:\s*none/);
});
test('spring easing is a linear() curve', () => expect(css).toMatch(/--spring:\s*linear\(/));
```

If the glass composite fails AA with these exact values, raise the glass
fill's alpha in steps of 0.05 until it passes, and ledger a ruling with the
final value.

- [ ] **Step 2: Run the tests.** Run `npx vitest run theme`. Expected: FAIL.
- [ ] **Step 3: Implement** the theme, the Aurora, the App mount, the colours and the version.
- [ ] **Step 4: Run the checks.** Run `npm test && npm run typecheck && npm run build`. Expected: PASS, and `node -p "require('./package-lock.json').version"` prints `0.3.1`.
- [ ] **Step 5: Commit.** Run `git add src index.html public/manifest.webmanifest package.json package-lock.json && git commit -m "feat(theme): Violet Tide tokens, glass, type, aurora"`.

---

### Task 2: Screen transitions

**Files:**
- Create: `src/ui/motion.ts`
- Modify: `src/ui/route.ts`. `useRoute`'s `go` sets the hash and updates the
  route with `flushSync` inside `runTransition`.
- Test: `src/ui/__tests__/motion.test.ts`

**Interfaces:**
- Produces:
  - `canTransition(doc: { startViewTransition?: unknown } | undefined, reducedMotion: boolean): boolean`
  - `runTransition(update: () => void, env?: { doc?: Document; reduced?: boolean }): void`.
    It calls `doc.startViewTransition(update)` when `canTransition`;
    otherwise it calls `update()` directly. `env` defaults to the real
    document and `matchMedia('(prefers-reduced-motion: reduce)')`.
- **CSS** (in `theme.css`):
  - Default root cross-fade with an 8 px slide, 280 ms, eased by `--spring`.
  - Two shared names:
    - `view-transition-name: chart` on the Continue card and on the game
      board;
    - `view-transition-name: open-sky` on the Open Sky button and on the
      picker heading.
  - Only one element per name may be on screen at a time.

- [ ] **Step 1: Write the failing test**

```ts
import { canTransition, runTransition } from '../motion';
test('navigates without a transition when unsupported or reduced', () => {
  expect(canTransition(undefined, false)).toBe(false);
  expect(canTransition({}, false)).toBe(false);
  expect(canTransition({ startViewTransition: () => {} }, true)).toBe(false);
  expect(canTransition({ startViewTransition: () => {} }, false)).toBe(true);
  let ran = 0; runTransition(() => { ran++; }, { doc: {} as Document, reduced: false }); expect(ran).toBe(1);
  let via = 0; const doc = { startViewTransition: (f: () => void) => { via++; f(); } } as unknown as Document;
  runTransition(() => { ran++; }, { doc, reduced: false }); expect([via, ran]).toEqual([1, 2]);
});
```

- [ ] **Step 2: Run the test.** Run `npx vitest run motion`. Expected: FAIL.
- [ ] **Step 3: Implement** `motion.ts`, the router change and the transition CSS.
- [ ] **Step 4: Run the checks.** Run `npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add src && git commit -m "feat(motion): view transitions between screens"`.

---

### Task 3: Star layers and ring data

**Files:**
- Modify:
  - `src/game/sky.ts`: add helpers.
  - `src/game/settings.ts`: `lastSkyStarCount: number | null`, default `null`.
- Create: `src/ui/StarLayers.tsx` and `src/ui/stars.css`
- Delete: `src/ui/SkyCanvas.tsx` and `src/ui/sky.css`, once Tasks 4–6 no
  longer import them (do it in Task 7). `src/content/constellations.ts` stays
  for 0.5.
- Test: add to `src/game/__tests__/sky.test.ts`

**Interfaces:**
- Produces from `sky.ts`:
  - `ringProgress(count: number): { fraction: number; next: number; remaining: number }`.
    `next` is the next multiple of 10 above `count` (10 when count is 0), and
    `fraction` is `(count % 10) / 10`.
  - `ambientStars(n: number, seed: number): { x: number; y: number; size: number }[]`,
    deterministic through `mulberry32`.
  - `splitLayers<T extends { id: string }>(stars: T[], layers = 4): T[][]` assigns
    each star by `hashString(id) % layers`.
  - `newestWinIds(history: Pick<Game,'id'|'status'|'finishedAt'>[], n: number): string[]`
    returns the ids of the `n` most recent won games.
  - `starsToAnimate(count: number, last: number | null): number`. It returns 0
    when `last` is null (first view after an upgrade) and
    `max(0, count − last)` otherwise.
- **`StarLayers`:**
  - Props: `{ stars: Star[]; fresh: string[] }`.
  - Four fixed canvases, sized to the window at device pixel ratio and drawn
    once per change: ambient stars in white, your stars in teal-white with a
    soft halo.
  - Each canvas has a CSS opacity twinkle on a different delay.
  - Stars whose ids are in `fresh` are drawn on a fifth canvas that runs a
    one-off scale-and-fade-in.

- [ ] **Step 1: Write the failing tests**

```ts
test('ring counts toward the next ten', () => {
  expect(ringProgress(0)).toEqual({ fraction: 0, next: 10, remaining: 10 });
  expect(ringProgress(42)).toEqual({ fraction: 0.2, next: 50, remaining: 8 });
  expect(ringProgress(50)).toEqual({ fraction: 0, next: 60, remaining: 10 });
});
test('first view after upgrade animates no stars', () => {
  expect(starsToAnimate(42, null)).toBe(0);
  expect(starsToAnimate(42, 40)).toBe(2);
  expect(starsToAnimate(40, 42)).toBe(0);
});
test('stars split evenly and deterministically across layers', () => {
  const stars = Array.from({ length: 400 }, (_, i) => ({ id: `sm-20261217-${String(i).padStart(6, '0')}-ab${i % 10}c` }));
  const layers = splitLayers(stars);
  expect(layers).toHaveLength(4);
  expect(layers.flat()).toHaveLength(400);
  layers.forEach(l => expect(l.length).toBeGreaterThan(70));
  expect(splitLayers([...stars].reverse()).map(l => l.length)).toEqual(layers.map(l => l.length));
});
test('newest wins and ambient stars', () => {
  const h = [{ id: 'a', status: 'won', finishedAt: 1 }, { id: 'b', status: 'lost', finishedAt: 3 }, { id: 'c', status: 'won', finishedAt: 2 }] as never[];
  expect(newestWinIds(h, 1)).toEqual(['c']);
  expect(ambientStars(50, 7)).toEqual(ambientStars(50, 7));
  expect(ambientStars(50, 7).every(s => s.x >= 0 && s.x <= 1 && s.y >= 0 && s.y <= 1)).toBe(true);
});
```

If `hashString % 4` is uneven for similar ids (FNV-1a's low bits), apply the
`mix` finalizer `sky.ts` already uses, and ledger a ruling.

- [ ] **Step 2: Run the tests.** Run `npx vitest run sky`. Expected: FAIL.
- [ ] **Step 3: Implement** the helpers, the setting and `StarLayers`.
- [ ] **Step 4: Run the checks.** Run `npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add src && git commit -m "feat(sky): ring progress, star layers, new-star tracking"`.

---

### Task 4: The Sky (home)

**Files:**
- Rewrite: `src/ui/Hub.tsx` (still exports `Home`)
- Create: `src/ui/home.css`

**Interfaces:**
- Consumes:
  - `ringProgress`, `starsToAnimate`, `newestWinIds`, `starsFromHistory`;
  - `StarLayers`, `skyCountLine` and `modeLabel`;
  - `lastSkyStarCount` in settings.
- **Layout** (the mockup's Violet Tide home):
  1. The eyebrow "The Quiet Observatory".
  2. The title "Sudoku <grad>Mind</grad>".
  3. **The ring:**
     - A conic gradient whose filled arc is `fraction`, in the accent colours.
     - Inside: a dark centre showing the count with "stars relit" beneath.
     - A star orbiting the ring (a 6 s rotate).
     - A caption "N to NEXT", or "Your first star is waiting" at 0.
  4. **The Continue glass card** (`view-transition-name: chart`): a gradient
     size tile, the mode, the time, "% charted" and a progress bar.
  5. **Two glass tiles:** Saved Charts (n) and Settings.
  6. **The Open Sky gradient pill** (`view-transition-name: open-sky`).
  7. The storage warning and the version footer.
- **After history loads:**
  - `fresh = newestWinIds(history, starsToAnimate(count, lastSkyStarCount))`
    is passed to `StarLayers`.
  - Then save `lastSkyStarCount = count`, unless it's unchanged.
  - Show nothing count-related until history has loaded (as in 0.3).
- **Entrance:** glass cards rise in with `--spring`, staggered by 30 ms.

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Run the checks.** Run `npm test && npm run build`. Expected: PASS.
- [ ] **Step 3: Check in the browser.** Use CDP at 360×640 and 390×844 with 3 wins in history. Expected:
  - No scroll, and every button is at least 44 px.
  - The ring shows 3 with "7 to 10".
  - On first load after injecting history, no stars use the fresh layer, and
    `lastSkyStarCount` becomes 3.
  - After adding a fourth win and reloading, one fresh star animates.
  - Screenshots of both sizes.
- [ ] **Step 4: Commit.** Run `git add src && git commit -m "feat(ui): Violet Tide home with progress ring"`.

---

### Task 5: Prologue, Open Sky, Saved Charts and Settings

**Files:**
- Modify:
  - `src/ui/Prologue.tsx` and `story.css`: a glass card over the aurora, with
    Orrin's emblem (a small glowing gradient orb with an orbit ring). Cards
    change with a spring slide-and-fade. `aria-live` sits on a stable wrapper,
    not the re-keyed text (0.3 minor).
  - `src/ui/PlayPicker.tsx`: glass segmented size cards and glass level cards.
    The selected card gets a gradient border and glow. The heading carries
    `view-transition-name: open-sky`. Start is the gradient pill.
  - `src/ui/SavedGames.tsx`: glass rows. The delete confirm reads once:
    "Delete this chart? It counts as a loss." (the 0.3 duplicate text was a
    minor).
  - `src/ui/SettingsScreen.tsx`: glass rows. Switches that are on show the
    gradient fill.
  - `src/ui/screens.css`: rewrite.
- Remove `SkyCanvas` uses from these screens. The Aurora in App is the
  background.

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Run the checks.** Run `npm test && npm run build`. Expected: PASS.
- [ ] **Step 3: Check in the browser.** Use CDP at 360×640. Expected:
  - The prologue's 4 cards advance and Skip works.
  - The picker has no scroll and the Moon/Planet Expert hints are unchanged.
  - Saved Charts lists and deletes charts.
  - Settings toggles persist.
  - Screenshots.
- [ ] **Step 4: Commit.** Run `git add src && git commit -m "feat(ui): Violet Tide prologue, picker, saved charts, settings"`.

---

### Task 6: The game screen and its moments

**Files:**
- Modify: `src/ui/GameScreen.tsx`, `src/ui/Board.tsx`, `src/ui/NumberPad.tsx`; rewrite `src/ui/board.css`
- Create: `src/ui/Burst.tsx`, a one-off particle burst. It is about 24 absolutely positioned dots animated with transform and opacity, and removes itself after 900 ms.
- Test: add to `src/ui/__tests__/theme.test.ts`. The test reads `board.css` as
  well.

**Interfaces:**
- **Board:** a glass panel. Each cell is a rounded tile (radius 5) with a
  2 px gap, and box boundaries get a 4 px gap (`.bx` on the column after a box
  edge, `.by` on the row after one). The board carries
  `view-transition-name: chart`.
- **Digit colours:** givens `--text`, entries `--entry` with a glow, wrong
  entries `--danger`, revealed solution digits `--aurora-1` tinted.
- **Selection:** the selected cell gets the `.sel` violet fill with a glow.
  Peers get a faint wash. Matching numbers glow.
- **Moments:**
  - The cell `.twinkle` becomes `.spark`: a scale and glow pulse on an inner
    span (not the whole tile — 0.3 minor), ≤ 400 ms.
  - Conflict: a `.shake` on the cell (translateX keyframes, ≤ 400 ms) plus
    the existing flash.
  - Win: `<Burst/>` from the board centre, then the rising star, then the
    ending line.
- **Glass:** HUD chips (hearts, timer), the ⋯ menu, keys and the ending card.
- The game screen no longer mounts a star canvas (0.3 minor). The back button
  is labelled "Back to The Sky" (0.3 minor).

- [ ] **Step 1: Write the failing test**

```ts
test('selected cell keeps digits and mistakes readable', () => {
  const board = read('../board.css');
  const sel = /\.cell\.sel \{[^}]*background: rgba\(123, 92, 255, ([0-9.]+)\)/.exec(board)!;
  const tile = over([12, 14, 34], 0.45, hex('#05060F'));
  const selected = over(hex('#7B5CFF'), Number(sel[1]), tile);
  expect(ratio([255, 255, 255], selected)).toBeGreaterThanOrEqual(4.5);
  expect(ratio(hex('#5EF2DC'), selected)).toBeGreaterThanOrEqual(4.5);
  expect(ratio(hex('#FF6B8B'), selected)).toBeGreaterThanOrEqual(4.5);
});
```

Choose the largest selection alpha that passes all three, and ledger it.

- [ ] **Step 2: Run the test.** Run `npx vitest run theme`. Expected: FAIL, because `board.css` has no violet `.sel` yet.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the checks.** Run `npm test && npm run typecheck && npm run build`. Expected: PASS.
- [ ] **Step 5: Check in the browser.** Use CDP at 360×640 and 390×844, on Moon and Planet, with lives on and off. Expected:
  - No scroll, and keys are at least 44 px.
  - The HUD doesn't overlap.
  - A correct entry gets `.spark`, and a conflict gets `.shake`.
  - Rapid entries all land: 5 taps in 300 ms all register.
  - A win shows the burst, then "A star is relit."
  - Screenshots.
- [ ] **Step 6: Commit.** Run `git add src && git commit -m "feat(ui): Violet Tide game screen with spark, shake and win burst"`.

---

### Task 7: Icon, clean-up and release

**Files:**
- Modify:
  - `scripts/make-icons.ts`: the star is filled with a diagonal violet-to-teal
    gradient (`#7B5CFF` to `#18D4C1`), with a soft violet glow and a faint
    grid, on `#05060F`.
  - Regenerate the icons.
  - `README.md`: describe 0.3.1.
- Delete: `src/ui/SkyCanvas.tsx`, `src/ui/sky.css`, the Task 1 aliases,
  unused CSS (`.press`, `.foot`, `.blink`, the gold tokens) and any
  Observatory-gold styling that's left.

- [ ] **Step 1: Run the icon script and check the result.** Run `npm run icons`, then read `public/icons/icon-192.png`. Expected: a gradient star with a glow on the near-black background.
- [ ] **Step 2: Clean up, then check.** Run `npm test && npm run typecheck && npm run build && ! grep -rnE "var\(--(star|moon|panel|panel-2|dim|glow|warn)\)|SkyCanvas" src`. Expected: all pass, and the grep finds nothing.
- [ ] **Step 3: Check the upgrade from 0.3 in the browser.** Use the Plan 03 Task 9 method, with a worktree of `main`'s 0.3 commit `c083bf1`. Expected:
  - The 0.3 wins and an unfinished chart survive.
  - The update toast appears.
  - The first Violet Tide view animates no stars.
  - Continue morphs into the board (in Chrome).
  - Offline still works.
- [ ] **Step 4: Commit.** Run `git add scripts public/icons src README.md && git commit -m "chore: release 0.3.1 Violet Tide"`.
- [ ] **Step 5: Publish, after the final review** (the owner approved "build, review, push"). Run `git push origin main`, watch the run, then check the live URL returns 200 and shows `v0.3.1`.

---

## Done when

- Tests, typecheck and build pass, and CI deploys 0.3.1.
- Every screen uses Violet Tide, and no Observatory-gold styling remains.
- Text over glass and over the selected cell meets AA, as computed against the
  real CSS values.
- Screen transitions run where supported and degrade to instant elsewhere and
  under reduced motion.
- A 0.3 player's data survives, and no stars falsely animate as new.
