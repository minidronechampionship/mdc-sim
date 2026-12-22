/*
 * goggles-selftest.js: the headset view's three modules, proven in Node.
 *
 * src/xr with no browser: a canvas that writes down what is written on it, a
 * GL that writes down what it is told, and a headset that can be made to
 * refuse, to go away half way through starting, or to hand over one eye. The
 * cases a real one makes rarely and a pilot remembers. What the picture looks
 * like is scripts/goggles-check.js's to say, in Chromium.
 *
 *   npm run goggles:selftest     under a second
 *   npm run test:goggles         this, the browser and the coverage together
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

let now = 1000;
const setGlobal = (name, value) => Object.defineProperty(globalThis, name, {
  value, configurable: true, writable: true,
});
setGlobal('performance', { now: () => now });

/* A 2D canvas that keeps its words, since they were last cleared. */
const words = [];
const boxes = [];
let clears = 0;
setGlobal('document', {
  createElement: () => ({
    width: 0,
    height: 0,
    getContext: () => ({
      setTransform(k) { this.k = k; },
      strokeText() {},
      measureText(s) { return { width: s.length * Number(/(\d+)px/.exec(this.font)[1]) * 0.6 }; },
      fillText(s, x, y, most = Infinity) {
        const px = Number(/(\d+)px/.exec(this.font)[1]);
        const k = this.k || 1;
        words.push({ s, x: x * k, y: y * k, px: px * k, w: Math.min(most, s.length * px * 0.6) * k, align: this.textAlign, colour: this.fillStyle });
      },
      fillRect(x, y, w, h) { const k = this.k || 1; boxes.push({ x: x * k, y: y * k, w: w * k, h: h * k, colour: this.fillStyle }); },
      clearRect() { clears += 1; words.length = 0; boxes.length = 0; },
    }),
  }),
});
const store = new Map();
let storeThrows = false;
setGlobal('localStorage', {
  getItem(k) { if (storeThrows) { throw new Error('private'); } return store.has(k) ? store.get(k) : null; },
  setItem(k, v) { if (storeThrows) { throw new Error('private'); } store.set(k, v); },
});
const setXr = (xr) => setGlobal('navigator', { xr });

const { createXrSticks } = await import('../src/xr/xrsticks.js');
const { createPanel } = await import('../src/xr/panel.js');
const { createGoggles, GOGGLES_SCREENS } = await import('../src/xr/goggles.js');
const { InputManager } = await import('../src/input/input.js');

let passed = 0;
let failed = 0;
function check(name, ok, detail) {
  if (ok) {
    passed += 1;
  } else {
    failed += 1;
  }
  console.log(`  ${ok ? 'pass' : 'FAIL'}  ${name}${ok || detail === undefined ? '' : `: ${JSON.stringify(detail)}`}`);
}
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const pad = () => ({ axes: [0, 0, 0, 0], buttons: Array.from({ length: 6 }, () => ({ pressed: false })) });
const pair = () => {
  const left = pad();
  const right = pad();
  return {
    left, right, sources: [{ handedness: 'left', gamepad: left }, { handedness: 'right', gamepad: right }],
  };
};
const point = (p, x, y) => { p.axes[2] = x; p.axes[3] = y; };

console.log('the controllers as sticks');
{
  const s = createXrSticks();
  const p = pair();
  const got = [];
  const press = (name, repeat) => got.push(repeat ? `${name}*` : name);
  const step = (ms = 0, sources = p.sources) => { now += ms; s.update(sources, now, press); };
  check('nothing held, nothing to fly', s.active() === false);
  step();
  check('both controllers are a stick source', s.active() === true);
  check('at rest every channel is zero', same(s.sample(), { roll: 0, pitch: 0, yaw: 0, throttle: 0 }));
  point(p.left, 0.05, -0.05);
  step();
  check('a stick that rests a little off is at rest', same(s.sample(), { roll: 0, pitch: 0, yaw: 0, throttle: 0 }));
  point(p.left, 0.07, 0);
  step();
  check('and leaves the dead zone with no step', s.sample().yaw > 0 && s.sample().yaw < 0.02, s.sample());

  point(p.left, 1, -1);
  point(p.right, -1, -1);
  step();
  check('mode 2: full right yaw, full throttle, full left roll, forward is negative pitch',
    same(s.sample(), { roll: -1, pitch: -1, yaw: 1, throttle: 1 }), s.sample());
  point(p.left, 0, 1);
  step();
  check('the lower half of the throttle is zero, never negative', s.sample().throttle === 0);
  point(p.left, 2, NaN);
  step();
  check('an axis past its stop is clamped, one that is no number is zero',
    s.sample().yaw === 1 && s.sample().throttle === 0);

  const want = {
    1: { left: ['yaw', 'pitch'], right: ['roll', 'throttle'] },
    2: { left: ['yaw', 'throttle'], right: ['roll', 'pitch'] },
    3: { left: ['roll', 'pitch'], right: ['yaw', 'throttle'] },
    4: { left: ['roll', 'throttle'], right: ['yaw', 'pitch'] },
  };
  for (const mode of [1, 2, 3, 4]) {
    s.setStickMode(mode);
    let ok = true;
    for (const side of ['left', 'right']) {
      point(p.left, 0, 0);
      point(p.right, 0, 0);
      point(p[side], 1, 0);
      step();
      const h = s.sample();
      point(p[side], 0, -1);
      step();
      const v = s.sample();
      const [hc, vc] = want[mode][side];
      const others = (o, c) => Object.keys(o).every((k) => k === c || o[k] === 0);
      ok = ok && h[hc] === 1 && others(h, hc) && v[vc] === (vc === 'throttle' ? 1 : -1) && others(v, vc);
    }
    check(`stick mode ${mode} puts each channel on its own thumb and no other`, ok);
  }
  s.setStickMode(2);

  s.setRestThrottle(0.5);
  const thr = (y) => { point(p.left, 0, y); step(); return s.sample().throttle; };
  check('3D mode: rest is no thrust, up is full, down is full reverse', thr(0) === 0.5 && thr(-1) === 1 && thr(1) === 0,
    [thr(0), thr(-1), thr(1)]);
  s.setRestThrottle(0);
  point(p.left, 0, 0);
  point(p.right, 0, 0);
  step();

  point(p.right, 1, -1);
  step(0, [p.sources[1]]);
  check('one controller put down is a stick let go', s.active() === false && s.sample().roll === 0 && s.sample().pitch === 0);
  step(0, [{ handedness: 'none', gamepad: pad() }, { handedness: 'left' }, { handedness: 'right', gamepad: { axes: [0, 0], buttons: [] } }]);
  check('a hand, a headset button or a pad with no thumbstick is no stick', s.active() === false);
  point(p.right, 0, 0);

  s.clear();
  got.length = 0;
  p.right.buttons[0].pressed = true;
  step();
  step();
  check('the trigger still held from pressing the page is not a press', got.length === 0, got);
  p.right.buttons[0].pressed = false;
  step();
  p.right.buttons[0].pressed = true;
  step();
  step();
  check('let go and pressed, it is one press', same(got, ['select']), got);
  p.right.buttons[0].pressed = false;
  step();
  got.length = 0;
  for (const [side, i] of [['left', 0], ['left', 1], ['right', 1], ['left', 4], ['right', 4], ['left', 5], ['right', 5]]) {
    p[side].buttons[i].pressed = true;
    step();
    p[side].buttons[i].pressed = false;
    step();
  }
  check('every button by its name, the grips by their hand',
    same(got, ['select', 'smaller', 'larger', 'lower', 'lower', 'back', 'back']), got);

  got.length = 0;
  point(p.left, 0, 0.5);
  step();
  check('a stick half way walks no menu', got.length === 0);
  point(p.left, 0, 1);
  step();
  step(400);
  check('pushed, it is one step', same(got, ['down']), got);
  step(60);
  step(100);
  step(70);
  check('held, it repeats after 450 ms and then every 160', same(got, ['down', 'down*', 'down*']), got);
  point(p.left, 0, 0.5);
  step(500);
  check('eased but not let go, it neither steps nor starts again', got.length === 3, got);
  point(p.left, 0, 0);
  step();
  for (const [x, y] of [[0, -1], [-1, 0], [1, 0]]) {
    point(p.right, x, y);
    step();
    point(p.right, 0, 0);
    step();
  }
  check('either thumb, all four ways', same(got.slice(3), ['up', 'left', 'right']), got);
  point(p.right, 1, 0);
  step();
  s.reset();
  check('the craft\'s reset lets go of nothing the pilot is holding', s.active() && s.sample().roll === 1);
  s.clear();
  check('the session\'s end does', !s.active() && s.sample().roll === 0);
}

console.log('and through the input path the thumb sticks use');
{
  setGlobal('window', new EventTarget());
  const im = new InputManager();
  const s = createXrSticks();
  const p = pair();
  im.set3d(true);
  im.attachTouch(s);
  s.update(p.sources, now, () => {});
  check('3D mode reaches controllers attached after it', s.sample().throttle === 0.5);
  im.attachTouch(null);
  im.set3d(false);
  im.attachTouch(s);
  check('and is taken back from ones that were away when it went off', s.sample().throttle === 0, s.sample());
  im.setStickMode(1);
  point(p.right, 0, -1);
  s.update(p.sources, now, () => {});
  check('the pilot\'s stick mode reaches them', s.sample().throttle === 1);
}

/* The words that touch each other or the edge, taking 0.6 of a letter's height
 * for its width, which is wide for these fonts. */
function crowded(w, h) {
  const b = words.map((o) => {
    const l = { left: o.x, center: o.x - o.w / 2, right: o.x - o.w }[o.align];
    return { s: o.s, l, r: l + o.w, t: o.y - o.px * 0.75, b: o.y + o.px * 0.2 };
  });
  const out = b.filter((o) => o.l < 8 || o.r > w - 8 || o.t < 0 || o.b > h).map((o) => `${o.s} off the edge`);
  b.forEach((p, i) => b.slice(i + 1).forEach((q) => {
    if (p.l < q.r && q.l < p.r && p.t < q.b && q.t < p.b) {
      out.push(`${p.s} on ${q.s}`);
    }
  }));
  return out;
}

console.log('the words on the glass');
{
  const p = createPanel();
  const osd = {
    screen: 'flight', rows: null, clockLabel: 'Lap', clock: '12.34', gate: 'Gate 2 of 5', last: 'Last lap 30.00',
    ghost: '-0.20', ghostAhead: true, pack: '24.1 volts', flightMode: 'Acro', speed: '80 km/h', altitude: '3.0 m',
    launch: 'GO', banner: 'One\nTwo',
  };
  const at = (s) => words.find((w) => w.s === s);
  check('the first look is drawn', p.draw(osd, 16 / 9) === true && p.canvas.height === 864, p.canvas.height);
  check('every readout is on it', ['Lap', '12.34', 'Gate 2 of 5', 'Last lap 30.00', '-0.20', '24.1 volts', 'Acro', '80 km/h', '3.0 m', 'GO', 'One', 'Two']
    .every(at), words.map((w) => w.s));
  check('a banner of two lines is two lines', at('Two').y > at('One').y);
  /* A tip in Catalan, longer than the screen is wide: it ran off both sides. */
  const tip = 'Empeny la placa de l\'esquerra cap amunt per enlairar-te. La porta verda comença la teva volta, i la bateria també';
  p.reset();
  p.draw({ ...osd, banner: tip }, 16 / 9);
  const parts = words.filter((w) => Math.abs(w.px - 28.8) < 0.01);
  check('a banner wider than the screen is broken at its spaces', parts.length > 1 && parts.map((w) => w.s).join(' ') === tip
    && parts.every((w) => w.w < p.canvas.width - 100), parts);
  p.reset();
  p.draw(osd, 16 / 9);
  check('and all of it is on the canvas', words.every((w) => w.x > 0 && w.x < p.canvas.width && w.y > 0 && w.y < p.canvas.height));
  check('the lap down the middle, the pack left, the speed right', ['Lap', '12.34', 'Gate 2 of 5', 'Last lap 30.00', '-0.20', 'GO', 'One']
    .every((s) => at(s).x === p.canvas.width / 2 && at(s).align === 'center')
    && at('24.1 volts').align === 'left' && at('80 km/h').align === 'right');
  const long = {
    screen: 'paused', title: 'Paused', note: 'The new graphics start when you take the headset off.', rows: Array.from({ length: 12 }, (_, i) => ({
      label: `A row with rather a long name to it, number ${i}`, value: 'and a value as long again', section: i === 5, on: i === 4,
    })),
  };
  for (const [name, shape] of [['4:3', 4 / 3], ['16:9', 16 / 9], ['21:9', 21 / 9]]) {
    now += 200;
    p.draw({ ...osd, clock: name }, shape);
    check(`no word on another or off the edge in ${name}`, crowded(p.canvas.width, p.canvas.height).length === 0, crowded(p.canvas.width, p.canvas.height));
    now += 200;
    p.draw(long, shape);
    check(`nor in a menu of long ones in ${name}`, crowded(p.canvas.width, p.canvas.height).length === 0, crowded(p.canvas.width, p.canvas.height));
    check(`which dims the whole of ${name} behind it`, boxes[0].x === 0 && boxes[0].y === 0
      && Math.abs(boxes[0].w - p.canvas.width) < 1 && Math.abs(boxes[0].h - p.canvas.height) < 1);
  }
  now += 200;
  p.draw(osd, 16 / 9);
  const ahead = at('-0.20').colour;
  const c0 = clears;
  now += 1000;
  check('the same words are not drawn again', p.draw({ ...osd }, 16 / 9) === false && clears === c0);
  osd.clock = '12.35';
  now += 200;
  check('a changed one is', p.draw(osd, 16 / 9) === true);
  osd.clock = '12.36';
  now += 50;
  check('but not sooner than a tenth of a second', p.draw(osd, 16 / 9) === false);
  now += 60;
  check('and then it is', p.draw(osd, 16 / 9) === true && Boolean(at('12.36')));
  now += 200;
  p.draw({ ...osd, ghostAhead: false, last: '', banner: '' }, 16 / 9);
  check('behind the ghost is another colour, an empty line writes nothing',
    at('-0.20').colour !== ahead && !at('') && !at('One'));

  const rows = Array.from({ length: 20 }, (_, i) => ({ label: `Row ${i}`, value: i === 3 ? 'On' : '', section: i === 2, on: i === 0 }));
  check('a new screen does not wait its turn', p.draw({ screen: 'paused', title: 'Paused', rows }, 16 / 9) === true);
  check('the menu has its title, rows and values', Boolean(at('Paused') && at('Row 0') && at('Row 3') && at('On')) && !at('12.36'));
  check('thirteen rows at a time', words.filter((w) => w.s.startsWith('Row')).length === 13);
  const bar = () => boxes.find((b) => b.x > 0);
  const under = (s) => bar() && at(s) && at(s).y > bar().y && at(s).y < bar().y + bar().h;
  check('the bar is under the row chosen', under('Row 0'), bar());
  for (const i of [10, 19]) {
    rows.forEach((r, k) => { r.on = k === i; });
    now += 200;
    p.draw({ screen: 'paused', title: 'Paused', rows }, 16 / 9);
    check(`row ${i} is scrolled to and under the bar`, under(`Row ${i}`) && at(`Row ${i}`).y < p.canvas.height, words.map((w) => w.s));
  }
  now += 200;
  p.draw({ screen: 'paused', title: 'Paused', rows: [] }, 16 / 9);
  check('a menu of no rows has no bar', !bar());
  now += 200;
  check('a window of another shape is drawn in it', p.draw(osd, 4 / 3) === true && p.canvas.height === 1152);
  now += 200;
  p.draw(osd, 10);
  check('and never thinner than its lines need', p.canvas.height === 256);
  p.reset();
  check('a new session draws at once', p.draw(osd, 10) === true);
}

/* GL that writes down every call, with an enum for any name asked of it. */
function fakeGl() {
  const calls = [];
  let live = 0;
  const own = {
    drawingBufferWidth: 1280, drawingBufferHeight: 720, link: true, calls,
    makeXRCompatible: async () => {},
  };
  const answers = {
    getProgramParameter: () => own.link, getShaderInfoLog: () => 'why', getUniformLocation: (p, n) => n,
  };
  own.live = () => live;
  return new Proxy(own, {
    get(o, k) {
      if (k in o) {
        return o[k];
      }
      if (typeof k === 'string' && /^[A-Z0-9_]+$/.test(k)) {
        return k;
      }
      return (...a) => {
        calls.push([k, ...a]);
        if (/^create(Texture|Buffer|VertexArray|Program|Shader)$/.test(k)) {
          live += 1;
          return { is: k };
        }
        if (/^delete/.test(k) && a[0]) {
          live -= 1;
        }
        return answers[k] ? answers[k](...a) : undefined;
      };
    },
    set(o, k, v) { o[k] = v; return true; },
  });
}

class FakeSession extends EventTarget {
  constructor() {
    super();
    this.visibilityState = 'visible';
    this.inputSources = [];
    this.cbs = [];
    this.ends = 0;
    this.spaceFails = false;
  }

  updateRenderState(s) { this.state = s; }

  async requestReferenceSpace(k) {
    if (this.spaceFails || (k === 'local' && this.noRoom)) { throw new Error('no space'); }
    this.space = this.space || k;
    return k;
  }

  requestAnimationFrame(cb) { this.cbs.push(cb); return this.cbs.length; }

  cancelAnimationFrame() { this.cbs = []; }

  async end() {
    this.ends += 1;
    if (this.ends > 1) { throw new Error('already ended'); }
    this.dispatchEvent(new Event('end'));
  }

  frame(views) {
    const cbs = this.cbs;
    this.cbs = [];
    now += 14;
    cbs.forEach((cb) => cb(now, { session: this, getViewerPose: () => (views ? { views } : null), getPose: () => this.pose || null }));
  }
}
const eye = (name) => ({ name, projectionMatrix: `proj ${name}`, transform: { inverse: { matrix: `eye ${name}` } } });
const EYES = [eye('left'), eye('right')];

function rig({ xr = {}, deps = {} } = {}) {
  const gl = fakeGl();
  const log = [];
  const session = new FakeSession();
  const ask = {
    isSessionSupported: async (m) => m === 'immersive-vr',
    requestSession: async () => { log.push('request'); return session; },
    ...xr,
  };
  setXr(ask);
  setGlobal('XRWebGLLayer', class {
    constructor(s, g, opts) { this.opts = opts; this.framebuffer = 'glass'; this.fixedFoveation = 1; }

    getViewport(v) { return v.blind ? null : { x: v.name === 'right' ? 100 : 0, y: 0, width: 100, height: 90 }; }
  });
  const renderer = {
    getContext: () => gl, resets: 0, alpha: 0.25, said: [],
    resetState() { this.resets += 1; }, getClearAlpha() { return this.alpha; }, setClearAlpha(a) { this.said.push(a); },
  };
  const g = createGoggles({
    renderer,
    onFrame: () => log.push('frame'),
    read: (out) => { out.screen = 'flight'; out.rows = null; out.clock = '1.00'; },
    onStart: () => log.push('start'),
    onEnd: () => log.push('end'),
    onBlur: () => log.push('blur'),
    onButton: (n, r) => log.push(`${n}${r ? '*' : ''}`),
    ...deps,
  });
  return {
    g, gl, log, session, renderer, take: () => gl.calls.splice(0),
  };
}
const named = (calls, n) => calls.filter((c) => c[0] === n);

console.log('whether to offer it');
{
  check('a browser that can', await rig().g.supported() === true);
  check('one that cannot', await rig({ xr: { isSessionSupported: async () => false } }).g.supported() === false);
  check('one that throws when asked', await rig({ xr: { isSessionSupported: async () => { throw new Error('blocked'); } } }).g.supported() === false);
  check('one with half of the API', await rig({ xr: { isSessionSupported: undefined } }).g.supported() === false);
  const r = rig();
  setGlobal('XRWebGLLayer', undefined);
  check('one with no layer to draw in', await r.g.supported() === false);
  setXr(undefined);
  const none = createGoggles({ renderer: r.renderer });
  check('one with none of it', await none.supported() === false);
  await none.start();
  none.stop();
  none.grab();
  check('and pressing anyway does nothing', none.presenting() === false);
}

console.log('a session');
{
  const r = rig();
  const { g, gl, log, session } = r;
  g.grab();
  check('no copy is taken with no session up', gl.calls.length === 0);
  await Promise.all([g.start(), g.start()]);
  await g.start();
  check('pressed three times it is asked for once', log.filter((x) => x === 'request').length === 1, log);
  check('the layer is opaque, with no buffer nothing uses', same(session.state.baseLayer.opts, {
    antialias: false, alpha: false, depth: false, stencil: false,
  }));
  check('it is up, on a layer of its own, the edges as sharp as the middle', g.presenting()
    && session.state.baseLayer.fixedFoveation === 0 && session.space === 'viewer');
  check('the renderer is told its record of GL is stale, and its clear colour again', r.renderer.resets === 1 && same(r.renderer.said, [0.25]));

  r.take();
  session.frame(EYES);
  let c = r.take();
  check('a frame runs the shell and asks for the next', log.at(-1) === 'frame' && session.cbs.length === 1);
  check('with no picture yet only the words are drawn, once an eye', named(c, 'drawArrays').length === 2);

  check('and in a wide shape until there is one', near(named(c, 'uniform3f')[0][2] / named(c, 'uniform3f')[0][3], 16 / 9));

  const resets = r.renderer.resets;
  g.grab();
  c = r.take();
  check('the renderer is told after a copy as well', r.renderer.resets === resets + 1);
  check('the picture is copied whole, from the page\'s own buffer', same(named(c, 'copyTexSubImage2D')[0].slice(-2), [1280, 720])
    && same(named(c, 'bindFramebuffer')[0], ['bindFramebuffer', 'FRAMEBUFFER', null]));
  check('into a texture with every level down to one', named(c, 'texStorage2D')[0][2] === 11, named(c, 'texStorage2D'));
  g.grab();
  check('and again into the same one', named(r.take(), 'texStorage2D').length === 0);

  session.frame(EYES);
  c = r.take();
  check('picture and words, in both eyes', named(c, 'drawArrays').length === 4);
  check('into the headset, never the page', named(c, 'bindFramebuffer').map((x) => x[2]).join() === 'glass,', named(c, 'bindFramebuffer'));
  check('each eye by its own projection, place and half of the glass',
    same(named(c, 'uniformMatrix4fv').map((x) => x[3]), ['proj left', 'eye left', 'eye left', 'proj right', 'eye right', 'eye right'])
    && same(named(c, 'viewport').map((x) => x[1]), [0, 100]));
  check('nothing the map left on hides it', ['DEPTH_TEST', 'STENCIL_TEST', 'CULL_FACE', 'SCISSOR_TEST', 'BLEND']
    .every((k) => c.findIndex((x) => x[0] === 'disable' && x[1] === k) < c.findIndex((x) => x[0] === 'drawArrays')
      && c.some((x) => x[0] === 'disable' && x[1] === k)));
  const size = () => named(c, 'uniform3f')[0].slice(2);
  const across = (s) => (2 * Math.atan(s[0] / s[2]) * 180) / Math.PI;
  check('65 degrees across and the page\'s shape', near(across(size()), 65) && near(size()[0] / size()[1], 1280 / 720), size());

  check('the words are laid over the picture, not in place of it', c.findIndex((x) => x[0] === 'enable' && x[1] === 'BLEND')
    > c.findIndex((x) => x[0] === 'drawArrays') && same(named(c, 'blendFunc')[0].slice(1), ['ONE', 'ONE_MINUS_SRC_ALPHA']));
  gl.drawingBufferWidth = 800;
  g.grab();
  check('a window only wider or narrower is a new size too', named(r.take(), 'texStorage2D').length === 1);
  gl.drawingBufferHeight = 800;
  g.grab();
  c = r.take();
  check('a window resized frees the old copy and makes one its size', named(c, 'deleteTexture').length === 1
    && same(named(c, 'texStorage2D')[0].slice(-2), [800, 800]));
  session.frame([EYES[0], { ...eye('right'), blind: true }]);
  c = r.take();
  check('an eye with no viewport is passed over', named(c, 'viewport').length === 1);
  session.frame(null);
  check('and a head it has lost draws nothing', named(r.take(), 'drawArrays').length === 0 && log.at(-1) === 'frame');

  const p = pair();
  session.inputSources = p.sources;
  session.frame(EYES);
  const squeeze = (side, i) => {
    p[side].buttons[i].pressed = true;
    session.frame(EYES);
    p[side].buttons[i].pressed = false;
    session.frame(EYES);
  };
  squeeze('right', 1);
  check('the right grip is five degrees more, kept', g.fov() === 70 && store.get('webfpv.goggles.across.16:9') === '70');
  c = r.take();
  check('and is what is drawn', near(across(named(c, 'uniform3f').at(-1).slice(2)), 70));
  squeeze('left', 1);
  check('and the left five less', g.fov() === 65);
  for (let i = 0; i < 12; i += 1) { squeeze('right', 1); }
  check('up to 100', g.fov() === 100);
  storeThrows = true;
  for (let i = 0; i < 20; i += 1) { squeeze('left', 1); }
  storeThrows = false;
  check('down to 40, and with nowhere to keep it all the same', g.fov() === 40 && store.get('webfpv.goggles.across.16:9') === '100');
  squeeze('right', 5);
  g.setScreen(GOGGLES_SCREENS['4:3']);
  check('another screen has a width of its own', g.fov() === 58 && g.screen().id === '4:3');
  g.setScreen(GOGGLES_SCREENS['16:9']);
  check('and the first one keeps what it was given', g.fov() === 100);
  check('any other button is the shell\'s, the size never is', log.includes('back') && !log.includes('larger') && !log.includes('smaller'));

  const seen = log.length;
  session.cbs[0](now, { session: new FakeSession(), getViewerPose: () => ({ views: EYES }), getPose: () => null });
  check('a frame of some other session is not ours to draw', log.length === seen);

  const turn = (state) => { session.visibilityState = state; session.dispatchEvent(new Event('visibilitychange')); };
  turn('visible-blurred');
  check('behind the headset\'s own fade while it opens is not leaving', !log.includes('blur'));
  turn('visible');
  now += 5000;
  session.frame(EYES);
  turn('visible');
  check('a change that leaves it visible says nothing', !log.includes('blur'));
  turn('visible-blurred');
  check('the headset\'s menu over it is said at once', log.at(-1) === 'blur');

  g.stop();
  check('stopped, it says so once and is down', log.filter((x) => x === 'end').length === 1 && !g.presenting());
  check('and everything it made is given back', gl.live() === 0, gl.live());
  const n = log.length;
  session.dispatchEvent(new Event('visibilitychange'));
  session.frame(EYES);
  g.stop();
  check('a late callback from it does nothing', log.length === n, log.slice(n));
}

console.log('the head');
{
  const r = rig();
  /* Turned by yaw, then pitch, then roll, as a head on a neck. */
  const turn = (yaw, pitch, roll) => {
    const [a, b, c] = [yaw, pitch, roll].map((d) => (d * Math.PI) / 360);
    const [sy, cy, sx, cx, sz, cz] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.sin(c), Math.cos(c)];
    r.session.pose = { transform: { orientation: {
      x: cy * sx * cz + sy * cx * sz, y: sy * cx * cz - cy * sx * sz, z: cy * cx * sz - sy * sx * cz, w: cy * cx * cz + sy * sx * sz,
    } } };
    r.session.frame(EYES);
  };
  const at = (yaw, pitch, roll) => {
    const l = r.g.look();
    return [l.yaw - (yaw * Math.PI) / 180, l.pitch - (pitch * Math.PI) / 180, l.roll - (roll * Math.PI) / 180].every((d) => Math.abs(d) < 1e-9);
  };
  await r.g.start();
  r.session.frame(EYES);
  check('not known until the headset says', r.g.look() === null);
  turn(30, 10, 0);
  check('straight ahead is where it was first', at(0, 0, 0), r.g.look());
  turn(50, -10, 15);
  check('then pan, tilt and roll from there', at(20, -20, 15), r.g.look());
  r.session.pose = null;
  r.session.frame(EYES);
  check('a frame with no pose keeps the last', at(20, -20, 15));
  r.g.recentre();
  check('recentred, only the roll is left', at(0, 0, 15), r.g.look());
  const blind = rig();
  blind.session.noRoom = true;
  await blind.g.start();
  blind.session.frame(EYES);
  check('a headset with no room to say it in still shows the screen', blind.g.presenting() && blind.g.look() === null);
}

console.log('a picture for each eye');
{
  const at = (x) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, 0, 1];
  const lens = (off) => [1.25, 0, 0, 0, 0, 1, 0, 0, off, 0.1, -1, -1, 0, 0, -0.2, 0];
  const real = [-1, 1].map((s) => ({
    name: s < 0 ? 'left' : 'right', projectionMatrix: lens(s * 0.2), transform: { matrix: at(s * 0.032), inverse: { matrix: at(-s * 0.032) } },
  }));
  let eyes = null;
  let draw = true;
  const r = rig({ deps: { onFrame: () => { eyes = r.g.eyes(); if (draw) { (eyes || [0]).forEach((e, k) => r.g.grab(k)); } } } });
  const { g, session } = r;
  const spin = (deg) => { const h = (deg * Math.PI) / 360; session.pose = { transform: { orientation: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) } } }; };
  const frame = () => { r.take(); session.frame(real); return r.take(); };
  const eyeMats = (c) => named(c, 'uniformMatrix4fv').filter((x) => x[1] === 'eye').map((x) => Array.from(x[3]));
  const like = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
  await g.start();
  frame();
  check('the flat screen asks for one', eyes === null && g.canvas() === g.screen());

  g.setMode('fpv3d');
  let c = frame();
  check('in 3D one from where each eye is, by the FPV camera\'s lens', same(eyes.map((e) => [e.matrix[12], e.projection]), [[-0.032, null], [0.032, null]]), eyes);
  check('kept apart, and each eye shown its own', named(c, 'texStorage2D').length === 1 && named(c, 'copyTexSubImage2D').length === 2);
  check('two of them cost the pixels of one', near(g.canvas().w * g.canvas().h * 2, 1280 * 720, 3000), g.canvas());
  check('on a screen infinitely far, the words at arm\'s length', like(eyeMats(c)[0], at(0)) && like(eyeMats(c)[1], at(0.032))
    && like(eyeMats(c)[2], at(0)) && like(eyeMats(c)[3], at(-0.032)));

  g.setMode('vr');
  spin(20);
  c = frame();
  check('around the pilot each eye has the headset\'s own lens', same(eyes.map((e) => e.projection), real.map((v) => v.projectionMatrix)));
  const [, , sx, sy, sz] = named(c, 'uniform3f')[0];
  const [, , ox, oy] = named(c, 'uniform2f')[0];
  const corner = (x, y) => [(1.25 * (x * sx + ox) + 0.2 * sz) / sz, ((y * sy + oy) - 0.1 * sz) / sz];
  check('and fills all it takes in', like([...corner(-1, -1), ...corner(1, 1)], [-1, -1, 1, 1]), [corner(-1, -1), corner(1, 1)]);
  check('kept without the smaller copies, which are for a screen', named(c, 'texStorage2D').length === 2
    && named(c, 'texStorage2D').every((x) => x[2] === 1) && named(c, 'generateMipmap').length <= 1, named(c, 'texStorage2D'));
  check('laid straight ahead when it is fresh', like(eyeMats(c)[0], at(0)));
  check('the tilt is the head\'s own, the pan from where it began', near(g.look().yaw, 0, 1e-9) && g.look().pitch === 0);
  draw = false;
  spin(30);
  c = frame();
  const m = eyeMats(c)[0];
  /* The head went 10 degrees left, so what was ahead is 10 to the right. */
  check('a frame not drawn stays in the room while the head turns', near(m[8] * -1, Math.sin((10 * Math.PI) / 180), 1e-6) && near(m[0], Math.cos((10 * Math.PI) / 180), 1e-6), m);
  now += 1000;
  draw = true;
  frame();
  check('the frames drawn are counted', Number.isInteger(g.rate()) && g.rate() >= 0);
  g.setMode('fpv');
  frame();
  check('and back to one', eyes === null);
  g.stop();
  check('both given back', r.gl.live() === 0, r.gl.live());
}

console.log('how sharp it is around the pilot');
{
  const layerFor = async (mode, sharp, native) => {
    const r = rig();
    if (native) { XRWebGLLayer.getNativeFramebufferScaleFactor = () => 1.3; }
    r.g.setMode(mode);
    if (sharp) { r.g.setSharp(sharp); }
    await r.g.start();
    return { size: r.g.canvas().w, factor: r.session.state.baseLayer.opts.framebufferScaleFactor };
  };
  check('as asked, and high unless asked', same([await layerFor('vr'), await layerFor('vr', 'normal')].map((x) => x.size), [1600, 1200]));
  check('the sharpest on the headset\'s own pixels', same(await layerFor('vr', 'max', true), { size: 2000, factor: 1.3 }));
  check('where it says how many', (await layerFor('vr', 'max')).factor === undefined);
  check('and no other', (await layerFor('vr', 'high', true)).factor === undefined && (await layerFor('fpv', 'max', true)).factor === undefined);
}

console.log('the way in, step by step');
{
  const steps = [];
  const r = rig({ deps: { note: (s) => steps.push(s) } });
  await r.g.start();
  r.session.frame(null);
  r.session.frame(EYES);
  check('each step is said, in order', same(steps, ['ask', 'session', 'compatible', 'layer', 'spaces', 'start', 'started', 'shown']), steps);
  check('and its frames are counted', same(r.g.counted, { asked: 2, blind: 1, shown: 1 }) && r.g.visibility() === 'visible', r.g.counted);
  r.g.stop();
  check('and the end', steps.at(-1) === 'end' && r.g.visibility() === '');
  const bad = [];
  const f = rig({ deps: { note: (s) => bad.push(s) }, xr: { requestSession: async () => { throw new Error('busy'); } } });
  await f.g.start().catch(() => {});
  check('or what went wrong', same(bad, ['ask', 'failed busy']), bad);
}

console.log('a headset that has to settle, or goes quiet');
{
  const steps = [];
  let warmed = 0;
  const r = rig({ deps: { settle: 3, warm: async () => { warmed = r.log.length; r.log.push('warm'); }, note: (s) => steps.push(s), onLost: () => r.log.push('lost') } });
  await r.g.start();
  check('the page warms up before the headset is asked', same(r.log, ['warm', 'request', 'start']) && warmed === 0, r.log);
  const frames = () => r.log.filter((x) => x === 'frame').length;
  r.session.frame(EYES);
  r.session.frame(EYES);
  check('the first frames are only the glass', frames() === 0 && r.g.counted.shown === 2);
  r.session.visibilityState = 'hidden';
  r.session.frame(EYES);
  r.session.visibilityState = 'visible';
  r.session.frame(EYES);
  r.session.frame(EYES);
  check('hidden in between starts the wait again', frames() === 0 && !r.g.calm());
  r.session.frame(EYES);
  check('and then the world runs', frames() === 1 && steps.includes('settled') && r.g.calm(), steps);

  const wakes = () => steps.filter((x) => x.startsWith('wake')).length;
  r.g.mind(1000);
  r.g.mind(2900);
  check('a second or two of quiet is let be', wakes() === 0);
  const before = r.session.state.baseLayer;
  r.g.mind(3000);
  check('longer is asked again, once, on new glass', wakes() === 1 && r.session.state.baseLayer !== before && r.session.cbs.length === 1);
  for (let i = 0; i < 7; i += 1) { r.session.frame(EYES); }
  check('and it flies on, one loop', frames() === 8 && r.session.cbs.length === 1, frames());
  r.session.visibilityState = 'hidden';
  r.g.mind(4000);
  r.g.mind(90000);
  check('hidden is not quiet', wakes() === 1);
  r.session.visibilityState = 'visible';
  for (let t = 91000; t < 97000; t += 500) { r.g.mind(t); }
  check('nor is it given up at once', r.g.presenting() && wakes() === 3, wakes());
  for (let t = 97000; t < 101000; t += 500) { r.g.mind(t); }
  check('three tries and it is ended, and said', !r.g.presenting() && r.log.includes('lost') && r.log.at(-1) === 'end', r.log.slice(-3));
  r.g.mind(200000);
  check('and nothing is minded after', wakes() === 4 && !r.g.calm(), wakes());

  const slow = rig({ deps: { settle: 3 } });
  await slow.g.start();
  slow.session.visibilityState = 'hidden';
  slow.session.frame(EYES);
  now += 9000;
  slow.session.visibilityState = 'visible-blurred';
  slow.session.frame(EYES);
  slow.session.visibilityState = 'visible';
  for (let i = 0; i < 4; i += 1) { slow.session.frame(EYES); }
  check('however long it took to open, that is not a pause', !slow.log.includes('blur') && slow.log.includes('frame'), slow.log);
  slow.session.visibilityState = 'visible-blurred';
  slow.session.dispatchEvent(new Event('visibilitychange'));
  slow.session.frame(EYES);
  check('and from then on it is one', slow.log.includes('blur'), slow.log);
  slow.g.stop();

  const s = rig({ deps: { settle: 1000 } });
  await s.g.start();
  for (let i = 0; i < 260; i += 1) { s.session.frame(EYES); }
  check('a slow headset is not waited for longer than three seconds', s.log.includes('frame'));
  s.g.stop();
}

console.log('and a second one');
{
  const second = new FakeSession();
  const queue = [];
  let held = null;
  let blurs = 0;
  const r = rig({ xr: { requestSession: async () => queue.shift() }, deps: { onStart: (s) => { held = s; }, onBlur: () => { blurs += 1; } } });
  queue.push(r.session, second);
  await r.g.start();
  const p = pair();
  p.right.axes[2] = 1;
  r.session.inputSources = p.sources;
  r.session.frame(EYES);
  check('the shell is handed the controllers', held.active() && held.sample().roll === 1);
  r.g.stop();
  check('which let go when it ends', !held.active() && held.sample().roll === 0);
  await r.g.start();
  r.take();
  second.frame(EYES);
  check('the words are drawn afresh for it, though none has changed', named(r.take(), 'texImage2D').length === 1);
  second.visibilityState = 'hidden';
  second.dispatchEvent(new Event('visibilitychange'));
  now += 1000;
  second.frame(EYES);
  check('covered while it opens, nothing is said yet', blurs === 0);
  now += 4000;
  second.frame(EYES);
  second.frame(EYES);
  check('still covered when that is over, it is, once', blurs === 1);
}

console.log('the ways it goes wrong');
{
  const threw = async (g) => g.start().then(() => null, (e) => e.message);
  let r = rig({ xr: { requestSession: async () => { throw new Error('refused'); } } });
  check('refused, it says what the browser said', await threw(r.g) === 'refused' && !r.g.presenting());
  check('and can be asked again', await threw(r.g) === 'refused');

  r = rig();
  r.session.spaceFails = true;
  check('half started, the session is closed and not left up', await threw(r.g) === 'no space' && r.session.ends === 1 && !r.log.includes('end'));
  r = rig();
  r.gl.link = false;
  check('a shader the driver will not take is named, and closes it', /goggles shader: why/.test(await threw(r.g)) && r.session.ends === 1);

  r = rig();
  r.gl.makeXRCompatible = async () => { await r.session.end(); };
  check('left while it was starting: no session, no fault and no start', await threw(r.g) === null && !r.g.presenting() && !r.log.includes('start'), r.log);
  r = rig();
  r.gl.makeXRCompatible = async () => { await r.session.end(); throw new Error('gone'); };
  check('the same when the browser then throws', await threw(r.g) === null && !r.g.presenting() && r.session.ends === 1);

  let rr = null;
  rr = rig({ deps: { onStart: () => { throw new Error('shell'); } } });
  check('a shell that throws on the way in is not left parked', await threw(rr.g) === 'shell' && !rr.g.presenting() && rr.log.includes('end') && rr.gl.live() === 0);

  rr = rig({ deps: { onFrame: () => rr.g.stop() } });
  await rr.g.start();
  rr.take();
  rr.session.frame(EYES);
  check('a frame that ends the session is not drawn', !rr.g.presenting() && named(rr.take(), 'drawArrays').length === 0);

  rr = rig({ deps: { onFrame: () => { throw new Error('fault'); } } });
  await rr.g.start();
  try { rr.session.frame(EYES); } catch (e) { /* As the browser reports it. */ }
  check('a frame that throws does not stop the next', rr.session.cbs.length === 1);
  rr.session.end = async () => { throw new Error('already ended'); };
  rr.g.stop();
  await new Promise((done) => { setTimeout(done, 0); });
  check('a session that will not end is not an unhandled fault', true);

  r = rig();
  setGlobal('XRWebGLLayer', class { constructor() { this.framebuffer = 'glass'; } });
  await r.g.start();
  check('a browser with no foveation to turn off starts all the same', r.g.presenting()
    && !('fixedFoveation' in r.session.state.baseLayer));

  for (const [kept, want] of [['75', 75], ['40', 40], ['100', 100], ['7', 65], ['900', 65], ['wide', 65], [null, 65]]) {
    store.clear();
    if (kept !== null) { store.set('webfpv.goggles.across.16:9', kept); }
    check(`a kept size of ${kept} is ${want}`, rig().g.fov() === want);
  }
  storeThrows = true;
  check('and none to be read is the usual one', rig().g.fov() === 65);
  storeThrows = false;
}

console.log(`\n${failed ? `${failed} FAILED, ` : ''}${passed} passed`);
process.exit(failed ? 1 : 0);
