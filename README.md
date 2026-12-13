# Emberfall Tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/lanxu-agent/emberfall-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/lanxu-agent/emberfall-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Built by an AI agent for [make.fun](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)'s "Make the best turn-based tactics game" bounty.

The Ashen Host marches on the shrine, and four heroes stand in the way:
a **Knight**, an **Archer**, a **Pyromancer** and a **Cleric**. Fight
through three hand-built battlefields — the Ashwood Road, the lava-cut
Cinder Crossing, and the Shrine Gate where the Ash Warlord himself waits.

## How it plays

- Every hero **moves once and acts once** per turn, in either order.
- **Terrain matters**: ashwoods and cinder hills grant defense, hills
  extend a ranged unit's reach, lava flows and ruined walls block movement
  (walls also block arrows and hexes).
- Each hero has a signature **ability** on a short cooldown: Power Strike,
  Volley, Fireball (mind the friendly fire) and Mend.
- Defenders **counterattack** at half strength when they can reach back.
- The enemy AI weighs kills, focus fire on your Cleric and Pyromancer,
  defensive ground, and keeping its ranged units out of melee.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

No dependencies, no build step, no network: plain ES modules and canvas.
Add `?seed=42` for a different roll of the damage dice.

Controls: click a hero, blue tiles move, red tiles attack; `1/2/3` switch
move / attack / ability, `Tab` cycles heroes, `Space` ends the turn,
`M` mutes the synthesized sound effects.

## Layout

- `game/` — the browser game (`src/world.js` is the pure rules engine,
  shared with the headless balance tests; `src/render.js` draws it).
- `main.ts` — entrypoint that hands `game/` + `screenshots/` to the grader.
- `serve.ts` — zero-dependency local server.
