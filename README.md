# best-gardening-game-20261201-2200

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/DianChairo/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/DianChairo/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Sunnypatch Valley

A complete, original 2D gardening game that plays offline in a desktop
browser from its own static files.

Hoe the grass into beds, plant seeds, water every day, harvest ripe crops
and sell them at the stall. Six crops grow on different schedules, each one
loving a season and disliking another; dry crops wilt, rain waters
everything for free. A year is 28 days across four seasons, each with a
coin goal to beat.

- Mouse + keys `1–4` pick tools (hoe, watering can, basket, shovel)
- `A–F` pick a seed packet, `S` opens the seed shop
- `Space` ends the day, `H` help, `M` mute

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`
- `serve.ts` — a tiny static server for local play
- `game/index.html` — the page; `game/src/` holds the game, one job a file:
  `config.js` (tables), `rng.js` (seeded random), `state.js` (rules),
  `input.js` (mouse + keys), `render.js` (all canvas drawing), `audio.js`
  (synthesized sound), `shots.js` (deterministic screenshot scenes),
  `main.js` (boot + loop)
- `screenshots/` — four real renders of the game running
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.

## Run it

```sh
node serve.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=8tpwxchz&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
