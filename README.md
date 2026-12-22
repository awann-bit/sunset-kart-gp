[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/awann-bit/sunset-kart-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/awann-bit/sunset-kart-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

# Sunset Bay GP 🌅🏎️

A complete kart racer in plain HTML/CSS/JS — no build step, no network,
no assets. Eight karts line up on a sunset coastal circuit, and **you start
dead last**. Three laps, item boxes, boost pads, banana peels and homing
coconut shots stand between you and crossing the finish line first.

Everything is drawn on one canvas (track, sea, trees, karts, HUD, minimap)
and every sound is procedural WebAudio: an engine hum that follows your
speed, countdown beeps, pickup chimes and a finish fanfare.

![On the grid under the Sunset Bay GP gantry](screenshots/1-grid.jpg)
![Turbo boost through the item boxes](screenshots/2-boost.jpg)
![Lap 2 battle — shield up, coconut away](screenshots/3-battle.jpg)
![Crossing the line first — final standings](screenshots/4-finish.jpg)

## How to play

- **W A S D / arrow keys** — drive. Grass is slow, asphalt is fast.
- **SHIFT** — drift through corners (smoke included).
- **SPACE / E** — use the item in your slot.
- **P** pause · **R** restart · **M** mute.

## The race

- **8 karts, 3 laps**, live standings tower, lap counter, race clock,
  speedometer and a minimap with every rival on it.
- **Item boxes** roll better items the further back you are: leaders get
  banana peels and shields, trailers get turbo, star power and coconuts.
- **Boost pads**, drift physics, kart-to-kart bumps, spin-outs, shields
  that eat one hit, wrong-way warning and rubber-banded AI that brakes
  for corners, changes lanes, dodges peels and fires items back at you.
- Finish position, your total time, best lap and the full results board
  at the end — press **R** and run it back.

## Run it

Just open the game in any desktop browser — it works fully offline:

```
game/index.html
```

Build the make.fun dossier (Node 22+, no install, no build step):

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` into `out/` and writes
`out/dossier.json` using the vendored `vendor/makefun-game.ts`.

Screenshot states for the gallery: `game/index.html?shot=1` … `?shot=4`
(starting grid / turbo boost / lap-2 battle / finish + results).

## Source layout

- `game/src/track.js` — the sampled racing line and track geometry
- `game/src/karts.js` — roster, starting grid, arcade driving model
- `game/src/items.js` — item boxes, boost pads, peels, coconut shots
- `game/src/ai.js` — rival drivers: lanes, braking, dodging, item use
- `game/src/render.js` — scenery, circuit, karts, HUD, minimap, results
- `game/src/audio.js` — procedural engine and race sound effects
- `game/src/main.js` — race state, input, laps, positions, game loop
