# Sudoku Mind — Plan 04: Hints, Starlight and Sound (release 0.4)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Glimmer/Lens/Reveal hints, Starlight scoring with a streak,
ranks and a level-up moment, synthesized sound effects and optional ambient
music, and the remaining gameplay settings. New games also start recording
`appVersion`, setting changes, and the selection change after undo.

**Architecture:**
- **Pure modules, all unit-tested:**
  - `src/game/score.ts`: Starlight, ranks, level-ups.
  - `src/game/hints.ts`: the hint chain, its copy and the hint actions.
  - extensions to `src/game/game.ts`: clean/lucky, Starlight, streak, fill
    notes, new events.
  - `src/ui/sound/patches.ts`: the sound recipes.
- **Thin UI layers on top:**
  - a Web Audio engine (`src/ui/sound/engine.ts`) that never throws;
  - the hint panel and HUD streak;
  - the win screen's Starlight and level-up;
  - The Sky's rank ring;
  - new settings.

**Tech Stack:** Vite, React, TypeScript (strict), Vitest, Web Audio API. No new packages.

**Spec:** `docs/superpowers/specs/2026-12-18-sudoku-mind-04-design.md`. It
builds on the v2, Observatory and Violet Tide designs in the same folder.

## Global Constraints

- **No new packages.** Every 0.2 and 0.3 save, history record and setting
  must load: missing new fields default to 0, empty or the setting's default.
- **Purity:** `src/engine/**` and `src/game/**` stay free of React, the DOM,
  storage and audio.
- **Starlight per correct placement:**

  | Placement | Starlight |
  |---|---|
  | Clean, no hint | 15 |
  | Clean, Glimmer | 10 |
  | Clean, Lens | 5 |
  | Lucky | 5 |
  | Revealed | 0 |
  | Wrong | 0 |

- **Win bonus:** by level EASY 30, MEDIUM 50, HARD 80, EXPERT 120. Multiply by
  1.5 for a clean win (no hints) and by 1.25 for no mistakes, then
  `Math.round`.
- **Ranks:**

  | Rank | Starlight from |
  |---|---|
  | Stargazer | 0 |
  | Apprentice | 300 |
  | Navigator | 1000 |
  | Cartographer | 2500 |
  | Astronomer | 5000 |
  | Keeper | 10000 |

- **Clean placement:** `justify(boardBefore, cell, digit, ALL_TECHNIQUES, solution) !== null`.
- **Streak:** the number of consecutive clean, hint-free placements. A
  mistake, a hint, a lucky or a revealed placement resets it to 0.
- **Hint tiers:** `'glimmer' | 'lens' | 'reveal'`. The events are
  `Hint: Glimmer`, `Hint: Lens` and `Hint: Reveal`. The hint is computed with
  `nextStepChain(grid, ALL_TECHNIQUES, solution)`.
- **New events:**
  - `Notes Auto-filled`;
  - `Setting Changed`, with attrs `setting` and `value`;
  - `Cell Selected`, after an undo that moves the selection.
- **Entry event attrs** gain:
  - `technique` (the last step's technique, or none);
  - `deduction`: `'clean' | 'lucky' | 'revealed'`;
  - `starlight`;
  - `streak`;
  - `hintTier`.
- **Sound:**
  - Effects last ≤ 300 ms, with peak gain ≤ 0.12 at volume 1. The music's
    gain stays ≤ 0.05.
  - The chords are Emaj7, C♯m7, Amaj7 and Bsus2.
  - Nothing plays before the first user gesture.
  - Default settings: effects on, music off, volume 0.6.
- **New settings, with defaults:**

  | Setting | Default |
  |---|---|
  | `hintsOn` | true |
  | `autoFillNotes` | false |
  | `largerText` | false |
  | `keepAwake` | false |
  | `soundEffects` | true |
  | `music` | false |
  | `volume` | 0.6 |
  | `lastRankShown` | `null` |

- **Look:** Violet Tide. Everything is AA as rendered, reduced motion is
  respected, a game fits 360×640 with no scroll, and tap targets are ≥ 44 px.
- **Version:** `0.4.0` in `package.json` and `package-lock.json`.

## Review Focus

1. **A hint asked for while the board holds a wrong entry.** The hint must
   reason from the true board and never point at the player's mistake as
   evidence. Pinned in Task 3 by `hints ignore the player's wrong entries`.
2. **Old games and history without Starlight fields.** Totals and ranks must
   come out as numbers, never NaN. Pinned in Task 1 by
   `totals treat missing starlight as zero`.
3. **A hint when there's nothing to hint** (a finished board, or a stuck
   position the engine can't solve). The button does nothing and is disabled,
   and no event is recorded. Pinned in Task 3 by
   `no hint on a finished or unsolvable board`.
4. **No audio support, or before the first tap.** The engine is a silent no-op
   and never throws. Pinned in Task 5 by
   `engine is silent without AudioContext`.
5. **Rank-ups across reloads, and crossing two ranks in one game.** The
   moment shows once, with the highest new rank. Pinned in Task 1 by
   `level-up shows once, for the highest new rank`.

---

### Task 1: Starlight and ranks

**Files:**
- Create: `src/game/score.ts`
- Test: `src/game/__tests__/score.test.ts`

**Interfaces:**
- Produces:
  - `HintTier = 'glimmer' | 'lens' | 'reveal'`
  - `Deduction = 'clean' | 'lucky' | 'revealed'`
  - `placementStarlight(d: Deduction, hint: HintTier | null): number`
  - `winBonus(level: Level, cleanWin: boolean, noMistakes: boolean): number`
  - `RANKS: { name: string; from: number }[]`, ordered as in Global
    Constraints.
  - `rankFor(total: number): { name: string; from: number; next: { name: string; from: number } | null }`
  - `totalStarlight(games: { starlight?: number }[]): number`
  - `rankUpToShow(total: number, lastShown: string | null): string | null`
    returns the current rank's name when it is above `lastShown`, otherwise
    `null`. When `lastShown` is null, it returns `null` and the caller stores
    the current rank, so existing players get no retroactive pop.

- [ ] **Step 1: Write the failing tests**

```ts
import { placementStarlight, winBonus, rankFor, totalStarlight, rankUpToShow } from '../score';
test('starlight per placement', () => {
  expect(placementStarlight('clean', null)).toBe(15); expect(placementStarlight('clean', 'glimmer')).toBe(10);
  expect(placementStarlight('clean', 'lens')).toBe(5); expect(placementStarlight('lucky', null)).toBe(5);
  expect(placementStarlight('revealed', 'reveal')).toBe(0);
});
test('win bonus', () => {
  expect(winBonus('EASY', false, false)).toBe(30);
  expect(winBonus('EXPERT', true, true)).toBe(Math.round(120 * 1.5 * 1.25));
  expect(winBonus('HARD', true, false)).toBe(120);
});
test('ranks', () => {
  expect(rankFor(0).name).toBe('Stargazer'); expect(rankFor(999).next).toEqual({ name: 'Navigator', from: 1000 });
  expect(rankFor(10000)).toMatchObject({ name: 'Keeper', next: null });
});
test('totals treat missing starlight as zero', () => expect(totalStarlight([{ starlight: 40 }, {}, { starlight: 5 }])).toBe(45));
test('level-up shows once, for the highest new rank', () => {
  expect(rankUpToShow(2600, 'Apprentice')).toBe('Cartographer');
  expect(rankUpToShow(2600, 'Cartographer')).toBeNull();
  expect(rankUpToShow(2600, null)).toBeNull();
});
```

- [ ] **Step 2: Run the tests.** Run `npx vitest run score`. Expected: FAIL.
- [ ] **Step 3: Implement `score.ts`.**
- [ ] **Step 4: Run the tests.** Run `npx vitest run score`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add src && git commit -m "feat(game): Starlight and ranks"`.

---

### Task 2: Clean or lucky, Starlight and streak in the game model, plus event gaps

**Files:**
- Modify: `src/game/game.ts`, `src/game/settings.ts` (the new settings and defaults)
- Test: `src/game/__tests__/starlight.test.ts`

**Interfaces:**
- Consumes: `justify` and `ALL_TECHNIQUES` from the engine; `placementStarlight`, `winBonus` and `HintTier` from Task 1.
- **`Game` gains**, all optional for old saves:
  - `starlight?: number`
  - `streak?: number`
  - `bestStreak?: number`
  - `hintsUsed?: number`
  - `pendingHint?: HintTier | null`
  - `appVersion?: string`
- **`newGame`'s opts gain `appVersion?: string`.**
- **`enterSymbol`, for a correct placement:**
  - `deduction = justify(previousGrid, cell, d, ALL_TECHNIQUES, solution) ? 'clean' : 'lucky'`.
  - `gained = placementStarlight(deduction, pendingHint)`.
  - `streak` becomes `deduction === 'clean' && !pendingHint ? streak + 1 : 0`.
    `bestStreak` is the maximum seen.
  - `pendingHint` resets to null.
  - The event attrs gain `technique`, `deduction`, `starlight: gained`,
    `streak` and `hintTier`.
- **A wrong entry** resets `streak` to 0 and clears `pendingHint`.
- **Win:** the `Game Won` event gets `starlight` (the `winBonus`), which is
  added to `game.starlight`.
- **`changeSettings(g, s: GameSettings, clock): Game`** replaces
  `withSettings` and `syncSettings` (keep `syncSettings` as a wrapper). It
  records one `Setting Changed` event per changed key, with attrs
  `setting: string` and `value: string`.
- **`undo`** records `Cell Selected` when the selection moves to `snap.cell`.
- **`EventAttrs`** gains `technique?: string`,
  `deduction?: 'clean' | 'lucky' | 'revealed'`, `starlight?: number`,
  `streak?: number`, `hintTier?: HintTier`, `revealed?: boolean`,
  `setting?: string` and `value?: string`. `Activity` gains the new
  activities.

- [ ] **Step 1: Write the failing tests** (reuse `src/game/__tests__/helpers.ts`)

```ts
import { selectCell, enterSymbol, undo, changeSettings } from '../game';
import { S, clock, start, acts } from './helpers';

test('a forced placement is clean and earns 15; streak grows', () => {
  let g = selectCell(start([0, 1]), 0, clock()); g = enterSymbol(g, 1, clock()).game;
  expect(g.events.at(-1)!.attrs).toMatchObject({ deduction: 'clean', starlight: 15, streak: 1 });
  expect(g.starlight).toBe(15);
});
test('a wrong entry resets the streak', () => {
  let g = selectCell(start([0, 1, 2]), 0, clock()); g = enterSymbol(g, 1, clock()).game;
  g = enterSymbol(selectCell(g, 1, clock()), 5, clock()).game;
  expect(g.streak).toBe(0);
});
test('a lucky guess earns 5 and no streak', () => {
  let g = selectCell(start([...Array(18).keys()]), 0, clock());        // rows 0–1 empty: cell 0 isn't forced yet
  g = enterSymbol(g, 1, clock()).game;
  expect(g.events.at(-1)!.attrs).toMatchObject({ deduction: 'lucky', starlight: 5, streak: 0 });
});
test('winning adds the bonus', () => {
  let g = selectCell(start([0]), 0, clock()); g = enterSymbol(g, 1, clock()).game;
  expect(acts(g).at(-1)).toBe('Game Won');
  expect(g.events.at(-1)!.attrs.starlight).toBe(Math.round(30 * 1.5 * 1.25));
  expect(g.starlight).toBe(15 + Math.round(30 * 1.5 * 1.25));
});
test('setting changes and undo selection are recorded', () => {
  let g = changeSettings(start([0, 1]), { ...S, mistakeFeedback: 'none' }, clock());
  expect(g.events.at(-1)).toMatchObject({ activity: 'Setting Changed', attrs: { setting: 'mistakeFeedback', value: 'none' } });
  g = enterSymbol(selectCell(g, 0, clock()), 3, clock()).game; g = selectCell(g, 1, clock()); g = undo(g, clock());
  expect(acts(g).slice(-2)).toEqual(['Undo', 'Cell Selected']);
});
```

Before relying on the "lucky" test, check that with rows 0–1 empty, cell 0
(solution 1) has no justification. If the fixture makes it forced, choose
another empty cell whose `justify` is null, and ledger the cell used.

- [ ] **Step 2: Run the tests.** Run `npx vitest run starlight`. Expected: FAIL.
- [ ] **Step 3: Implement.** Thread `appVersion` through `startGame` using `__APP_VERSION__` (the UI passes it; `src/game` stays pure).
- [ ] **Step 4: Run the checks.** Run `npm test && npm run typecheck`. Expected: PASS. Existing game tests are updated only where the new events change event-count assertions.
- [ ] **Step 5: Commit.** Run `git add src && git commit -m "feat(game): clean/lucky scoring, streak, setting and undo events"`.

---

### Task 3: Hints

**Files:**
- Create: `src/game/hints.ts`
- Test: `src/game/__tests__/hints.test.ts`

**Interfaces:**
- Consumes: `nextStepChain`, `ALL_TECHNIQUES`, `Step`, `geometry`, `symbolOf`, the Task 2 game fields, and `enterSymbol`'s placement path.
- Produces:
  - `currentHint(g: Game): Step[] | null`. It returns null when the game isn't
    playing, is complete, or has no chain. It uses the board with wrong
    entries removed (via the `solution` parameter).
  - `regionName(size, r: Region): string`, giving "row 3", "column 5" or
    "box 2" (1-based).
  - `glimmerText(chain, size): string`:
    - when the last step places a number and the chain is one step:
      `Look at ${region}. Where can a ${symbol} go?`, using the last step's
      `focusRegion`;
    - otherwise: `Look at ${firstStepRegion}. Something can be ruled out.`
  - `TECHNIQUE_LABEL: Record<TechniqueId, string>`. For example `fullHouse`
    is "Full house", `hiddenSingleBox` "Hidden single", `xWing` "X-Wing".
  - `lensText(chain, size): string` gives
    `${TECHNIQUE_LABEL[first.technique]} in ${region}`, plus one short
    sentence of explanation per technique (exact copy is the builder's call;
    it must say why).
  - `revealLines(chain, size): string[]` gives one line per step, ending with
    `So ${cellName} must be ${symbol}.`
  - `useHint(g, tier: 'glimmer' | 'lens', clock): Game`. It records
    `Hint: Glimmer` or `Hint: Lens` (attrs `hintTier`, `technique`), sets
    `pendingHint` to the stronger of the current and new tier, adds 1 to
    `hintsUsed` (once per move), and resets `streak` to 0.
  - `revealHint(g, clock): Game`. It records `Hint: Reveal`, then places the
    last step's digit as a `Correct Entry` with `deduction: 'revealed'`,
    `revealed: true` and 0 Starlight. It resets the streak and clears
    `pendingHint`. If no hint exists, it returns `g` unchanged.

- [ ] **Step 1: Write the failing tests**

```ts
import { currentHint, glimmerText, lensText, revealLines, useHint, revealHint } from '../hints';
import { selectCell, enterSymbol } from '../game';
import { clock, start, acts } from './helpers';

test('glimmer points at a region', () => {
  const g = start([0, 1]);                       // row 0: two holes → hidden single / full house nearby
  const chain = currentHint(g)!;
  expect(glimmerText(chain, 9)).toMatch(/^Look at (row|column|box) \d\. (Where can a \d go\?|Something can be ruled out\.)$/);
  expect(lensText(chain, 9).length).toBeGreaterThan(10);
  expect(revealLines(chain, 9).at(-1)).toMatch(/^So row \d, column \d must be \d\.$/);
});
test('hint tiers lower starlight and break the streak', () => {
  let g = useHint(selectCell(start([0, 1]), 0, clock()), 'lens', clock());
  expect(acts(g).at(-1)).toBe('Hint: Lens');
  g = enterSymbol(g, 1, clock()).game;
  expect(g.events.at(-1)!.attrs).toMatchObject({ starlight: 5, hintTier: 'lens', streak: 0 });
});
test('reveal places the number for no starlight', () => {
  const g = revealHint(start([0, 1]), clock());
  expect(acts(g).slice(-2)).toEqual(['Hint: Reveal', 'Correct Entry']);
  expect(g.events.at(-1)!.attrs).toMatchObject({ deduction: 'revealed', revealed: true, starlight: 0 });
});
test('hints ignore the player\'s wrong entries', () => {
  let g = selectCell(start([0, 1, 9, 10]), 0, clock()); g = enterSymbol(g, 2, clock()).game;   // wrong entry left on the board
  const chain = currentHint(g)!;
  expect(chain.every(st => !st.evidenceCells.includes(0))).toBe(true);
  expect(chain.at(-1)!.placement).toBeDefined();
});
test('no hint on a finished or unsolvable board', () => {
  let g = selectCell(start([0]), 0, clock()); g = enterSymbol(g, 1, clock()).game;   // won
  expect(currentHint(g)).toBeNull();
  expect(revealHint(g, clock())).toBe(g);
});
```

- [ ] **Step 2: Run the tests.** Run `npx vitest run hints`. Expected: FAIL.
- [ ] **Step 3: Implement `hints.ts`.** Placement goes through a shared private placement helper in `game.ts`, exported as `placeRevealed(g, cell, digit, clock)`, so Starlight and events stay consistent.
- [ ] **Step 4: Run the checks.** Run `npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add src && git commit -m "feat(game): Glimmer, Lens and Reveal hints"`.

---

### Task 4: Fill notes

**Files:**
- Modify: `src/game/game.ts`
- Test: add to `src/game/__tests__/starlight.test.ts`

**Interfaces:**
- Produces: `autoFillNotes(g, clock): Game`. It sets every empty cell's notes
  to its true candidates, computed from the board with wrong entries removed,
  pushes one undo snapshot (with `cell: -1`), and records `Notes Auto-filled`.
  If the game isn't playing, nothing changes.

- [ ] **Step 1: Write the failing test**

```ts
test('fill notes writes true candidates and can be undone', async () => {
  const { autoFillNotes } = await import('../game');
  let g = start([0, 1]); g = autoFillNotes(g, clock());
  expect(acts(g).at(-1)).toBe('Notes Auto-filled');
  expect(g.notes[0]).toBe(1 << 1); expect(g.notes[1]).toBe(1 << 2);
  g = undo(g, clock()); expect(g.notes[0]).toBe(0);
});
```

- [ ] **Step 2: Run the test.** Run `npx vitest run starlight`. Expected: FAIL.
- [ ] **Step 3: Implement.** `undo` with `cell: -1` restores the notes and records `Undo` with no cell attr.
- [ ] **Step 4: Run the checks.** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add src && git commit -m "feat(game): fill notes"`.

---

### Task 5: Sound

**Files:**
- Create: `src/ui/sound/patches.ts` (pure), `src/ui/sound/engine.ts`
- Test: `src/ui/__tests__/sound.test.ts`

**Interfaces:**
- **Produces from `patches.ts`:**
  - `SoundName = 'tap' | 'correct' | 'streak' | 'conflict' | 'hint' | 'win' | 'levelUp' | 'star'`
  - `Note = { freq: number; start: number; dur: number; gain: number; wave: OscillatorType }`
    (times in seconds).
  - `EFFECTS: Record<SoundName, Note[]>`
  - `noteFreq(name: string): number`, for example `noteFreq('A4') === 440`
    and `noteFreq('E6')` ≈ 1318.51.
  - `MUSIC_CHORDS: string[][]`, which is
    `[['E3','G#3','B3','D#4'], ['C#3','E3','G#3','B3'], ['A2','C#3','E3','G#3'], ['B2','C#3','F#3','B3']]`.
  - `MUSIC_GAIN = 0.04`
- **Produces from `engine.ts`:**
  - `createSoundEngine(env?: { AudioContext?: typeof AudioContext }): SoundEngine`
  - `SoundEngine = { unlock(): void; play(n: SoundName): void; setVolume(v: number): void; setEffects(on: boolean): void; setMusic(on: boolean): void; suspend(): void; resume(): void }`
- **Engine behaviour:**
  - The AudioContext is created lazily on `unlock()` (the first user
    gesture).
  - With no AudioContext, every method is a no-op.
  - The music is three detuned voices per chord, through a low-pass filter
    (about 900 Hz) with a 0.07 Hz LFO. The chord changes every 9 s with 3 s
    crossfades, at gain `MUSIC_GAIN × volume`.
  - `suspend()` and `resume()` follow visibility.

- [ ] **Step 1: Write the failing tests**

```ts
import { EFFECTS, noteFreq, MUSIC_CHORDS, MUSIC_GAIN } from '../sound/patches';
import { createSoundEngine } from '../sound/engine';
test('effects are short and soft', () => {
  for (const [name, notes] of Object.entries(EFFECTS)) {
    expect([name, Math.max(...notes.map(n => n.start + n.dur)) <= 0.3]).toEqual([name, true]);
    expect([name, Math.max(...notes.map(n => n.gain)) <= 0.12]).toEqual([name, true]);
  }
});
test('tuning and calm chords', () => {
  expect(noteFreq('A4')).toBeCloseTo(440); expect(noteFreq('E6')).toBeCloseTo(1318.51, 1);
  expect(MUSIC_CHORDS).toHaveLength(4); expect(MUSIC_GAIN).toBeLessThanOrEqual(0.05);
});
test('engine is silent without AudioContext', () => {
  const e = createSoundEngine({ AudioContext: undefined });
  expect(() => { e.unlock(); e.play('win'); e.setMusic(true); e.setVolume(0.5); e.suspend(); e.resume(); }).not.toThrow();
});
```

- [ ] **Step 2: Run the tests.** Run `npx vitest run sound`. Expected: FAIL.
- [ ] **Step 3: Implement** both files.
- [ ] **Step 4: Run the checks.** Run `npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.** Run `git add src && git commit -m "feat(sound): synthesized effects and ambient music"`.

---

### Task 6: The game screen: hints, Starlight, streak, sound, fill notes and level-up

**Files:**
- Modify:
  - `src/ui/GameScreen.tsx`, `src/ui/Board.tsx`, `src/ui/NumberPad.tsx`,
    `src/ui/board.css`;
  - `src/ui/store.tsx` (it owns one `SoundEngine`, unlocked on the first
    `pointerdown`, and applies the sound settings);
  - `src/ui/startGame.ts` (passes `appVersion`).
- Create: `src/ui/HintPanel.tsx`, `src/ui/LevelUp.tsx`

**Interfaces:**
- **Toolbar:** a ✨ Hint tool joins Notes, Erase and Undo, shown only when
  `hintsOn`. "Fill notes" joins it when `autoFillNotes` is on.
- **Tapping Hint steps through the tiers:**
  1. Glimmer: the panel shows `glimmerText`, and the board highlights the
     focus region (`.hint-region`).
  2. Lens: the panel shows `lensText`, and the evidence cells and elimination
     cells get `.hint-evidence`.
  3. Reveal: `revealHint`, then the panel lists `revealLines`.
  - The tier resets when any number is placed.
  - The button is disabled when `currentHint` is null.
  - The panel is a glass card that replaces the message line while open.
- **HUD:** a `✦×N` chip appears when `streak ≥ 3`, with a glow class at 3, 5
  and 10.
- **Feedback:** each correct entry briefly floats `+N` above the cell
  (opacity and transform, ≤ 600 ms).
- **Sound:** `tap` on any key; `correct`, or `streak` at the thresholds;
  `conflict`; `hint`; `win`; `levelUp`.
- **Ending:** shows "+N Starlight" (the game's total).
- **Level-up:** `LevelUp` appears when
  `rankUpToShow(totalStarlight(history) + current, settings.lastRankShown)`
  returns a rank. It is full-screen, says "You are now a {rank}", uses a burst,
  and dismisses on tap, then saves `lastRankShown`.
  - When `lastRankShown` is null, store the current rank silently.
- **Settings:**
  - Gameplay setting changes reach the open game through `changeSettings`.
  - `largerText` adds a `large-text` class to `<html>`.
  - `keepAwake` requests `navigator.wakeLock.request('screen')` while the
    game screen is open and visible. Release it on hide or unmount, and ignore
    errors.

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Run the checks.** Run `npm test && npm run typecheck && npm run build`. Expected: PASS.
- [ ] **Step 3: Check in the browser.** Use CDP at 390×844 and 360×640. Expected:
  - Hint steps through Glimmer (region highlighted, nudge text), Lens
    (evidence lit) and Reveal (the number is placed and the lines are shown).
  - Three clean entries show ✦×3.
  - A correct entry floats +15.
  - Winning shows "+N Starlight".
  - A level-up appears once when a threshold is crossed (seed history Starlight
    near 300), and not again after a reload.
  - There's no scroll, and the HUD doesn't overlap.
  - The AudioContext is created only after the first click (check
    `window.__smAudio` or similar).
  - No page errors.
- [ ] **Step 4: Commit.** Run `git add src && git commit -m "feat(ui): hints, Starlight, streak, sound and level-up in play"`.

---

### Task 7: The Sky's rank ring and Settings

**Files:**
- Modify: `src/ui/Hub.tsx`, `src/ui/home.css`, `src/ui/SettingsScreen.tsx`, `src/ui/screens.css`

**Interfaces:**
- **The ring** shows rank progress:
  - the fill is `(total − rank.from) / (next.from − rank.from)`, or full at
    Keeper;
  - the centre shows the Starlight total, with the rank name beneath;
  - the caption reads `${next.from − total} to ${next.name}`, or "Keeper of
    the Observatory" at the top;
  - a line under the ring keeps `skyCountLine(count)`.
- **On The Sky,** the `star` sound plays when fresh stars animate (only after
  unlock).
- **Settings gains two sections:**
  - **Hints and help:** Hints, Fill notes.
  - **Comfort:** Larger text, Keep screen awake.
  - **Sound:** Sound effects, Music, and a Volume slider (`<input type="range">`
    styled as glass, 0–100, at least 44 px tall).

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Run the checks.** Run `npm test && npm run build`. Expected: PASS.
- [ ] **Step 3: Check in the browser.** Use CDP. Expected:
  - The ring shows the Starlight total, the rank and "N to Next".
  - The new settings toggle and persist.
  - Larger text grows the board digits.
  - Screenshots at 360×640.
- [ ] **Step 4: Commit.** Run `git add src && git commit -m "feat(ui): rank ring, sound and comfort settings"`.

---

### Task 8: Release 0.4

**Files:**
- Modify: `package.json` and lockfile (0.4.0), `README.md`.

- [ ] **Step 1: Run the full checks.** Run `npm test && npm run typecheck && npm run build`. Expected: pass.
- [ ] **Step 2: Check the upgrade from 0.3.1 in the browser.** Use a worktree of the current `main` commit before this branch, as in the earlier plans. Expected:
  - 0.3.1 wins and a saved chart survive.
  - The ring shows a Starlight total of 0 from old games (they have no
    Starlight) and the rank Stargazer.
  - No level-up pops.
  - Continue works.
  - Offline works.
- [ ] **Step 3: Commit.** Run `git commit -m "chore: release 0.4"`.
- [ ] **Step 4: Publish after the final review** (the owner approved build, review, push). Push, watch the run, and check that the live site shows `v0.4.0`.

---

## Done when

- Tests, typecheck and build pass, and CI deploys 0.4.0.
- The three hint tiers work, and none of them reasons from the player's
  mistakes.
- Starlight, streak, ranks and the level-up follow the tables above.
- Sound stays subtle and never plays before a tap. Music is optional and
  pauses when the app is hidden.
- The new settings work and persist.
- 0.3.1 data survives with no false level-ups.
