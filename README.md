# fishing-game-entry

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/sdk709514949hub/fishing-game-entry/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/sdk709514949hub/fishing-game-entry/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

## Lantern Cove

One day of fishing in a lantern-lit cove, dawn to dusk. Pick a spot — the
old dock, the reed beds, or the deep channel — aim with the mouse, hold to
charge your cast, and watch the bobber. Fish shadow the lure before they
commit; when the **!** flashes you have a heartbeat to set the hook. Then the
fight: hold to reel, ease off when the fish surges, and keep the tension
needle out of the red or the line snaps.

Ten species keep different hours. Dawn perch rise early, glass eels only move
at dusk, and the lantern koi — the cove's legend — bites rarely, deep, and
late. Every catch is weighed, measured, and priced on its catch card, logged
in your collection book with your best weight per species, and sold into the
day's earnings. Spend those earnings between casts on a longer rod, stronger
line, and lures that tempt rarer fish. When the light fails, the day closes
with a summary of what it was worth: earnings, catches, species variety, and
your finest fish. Beat your best day tomorrow.

### Controls

- **Mouse** — aim · hold & release to cast · click to hook · hold to reel
- **Space** — cast / hook / reel (hold) · **← →** or **A / D** — aim / change spot
- **1 / 2 / 3** — dock / reeds / deep channel · **L** — collection log · **B** — tackle shop
- **M** — mute · **R** — new day (after the summary)

## Run it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server 8080 --directory game
# then visit localhost:8080
```

No build step, no dependencies, no network requests — plain canvas and
WebAudio. Screenshot scenes for the entry renders live behind `?shot=cover`,
`?shot=reel`, `?shot=catch`, and `?shot=log`.

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
