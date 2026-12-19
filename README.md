# kurir-langit-paket-terakhir

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/rakcmd/kurir-langit-paket-terakhir/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/rakcmd/kurir-langit-paket-terakhir/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Kurir Langit: Paket Terakhir** — a golden-hour cargo flight game over an
Indonesian archipelago. Pilot a small mail plane from a chase view, thread
glowing delivery rings, drop parachute packages onto island drop zones,
thread between storm cells, birds and a hot-air balloon, watch fuel and hull,
and land on the destination runway across a 6-route campaign with stars.

- Chase view over recognisable terrain: smoking volcano, lighthouse with a
  rotating beam, a lit-window town, harbors, palm atolls and a sparkling sea
- Full flight HUD: ALTITUDE (ft), SPEED (kt), HEADING with a compass strip,
  plus three lit cockpit gauges with live needles, fuel and hull bars,
  score, combo multiplier, wind arrow and a ring guide
- Flight that answers the stick: throttle, pitch and bank with stall,
  wind gusts that shove the plane off line, storm damage, and a PAPI
  glide-slope for the final approach
- Two delivery verbs: fly through rings for combo points, or press Space to
  drop a parachute package onto a marked drop zone for bonus points
- 6 escalating routes with a route map, 1–3 stars per route and saved
  progress; synthesized WebAudio engine, delivery ding and alarms
- Keyboard (arrows/WASD, Shift/Ctrl throttle, Space drop, P pause, R
  restart), mouse aim and touch drag with on-screen throttle buttons

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

The game is static files under `game/` and plays fully offline in desktop
Chrome. `main.ts` is the make.fun hand-in program: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`.

## Layout

- `game/index.html` — canvas shell, plain script tags, no network
- `game/src/world.js` — seeded archipelago, volcano, lighthouse, town, sea
- `game/src/plane.js` — flight model: throttle, pitch, roll, stall, wind
- `game/src/rings.js` — delivery rings and parachute package drops
- `game/src/hazards.js` — storm cells, birds, balloon, wind gusts
- `game/src/routes.js` — the 6-route campaign, route map data, scoring
- `game/src/hud.js` — flight HUD and lit cockpit gauges
- `game/src/render.js` — pseudo-3D chase-view rendering and the cargo plane
- `game/src/audio.js` — synthesized WebAudio engine and effects
- `game/src/main.js` — game loop, input, title/map/complete screens
- `game/src/shots.js` — screenshot staging through the real rules
- `main.ts` — the hand-in program (Node 22, standard library only)
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
