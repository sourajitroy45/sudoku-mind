# Sudoku Mind — Release 0.4: Hints, Starlight and Sound (+ 0.4.1 Logbook)

Date: 2026-12-18 · Status: approved in outline by the owner ("go ahead with
0.4"; sound and music approved on 2026-12-17 with "Yes go ahead")

This consolidates what 0.4 builds. It draws on:
- v2 (`2026-12-17-sudoku-mind-v2-design.md`, its release row 0.3);
- the Observatory names (`2026-12-17-sudoku-mind-observatory-design.md`);
- the Violet Tide look (`2026-12-17-sudoku-mind-violet-tide-design.md`);
- the sound feature the owner approved.

Items marked *(builder's call)* are details those documents left open.

## Split

v2's 0.3 row is large, so it ships in two deploys:

| Version | Contents |
|---|---|
| **0.4** | Hints (Glimmer / Lens / Reveal), Starlight, ranks, streak, level-up; sound effects and ambient music; the remaining gameplay settings; event-log gaps that new games should record from now on |
| **0.4.1** | The Logbook (per-mode stats, game history, learning mastery), backup, restore, the two resets, the observation-log (XES) export, content-hash puzzle ids, and an atomic saved→history move |

Releases 0.5–0.8 follow unchanged.

## Hints (0.4)

Hints are driven by the engine's next easiest step:
`nextStepChain(board, ALL_TECHNIQUES, solution)`. A wrong entry never feeds a
hint.

A ✨ hint button in the game toolbar steps through three tiers for the current
position:

1. **Glimmer:**
   - Highlights the region to look at, plus a one-line nudge.
   - If the next step places a number: "Look at box 5. Where can a 4 go?"
   - If it starts with an elimination: "Look at row 3. Something can be ruled
     out."
2. **Lens:**
   - Names the technique, for example "Hidden single in box 5".
   - Lights the evidence cells (and the cells losing candidates, for
     eliminations), with a one-sentence explanation.
3. **Reveal:**
   - Places the number.
   - Shows the full reasoning chain as short lines, one per step.
   - A revealed number earns no Starlight.

**Rules:**
- The tier resets once the player places any number.
- Each tier used for that move lowers its Starlight (below), and any hint
  breaks the streak.
- Hints can be turned off in Settings, which hides the button.
- *(Builder's call)* While the hint panel is open, Glimmer and Lens
  highlights replace the normal peer highlight, until the next tap on the
  board.
- **Events:** `Hint: Glimmer`, `Hint: Lens` and `Hint: Reveal` (these replace
  v2's Nudge/Power names), with attrs `hintTier` and `technique`. A Reveal
  placement is also recorded as `Correct Entry` with `revealed: true`.

## Starlight, streak and ranks (0.4)

**Clean placements:**
- A correct placement is **clean** when `justify(boardBefore, cell, digit,
  ALL_TECHNIQUES, solution)` returns a chain. Otherwise it is **lucky**.
- With nothing locked (as v2 decided), any of the 11 techniques counts.

**Starlight per correct placement** *(builder's call on exact numbers)*:

| Placement | Starlight |
|---|---|
| Clean, no hint | 15 |
| Clean, with Glimmer | 10 |
| Clean, with Lens | 5 |
| Lucky | 5 |
| Revealed | 0 |
| Wrong entry | 0 |

**Win bonus** *(builder's call)*:
- By level: Easy 30, Medium 50, Hard 80, Expert 120.
- ×1.5 for a clean win (no hints).
- ×1.25 extra for no mistakes.
- Rounded.

**Streak:**
- Consecutive clean placements without hints.
- A mistake, a hint or a lucky placement resets it.
- The HUD shows ✦×N from 3 upwards and glows at ×3, ×5 and ×10.

**Ranks** by total Starlight:

| Rank | From |
|---|---|
| Stargazer | 0 |
| Apprentice | 300 |
| Navigator | 1,000 |
| Cartographer | 2,500 |
| Astronomer | 5,000 |
| Keeper | 10,000 |

- The thresholds are *(builder's call)*, tuned so a daily player reaches
  Navigator or Cartographer around the time lessons land.
- Total Starlight = the sum of every finished game's Starlight, plus the
  current one.

**Level-up:** on the win screen, when a rank threshold has been crossed since
the last one shown, a full-screen moment appears: "You are now a Navigator".
It uses a burst and the gradient title. It is tracked by a `lastRankShown`
setting.

**The Sky's ring** switches to rank progress:
- the centre shows the Starlight total;
- beneath it, the rank name;
- the caption reads "640 to Cartographer";
- the stars-relit count moves to a line under the ring.

**Events:**
- Entry events gain `technique`, `deduction` (`clean` / `lucky` / `revealed`),
  `starlight` (gained) and `streak`.
- Wins gain `starlight` (the bonus).
- Games store `starlight` (their total) and `bestStreak`.

## Sound (0.4)

Everything is synthesized live with the Web Audio API. There are no audio
files and no new packages, and it works offline.

**Effects** are short, soft and rounded: sine and triangle tones, quick
attack, gentle decay, each ≤ 300 ms. Peak gain ≤ 0.12 at full volume.

| Event | Sound |
|---|---|
| Tap | A tiny soft click |
| Correct | A two-note glass chime (E6 then B6, very quiet) |
| Clean streak ×3/×5/×10 | The chime rises a step |
| Conflict | A low soft "dum" (A3, short) |
| Hint | An airy rising whisper |
| Win | A gentle 4-note arpeggio in E major |
| Level-up | The arpeggio plus a shimmer |
| A star relit on The Sky | A faint sparkle |

**Ambient music** (optional, off by default):
- A slow generative pad: three detuned triangle and sine voices through a
  low-pass filter with a slow LFO.
- It moves through four calm chords (Emaj7, C♯m7, Amaj7, Bsus2), one every
  8–10 s, with long fades.
- Gain ≤ 0.05.
- It pauses when the app is hidden and resumes on return.

**Settings:** Sound effects (on), Music (off), Volume slider (60%).
- Nothing plays until the player's first tap (an iOS requirement).
- *(Builder's call)* Sound follows the device volume. iOS Safari's handling of
  the silent switch for Web Audio is platform behaviour the app doesn't
  control.

## Remaining gameplay settings (0.4, from v2's 0.3 row)

- **Hints** on/off.
- **Auto-fill notes** (off by default). When on, a "Fill notes" tool fills
  every empty cell's notes with its true candidates. This is recorded as
  `Notes Auto-filled`.
- **Larger text:** scales board digits, keys and body text up by about 12%.
- **Keep screen awake:** requests a Wake Lock while a game is open, where
  supported.

## Event-log gaps closed in 0.4

These are deferred from 0.2's review, and go in now so new games record them:
- Each game stores `appVersion` (from `__APP_VERSION__`) at creation.
- Changing a gameplay setting mid-game records `Setting Changed` with attrs
  `setting` and `value`.
- Undo that moves the selection also records `Cell Selected`.

## Constraints

As in the Violet Tide design:
- no new packages;
- AA contrast as rendered;
- reduced motion respected;
- 360×640 with no scroll in a game;
- tap targets ≥ 44 px.

Sounds never block input. 0.2 and 0.3 saves and history load unchanged:
missing new fields default to 0 or empty.

## Left to the builder

- Exact sound envelopes and voicings, within the limits above.
- Hint panel layout within Violet Tide.
- Level-up visuals.
- Exact copy for the hint templates per technique.
