/*
 * goggles-check.js: the flight on a flat screen in a headset (src/xr),
 * flown through a headset made of JavaScript.
 *
 * The pretend headset is as unhelpful as a real one is allowed to be: while
 * its session is up the page's own requestAnimationFrame does not fire, its
 * eyes sit apart and look through lopsided frusta, and it keeps what was
 * drawn into its framebuffer, so the check looks at what a pilot would see
 * and not at whether a function was called. What it cannot say is how a real
 * one feels, how fast it runs there, or what a radio does on it.
 *
 *   node scripts/goggles-check.js [--shots=<folder>]
 *   npm run test:goggles    this, goggles-selftest.js and the coverage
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

import { dirname, join } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openPage } from '../tests/lib/page.js';
import { pretendHeadset } from './lib/pretend-headset.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const shotsArg = process.argv.find((a) => a.startsWith('--shots='));
const SHOTS = shotsArg ? shotsArg.slice('--shots='.length) : null;

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let failed = 0;
function check(name, ok, detail) {
  console.log(`  ${ok ? 'pass' : 'FAIL'}  ${name}${detail !== undefined ? `: ${JSON.stringify(detail)}` : ''}`);
  if (!ok) {
    failed += 1;
  }
}

const page = await openPage({
  /* The web edition in English: this reads words off the panel. */
  root: ROOT, url: '/index.html?edition=web&lang=en', width: 1260, height: 540, seed: [`(${pretendHeadset})()`],
});
const { evaluate, until, sleep } = page;
const CHIP = "document.querySelector('.goggles-chip')";
/* As a press does it: the browser gives a headset to nothing else. */
const pressed = (expression) => page.cdp.send('Runtime.evaluate', { expression, userGesture: true, awaitPromise: true }, page.sessionId);
const wear = () => pressed("void (window.__ui.settings.vrMode = 'fpv', window.__ui.act('resume'))");
async function shot(name) {
  if (!SHOTS) {
    return;
  }
  mkdirSync(SHOTS, { recursive: true });
  const { picture } = await evaluate('window.__xr.look(true)');
  writeFileSync(join(SHOTS, `${name}.png`), Buffer.from(picture.split(',')[1], 'base64'));
}
/* Waits are in headset frames and not in milliseconds: a busy machine draws
 * fewer of them, and a button let go before one was drawn was never pressed. */
const frames = async (n = 3) => {
  const at = await evaluate('window.__xr.frames');
  await until(`!window.__xr.session || window.__xr.frames >= ${at + n}`, 20000);
};
const press = async (side, index) => {
  await evaluate(`void (window.__xr.${side}.buttons[${index}].pressed = true)`);
  await frames();
  await evaluate(`void (window.__xr.${side}.buttons[${index}].pressed = false)`);
  await frames();
};
/* One step in a menu: over and back inside one task of the page, so it cannot
 * be held long enough to repeat. */
const nudge = async (side, x, y) => {
  await evaluate(`new Promise((done) => {
    const p = window.__xr.${side};
    const at = window.__xr.frames;
    p.axes[2] = ${x};
    p.axes[3] = ${y};
    const wait = setInterval(() => {
      if (window.__xr.frames > at) { clearInterval(wait); p.axes[2] = 0; p.axes[3] = 0; done(); }
    }, 0);
  })`);
  await frames();
};
const stick = (side, x, y) => evaluate(`void (window.__xr.${side}.axes[2] = ${x}, window.__xr.${side}.axes[3] = ${y})`);
const screen = () => evaluate('window.__ui.screen');
const channels = () => evaluate('({ ...window.__ui.input.channels, source: window.__ui.input.source })');

try {
  await until('!!window.__shellReady', 180000);
  const seen = () => evaluate(`(() => { const r = ${CHIP}.getBoundingClientRect();
    return r.width > 0 && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2).closest('.goggles-chip') === ${CHIP}; })()`);
  await until(`!${CHIP}.hidden`, 5000).catch(() => {});
  await sleep(300);
  for (let k = 0; k < 40 && !(await seen()); k += 1) { await sleep(250); }
  check('the title says there is a headset', await seen());
  await pressed(`${CHIP}.click()`);
  const rows = () => evaluate("[...window.__ui.vrMenu.querySelectorAll('.row-label')].map((n) => n.textContent)");
  check('and its button opens the options', (await screen()) === 'vr');
  const few = await rows();
  await evaluate("void (window.__ui.settings.vrMode = 'fpv', window.__ui.renderMenu())");
  const all = await rows();
  check('Web has nothing to set, FPV has', !few.includes('Screen shape') && all.includes('Screen shape')
    && all.includes('Fly with the VR controllers'), { few, all });
  await evaluate("void (window.__ui.settings.vrMode = 'web', window.__ui.renderMenu(), window.__ui.act('back'))");
  check('and Back is the title again', (await screen()) === 'title');
  await evaluate("void (window.__ui.settings.graphics = 'low', window.__ui.onAction('fly', window.__ui.settings))");
  await until("window.__map && window.__map().ready && window.__mode === 'flight' && window.__ui.screen === 'flight'", 240000);
  await sleep(1500);
  check('flying, nothing is over the picture', await evaluate(`${CHIP}.hidden`));
  await pressed("void window.__ui.act('resume')");
  await sleep(400);
  check('and in Web, Fly stays on the page', !(await evaluate('Boolean(window.__xr.session)')));

  if (SHOTS) {
    mkdirSync(SHOTS, { recursive: true });
    const r = await page.cdp.send('Page.captureScreenshot', { format: 'png' }, page.sessionId);
    writeFileSync(join(SHOTS, '0-page.png'), Buffer.from(r.data, 'base64'));
  }
  await evaluate('void (window.__xr.refuse = true)');
  await wear();
  await until("/headset could not start/.test(window.__ui.banner.textContent)", 8000).then(
    () => check('a headset that refuses is said on screen', true),
    () => check('a headset that refuses is said on screen', false),
  );
  await evaluate('void (window.__xr.refuse = false)');

  await evaluate('void (window.__before = window.__ui.input.touchSource)');
  await wear();
  await until('window.__xr.frames > 5', 30000);
  check('the session is up and the flight goes on', (await screen()) === 'flight');
  check('head locked: the screen hangs from the viewer', (await evaluate('window.__xr.space')) === 'viewer');
  await sleep(1500);
  const a = await evaluate('window.__xr.look()');
  const w = (b) => b.r - b.l;
  check('both eyes have the screen', w(a.left) > 100 && w(a.right) > 100, a);
  check('the same size in each', Math.abs(w(a.left) - w(a.right)) <= 2);
  const ratio = w(a.left) / 2.1 / ((a.left.t - a.left.b) / 2.1);
  /* The window here is a low strip, as a headset's browser is. */
  check('16:9 whatever the window is', Math.abs(ratio - 16 / 9) < 0.05, ratio);
  const wide = 2 * Math.tan((65 * Math.PI) / 360) / 2.1 * a.eye;
  check('65 degrees across', Math.abs(w(a.left) - wide) < 5, { got: w(a.left), want: Math.round(wide) });
  /* 0.032 m to the side of a screen 2.5 m off, plus the lopsided frustum. */
  check('the eyes converge on it', a.left.l > a.right.l, { left: a.left.l, right: a.right.l });
  const like = await evaluate('window.__xr.compare()');
  check('the picture is the page\'s own, the right way up and round', like.asIs < 10
    && like.upsideDown > like.asIs * 3 && like.mirrored > like.asIs * 1.5, like);
  check('and round it is black', like.corner.slice(0, 3).every((v) => v === 0), like.corner);
  await shot('1-flight');

  await stick('left', 0, -0.9);
  await stick('right', 0.5, -0.5);
  await frames(4);
  let ch = await channels();
  check('the thumbsticks fly, mode 2', ch.throttle > 0.8 && ch.roll > 0.4 && ch.pitch < -0.4 && ch.yaw === 0, ch);
  await sleep(700);
  const b = await evaluate('window.__xr.look()');
  check('and the picture moves', b.sum !== a.sum);
  await shot('2-climbing');
  await stick('left', 0, 0);
  await stick('right', 0, 0);
  await frames(4);
  ch = await channels();
  check('let go, everything is zero', ch.throttle === 0 && ch.roll === 0 && ch.pitch === 0, ch);

  /* Whatever that climb ended in, upright on the pad again. */
  await press('right', 4);
  const read = () => evaluate('(() => { const o = {}; window.__ui.gogglesRead(o); return o; })()');
  const osd = await read();
  check('the panel says what the page says', osd.rows === null && /\d/.test(osd.clock) && /18/.test(osd.gate)
    && /volts/.test(osd.pack) && /km/.test(osd.speed) && /m$/.test(osd.altitude) && osd.flightMode === 'Acro'
    && osd.launch === '' && osd.ghost === '', osd);
  await press('right', 0);
  check('the trigger does nothing in flight', (await screen()) === 'flight');
  await evaluate("void (Object.defineProperty(document, 'hidden', { value: true, configurable: true }), document.dispatchEvent(new Event('visibilitychange')))");
  await sleep(200);
  check('a page the browser calls hidden behind the headset flies on', (await screen()) === 'flight');
  await evaluate("void (delete document.hidden, document.dispatchEvent(new Event('visibilitychange')))");
  /* Put back up there until the readout has said so once: it falls. */
  const high = await evaluate(`new Promise((done) => {
    const t0 = performance.now();
    const wait = setInterval(() => {
      window.__placeCraft(0, 9, 0);
      const m = parseFloat(window.__ui.osdAltNum.textContent);
      if (m > 3 || performance.now() - t0 > 10000) { clearInterval(wait); done(m); }
    }, 50);
  })`);
  await press('right', 4);
  await until('parseFloat(window.__ui.osdAltNum.textContent) < 1', 5000).catch(() => {});
  const low = parseFloat((await read()).altitude);
  check('A starts the run again', high > 3 && low < 1, { high, low });

  const before = w((await evaluate('window.__xr.look()')).left);
  await press('right', 1);
  const after = w((await evaluate('window.__xr.look()')).left);
  check('the right grip makes it larger', after > before + 10, { before, after });
  await press('left', 1);

  await press('right', 5);
  check('B pauses', (await screen()) === 'paused');
  const cur = await evaluate('window.__ui.cursor');
  const push = async (y) => {
    await nudge('left', 0, y);
    return evaluate('window.__ui.cursor');
  };
  const down = await push(0.9);
  check('a stick walks the menu, one row a push', down === cur + 1, { cur, down });
  const menu = await read();
  check('the panel has the menu, one row chosen', menu.title === 'Paused' && menu.rows.length > 6
    && menu.rows.filter((x) => x.on).length === 1 && menu.rows.some((x) => x.section), menu.rows.map((x) => x.label));
  const bar = await evaluate('window.__xr.bar()');
  check('the menu is the right way up, its bar on the second row', bar.n > 200 && Math.abs(bar.x - 0.5) < 0.05
    && bar.y > 0.62 && bar.y < 0.82, bar);
  await shot('3-paused');
  const modeRow = menu.rows.findIndex((x) => x.label === 'Flight mode');
  await evaluate(`void (window.__ui.cursor = ${modeRow}, window.__ui.syncCursor(false))`);
  const mode = async () => (await read()).rows[modeRow].value;
  const mode0 = await mode();
  await nudge('right', 0.9, 0);
  const mode1 = await mode();
  await nudge('right', -0.9, 0);
  check('sideways changes a value, and the panel shows it', mode0 === 'Acro' && mode1 === 'Angle' && (await mode()) === 'Acro', { mode0, mode1 });
  await evaluate('void (window.__ui.cursor = 1, window.__ui.syncCursor(false))');
  await push(-0.9);
  await press('right', 0);
  check('the trigger resumes', (await screen()) === 'flight');

  await evaluate("void (window.__xr.session.visibilityState = 'visible-blurred', window.__xr.session.dispatchEvent(new Event('visibilitychange')))");
  await sleep(300);
  check('the headset\'s own menu pauses the flight', (await screen()) === 'paused');
  await evaluate("void (window.__xr.session.visibilityState = 'visible')");

  const option = (key, v) => evaluate(`void (window.__ui.settings.${key} = ${JSON.stringify(v)}, window.__ui.onSettings(window.__ui.settings))`);
  const glass = async () => {
    await sleep(700);
    const g = (await evaluate('window.__xr.look()')).left;
    return { w: w(g), h: g.t - g.b, ratio: w(g) / (g.t - g.b) };
  };
  /* The large one runs off the side of this headset's eye, so it is its
   * height that says so. */
  const std = await glass();
  await option('vrScreen', '4:3');
  const box = await glass();
  await option('vrScreen', 'large');
  const large = await glass();
  await option('vrScreen', '16:9');
  const again = await glass();
  check('the three screens, changed while they are looked at', Math.abs(box.ratio - 4 / 3) < 0.05 && large.h > std.h * 1.25
    && box.w < std.w && Math.abs(again.w - std.w) < 3, { std, box, large, again });
  await option('vrSticks', false);
  await stick('right', 0.9, 0);
  await frames(4);
  check('without the VR controllers the thumbsticks do not fly', (await channels()).roll === 0);
  await stick('right', 0, 0);
  await frames(4);
  const row = await evaluate('window.__ui.cursor');
  await nudge('left', 0, 0.9);
  check('and still walk the menu', (await evaluate('window.__ui.cursor')) === row + 1);
  await option('vrSticks', true);

  /* Head tracking: the picture turns with the head, and only when asked. */
  const turnedBy = async (yaw, ms = 250) => {
    const half = (yaw * Math.PI) / 360;
    await evaluate(`void (window.__xr.head = { x: 0, y: ${Math.sin(half)}, z: 0, w: ${Math.cos(half)} })`);
    await sleep(ms);
  };
  const ahead = () => evaluate('window.__watch().look');
  const apart = (a, b) => (Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) * 180) / Math.PI;
  await evaluate("window.__ui.act('resume')");
  await frames(6);
  const off0 = await ahead();
  await turnedBy(30);
  check('head tracking off, the camera stays on its mount', apart(off0, await ahead()) < 1);
  await turnedBy(0);
  await option('vrHead', true);
  await frames(4);
  const on0 = await ahead();
  await turnedBy(30);
  const on1 = await ahead();
  check('on, the head turned 30 degrees turns it 30', Math.abs(apart(on0, on1) - 30) < 1.5, { on0, on1, by: apart(on0, on1) });
  await press('right', 0);
  await frames(4);
  check('the trigger makes that straight ahead', apart(on0, await ahead()) < 1.5);
  await turnedBy(45);
  const heldAt = await ahead();
  await evaluate("window.__ui.act('pause'), window.__ui.show('paused')");
  await frames(4);
  await turnedBy(0);
  check('a menu holds the last look', apart(heldAt, await ahead()) < 1.5);
  await option('vrHead', false);

  /* A picture for each eye. How far the left eye's is to the right of the
   * right eye's, in pixels of the glass, by the row across its middle and the
   * ones under it: what is near stands further over in the left. */
  const apartEyes = () => evaluate(`(() => {
    const { left: a, right: b, eye } = window.__xr.look();
    const { gl } = window.__xr.layer;
    const px = new Uint8Array(eye * 2 * eye * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, window.__xr.layer.framebuffer);
    gl.readPixels(0, 0, eye * 2, eye, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const wide = Math.min(a.r - a.l, b.r - b.l);
    const high = a.t - a.b;
    const off = (s) => {
      let d = 0;
      let n = 0;
      for (let y = Math.round(high * 0.1); y < high * 0.35; y += 2) {
        for (let x = 40; x < wide - 40; x += 1) {
          const i = ((a.b + y) * eye * 2 + a.l + x + s) * 4;
          const j = ((b.b + y) * eye * 2 + eye + b.l + x) * 4;
          d += Math.abs(px[i] - px[j]) + Math.abs(px[i + 1] - px[j + 1]) + Math.abs(px[i + 2] - px[j + 2]);
          n += 3;
        }
      }
      return d / n;
    };
    const all = [];
    for (let s = -30; s <= 30; s += 1) { all.push([s, off(s)]); }
    all.sort((p, q) => p[1] - q[1]);
    return { shift: all[0][0], best: all[0][1], none: off(0) };
  })()`);
  const canvasIs = () => evaluate('({ w: document.querySelector("canvas").width, h: document.querySelector("canvas").height })');
  const flat = await apartEyes();
  const one = await canvasIs();
  await evaluate("window.__ui.act('resume')");
  await frames(4);
  const camBefore = await evaluate('window.__watch().cam');
  await option('vrMode', 'fpv3d');
  await sleep(1200);
  const deep = await apartEyes();
  const two = await canvasIs();
  await shot('fpv3d');
  check('flat, both eyes see the same', Math.abs(flat.shift) <= 1, flat);
  check('in 3D the near ground is further over in the left eye', deep.shift >= 1 && deep.best < deep.none, deep);
  check('and the two cost the pixels of one', Math.abs((two.w * two.h * 2) / (one.w * one.h) - 1) < 0.03, { one, two });
  const camAfter = await evaluate('window.__watch().cam');
  check('the pilot\'s own camera is where it was', Math.hypot(...camBefore.map((v, i) => v - camAfter[i])) < 0.01, { camBefore, camAfter });
  await option('vrSharp', 'normal');
  await option('vrMode', 'vr');
  await turnedBy(0, 1200);
  await press('right', 0);
  const round = (await evaluate('window.__xr.look()'));
  check('in VR the world fills both eyes', [round.left, round.right].every((b) => b.l <= 1 && b.b <= 1 && b.r >= round.eye - 2 && b.t >= round.eye - 2), round);
  await shot('vr');
  check('each eye at the size asked for, whatever the preset allows a screen', same(await canvasIs(), { w: 1200, h: 1200 }), await canvasIs());
  /* Flown on a Quest: the world froze again and again as a flight began.
   * Auto rebuilt every target at each step down, and the guard for a page's
   * own loop held draws back. This rasteriser is late enough for both. */
  await option('graphicsAuto', true);
  await option('pacing', 'display');
  await sleep(500);
  const heldAt0 = await evaluate('window.__auto().gate.skipped');
  await sleep(3500);
  check('Auto leaves the size alone in there', same(await canvasIs(), { w: 1200, h: 1200 }), await canvasIs());
  await option('pacing', 'timer');
  await sleep(1500);
  const held = (await evaluate('window.__auto().gate.skipped')) - heldAt0;
  check('and no draw is held back', held === 0, held);
  await option('graphicsAuto', false);
  await option('pacing', 'display');
  const vr0 = await ahead();
  await turnedBy(-40, 900);
  check('and turns with the head without being asked', Math.abs(apart(vr0, await ahead()) - 40) < 1.5, { by: apart(vr0, await ahead()) });
  await shot('vr-turned');
  await evaluate("window.__ui.act('pause'), window.__ui.show('paused')");
  await sleep(600);
  const vrMenu = await ahead();
  await turnedBy(0, 900);
  check('behind a menu too', Math.abs(apart(vrMenu, await ahead()) - 40) < 1.5);
  await shot('vr-menu');
  await option('vrMode', 'fpv');
  await sleep(600);
  check('back on the flat screen', Math.abs((await apartEyes()).shift) <= 1 && (await canvasIs()).w === one.w, { one, now: await canvasIs() });

  /* Flown on a Quest: the menu dragged behind the head, because every frame
   * on it read the seated course back out of storage and parsed it. */
  const reads = await evaluate(`new Promise((done) => {
    const real = Storage.prototype.getItem;
    const at = window.__xr.frames;
    let n = 0;
    Storage.prototype.getItem = function counted(...a) { n += 1; return real.apply(this, a); };
    const wait = setInterval(() => {
      const seen = window.__xr.frames - at;
      if (seen >= 12) { clearInterval(wait); Storage.prototype.getItem = real; done({ n, seen }); }
    }, 5);
  })`);
  check('a menu left alone reads nothing back from storage', reads.n < reads.seen / 2, reads);

  /* And a change of graphics rebuilt the world, which waits on page frames
   * that never come under a session: the picture froze for good. */
  /* Shadows and not the preset: the same road to the same rebuild, and Medium
   * on a software rasteriser starves every check running beside this one. */
  const worldNow = () => evaluate('window.__map().shadowsOff');
  const g0 = await worldNow();
  const ask = (off) => evaluate(`void (window.__ui.settings.shadowsOff = ${off}, window.__ui.onSettings(window.__ui.settings))`);
  check('nothing is waiting yet', (await read()).note === '');
  await ask(true);
  await sleep(500);
  const during = await evaluate('window.__auto().gate.drawn');
  await sleep(1200);
  check('new graphics leave the picture running', (await evaluate('window.__auto().gate.drawn')) > during
    && (await worldNow()) === g0 && await evaluate('window.__map().ready'));
  check('and the panel says when they start', /headset off/.test((await read()).note));
  await press('left', 0);

  const err = await evaluate('window.__xr.error');
  check('no GL error', err === 0, err);
  await evaluate('window.__xr.session.end()');
  await until(`!${CHIP}.hidden && window.__ui.screen === 'paused' && ${CHIP}.getBoundingClientRect().width > 0`, 10000).catch(() => {});
  await sleep(300);
  check('taken off, the flight waits on the pause menu', (await screen()) === 'paused');
  await until("window.__map().ready && window.__map().shadowsOff", 60000).then(
    () => check('and the new graphics are built then', true),
    () => check('and the new graphics are built then', false),
  );
  await ask(false);
  await sleep(200);
  await until("window.__map().ready && !window.__map().shadowsOff", 60000);
  for (let k = 0; k < 40 && !(await seen()); k += 1) { await sleep(250); }
  check('still on the pause menu', (await screen()) === 'paused');
  /* On a touch screen, which a headset's browser is, this is the only place
   * the chip shows: the thumb sticks have the flight screen. */
  check('where the chip can be pressed', await seen());
  check('and it covers no other chip', await evaluate(`(() => { const g = ${CHIP}.getBoundingClientRect();
    return [...document.querySelectorAll('.bug-chip:not(.goggles-chip), .music-dock')].every((n) => { const r = n.getBoundingClientRect();
      return r.width === 0 || r.right <= g.left || r.left >= g.right || r.bottom <= g.top || r.top >= g.bottom; }); })()`));
  if (SHOTS) {
    const r = await page.cdp.send('Page.captureScreenshot', { format: 'png' }, page.sessionId);
    writeFileSync(join(SHOTS, '4-page-paused.png'), Buffer.from(r.data, 'base64'));
  }
  const drawn = () => evaluate('window.__auto().gate.drawn');
  const d0 = await drawn();
  await sleep(1500);
  const d1 = await drawn();
  check('and the page draws again', d1 > d0, { d0, d1 });
  check('in the shape of the window', await evaluate("(() => { const c = document.getElementById('view'); return Math.abs(c.width / c.height - innerWidth / innerHeight) < 0.02; })()"));
  check('the sticks are given back', await evaluate('window.__ui.input.touchSource === window.__before'));

  check('one loop runs, not two', (await evaluate('window.__xr.loops')) === 1);

  /* Again under the loop with no vsync, which stops and starts by a door of
   * its own. */
  const settle = "void (window.__ui.onSettings(window.__ui.settings), window.__ui.act('resume'))";
  await evaluate(`window.__ui.settings.pacing = 'timer'; ${settle}`);
  await until("window.__loopNow() === 'timer' && window.__ui.screen === 'flight'", 10000);
  await sleep(300);
  const f0 = await evaluate('window.__xr.frames');
  await wear();
  await until(`window.__xr.frames > ${f0} + 10`, 15000);
  const t0 = await drawn();
  await sleep(600);
  await until('window.__gogglesState().rate > 0', 5000).catch(() => {});
  check('the timer loop hands over to the headset', (await drawn()) > t0);
  await evaluate('window.__xr.session.end()');
  await sleep(300);
  await evaluate("void (window.__ui.settings.vrMode = 'web', window.__ui.act('resume'))");
  await sleep(300);
  const t1 = await drawn();
  await sleep(700);
  check('and takes it back', (await drawn()) > t1 && (await evaluate('window.__loopNow()')) === 'timer');
  check('still one loop', (await evaluate('window.__xr.loops')) === 1);
  await evaluate(`window.__ui.settings.pacing = 'auto'; ${settle}`);

  await wear();
  await until('window.__xr.session', 10000);
  await sleep(300);
  await evaluate('void window.__ui.openBugReport()');
  await until('!window.__xr.session', 8000).then(
    () => check('a box to type in ends the session', true),
    () => check('a box to type in ends the session', false),
  );
  check('and the chip is not over it', await evaluate(`${CHIP}.hidden`));
  await page.tap('Escape');
  await until("window.__ui.nameDialog.hidden && window.__ui.screen === 'paused'", 8000);

  await wear();
  await until('window.__xr.session', 10000);
  await sleep(300);
  await evaluate("void window.__ui.act('title')");
  await until('!window.__xr.session', 15000).then(
    () => check('so does the title', true),
    () => check('so does the title', false),
  );
  /* Fly by itself, and then without a press behind it. */
  await evaluate("void (window.__ui.settings.vrMode = 'fpv')");
  await pressed("void window.__ui.act('launch-go')");
  await until('window.__xr.session', 10000).then(() => check('Fly goes straight into the headset', true), () => check('Fly goes straight into the headset', false));
  await sleep(900);
  check('and flies, with no pause on the way in', (await screen()) === 'flight');
  await option('vrMode', 'web');
  await until('!window.__xr.session', 8000).then(() => check('Web takes the pilot out of it', true), () => check('Web takes the pilot out of it', false));
  await evaluate("void (window.__ui.settings.vrMode = 'fpv')");
  await evaluate('void Object.defineProperty(navigator, "userActivation", { value: { isActive: false }, configurable: true })');
  await evaluate("void window.__ui.act('launch-go')");
  await sleep(500);
  check('a flight that began with no press waits on the pause menu for one', (await screen()) === 'paused' && !(await evaluate('Boolean(window.__xr.session)')));
  await evaluate('void delete navigator.userActivation');
  /* Flown on a Quest 3 that stopped asking for frames as a flight began. */
  await option('vrSharp', 'normal');
  await evaluate('void (window.__steps = [], window.__gogglesNote = (s) => window.__steps.push(s))');
  /* What stopped it was asking for the pads while it opened. */
  await evaluate(`void (() => {
    const ask = navigator.getGamepads.bind(navigator);
    window.__asks = 0;
    navigator.getGamepads = () => { window.__asks += 1; return window.__radio ? [window.__radio] : ask(); };
    const note = window.__gogglesNote;
    window.__gogglesNote = (s) => {
      if (s === 'warm') { window.__asks = 0; }
      if (s === 'ask') { window.__drawnAsked = window.__gogglesState().drawn; }
      if (s === 'started') { window.__drawnStarted = window.__gogglesState().drawn; }
      if (s === 'settled') {
        window.__asksOpening = window.__asks;
        const { ctx, music } = window.__audio;
        window.__soundOpening = [ctx ? ctx.state : 'none', music.el ? music.el.paused : true];
      }
      note(s);
    };
  })()`);
  await pressed("void (window.__ui.settings.vrMode = 'vr', window.__ui.act('resume'))");
  await until('window.__xr.session', 15000);
  check('the page is at the size of VR before the headset is asked', same(await evaluate('window.__xr.askedAt'), [1200, 1200]), await evaluate('window.__xr.askedAt'));
  await frames(3);
  check('the world waits for the headset to settle', (await evaluate("window.__steps.includes('shown') && !window.__steps.includes('settled')")));
  await until("window.__steps.includes('settled')", 15000);
  check('and it is flying then', (await screen()) === 'flight');
  check('the pads are not asked for while it opens', (await evaluate('window.__asksOpening')) <= 1, await evaluate('window.__asksOpening'));
  check('nor is anything drawn on the page meanwhile', (await evaluate('window.__drawnStarted - window.__drawnAsked')) === 0, await evaluate('window.__drawnStarted - window.__drawnAsked'));
  check('there is sound to stop', (await evaluate("window.__audio.ctx ? 'yes' : 'none'")) === 'yes');
  check('and it is stopped', same(await evaluate('window.__soundOpening'), ['suspended', true]), await evaluate('window.__soundOpening'));
  await until("window.__audio.ctx.state === 'running'", 5000).then(() => check('until the world runs', true), () => check('until the world runs', false));
  const asks = async () => { const a = await evaluate('window.__asks'); await sleep(1500); return (await evaluate('window.__asks')) - a; };
  const idle = await asks();
  check('nor much with no radio there', idle > 0 && idle <= 12, idle);
  await evaluate(`void (window.__radio = { id: 'Radio', index: 0, connected: true, mapping: '', timestamp: 1, axes: [0, 0, 0, 0, 0, 0], buttons: [] })`);
  await sleep(1200);
  const radio = await asks();
  check('and a radio plugged in there is read as ever', radio > 40, radio);
  await evaluate('void (window.__radio = null)');
  await sleep(1200);
  await evaluate('void (window.__xr.quietAt = 1)');
  await sleep(1000);
  const quiet = await evaluate('window.__xr.frames');
  await until(`window.__xr.frames > ${quiet} + 20`, 9000).then(
    () => check('a headset that goes quiet is woken', true),
    () => check('a headset that goes quiet is woken', false),
  );
  await evaluate("void (window.__xr.quietFor = 'good', window.__xr.quietAt = 1)");
  await until("!window.__xr.session && window.__ui.screen === 'paused'", 14000).then(
    () => check('and one that will not wake is left, on the pause menu', true),
    () => check('and one that will not wake is left, on the pause menu', false),
  );
  await sleep(300);
  check('and the page reads its pads again', (await asks()) > 40);
  check('with the page its own size again', (await canvasIs()).w !== 1200, await canvasIs());
  const errs = page.errors.filter((e) => !/favicon|ERR_|Failed to load resource/.test(e));
  check('no page error', errs.length === 0, errs.slice(0, 5));
} catch (e) {
  check(`ran to the end: ${e.message}`, false, page.errors.slice(0, 5));
} finally {
  await page.close();
}
console.log(failed ? `\ngoggles-check: ${failed} FAILED` : '\ngoggles-check: ok');
process.exit(failed ? 1 : 0);
