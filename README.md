# KEBUN NUSA — Taman Empat Musim

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/renprayoga/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/renprayoga/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Entry for [Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200) ($100, 50 places paid).**

A self-contained 2D gardening game that runs offline in a desktop browser,
straight from static files. You are the keeper of a small Indonesian garden:
sow five crops across four beds, carry the watering can from the well, watch
each plant grow through five stages, and pick it when it glows gold with
PANEN. Four seasons turn every seven days — spring, hot, rainy and cold —
and each season pays double for its favourite crop, so the real choice is
what to plant now versus what the season rewards. Rain waters your beds for
free; heat dries them fast; cold slows everything down; a hungry ulat will
eat a crop you ignore for two days. Survive all 28 days of the year and the
harvest festival totals your score.

## Playing

Open `game/index.html` directly, or run `node serve.ts` and visit
http://localhost:8080. Click to start, then grow:

| Key / click | What happens |
| --- | --- |
| Click a bed | Sow the picked seed, pour with the can, or pick a ripe crop |
| 1–5 | Pick a seed: kangkung, cabai, tomat, labu, stroberi |
| Click a seed's BELI pill | Buy one more seed of that crop |
| W | Watering can · H hand (harvest) |
| Click the well / R | Refill the watering can |
| N or AKHIRI HARI | End the day: crops grow, soil dries, seasons turn |
| P | Pause · M mute |

## The garden

- **5 crops, 5 stages** — seed, sprout, growing, mature, ripe — on
  different schedules: kangkung ripens in 1 day, labu needs 4.
- **Water and soil carry between days** — moisture is per bed and dries at
  the season's rate; a dry bed stops growth.
- **4 seasons × 7 days** — the calendar on screen shows the season, the
  day, the weather and the favourite crop paying 2×.
- **Pests** — an ulat appears on a growing bed; click it away or it eats
  the crop in two days.
- **A year that ends** — after day 28 the harvest festival shows your final
  coins and crops; the best total is kept.

## Files

| File | Job |
| --- | --- |
| `game/index.html` | The page: canvas + status line |
| `game/src/config.js` | All tuning: crops, seasons, prices, layout |
| `game/src/random.js` | Seeded RNG, so one seed replays one garden |
| `game/src/world.js` | The garden: plots, water, seasons, pests, coins |
| `game/src/render.js` | Everything drawn: beds, crops, gardener, HUD |
| `game/src/input.js` | Mouse and keyboard, mapped to the garden — with a sound per action and a spoken reason when an action cannot happen |
| `game/src/audio.js` | Synthesised notes, no audio files |
| `game/src/shots.js` | The four screenshot scenes, played by autopilot |
| `game/src/main.js` | Boot, loop, `?shot=` scenes |
| `main.ts` | Hand-in: copies game/ + screenshots/, writes dossier.json |
| `serve.ts` | Tiny static server for local play |

## Screenshots

`?shot=cover|harvest|rain|dawn&seed=N` stages each scene from the real
rules (no mockups): the autopilot sows, pours, picks and ends days, so
every frame is a game that was really played.
