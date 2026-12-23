/*
 * xrsticks.js: a headset's two controllers as the pilot's sticks.
 *
 * The same shape as the thumb sticks of src/input/touchsticks.js (active,
 * sample, reset and the setters), so InputManager flies it through the slot
 * it already has for them and nothing in the input path is new. A radio still
 * comes first there, which is right: it is what a pilot would rather hold.
 *
 * Which thumb carries which channel is the pilot's stick mode, as it is on a
 * gamepad. The thumbsticks spring back, throttle included, so zero throttle
 * is the stick at rest and the lower half does nothing, the same reading
 * standardGuessMap in input.js gives a gamepad.
 *
 * This file is part of WebFPVSimulator.
 *
 * WebFPVSimulator is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or (at
 * your option) any later version.
 *
 * WebFPVSimulator is distributed in the hope that it will be useful, but
 * WITHOUT ANY WARRANTY, without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU
 * General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with WebFPVSimulator. If not, see <https://www.gnu.org/licenses/>.
 */

import { stickChannels, DEFAULT_STICK_MODE } from '../input/stickmode.js';

/* A thumbstick at rest reads a few hundredths. Taken out of the middle and
 * the travel past it rescaled, so there is no step at its edge. */
const DEAD = 0.06;

/* A stick pushed to walk a menu: past here it moves, and held it repeats. */
const MENU_ON = 0.6;
const MENU_OFF = 0.35;
const REPEAT_FIRST_MS = 450;
const REPEAT_MS = 160;

/* The xr-standard gamepad: 0 trigger, 1 grip, 4 A or X, 5 B or Y. */
const BUTTONS = [
  { index: 0, name: 'select' },
  { index: 1, left: 'smaller', right: 'larger' },
  { index: 4, name: 'lower' },
  { index: 5, name: 'back' },
];

function shape(v) {
  if (!Number.isFinite(v)) {
    return 0;
  }
  const a = Math.abs(v);
  if (a <= DEAD) {
    return 0;
  }
  return Math.sign(v) * Math.min(1, (a - DEAD) / (1 - DEAD));
}

export function createXrSticks() {
  let channels = stickChannels(DEFAULT_STICK_MODE);
  /* Zero thrust: 0, or 0.5 in 3D mode where the bottom is full reverse. */
  let rest = 0;
  let present = false;
  const pos = { left: { x: 0, y: 0 }, right: { x: 0, y: 0 } };
  /* Buttons as they were, and unknown to begin with, so the trigger still
   * held from pressing the page's button is not a press in here. */
  const held = new Map();
  let walk = null;
  let walkAt = 0;

  function reset() {
    present = false;
    for (const s of [pos.left, pos.right]) {
      s.x = 0;
      s.y = 0;
    }
    held.clear();
    walk = null;
  }

  function walkMenu(now, press) {
    const l = pos.left;
    const r = pos.right;
    const y = Math.abs(l.y) > Math.abs(r.y) ? l.y : r.y;
    const x = Math.abs(l.x) > Math.abs(r.x) ? l.x : r.x;
    const big = Math.max(Math.abs(x), Math.abs(y));
    if (big < MENU_OFF) {
      walk = null;
      return;
    }
    if (big < MENU_ON) {
      return;
    }
    const dir = Math.abs(y) >= Math.abs(x) ? (y < 0 ? 'up' : 'down') : (x < 0 ? 'left' : 'right');
    if (dir !== walk) {
      walk = dir;
      walkAt = now + REPEAT_FIRST_MS;
      press(dir, false);
    } else if (now >= walkAt) {
      walkAt = now + REPEAT_MS;
      press(dir, true);
    }
  }

  /* Once a headset frame, which is as often as the browser moves them. */
  function update(sources, now, press) {
    let sticks = 0;
    for (const src of sources) {
      const gp = src.gamepad;
      const side = src.handedness;
      if (!gp || (side !== 'left' && side !== 'right')) {
        continue;
      }
      if (gp.axes.length >= 4) {
        pos[side].x = shape(gp.axes[2]);
        pos[side].y = shape(gp.axes[3]);
        sticks += 1;
      }
      for (const b of BUTTONS) {
        const down = Boolean(gp.buttons[b.index] && gp.buttons[b.index].pressed);
        const key = `${side}${b.index}`;
        if (down && held.get(key) === false) {
          press(b.name || b[side], false, side);
        }
        held.set(key, down);
      }
    }
    /* Both or neither: one controller put down is a stick let go, not a
     * quad flown on the other half. */
    present = sticks === 2;
    if (!present) {
      for (const s of [pos.left, pos.right]) {
        s.x = 0;
        s.y = 0;
      }
    }
    walkMenu(now, press);
  }

  /* Up on the glass is -1 here. Stick forward is NEGATIVE pitch and right is
   * positive roll and yaw, the signs input.js flies. */
  function sample() {
    const out = { roll: 0, pitch: 0, yaw: 0, throttle: rest };
    for (const side of ['left', 'right']) {
      out[channels[side].horiz] = pos[side].x;
      const v = pos[side].y;
      if (channels[side].vert === 'throttle') {
        out.throttle = rest > 0
          ? Math.max(0, Math.min(1, rest - v * (1 - rest)))
          : Math.max(0, -v);
      } else {
        out.pitch = v;
      }
    }
    return out;
  }

  return {
    update,
    sample,
    /* InputManager resets its source with the craft. These springs are in the
     * pilot's hands, so there is nothing in here to let go of. */
    reset() {},
    clear: reset,
    active: () => present,
    setStickMode(mode) {
      channels = stickChannels(mode);
    },
    setRestThrottle(v) {
      rest = v;
    },
  };
}
