// Emberfall Tactics — browser glue: game loop, click-to-command flow and
// the animated enemy phase. Rules live in world.js, drawing in render.js.

import { CANVAS_H, CANVAS_W, CLASSES } from './config.js';
import { seedFromUrl } from './random.js';
import {
  abilityTargets, attackUnit, battleOutcome, beginPhase, byId, canHit,
  foes, heroes, moveUnit, newGame, reachable, runFoeTurn, startBattle,
  unitAt, useAbility,
} from './world.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { sfx } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = seedFromUrl(7);
const state = newGame(seed);
const ui = { buttons: [], muted: false };

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function checkOutcome() {
  const outcome = battleOutcome(state);
  if (!outcome) return false;
  state.phase = 'over';
  state.busy = false;
  if (outcome === 'won') {
    state.score += 250 + heroes(state).reduce((sum, u) => sum + u.hp, 0);
    state.screen = state.battleIndex >= 2 ? 'campaign' : 'victory';
    sfx.victory();
  } else {
    state.screen = 'defeat';
    sfx.defeat();
  }
  return true;
}

function select(unit) {
  state.selectedId = unit.id;
  state.mode = unit.moved ? 'attack' : 'move';
  sfx.select();
}

function afterHeroAction(unit) {
  if (checkOutcome()) return;
  if (unit.moved && unit.acted) {
    const next = heroes(state).find((u) => !(u.moved && u.acted));
    if (next) select(next);
    else state.selectedId = null;
  } else if (unit.moved && state.mode === 'move') {
    state.mode = 'attack';
  }
}

async function enemyPhase() {
  state.busy = true;
  beginPhase(state, 'enemy');
  sfx.turn();
  await sleep(750);
  for (const foe of [...foes(state)]) {
    if (!foe.alive) continue;
    const before = heroes(state).map((h) => h.hp).join(',');
    const result = runFoeTurn(state, foe);
    if (result?.attacked) {
      sfx[CLASSES[foe.kind].range[1] > 1 ? 'bow' : 'swing']();
      await sleep(240);
      sfx.hit();
    } else {
      sfx.move();
    }
    if (heroes(state).map((h) => h.hp).join(',') !== before) {
      // someone may have fallen; the render loop shows the burst
    }
    await sleep(620);
    if (checkOutcome()) return;
  }
  state.busy = false;
  beginPhase(state, 'player');
  sfx.turn();
  const first = heroes(state)[0];
  if (first) select(first);
}

function endTurn() {
  if (state.phase !== 'player' || state.busy || state.screen !== 'battle') return;
  enemyPhase();
}

function onTileClick(tile) {
  if (state.screen !== 'battle' || state.phase !== 'player' || state.busy) return;
  const clicked = unitAt(state, tile.x, tile.y);
  const selected = byId(state, state.selectedId);

  if (clicked && clicked.side === 'hero') {
    if (selected && state.mode === 'ability' && CLASSES[selected.kind].ability?.id === 'heal') {
      const targets = abilityTargets(state, selected, tile.x, tile.y);
      if (targets) {
        useAbility(state, selected, targets);
        sfx.heal();
        return afterHeroAction(selected);
      }
    }
    return select(clicked);
  }

  if (!selected) return;

  if (state.mode === 'move' && !selected.moved && !clicked) {
    if (reachable(state, selected).has(`${tile.x},${tile.y}`)) {
      moveUnit(state, selected, tile.x, tile.y);
      sfx.move();
      return afterHeroAction(selected);
    }
    return;
  }

  if (!selected.acted && clicked && clicked.side === 'foe') {
    if (state.mode === 'ability') {
      const targets = abilityTargets(state, selected, tile.x, tile.y);
      if (targets) {
        useAbility(state, selected, targets);
        sfx[CLASSES[selected.kind].ability.id === 'fireball' ? 'fire' : 'swing']();
        return afterHeroAction(selected);
      }
    }
    if (canHit(state, selected, clicked)) {
      attackUnit(state, selected, clicked);
      sfx[CLASSES[selected.kind].range[1] > 1 ? 'bow' : 'swing']();
      setTimeout(() => sfx.hit(), 140);
      return afterHeroAction(selected);
    }
  }

  // Clicking a blue tile while in attack mode still moves, for flow.
  if (!selected.moved && !clicked && reachable(state, selected).has(`${tile.x},${tile.y}`)) {
    moveUnit(state, selected, tile.x, tile.y);
    sfx.move();
    afterHeroAction(selected);
  }
}

function advanceScreen() {
  if (state.screen === 'title') {
    startBattle(state, 0);
    const first = heroes(state)[0];
    if (first) select(first);
    sfx.turn();
  } else if (state.screen === 'victory') {
    startBattle(state, state.battleIndex + 1);
    const first = heroes(state)[0];
    if (first) select(first);
    sfx.turn();
  } else if (state.screen === 'defeat' || state.screen === 'campaign') {
    const fresh = newGame(seed);
    Object.assign(state, fresh);
    startBattle(state, 0);
    const first = heroes(state)[0];
    if (first) select(first);
  }
}

attachInput(canvas, {
  onHover(tile) { state.hover = tile; },
  onClick(tile, point) {
    if (state.screen !== 'battle') return advanceScreen();
    for (const b of ui.buttons) {
      if (b.enabled && point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h) {
        if (b.id === 'end') return endTurn();
        if (b.id === 'mute') { ui.muted = sfx.toggleMute(); return; }
        state.mode = b.id;
        sfx.select();
        return;
      }
    }
    if (tile) onTileClick(tile);
  },
  onKey(key) {
    if (state.screen !== 'battle') {
      if (key === 'Enter' || key === ' ') advanceScreen();
      return;
    }
    const selected = byId(state, state.selectedId);
    if (key === ' ' || key === 'Enter') { endTurn(); return; }
    if (key === 'm' || key === 'M') { ui.muted = sfx.toggleMute(); return; }
    if (key === 'Tab') {
      const ready = heroes(state).filter((u) => !(u.moved && u.acted));
      const idx = ready.findIndex((u) => u.id === state.selectedId);
      if (ready.length) select(ready[(idx + 1) % ready.length]);
      return;
    }
    if (!selected) return;
    if (key === '1') state.mode = 'move';
    if (key === '2') state.mode = 'attack';
    if (key === '3') state.mode = 'ability';
  },
});

const shot = params.get('shot');
if (shot) {
  applyShot(state, shot);
} else {
  startBattle(state, 0);
  state.screen = 'title';
}

// Animation loop: slide units toward their tiles, decay flashes, prune fx.
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) state.time += dt;
  for (const u of state.units) {
    const speed = 7 * dt;
    u.px += Math.max(-speed, Math.min(speed, u.x - u.px));
    u.py += Math.max(-speed, Math.min(speed, u.y - u.py));
    if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 3);
  }
  state.floaters = state.floaters.filter((f) => state.time - f.born < 1.2);
  state.particles = state.particles.filter((p) => {
    const age = state.time - p.born;
    if (age >= p.life) return false;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 3.2 * dt;
    return true;
  });
  draw(ctx, state, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
