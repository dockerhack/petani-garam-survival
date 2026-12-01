# PETANI GARAM — tujuh hari matahari

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/dockerhack/petani-garam-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/dockerhack/petani-garam-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Bu Lastri farms salt on Indonesia's north coast (Pantai Utara). The family plot
is pledged against a debt of **Rp 2.400.000**, and the land auction is in
**7 days**. Every dawn Pak Haji Mahmud phones the hut with the day's salt
price. Harvest seven days of sun, sell the baskets, and pay the debt before
dawn of day 8 — or the land is sold. Collapse from hunger or midday heat and
the harvest ends early.

## How to play

1. **Channel seawater** — stand at the sluice (PINTU AIR) and open it. Empty
   pans flood one by one.
2. **Evaporation** — brine → wet salt → white crystals. The sun meter rules
   the rate: slow at dawn and dusk, fastest at midday.
3. **Harvest** — rake a white `SIAP PANEN` pan for **2 baskets**; wet salt
   gives only 1. Patience pays, but night rain dissolves exposed salt.
4. **Build** — cover pans with a **tarpaulin** (terpal) so rain cannot
   dissolve them; raise a **bamboo dike** (tanggul) on the scrub side so
   boars cannot trample the crystals.
5. **Trade** — sell baskets at the hut phone at Pak Haji's dawn price
   (Rp 40.000–70.000, different every day). Holding salt for a better price
   is a gamble against rain, boars and an empty rice pot. Buy rice at the
   hut store.
6. **Survive** — hunger drains all day; eat rice (F) to restore it. Standing
   in midday sun too long wilts Bu Lastri — rest in the hut's shade.
7. **Night threats** — rain clouds drift in from the sea (watch for the
   `HUJAN DATANG!` banner and cover pans in time); wild boars (babi hutan)
   shoulder out of the scrub to trample salt. Get close and interact to
   shoo them; dikes stop them until gnawed through.

**Win:** debt paid by dawn of day 8. **Lose:** the auction arrives unpaid, or
Bu Lastri collapses. Score = rupiah earned + baskets harvested.

## Controls

- **Move:** WASD / arrow keys / mouse click (click a pan, the sluice, the hut
  or a boar to walk there and act)
- **Tools:** `1` rake (garu) · `2` tarpaulin (terpal) · `3` dike (tanggul)
- **Interact:** `E` / `Space` / click
- **Eat rice:** `F` · **Buy rice:** `B` near the hut
- **Pause:** `P` · **Restart:** `R` · **Sound:** `M`

## Running

Static files, no build step, no network requests. Serve `game/` with any
static server, or:

```
node serve.ts        # http://localhost:8080
```

Build the submission dossier:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`?seed=N` fixes the week's prices, rain and boars. `?shot=siang-panen`,
`malam-hujan`, `bangun-terpal` or `fajar-lunas` (with `&seed=N`) stages the
screenshot scenes listed in `shots.json` by playing the real game forward.

## Screenshots

- `1-siang-panen.jpg` (cover) — midday day 3: Bu Lastri raking a white pan
  under a high sun, baskets stacked by the hut.
- `2-malam-hujan.jpg` — night rain dissolving an uncovered pan while a boar
  shoulders out of the scrub; tarpaulins guard the finished salt.
- `3-bangun-terpal.jpg` — dusk: laying a tarpaulin before the night rain.
- `4-fajar-lunas.jpg` — dawn of day 8: LUNAS, Pak Haji's last call, and the
  tally of every basket harvested.

## Layout

- `game/src/config.js` — tuning, palette, shore layout
- `game/src/world.js` — the seven-day state machine
- `game/src/pans.js`, `weather.js`, `boars.js`, `trade.js`, `keeper.js`,
  `build.js` — one system each
- `game/src/render.js`, `hud.js`, `screens.js` — drawing
- `game/src/shots.js` — the autopilot and screenshot staging
- `game/src/audio.js` — synthesized shore sounds (no audio files)

MIT licensed. Original idea, art, sounds and names.

---

Built for the [make.fun best-survival-game bounty](https://make.fun/bounty/best-survival-game-20261130-2200).

<sub>Entered on [make.fun](https://make.fun/?ref=tp952n5s&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
