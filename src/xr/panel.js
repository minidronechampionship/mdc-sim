/*
 * panel.js: the words over the picture in a headset, on a canvas.
 *
 * The OSD and the menus are HTML, which a headset does not show. This draws
 * the readouts a pilot flies by, and the rows of whatever menu is up, from
 * the words the page already holds (Ui.gogglesRead), so they arrive in the
 * pilot's own language and can never disagree with the page.
 *
 * It is drawn again only when a word changed, and never more than ten times a
 * second for the running numbers: a canvas upload every frame is the one cost
 * in here a headset would feel.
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

/* The panel is laid out W wide and drawn PX wide: a bigger canvas is slower
 * to upload, and the clock changes ten times a second. */
const W = 1920;
const PX = 1536;
const REDRAW_MS = 100;
const INK = '#0b1116';
const CREAM = '#f7f0dc';
const SLATE = '#c6d4e1';
const AMBER = '#ffb454';
const MINT = '#7fe0b0';
const FONT = 'system-ui, sans-serif';
const ROWS = 13;

export function createPanel() {
  const canvas = document.createElement('canvas');
  canvas.width = PX;
  canvas.height = Math.round((PX * 9) / 16);
  const c = canvas.getContext('2d');
  let last = null;
  let lastAt = 0;
  let lastScreen = null;

  function text(s, x, y, px, colour, align = 'left', weight = 600) {
    if (!s) {
      return;
    }
    c.font = `${weight} ${px}px ${FONT}`;
    c.textAlign = align;
    c.lineWidth = Math.max(3, px / 6);
    c.lineJoin = 'round';
    c.strokeStyle = INK;
    c.strokeText(s, x, y);
    c.fillStyle = colour;
    c.fillText(s, x, y);
  }

  function osd(s, h) {
    const m = 56;
    text(s.clockLabel, W / 2, 44, 24, SLATE, 'center');
    text(s.clock, W / 2, 102, 60, CREAM, 'center', 700);
    text(s.gate, W / 2, 142, 32, AMBER, 'center');
    text(s.last, W / 2, 178, 28, SLATE, 'center');
    text(s.ghost, W / 2, 214, 30, s.ghostAhead ? MINT : AMBER, 'center');
    text(s.fps, m, 44, 24, SLATE);
    text(s.pack, m, h - 84, 40, CREAM);
    text(s.flightMode, m, h - 44, 30, AMBER);
    text(s.speed, W - m, h - 84, 40, CREAM, 'right');
    text(s.altitude, W - m, h - 44, 30, SLATE, 'right');
    text(s.launch, W / 2, h * 0.68, 44, AMBER, 'center', 700);
  }

  function banner(s, h) {
    const lines = [];
    c.font = `700 36px ${FONT}`;
    for (const line of s.banner ? s.banner.split('\n') : []) {
      let now = '';
      for (const word of line.split(' ')) {
        const more = now ? `${now} ${word}` : word;
        if (now && c.measureText(more).width > W - 160) {
          lines.push(now);
          now = word;
        } else {
          now = more;
        }
      }
      lines.push(now);
    }
    /* Under the lap's own lines, which a wide window brings it up to. */
    let y = Math.max(260, h * 0.4 - (lines.length - 1) * 22);
    for (const line of lines) {
      text(line, W / 2, y, 36, CREAM, 'center', 700);
      y += 46;
    }
  }

  function menu(s, h) {
    c.fillStyle = 'rgba(11, 17, 22, 0.78)';
    c.fillRect(0, 0, W, h);
    text(s.title, W / 2, 84, 44, CREAM, 'center', 700);
    text(s.fps, 56, 44, 24, SLATE);
    text(s.note, W / 2, 116, 24, AMBER, 'center');
    const rows = s.rows;
    const at = Math.max(0, rows.findIndex((r) => r.on));
    const step = 58;
    const fit = Math.min(ROWS, Math.floor((h - 200) / step));
    const from = Math.max(0, Math.min(at - Math.floor(fit / 2), rows.length - fit));
    let y = 170;
    for (const r of rows.slice(from, from + fit)) {
      if (r.on) {
        c.fillStyle = AMBER;
        c.fillRect(W * 0.24, y - step * 0.66, W * 0.52, step * 0.92);
      }
      c.font = `600 ${r.section ? 24 : 32}px ${FONT}`;
      c.fillStyle = r.on ? INK : (r.section ? SLATE : CREAM);
      c.textAlign = 'left';
      c.fillText(r.label, W * 0.26, y, W * (r.value ? 0.27 : 0.48));
      if (r.value) {
        c.textAlign = 'right';
        c.fillText(r.value, W * 0.74, y, W * 0.2);
      }
      y += step;
    }
  }

  return {
    canvas,
    reset() {
      last = null;
    },
    /* True when the canvas changed and wants uploading. */
    draw(said, aspect) {
      const now = performance.now();
      if (last !== null && said.screen === lastScreen && now - lastAt < REDRAW_MS) {
        return false;
      }
      lastAt = now;
      lastScreen = said.screen;
      const h = Math.max(320, Math.round(W / aspect));
      const key = `${h}${JSON.stringify(said)}`;
      if (key === last) {
        return false;
      }
      last = key;
      const high = Math.round((h * PX) / W);
      if (canvas.height !== high) {
        canvas.height = high;
      }
      c.setTransform(PX / W, 0, 0, PX / W, 0, 0);
      c.clearRect(0, 0, W, h);
      if (said.rows) {
        menu(said, h);
      } else {
        osd(said, h);
        banner(said, h);
      }
      return true;
    },
  };
}
