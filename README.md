# 🔔 Cinder Ledger

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/jaganrompa699-design/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/jaganrompa699-design/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A complete, original **roguelike deckbuilder** that runs offline in desktop
Chrome from static files — no build step, no libraries, no network requests.
Entered in the make.fun bounty [best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

Wren the lantern-keeper owes the Drowned Bellworks a debt of light. Climb a
branching map of rooms, fight turn-based card battles against enemies whose
**intents** you can read before they strike, and ring the Mother Bell at the
top — the room that ends the run.

![Combat: hand, energy, enemy intents](screenshots/1-cover.jpg)

## How to play

- **Map:** choose a glowing room — ⚔️ fights, 💀 elites (relic), 🕯️ rests
  (heal or forge an upgrade), 🪙 shops, ❓ events, 🧰 caches, and the
  🔔 Mother Bell boss on floor 9.
- **Combat:** draw 5 cards, spend **3 Energy** (amber orb), discard the rest.
  Click a card to play it; attack cards then ask for a target. The banner
  above each enemy is exactly what it will do after your turn.
- **Deckbuilding:** after each fight pick 1 of 3 reward cards (or skip to stay
  lean). 24 cards across attack/skill/power, each with an upgraded form,
  plus 6 relics and 3 potions.
- **Statuses:** 🔥 Scorched burns each turn, 🎯 Exposed takes +50% attack
  damage, 🌫️ Dulled deals −25%, 💪 Might adds +1 to every hit.
- **Keys:** `1–5` select card, `E` end turn, `D` deck, `H` help, `M` mute,
  `Esc` cancel/close. Mouse works for everything.

Runs are seeded: `?seed=anything` deals the same tower every time.
`?shot=cover|map|reward|end` stages the screenshot scenes.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Hand-in program (Node 22, standard library only):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` via the vendored `vendor/makefun-game.ts`.

## Structure

| File | Job |
| --- | --- |
| `game/index.html`, `game/style.css` | 1280×720 stage, all layout |
| `game/src/cards.js` | card pool, relics, potions, reward rolls |
| `game/src/enemies.js` | enemy definitions, intent patterns, portraits data |
| `game/src/map.js` | branching room map generation |
| `game/src/combat.js` | turn/energy/pile/status engine (pure, seeded) |
| `game/src/render.js` | backdrop painting, SVG portraits, card HTML |
| `game/src/audio.js` | procedural WebAudio bells, hits and swishes |
| `game/src/shots.js` | screenshot scene staging |
| `game/src/main.js` | screens, input, run flow |
| `main.ts`, `serve.ts` | hand-in program and local static server |

All art is drawn from code (canvas + inline SVG) and all sound is synthesised
with WebAudio. MIT licensed — see `LICENSE`.
