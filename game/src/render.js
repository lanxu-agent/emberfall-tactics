// Canvas rendering: ember-lit battlefield, unit tokens, range overlays and
// the command panel. All drawing is procedural — no image assets.

import { BOARD_X, BOARD_Y, BATTLES, CANVAS_H, CANVAS_W, CLASSES, COLS, ROWS, TILE } from './config.js';
import { attackRange, byId, canHit, heroes, foes, reachable, tileAt, unitAt } from './world.js';

export const PANEL_X = BOARD_X + COLS * TILE + 20;
export const PANEL_W = CANVAS_W - PANEL_X - 20;

const TILE_COLORS = {
  '.': ['#3d3226', '#463a2b'],
  f: ['#24382a', '#2b4433'],
  h: ['#57452c', '#63502f'],
  '~': ['#7a2d12', '#93390f'],
  '#': ['#4a4550', '#554f5c'],
  g: ['#5c4a2a', '#6b5732'],
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawTile(ctx, state, x, y) {
  const ch = state.map[y][x];
  const px = BOARD_X + x * TILE;
  const py = BOARD_Y + y * TILE;
  const [a, b] = TILE_COLORS[ch];
  ctx.fillStyle = (x + y) % 2 === 0 ? a : b;
  ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);

  // Deterministic speckle so tiles do not look flat.
  let h = (x * 73856093) ^ (y * 19349663);
  ctx.fillStyle = 'rgba(255,220,170,0.07)';
  for (let i = 0; i < 5; i++) {
    h = (h * 1103515245 + 12345) & 0x7fffffff;
    ctx.fillRect(px + 6 + (h % 50), py + 6 + ((h >> 8) % 50), 3, 3);
  }

  const cx = px + TILE / 2;
  const cy = py + TILE / 2;
  if (ch === 'f') {
    for (const [ox, oy, s] of [[-14, 6, 15], [12, 8, 17], [0, -8, 19]]) {
      ctx.fillStyle = '#17281c';
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy + oy - s);
      ctx.lineTo(cx + ox - s * 0.62, cy + oy + s * 0.7);
      ctx.lineTo(cx + ox + s * 0.62, cy + oy + s * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,140,60,0.5)';
      ctx.fillRect(cx + ox - 1.5, cy + oy - s, 3, 5);
    }
  } else if (ch === 'h') {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.moveTo(px + 8, py + TILE - 10);
    ctx.lineTo(cx, py + 14);
    ctx.lineTo(px + TILE - 8, py + TILE - 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,200,130,0.55)';
    ctx.beginPath();
    ctx.moveTo(cx - 7, py + 24);
    ctx.lineTo(cx, py + 14);
    ctx.lineTo(cx + 7, py + 24);
    ctx.closePath();
    ctx.fill();
  } else if (ch === '~') {
    const wob = Math.sin(state.time * 3 + x * 1.7 + y) * 3;
    ctx.fillStyle = '#ff7a26';
    rr(ctx, px + 5, py + 16 + wob, TILE - 10, 9, 5); ctx.fill();
    ctx.fillStyle = '#ffb347';
    rr(ctx, px + 12, py + 36 - wob, TILE - 24, 7, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,230,160,0.8)';
    rr(ctx, px + 20, py + 18 + wob, 18, 3, 2); ctx.fill();
  } else if (ch === '#') {
    ctx.fillStyle = '#655d6e';
    ctx.fillRect(px + 7, py + 12, TILE - 14, TILE - 20);
    ctx.fillStyle = '#7a7186';
    ctx.fillRect(px + 7, py + 12, TILE - 14, 10);
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.moveTo(px + 7, py + 32); ctx.lineTo(px + TILE - 7, py + 32);
    ctx.moveTo(cx, py + 22); ctx.lineTo(cx, py + 32);
    ctx.moveTo(px + 20, py + 32); ctx.lineTo(px + 20, py + TILE - 8);
    ctx.moveTo(px + TILE - 20, py + 32); ctx.lineTo(px + TILE - 20, py + TILE - 8);
    ctx.stroke();
  } else if (ch === 'g') {
    ctx.strokeStyle = 'rgba(255,205,110,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
  }
}

function drawUnit(ctx, state, unit) {
  const c = CLASSES[unit.kind];
  const cx = BOARD_X + (unit.px + 0.5) * TILE;
  const cy = BOARD_Y + (unit.py + 0.5) * TILE;
  const bob = Math.sin(state.time * 2.4 + unit.id * 1.3) * 1.6;
  const spent = unit.side === 'hero' && state.phase === 'player' && unit.moved && unit.acted;

  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 20, 19, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body: hooded token with class colour, darker cloak, face shadow.
  ctx.globalAlpha = spent ? 0.55 : 1;
  ctx.fillStyle = c.dark;
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy + 20);
  ctx.quadraticCurveTo(cx - 17, cy - 12, cx, cy - 20 + bob);
  ctx.quadraticCurveTo(cx + 17, cy - 12, cx + 16, cy + 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = c.color;
  ctx.beginPath();
  ctx.moveTo(cx - 12, cy + 20);
  ctx.quadraticCurveTo(cx - 12, cy - 6, cx, cy - 13 + bob);
  ctx.quadraticCurveTo(cx + 12, cy - 6, cx + 12, cy + 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.arc(cx, cy - 8 + bob, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = unit.side === 'hero' ? '#ffe9b0' : '#ff5a3c';
  ctx.fillRect(cx - 4.5, cy - 9.5 + bob, 3, 2.4);
  ctx.fillRect(cx + 1.5, cy - 9.5 + bob, 3, 2.4);

  // Weapon glyph badge.
  ctx.fillStyle = 'rgba(20,14,8,0.85)';
  ctx.beginPath();
  ctx.arc(cx + 15, cy + 13, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = c.color;
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(c.glyph, cx + 15, cy + 13.5);
  ctx.globalAlpha = 1;

  if (unit.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${unit.flash * 0.65})`;
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  // HP bar.
  const w = 40;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(cx - w / 2, cy + 24, w, 6);
  const frac = unit.hp / unit.maxHp;
  ctx.fillStyle = frac > 0.5 ? '#7ed37e' : frac > 0.25 ? '#e8b34b' : '#e05252';
  ctx.fillRect(cx - w / 2 + 1, cy + 25, (w - 2) * frac, 4);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 9px system-ui, sans-serif';
  ctx.fillText(String(unit.hp), cx, cy + 27.5);
}

function overlayTile(ctx, x, y, fill, stroke) {
  const px = BOARD_X + x * TILE;
  const py = BOARD_Y + y * TILE;
  ctx.fillStyle = fill;
  ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
    ctx.lineWidth = 1;
  }
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy + lineH;
}

export function draw(ctx, state, ui) {
  // Backdrop.
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, '#241612');
  grad.addColorStop(0.55, '#191008');
  grad.addColorStop(1, '#100a06');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Drifting embers.
  for (let i = 0; i < 42; i++) {
    const ex = (i * 173 + state.time * (9 + (i % 5) * 3)) % CANVAS_W;
    const ey = CANVAS_H - ((i * 97 + state.time * (14 + (i % 4) * 5)) % CANVAS_H);
    ctx.fillStyle = `rgba(255,${140 + (i % 3) * 30},60,${0.25 + (i % 4) * 0.12})`;
    ctx.fillRect(ex, ey, 2.4, 2.4);
  }

  if (state.screen === 'title') return drawTitle(ctx, state);
  if (state.screen !== 'battle') return drawEnd(ctx, state);

  // Header.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText('EMBERFALL TACTICS', BOARD_X, 40);
  ctx.fillStyle = '#c9b18c';
  ctx.font = '15px system-ui, sans-serif';
  const battle = BATTLES[state.battleIndex];
  ctx.fillText(
    `${battle.name}   ·   Turn ${state.turn}   ·   ${state.phase === 'player' ? 'Your phase' : 'Enemy phase'}   ·   Score ${state.score}`,
    BOARD_X, 64,
  );

  // Board frame + tiles.
  ctx.fillStyle = '#0d0906';
  rr(ctx, BOARD_X - 6, BOARD_Y - 6, COLS * TILE + 12, ROWS * TILE + 12, 10);
  ctx.fill();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(ctx, state, x, y);

  const selected = byId(state, state.selectedId);
  if (selected && state.phase === 'player' && !state.busy) {
    if (!selected.moved && state.mode === 'move') {
      for (const key of reachable(state, selected).keys()) {
        const [x, y] = key.split(',').map(Number);
        overlayTile(ctx, x, y, 'rgba(110,190,255,0.28)');
      }
    }
    if (!selected.acted && state.mode !== 'move') {
      const targets = state.mode === 'ability' && CLASSES[selected.kind].ability?.id === 'heal'
        ? heroes(state) : foes(state);
      for (const t of targets) {
        const ok = state.mode === 'attack'
          ? canHit(state, selected, t)
          : Math.abs(t.x - selected.x) + Math.abs(t.y - selected.y) <= 4;
        if (ok) overlayTile(ctx, t.x, t.y, 'rgba(255,80,60,0.30)', '#ff6a4d');
      }
    }
    overlayTile(ctx, selected.x, selected.y, 'rgba(255,217,122,0.18)', '#ffd97a');
  }
  if (state.hover) overlayTile(ctx, state.hover.x, state.hover.y, 'rgba(255,255,255,0.10)');

  const sorted = [...state.units].filter((u) => u.alive).sort((a, b) => a.py - b.py);
  for (const u of sorted) drawUnit(ctx, state, u);

  // Particles + floaters.
  for (const p of state.particles) {
    const age = state.time - p.born;
    if (age > p.life) continue;
    ctx.globalAlpha = 1 - age / p.life;
    ctx.fillStyle = p.color;
    ctx.fillRect(BOARD_X + p.x * TILE - 2, BOARD_Y + p.y * TILE - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const age = state.time - f.born;
    if (age > 1.1) continue;
    ctx.globalAlpha = 1 - age / 1.1;
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    const fx = BOARD_X + (f.x + 0.5) * TILE;
    const fy = BOARD_Y + f.y * TILE + 6 - age * 34;
    ctx.strokeText(f.text, fx, fy);
    ctx.fillText(f.text, fx, fy);
  }
  ctx.globalAlpha = 1;

  drawPanel(ctx, state, ui, selected);

  // Banner.
  if (state.banner && state.time < state.bannerUntil) {
    const remain = state.bannerUntil - state.time;
    ctx.globalAlpha = Math.min(1, remain / 0.5, (2.2 - remain) / 0.3 + 0.2);
    ctx.fillStyle = 'rgba(16,9,5,0.82)';
    rr(ctx, BOARD_X + 90, BOARD_Y + 196, COLS * TILE - 180, 64, 12);
    ctx.fill();
    ctx.strokeStyle = '#e8b34b';
    ctx.stroke();
    ctx.fillStyle = '#ffd97a';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.banner, BOARD_X + (COLS * TILE) / 2, BOARD_Y + 237);
    ctx.globalAlpha = 1;
  }
}

function drawPanel(ctx, state, ui, selected) {
  const x = PANEL_X;
  ctx.fillStyle = 'rgba(32,21,13,0.92)';
  rr(ctx, x, BOARD_Y - 6, PANEL_W, ROWS * TILE + 12, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.4)';
  ctx.stroke();

  ctx.textAlign = 'left';
  let y = BOARD_Y + 22;
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('COMMAND', x + 16, y);
  y += 10;

  const focus = (state.hover && unitAt(state, state.hover.x, state.hover.y)) || selected;
  if (focus) {
    const c = CLASSES[focus.kind];
    const [lo, hi] = attackRange(focus, state);
    y += 18;
    ctx.fillStyle = c.color;
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(`${c.label}${focus.side === 'foe' ? '  (enemy)' : ''}`, x + 16, y);
    y += 20;
    ctx.fillStyle = '#e8dcc4';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(`HP ${focus.hp}/${focus.maxHp}   Move ${c.move}   Atk ${c.atk}   Range ${lo}-${hi}`, x + 16, y);
    y += 19;
    ctx.fillStyle = '#b8a888';
    y = wrapText(ctx, c.blurb, x + 16, y, PANEL_W - 32, 17);
    const t = tileAt(state, focus.x, focus.y);
    ctx.fillText(`Terrain: ${t.name}${t.defense ? ` (+${t.defense} def)` : ''}`, x + 16, y);
    y += 8;
  } else {
    y += 22;
    ctx.fillStyle = '#b8a888';
    ctx.font = '14px system-ui, sans-serif';
    y = wrapText(ctx, 'Select a hero. Blue tiles are movement; then attack or use an ability. Forests and hills grant defense, hills extend ranged reach. Lava and walls block the way.', x + 16, y, PANEL_W - 32, 18);
  }

  // Buttons (geometry shared with input via ui.buttons).
  ui.buttons = [];
  const addButton = (id, label, enabled, active = false) => {
    const by = y + 8;
    ui.buttons.push({ id, x: x + 16, y: by, w: PANEL_W - 32, h: 38, enabled });
    ctx.fillStyle = active ? '#8a5a1d' : enabled ? '#4a3418' : '#2b2013';
    rr(ctx, x + 16, by, PANEL_W - 32, 38, 8);
    ctx.fill();
    ctx.strokeStyle = enabled ? '#e8b34b' : 'rgba(232,179,75,0.25)';
    ctx.stroke();
    ctx.fillStyle = enabled ? '#ffe9b0' : '#8a7a5c';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + PANEL_W / 2, by + 24);
    ctx.textAlign = 'left';
    y = by + 38;
  };

  if (selected && state.phase === 'player') {
    const ability = CLASSES[selected.kind].ability;
    addButton('move', selected.moved ? 'Moved ✓' : 'Move  [1]', !selected.moved, state.mode === 'move');
    addButton('attack', selected.acted ? 'Acted ✓' : 'Attack  [2]', !selected.acted, state.mode === 'attack');
    if (ability) {
      const ready = selected.cooldown <= 0 && !selected.acted;
      addButton('ability',
        ready ? `${ability.label}  [3]` : `${ability.label} (${selected.cooldown || 'acted'})`,
        ready, state.mode === 'ability');
      y += 20;
      ctx.fillStyle = '#b8a888';
      ctx.font = '12.5px system-ui, sans-serif';
      ctx.fillText(ability.hint, x + 16, y);
    }
  }
  addButton('end', state.phase === 'player' ? 'End Turn  [Space]' : 'Enemy phase…',
    state.phase === 'player' && !state.busy);
  addButton('mute', ui.muted ? 'Sound: off  [M]' : 'Sound: on  [M]', true);

  // Battle log.
  y += 30;
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('BATTLE LOG', x + 16, y);
  y += 8;
  ctx.font = '12.5px system-ui, sans-serif';
  for (const line of state.log.slice(0, 5)) {
    y += 16;
    ctx.fillStyle = '#c9b18c';
    y = wrapText(ctx, line, x + 16, y, PANEL_W - 32, 15) - 15;
  }

  ctx.fillStyle = '#8a7a5c';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`Heroes ${heroes(state).length}  ·  Foes ${foes(state).length}  ·  Kills ${state.kills}`, x + 16, BOARD_Y + ROWS * TILE - 14);
}

function drawTitle(ctx, state) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBERFALL', CANVAS_W / 2, 190);
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillStyle = '#e8b34b';
  ctx.fillText('T A C T I C S', CANVAS_W / 2, 242);
  ctx.fillStyle = '#e8dcc4';
  ctx.font = '17px system-ui, sans-serif';
  const lines = [
    'The Ashen Host marches on the shrine. Four heroes stand in the way.',
    'Three battles. Terrain, abilities and counters decide who falls.',
    '',
    'Click a hero, move on blue tiles, then attack or unleash an ability.',
    'Forests and hills grant defense. Hills extend a bowman’s reach.',
    'Every hero moves and acts once per turn — spend both wisely.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, CANVAS_W / 2, 300 + i * 27));
  const pulse = 0.65 + Math.sin(state.time * 3) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Click or press Enter to begin Battle I', CANVAS_W / 2, 520);
  ctx.globalAlpha = 1;
}

function drawEnd(ctx, state) {
  ctx.textAlign = 'center';
  const won = state.screen === 'campaign' || state.screen === 'victory';
  ctx.fillStyle = won ? '#ffd97a' : '#ff8a7a';
  ctx.font = 'bold 54px Georgia, serif';
  const title = state.screen === 'campaign' ? 'EMBERFALL SAVED'
    : state.screen === 'victory' ? 'VICTORY' : 'THE SQUAD FALLS';
  ctx.fillText(title, CANVAS_W / 2, 230);
  ctx.fillStyle = '#e8dcc4';
  ctx.font = '18px system-ui, sans-serif';
  const sub = state.screen === 'campaign'
    ? 'The Warlord is broken and the shrine gate stands. The embers settle.'
    : state.screen === 'victory'
      ? `${BATTLES[state.battleIndex].name} is won. The road ahead darkens.`
      : 'Ash covers the road. The host marches on — but heroes rise again.';
  ctx.fillText(sub, CANVAS_W / 2, 282);
  ctx.fillText(`Score ${state.score}   ·   Kills ${state.kills}   ·   Turns ${state.turn}`, CANVAS_W / 2, 326);
  const pulse = 0.65 + Math.sin(state.time * 3) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 21px system-ui, sans-serif';
  const next = state.screen === 'victory' ? 'Click or press Enter for the next battle'
    : 'Click or press Enter to play again';
  ctx.fillText(next, CANVAS_W / 2, 420);
  ctx.globalAlpha = 1;
}
