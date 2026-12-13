// Pointer + keyboard input, translated into board tiles and panel buttons.

import { BOARD_X, BOARD_Y, COLS, ROWS, TILE } from './config.js';

export function attachInput(canvas, handlers) {
  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function toTile(p) {
    const x = Math.floor((p.x - BOARD_X) / TILE);
    const y = Math.floor((p.y - BOARD_Y) / TILE);
    return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
  }

  canvas.addEventListener('pointermove', (event) => {
    handlers.onHover(toTile(toCanvas(event)));
  });
  canvas.addEventListener('pointerleave', () => handlers.onHover(null));
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const p = toCanvas(event);
    handlers.onClick(toTile(p), p);
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    handlers.onKey(event.key);
  });
}
