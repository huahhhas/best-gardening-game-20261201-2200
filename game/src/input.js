// Sprout & Season: keyboard and mouse input.
// Clicks and keypresses queue up and are answered at once on the next frame;
// the renderer reads the live pointer for hover and the watering can in hand.

import { CROPS } from './config.js';

export const ACTION_END_DAY = 1;
export const ACTION_SELL = 2;
export const ACTION_REFILL = 4;
export const ACTION_START = 8;
export const ACTION_MUTE = 16;

export function createInput(canvas) {
  let actions = 0;
  let click = null;
  const pressed = new Set();
  const pointer = { x: -1, y: -1, inside: false };

  function toGame(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const point = toGame(event.clientX, event.clientY);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.inside = true;
  });
  canvas.addEventListener('pointerleave', () => { pointer.inside = false; });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toGame(event.clientX, event.clientY);
    click = point;
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.inside = true;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    pressed.add(key);
    if (key === ' ') { actions |= ACTION_END_DAY; event.preventDefault(); }
    else if (key === 'enter') actions |= ACTION_START;
    else if (key === 's') actions |= ACTION_SELL;
    else if (key === 'f') actions |= ACTION_REFILL;
    else if (key === 'm') actions |= ACTION_MUTE;
  });

  return {
    pointer,
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Tool or seed the player just picked with a key, if any. */
    takeSelection() {
      for (let index = 0; index < CROPS.length; index += 1) {
        const key = String(index + 1);
        if (pressed.has(key)) {
          pressed.delete(key);
          return { kind: 'seed', id: CROPS[index].id };
        }
      }
      if (pressed.has('w')) { pressed.delete('w'); return { kind: 'tool', id: 'water' }; }
      if (pressed.has('h')) { pressed.delete('h'); return { kind: 'tool', id: 'harvest' }; }
      return null;
    },
  };
}
