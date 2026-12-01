[![Make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/karmilanerila/best-survival-game-20261130-2200-v3/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/karmilanerila/best-survival-game-20261130-2200-v3/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

# FROSTFALL — Hold the Last Light

A complete survival game in a frozen arctic valley. You are the warden of the last campfire: gather wood and stone by day, keep the fire burning, and hold off the frostwolves that hunt under the aurora at night. Build a windbreak to slow the cold, then raise the signal pyre on Beacon Hill, light it, and survive till dawn for rescue.

## How it plays

- **Move** WASD / arrows, **aim** with the mouse, **click** to chop pines, mine stone, pick berries, fish the ice holes, or swing the hatchet at wolves.
- **Heat is the currency**: it drains all the time, faster at night and twice as fast in a blizzard. Standing by the campfire restores it — stoke the fire with wood (F), or burn a flare (G) to scare wolves off.
- **Hunger** drains too; eat berries and fish (Q) to stay alive.
- **Win**: build the signal pyre on Beacon Hill (8 wood + 4 stone), light it (3 wood), and live to see the dawn. **Lose**: freeze, starve, or fall to the wolves.
- **Day and night**: pale daylight for gathering, dusk when the wolves wake, aurora nights when the cold bites hardest, and dawn when rescue comes.

## Files

- `game/` — the game itself, plain static files: `index.html` plus ES modules under `game/src/`, one job per file (world, player, wolves, weather, render, audio, shots, self-test).
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.
- `screenshots/` — four real renders of the game's own code: dusk on Beacon Hill (cover), aurora night, blizzard gathering, and the lit pyre at dawn.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome. No network requests, no build step. Screenshot staging: open `game/index.html?shot=1` (or 2, 3, 4) for the four staged scenes; `?selftest=1` runs the headless play-test (move, chop, mine, eat, stoke, build, night survival, wolf fight).

Built with Muse for the [best survival game bounty](https://make.fun/bounty/best-survival-game-20261130-2200?ref=h379tqrk).
