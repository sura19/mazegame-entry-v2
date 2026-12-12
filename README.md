# Tidebound Reef — the maze that floods

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/sura19/mazegame-entry-v2/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/sura19/mazegame-entry-v2/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

A bright daylight coral-reef maze game. You are a little red crab; the exit
is the red-and-white lighthouse. The twist: **the tide rises and falls on a
cycle, and the low paths flood**. Shortcuts through low sand are open at low
tide and drowned blue at high tide, while the pale ridge route never floods —
so the dry way through keeps changing while you run.

## How to play

- Move with **WASD / arrow keys**, click or tap any dry cell to scuttle
  there, or use the on-screen pad on a phone.
- Watch the tide box: it names the phase and counts down ("TIDE RISING — low
  paths flood in 8s"). Deep blue water blocks you; shallow water slows you.
- If your cell floods under you, the tide washes you back to the last dry
  cell with a **+5s** penalty.
- Shells hide in dead ends. Your run is timed and step-counted, the chart
  (minimap) fills in as you explore, and each level awards 1–3 stars
  against par.
- Three levels, harder for stated reasons: bigger maze, faster tide, higher
  flood peak — by Level 3 ("The Surge") only the ridge survives the peak.
- Restart, New maze (fresh seed), level picker and sound toggle are in the
  side panel. `R` restarts.

## Structure

Static files, no build step, no network requests, no external assets.
Open `game/index.html` in a browser (or serve the folder) and play.

- `game/src/maze-gen.js` — reef generation, cell heights, ridge path, shells
- `game/src/tide.js` — the tide cycle, flood/shallow tests, countdown label
- `game/src/player.js` — crab movement, click-to-walk queue, wash-back rule
- `game/src/render.js` — daylight reef board, water, lighthouse, crab
- `game/src/minimap.js` — exploration chart that fills as you go
- `game/src/hud.js` — tide box, gauge, timer/steps/explored/shells/par
- `game/src/levels.js` — the three reefs and why each is harder
- `game/src/audio.js` — WebAudio bleeps, no audio files
- `game/src/rng.js` — seeded random + stable cell hash
- `game/src/main.js` — wiring: input, loop, win flow, buttons
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes
  `dossier.json` via `vendor/makefun-game.ts`); Node 22, stdlib only.
