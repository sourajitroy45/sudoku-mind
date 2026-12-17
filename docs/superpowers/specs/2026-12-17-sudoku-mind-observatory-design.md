# Sudoku Mind — The Observatory (story, theme and release 0.3)

Date: 2026-12-17 · Status: approved by the owner in conversation ("Yes this
storyline looks good. Okay proceed with the releases as planned")

This amends `2026-12-17-sudoku-mind-v2-design.md` ("v2"). It replaces the
retro-arcade look and gives the whole game an origin story. Everything v2 says
about gameplay rules, data, saves, event logs and the content of each release
still holds. Only the names, the look and the release numbers change, as set
out below.

## Why

The owner disliked the v0.2 interface ("I hate the UI"). Home looked bare
because the unshipped areas are hidden, and nothing pulled them in.

They want the game to feel like a place they're drawn into. The story should
give a reason to learn each technique and to come back daily. The core intent
in v2 stands: daily solving plus learning real techniques as brain exercise.

## The story: The Quiet Observatory

The night sky was once a great grid. Every star held a number, and every number
had its place. Then the Scramble scattered the numbers, the stars went dark, and
the Observatory fell quiet.

The player arrives as apprentice to **Orrin**, the last Keeper. Every puzzle
solved relights a star. Techniques are the Keeper's **instruments**. Logic is
the only tool: every number must be proven, never guessed. This echoes the
game's existing "Not proven — what forces this?" rule.

### Prologue (first launch; replayable from Settings)

The prologue is four short cards over a slowly twinkling sky, then BEGIN. It
can be skipped at any card. The copy is the builder's to polish, but it must
keep this content and length:

1. "Long ago, the night sky was a grid. Every star held a number, and every
   number had its place."
2. "Then came the Scramble. The numbers fell, the stars went dark, and the old
   charts stopped making sense."
3. "I'm Orrin, the last Keeper of this Observatory. I can't relight the sky
   alone. Each chart you set right puts one star back."
4. "Logic is our only instrument. No guessing: every number must be proven.
   Shall we begin, apprentice?" → **BEGIN**

The story appears only in the prologue, the short ending lines, and (from Learn
onwards) at chapter openings. It never interrupts a puzzle.

## Names: what each area becomes

| v2 name | Observatory name | Notes |
|---|---|---|
| Home | **The Sky** | Your night sky (see below) |
| Play | **Open Sky** | Free play, any size and level |
| 6×6 / 9×9 / 12×12 | **Moon** 6×6 / **Planet** 9×9 / **Galaxy** 12×12 | Size shown too, e.g. "Planet · 9×9" |
| Easy / Medium / Hard / Expert | unchanged | Kept plain for clarity |
| Saved Games | **Saved Charts** | A puzzle is a "chart" in the story |
| Settings | Settings | |
| Learn (v2 lessons) | **Constellations** | One constellation per lesson; each technique is an instrument taught by Orrin |
| Hints: Nudge / Power / Reveal | **Glimmer / Lens / Reveal** | Same three tiers and rules |
| XP | **Starlight** | |
| Ranks | **Stargazer → Apprentice → Navigator → Cartographer → Astronomer → Keeper** | Same thresholds idea as v2 |
| Combo streak | **Streak** (stars brighten as it climbs) | |
| Trivia breather | **Comet** | A comet streaks past on a streak of correct moves; tap to catch it |
| Trivia section / Vault | **The Archive** | Collected cards are "archive cards" |
| Revival | **Last Light** | Same rules as v2 |
| Daily | **Tonight's Sky** | |
| Brain drills | **Instrument drills** | |
| Stats | **The Logbook** | |
| Event Logs (XES) | **Observation logs** | The XES export itself is unchanged |
| Skins | **Skies**: Indigo Night (default), Aurora, Dawn, Nebula, High-Contrast | Earned as in v2; High-Contrast is free from the start |
| Sound packs | Soft Chimes (default), Music Box, Silent | Still synthesized with Web Audio |

**Ending lines:**
- Win: "A star is relit."
- Lost (out of lives): "The light fades. Try another chart."
- Gave up: "Orrin shows you the chart."

## The look

The feel is calm, magical and readable.

- **Palette** (CSS tokens on `:root`):

  | Token | Value | Use |
  |---|---|---|
  | `--bg` | `#0B1026` | Deep indigo night |
  | `--panel` | `#141B3A` | |
  | `--panel-2` | `#1C2550` | |
  | `--star` | `#F5C76B` | Starlight gold: accents and the player's digits |
  | `--moon` | `#8FB8FF` | Moonlight blue: selection, links |
  | `--text` | `#EAE6F7` | |
  | `--dim` | `#8A90B8` | |
  | `--danger` | `#FF6B6B` | |
  | `--ok` | `#7FE0B0` | |

- **Fonts** (no new packages):
  - Titles use the system serif (`ui-serif`), which is "New York" on iPhone,
    with fallbacks Georgia then serif.
  - Body text and digits use the system sans (`system-ui`, -apple-system) with
    tabular figures.
  - The Press Start 2P and IBM Plex Mono packages are removed.
- **Sky background:** a fixed CSS star field (layered radial gradients) with a
  slow twinkle. It's still under `prefers-reduced-motion`.
- **Board:**
  - Indigo panel, thin moonlight grid lines, and slightly brighter box lines.
  - Givens in `--text`, player entries in `--star`, wrong entries in
    `--danger`, notes in `--dim`.
  - Selection: a moonlight glow. Peers: a faint indigo wash.
- **Buttons:** rounded and softly lit. Primary buttons are filled gold with
  indigo text; secondary buttons have a gold outline. Minimum 44 px.
- **Moments:**
  - A correct entry gives a brief star twinkle on the cell.
  - A win shows a star rising and settling into the sky, then the ending line.
  - All of these are short (≤ 600 ms) and disabled under reduced motion.
- **App icon and manifest:** a gold four-point star over a faint grid on
  indigo. `theme_color` and `background_color` become `#0B1026`.

## The Sky (Home)

The Sky is a full-screen night sky.

- **Your stars:**
  - Each won game (Open Sky or Tonight's Sky) adds one star.
  - Its position comes from the game id, so it is stable. Its brightness and
    size come from the level, Easy dimmest and Expert brightest.
  - Lost or abandoned games add nothing.
  - A line reads, for example, "42 stars relit".
- **Dark constellations:** the outlines of 12 constellations are drawn faintly.
  - In 0.3 they're decoration: not tappable, with a small caption "Orrin will
    teach you these soon".
  - From the Learn release they become the chapter map.
- **Over the sky:**
  - The title "Sudoku Mind" (serif) with the subtitle "The Quiet Observatory".
  - **CONTINUE**, when an unfinished chart exists, showing its mode and time.
  - **OPEN SKY**, **SAVED CHARTS (n)** and **SETTINGS**.
  - The version in the footer.

## Release plan (renumbered)

The new look ships first. After it, the v2 releases follow in the same order.

| Version | Content |
|---|---|
| 0.3 | **The Observatory**: new theme and fonts, prologue, The Sky Home, renamed areas, reskinned picker, game, Saved Charts and Settings, new icon. Fixes the plan-02 deferred minors below. |
| 0.4 | v2's 0.3: Glimmer/Lens/Reveal hints, Starlight, ranks and streak, the Logbook (stats and history), remaining settings, backup/restore/resets, observation-log (XES) export |
| 0.5 | v2's 0.4: Constellations (the 12 lessons) |
| 0.6 | v2's 0.5: Comets, the Archive, Last Light, the ~240 checked questions |
| 0.7 | v2's 0.6: instrument drills, Tonight's Sky, Skies and sound packs |
| 0.8 | v2's 0.7: Galaxy (12×12) with zoom |

### Plan-02 deferred minors folded into 0.3

These touch screens that 0.3 rewrites anyway, or are cheapest before history
grows.

- The 6×6 Expert description: "Pairs with fewer clues, or X-Wing".
- "Left" counts never go below 0. A symbol overfilled by wrong entries shows 0
  and is dimmed.
- A failed puzzle-pack load on START or NEXT PUZZLE shows a message instead of
  failing silently.
- The storage-blocked warning appears on The Sky, not only in Settings.
- The resume-on-load timer doesn't start while the page is hidden.
- The pause-save on leaving the game joins the ordered save chain.
- `package-lock.json` version bump.

These stay deferred to 0.4, which builds the event-log export:
- the event-log gaps (appVersion on games, setting-change events, a
  Cell Selected event on undo);
- content-hash puzzle ids;
- the atomic saved→history move.

## Goals, non-goals, anti-goals (for this change)

**Goals:**
- The owner enjoys opening the app.
- The story gives meaning to solving and learning.
- Every screen shares one coherent look.

**Non-goals:**
- New gameplay rules. Puzzle logic, saves and events are unchanged in 0.3.
- Illustrations or images beyond CSS/SVG stars and constellation lines.
- Voice or audio narration.

**Anti-goals:**
- Story that gets in the way of playing: the prologue is skippable and nothing
  interrupts a puzzle.
- Low contrast on the board. Digits must stay crisp: check WCAG AA contrast
  for digits and body text.
- Slow or flashy animation.
- Losing any 0.2 saved games or history in the change.

## Constraints

As in v2: offline PWA on GitHub Pages, approved packages only (this change adds
none and removes two), iPhone portrait first (360 px minimum), safe areas,
reduced motion, ≥ 44 px targets.

## Approaches considered

- **Reskin plus story, keeping the release order — chosen.** The owner approved
  the Observatory concept and asked to proceed with the releases as planned.
- Keep the retro-arcade look and add the story on top — rejected. The owner
  dislikes the look itself.
- Pull Learn forward ahead of everything — not chosen. The owner asked for the
  planned order; Learn stays the second release after the new look.

## Left to the builder

- Exact copy polish within the content above.
- Star-field and constellation shapes; the twinkle and star-rise animations.
- Component structure.
- Exact shades within the palette's intent.
- How star positions derive from the game id.
