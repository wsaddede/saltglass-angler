# saltglass-angler

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/wsaddede/saltglass-angler/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/wsaddede/saltglass-angler/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**The Saltglass Angler** — an original fishing game. Seven days, three
waters, one dark lighthouse: earn 800 coins from your catch to relight it.

- Read the water: Reed Shallows, Lantern Pier and Moonpool Deep, each with
  its own fish, across dawn, morning, noon, dusk and night, in four weathers.
- Hold to charge the cast — deep water hides rare fish. Tell nibbles from
  the real bite, then strike inside the shrinking ring for a perfect hook.
- The reel fight is a tension duel: hold to reel, release to ease, and
  never reel through a surge or the line snaps. Too much slack and the fish
  shakes free.
- 12 species from Copper Minnow to the Pale Leviathan, a journal that tracks
  counts and best weights (first catch of a species pays a 15-coin
  discovery bonus; a perfect hook adds 15% to the fish's worth), three baits, four rods, three reels, and a harbour
  shop that buys your basket.
- Vanilla JS and canvas, no libraries, no network, no image or audio files:
  all art is drawn in code and all sound is WebAudio-synthesised.

## Run it

```sh
python3 -m http.server -d game 8000   # then open http://localhost:8000
node main.ts                          # writes game/, screenshots/, dossier.json to /output
```

Controls: hold/release SPACE or mouse to cast and reel; 1-3 choose water,
B cycles bait, S shop, J journal, ESC closes panels.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
