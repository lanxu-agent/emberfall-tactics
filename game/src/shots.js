// Deterministic screenshot setups (?shot=start|play|end&seed=7). Each one
// arranges a real game state through the same rules the player uses, then
// flags window.__shotReady for the capture script.

import { abilityTargets, applyDamage, heroes, foes, moveUnit, startBattle, useAbility } from './world.js';

export function applyShot(state, shot) {
  if (shot === 'start') {
    state.screen = 'title';
    state.time = 1.2;
  } else if (shot === 'play') {
    startBattle(state, 0);
    state.time = 3;
    state.banner = null;
    const [knight, archer, mage] = heroes(state);
    moveUnit(state, knight, 7, 4);
    moveUnit(state, archer, 3, 2);
    moveUnit(state, mage, 3, 5);
    const grunt = foes(state).find((f) => f.x === 8 && f.y === 4);
    applyDamage(state, knight, grunt);
    state.selectedId = archer.id;
    state.mode = 'move';
    state.hover = { x: 8, y: 4 };
  } else if (shot === 'end') {
    startBattle(state, 2);
    state.time = 3;
    state.banner = null;
    const mage = heroes(state).find((u) => u.kind === 'mage');
    mage.x = 3; mage.y = 4; mage.px = 3; mage.py = 4;
    const brute = foes(state).find((f) => f.kind === 'brute');
    brute.hp = 21;
    const targets = abilityTargets(state, mage, brute.x, brute.y);
    if (targets) useAbility(state, mage, targets);
    state.selectedId = mage.id;
    state.mode = 'move';
    state.score = 1450;
    state.kills = 9;
  }
  for (const u of state.units) { u.px = u.x; u.py = u.y; }
  window.__shotReady = true;
}
