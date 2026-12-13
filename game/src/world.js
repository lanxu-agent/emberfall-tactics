// Emberfall Tactics — pure game rules. No DOM, no canvas: the same module
// drives the browser game and the headless balance tests.

import { BATTLES, CLASSES, COLS, ROWS, TERRAIN } from './config.js';
import { makeRng } from './random.js';

let nextId = 1;

export function makeUnit(kind, side, x, y) {
  const c = CLASSES[kind];
  return {
    id: nextId++, kind, side, x, y,
    hp: c.hp, maxHp: c.hp,
    moved: false, acted: false, cooldown: 0,
    px: x, py: y, // render position (tiles, fractional while sliding)
    flash: 0, alive: true,
  };
}

export function newGame(seed = 7) {
  return {
    seed, rng: makeRng(seed),
    screen: 'title', // title | battle | victory | defeat | campaign
    battleIndex: 0, turn: 1, phase: 'player', // player | enemy | over
    units: [], map: [], selectedId: null, mode: 'move', // move | attack | ability
    log: [], floaters: [], particles: [], banner: null, bannerUntil: 0,
    score: 0, kills: 0, busy: false, hover: null, time: 0,
  };
}

export function startBattle(state, index) {
  const b = BATTLES[index];
  state.battleIndex = index;
  state.map = b.map.map((row) => row.split(''));
  state.units = [
    ...b.heroes.map(([k, x, y]) => makeUnit(k, 'hero', x, y)),
    ...b.foes.map(([k, x, y]) => makeUnit(k, 'foe', x, y)),
  ];
  state.turn = 1;
  state.phase = 'player';
  state.selectedId = null;
  state.mode = 'move';
  state.screen = 'battle';
  state.log = [b.intro];
  showBanner(state, b.name);
  return state;
}

export function showBanner(state, text) {
  state.banner = text;
  state.bannerUntil = state.time + 2.2;
}

export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const tileAt = (state, x, y) => TERRAIN[state.map[y][x]];
export const unitAt = (state, x, y) =>
  state.units.find((u) => u.alive && u.x === x && u.y === y) || null;
export const byId = (state, id) => state.units.find((u) => u.id === id) || null;
export const heroes = (state) => state.units.filter((u) => u.alive && u.side === 'hero');
export const foes = (state) => state.units.filter((u) => u.alive && u.side === 'foe');
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// Dijkstra over terrain costs; occupied tiles block movement (allies may be
// passed through, nobody may stop on an occupied tile).
export function reachable(state, unit) {
  const budget = CLASSES[unit.kind].move;
  const best = new Map([[`${unit.x},${unit.y}`, 0]]);
  const queue = [[unit.x, unit.y, 0]];
  while (queue.length) {
    queue.sort((a, b) => a[2] - b[2]);
    const [x, y, cost] = queue.shift();
    if (cost > best.get(`${x},${y}`)) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!inBounds(nx, ny)) continue;
      const t = tileAt(state, nx, ny);
      if (!t.passable) continue;
      const occ = unitAt(state, nx, ny);
      if (occ && occ.side !== unit.side) continue;
      const nc = cost + t.cost;
      if (nc > budget) continue;
      const key = `${nx},${ny}`;
      if (nc < (best.get(key) ?? Infinity)) {
        best.set(key, nc);
        queue.push([nx, ny, nc]);
      }
    }
  }
  const out = new Map();
  for (const [key, cost] of best) {
    const [x, y] = key.split(',').map(Number);
    if (x === unit.x && y === unit.y) continue;
    if (unitAt(state, x, y)) continue;
    out.set(key, cost);
  }
  return out;
}

// Walls block ranged sight lines (sampled along the segment).
export function hasSight(state, a, b) {
  const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) * 4;
  for (let i = 1; i < steps; i++) {
    const x = Math.round(a.x + ((b.x - a.x) * i) / steps);
    const y = Math.round(a.y + ((b.y - a.y) * i) / steps);
    if ((x !== a.x || y !== a.y) && (x !== b.x || y !== b.y)) {
      if (tileAt(state, x, y).blocksSight) return false;
    }
  }
  return true;
}

export function attackRange(unit, state) {
  const c = CLASSES[unit.kind];
  let [lo, hi] = c.range;
  if (state && tileAt(state, unit.x, unit.y).high && hi > 1) hi += 1;
  return [lo, hi];
}

export function canHit(state, attacker, target) {
  const [lo, hi] = attackRange(attacker, state);
  const d = dist(attacker, target);
  if (d < lo || d > hi) return false;
  if (d > 1 && !hasSight(state, attacker, target)) return false;
  return true;
}

export function damagePreview(state, attacker, target, mult = 1) {
  const c = CLASSES[attacker.kind];
  const def = tileAt(state, target.x, target.y).defense;
  const hillBonus = tileAt(state, attacker.x, attacker.y).high && c.range[1] > 1 ? 1 : 0;
  return Math.max(1, Math.round((c.atk + hillBonus) * mult) - def);
}

function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, born: state.time });
}

export function burst(state, x, y, color, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = state.rng() * Math.PI * 2;
    const sp = 0.6 + state.rng() * 2.2;
    state.particles.push({
      x: x + 0.5, y: y + 0.5,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.2,
      born: state.time, life: 0.45 + state.rng() * 0.4, color,
    });
  }
}

export function applyDamage(state, attacker, target, mult = 1, label = '') {
  const base = damagePreview(state, attacker, target, mult);
  const variance = Math.floor(state.rng() * 3) - 1; // -1..+1
  const dmg = Math.max(1, base + variance);
  target.hp -= dmg;
  target.flash = 1;
  addFloater(state, target.x, target.y, `-${dmg}`, target.side === 'hero' ? '#ff8a7a' : '#ffd97a');
  burst(state, target.x, target.y, target.side === 'hero' ? '#ff8a7a' : '#ffb84d', 10);
  const an = CLASSES[attacker.kind].label;
  const tn = CLASSES[target.kind].label;
  if (target.hp <= 0) {
    target.hp = 0;
    target.alive = false;
    burst(state, target.x, target.y, '#ffffff', 22);
    state.log.unshift(`${an} ${label || 'strikes'} — ${tn} falls!`);
    if (attacker.side === 'hero') {
      state.kills += 1;
      state.score += 100 + CLASSES[target.kind].hp * 2;
    }
  } else {
    state.log.unshift(`${an} ${label || 'hits'} ${tn} for ${dmg}.`);
  }
  state.log = state.log.slice(0, 6);
  return dmg;
}

export function applyHeal(state, healer, target, amount = 14) {
  const healed = Math.min(amount, target.maxHp - target.hp);
  target.hp += healed;
  addFloater(state, target.x, target.y, `+${healed}`, '#9fe8a8');
  burst(state, target.x, target.y, '#9fe8a8', 12);
  state.log.unshift(`${CLASSES[healer.kind].label} mends ${CLASSES[target.kind].label} (+${healed}).`);
  state.log = state.log.slice(0, 6);
  return healed;
}

// Ability targeting: returns list of affected units for a click on (x, y),
// or null when the click is not a legal ability target.
export function abilityTargets(state, unit, x, y) {
  const ability = CLASSES[unit.kind].ability;
  if (!ability || unit.cooldown > 0) return null;
  const target = unitAt(state, x, y);
  if (ability.id === 'heal') {
    if (!target || target.side !== 'hero' || dist(unit, target) > 3) return null;
    if (target.hp >= target.maxHp) return null;
    return [target];
  }
  if (!target || target.side !== 'foe') return null;
  if (ability.id === 'power') {
    return dist(unit, target) === 1 ? [target] : null;
  }
  if (!canHit(state, unit, target)) return null;
  if (ability.id === 'volley') {
    return foes(state).filter((f) => dist(f, target) <= 1);
  }
  if (ability.id === 'fireball') {
    return state.units.filter((u) => u.alive && dist(u, target) <= 1);
  }
  return null;
}

export function useAbility(state, unit, targets) {
  const ability = CLASSES[unit.kind].ability;
  unit.acted = true;
  unit.cooldown = 2; // ticks down at each of the owner's turns -> ready next turn
  if (ability.id === 'heal') {
    applyHeal(state, unit, targets[0]);
  } else if (ability.id === 'power') {
    applyDamage(state, unit, targets[0], 1.7, 'unleashes Power Strike on');
  } else if (ability.id === 'volley') {
    for (const t of targets) if (t.alive) applyDamage(state, unit, t, 0.6, 'volleys');
  } else if (ability.id === 'fireball') {
    burst(state, targets[0].x, targets[0].y, '#ff7a3c', 30);
    for (const t of targets) if (t.alive) applyDamage(state, unit, t, 1, 'fireballs');
  }
}

export function moveUnit(state, unit, x, y) {
  unit.x = x;
  unit.y = y;
  unit.moved = true;
}

export function attackUnit(state, attacker, target) {
  attacker.acted = true;
  applyDamage(state, attacker, target);
  // A surviving defender in range counterattacks at half strength.
  if (target.alive && canHit(state, target, attacker)) {
    applyDamage(state, target, attacker, 0.5, 'counters');
  }
}

export function battleOutcome(state) {
  if (foes(state).length === 0) return 'won';
  if (heroes(state).length === 0) return 'lost';
  return null;
}

export function beginPhase(state, side) {
  state.phase = side;
  for (const u of state.units) {
    if (u.side !== (side === 'player' ? 'hero' : 'foe')) continue;
    u.moved = false;
    u.acted = false;
    if (u.cooldown > 0) u.cooldown -= 1;
  }
  if (side === 'player') {
    state.turn += 1;
    showBanner(state, `Turn ${state.turn} — your move`);
  } else {
    showBanner(state, 'Enemy phase');
  }
  state.selectedId = null;
  state.mode = 'move';
}

// --- Enemy AI -------------------------------------------------------------
// For each foe: enumerate every reachable tile (plus staying put), score the
// best attack from there, and take the highest-value plan. Scoring favours
// kills, then damage, then closing distance, then defensive terrain; ranged
// units avoid ending adjacent to heroes when they can shoot from afar.
export function planFoe(state, foe) {
  const spots = [{ x: foe.x, y: foe.y }, ...[...reachable(state, foe).keys()]
    .map((k) => { const [x, y] = k.split(',').map(Number); return { x, y }; })];
  const ghost = { ...foe };
  let best = null;
  for (const spot of spots) {
    ghost.x = spot.x;
    ghost.y = spot.y;
    let attack = null;
    let attackValue = -Infinity;
    for (const hero of heroes(state)) {
      if (!canHit(state, ghost, hero)) continue;
      const dmg = damagePreview(state, ghost, hero);
      let value = dmg * 10;
      if (dmg >= hero.hp) value += 500; // secure the kill
      if (hero.kind === 'cleric' || hero.kind === 'mage') value += 25;
      value -= hero.hp * 0.4; // focus the wounded
      if (value > attackValue) { attackValue = value; attack = hero; }
    }
    const nearest = Math.min(...heroes(state).map((h) => dist(ghost, h)));
    const terrainDef = tileAt(state, spot.x, spot.y).defense;
    let score = (attack ? attackValue : 0) - nearest * 6 + terrainDef * 4;
    if (CLASSES[foe.kind].range[1] > 1 && nearest <= 1) score -= 30;
    if (!best || score > best.score) best = { spot, attack, score };
  }
  return best;
}

export function runFoeTurn(state, foe) {
  if (!foe.alive || heroes(state).length === 0) return null;
  const plan = planFoe(state, foe);
  if (!plan) return null;
  const from = { x: foe.x, y: foe.y };
  if (plan.spot.x !== foe.x || plan.spot.y !== foe.y) {
    moveUnit(state, foe, plan.spot.x, plan.spot.y);
  }
  let attacked = null;
  if (plan.attack && plan.attack.alive && canHit(state, foe, plan.attack)) {
    attackUnit(state, foe, plan.attack);
    attacked = plan.attack;
  }
  foe.acted = true;
  return { foe, from, to: plan.spot, attacked };
}
