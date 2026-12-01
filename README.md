[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![make.fun · best-gardening-game-20261201-2200 rank](https://make.fun/badge/best-gardening-game-20261201-2200/huahhhas/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![make.fun · best-gardening-game-20261201-2200 reward](https://make.fun/badge/best-gardening-game-20261201-2200/huahhhas/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# 🌱 Sprout & Season — a pocket gardening game

A complete gardening game for the make.fun "Make the best gardening game"
bounty. One Spring, 14 days, 24 beds, six crops and a single watering can.

## How to play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and open
http://localhost:8080). No network requests, no build step — plain static
files.

- **Plant** — pick a seed in the shop (keys `1`–`6` or click) and click an
  empty bed.
- **Water** — the watering can (`W`) holds 8 splashes; refill it at the well
  (`F`). Wet soil carries between days, and rain waters every bed for free.
- **Grow** — a crop only grows on a day its soil was wet. Dry beds stall, and
  a crop left dry for two days wilts and sells for half.
- **Harvest & sell** — click a ripe crop (`H` for harvest hands) and sell the
  basket (`S`) for coins to buy more seeds.
- **The season's choice** — quick radishes pay fast and small; slow pumpkins
  pay big; moonmelons only pay off if they are ripe for the Harvest Festival
  on day 14, when every sale pays double.
- **End the day** (`Space`) to grow the garden and roll tomorrow's weather.
  The season ends after day 14, with your best season saved.

All art is drawn in code on a canvas and all sounds are synthesized with
WebAudio — an original game, no borrowed assets.

## Layout

- `game/index.html` — the page; `game/src/` holds the game, one job per file:
  `config.js` (tuning and the crop catalogue), `random.js` (seeded RNG),
  `audio.js` (synthesized sounds), `world.js` (garden rules and state),
  `input.js` (keyboard and mouse), `render.js` (all drawing, calendar,
  shop, basket and the watering can in hand), `shots.js` (the screenshot
  scenes), `main.js` (boot and the game loop).
- `screenshots/` — three real renders of the game in a browser
  (`?shot=start|play|end&seed=7`): day 2 first sprouts, day 7 in full leaf,
  and day 13 on the eve of the Harvest Festival.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with `buildDossier` from
  `vendor/makefun-game.ts`.

## License

MIT — see `LICENSE`.
