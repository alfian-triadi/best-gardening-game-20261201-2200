# 🌻 Harvest Days

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/alfian-triadi/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/alfian-triadi/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

An original gardening game built for make.fun's **Make the best gardening game**
competition (`best-gardening-game-20261201-2200`).

Plant seeds in three garden beds, keep the soil damp with your watering can,
pull the weeds, and harvest at the peak. Tomatoes are quick, carrots pay more,
pumpkins pay most — and each season doubles the points of its favourite crop,
so what you plant now is a real choice. Soil moisture carries between days: a
crop only grows while its soil is damp. One year lasts 20 days across Spring,
Summer, Autumn and Winter; the year ends with your final score and harvest totals.

## How to play

- **Move the gardener:** `WASD` or arrow keys (the watering can is in hand)
- **Click a plot:** plant the selected seed · water thirsty soil · harvest a
  ready crop · pull a weed (+2)
- **Choose seeds:** `1` tomato (12s, 10 pts) · `2` carrot (20s, 20 pts) ·
  `3` pumpkin (32s, 40 pts)
- **Refill the can:** stand in the pond at the bottom of the garden
- **Start / restart:** `Space`, `Enter`, or click (`R` restarts after game over)
- **Pause:** `P`
- Every harvest returns one seed of its kind; each new season brings two
  seeds of its favourite crop. Winter grows everything slowly.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network requests: `game/index.html` plus its ES modules
under `game/src/`, all art drawn in canvas. Works offline in any desktop Chrome.

## Files

- `game/` — the playable game (static files only)
  - `index.html` — the page
  - `src/config.js` — tuning numbers, crops, seasons and palette
  - `src/random.js` — seeded RNG (deterministic screenshot scenes)
  - `src/input.js` — keyboard + mouse
  - `src/world.js` — the rules: beds, soil moisture, growth, weeds, seasons
  - `src/render.js` — everything the eye sees
  - `src/shots.js` — deterministic screenshot scenes (`?shot=start|play|harvest|end`)
  - `src/main.js` — boot and frame loop
- `screenshots/` — 4 real renders of the game's own code (cover first)
- `main.ts` — the entry program: copies `game/` + `screenshots/` and writes
  the judge's dossier with the vendored make.fun library
- `vendor/makefun-game.ts` — make.fun's library, copied from the kit unchanged

## License

MIT — see `LICENSE`.
