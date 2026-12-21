/*
 * flythrough.js: a camera flown along a timed line, captured frame by frame.
 *
 * Local fork tool, loaded by boot.js only when the address carries fly=1 (and
 * the page was not opened from the track builder, whose Fly this track button
 * carries the same parameter). It never touches the plant: the craft stays
 * parked on its pad and only the harness camera (__setCam in main.js) moves.
 *
 * What it does once the world is built and the shell is in flight:
 *   - pins the canvas to a 4:3 frame (960 x 720 CSS pixels) and hides every
 *     overlay,
 *   - fetches /tools/route.json, an array of [x, y, z, t] in document metres
 *     (x east, y north, z up) with t in seconds; a point may carry two more
 *     values, [x, y, z, t, yawDeg, elevDeg]: the way the lens faces there
 *     (see routeLook and the look keys below),
 *   - builds a centripetal Catmull-Rom spline through the points and a
 *     monotone cubic from t to distance along it, so the camera is at each
 *     point at its t and its speed has no steps,
 *   - poses the camera for any t as a PURE FUNCTION of t: heading towards a
 *     point a short way ahead on the line (averaged over a small window),
 *     the airframe banked as a coordinated turn needs and pitched as its
 *     speed needs, and the camera tilted up on that airframe,
 *   - for frame n sets the pose for from + n / fps, waits for the shell to
 *     draw that pose, copies the canvas in the same task as the draw (the
 *     drawing buffer is not preserved), and POSTs it as a JPEG to
 *     /capture/sim_<milliseconds>.jpg on the local server. Nothing is paced
 *     by the wall clock.
 *
 * Address options: fly=1, from=<s>, to=<s>, fps=<n, 30>, look=<url>, still=<s> (one pose,
 * no upload), route=<url>, tilt=<deg, 25>, bank=<gain, 0.4>, ahead=<m, 1.4>,
 * fov=<vertical deg, 138>, fish=<0..80, 42>, size=<width, 960>.
 * The lens (fov 138, fish 42: about 134 degrees across, 108 up and down, with the mild barrel of the pilot's analog
 * camera) was set in fix round 1 by laying stills beside race DVR frames at known places: the two rings in line at
 * 55.95, the square and the door behind it at 28.6 to 29.1, the bookshelf aisle at 63.3. It is an estimate.
 * window.__fly: { ready (a promise), isReady, pose(t), grab(), capture(from,
 * to, fps), stop(), route, t0, t1, info() }.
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

import { MICRO_SCALE } from '../configs/airframes.js';

/* Read at once: ui.js takes fly=1 out of the address as soon as it has it. */
const Q = new URLSearchParams(window.location.search);
const num = (k, d) => {
  const v = Q.get(k);
  const n = v === null || v === '' ? NaN : Number(v);
  return Number.isFinite(n) ? n : d;
};

const OPT = {
  from: num('from', NaN),
  to: num('to', NaN),
  fps: Math.max(1, Math.min(120, num('fps', 30))),
  still: num('still', NaN),
  route: Q.get('route') || '/tools/route.json',
  look: Q.get('look') || '/tools/look.json',
  tiltDeg: num('tilt', 25),
  bank: num('bank', 0.4),
  ahead: Math.max(0.2, num('ahead', 1.4)),
  fov: Math.max(40, Math.min(140, num('fov', 138))),
  fish: Math.max(0, Math.min(80, num('fish', 42))),
  w: Math.max(160, Math.min(1920, Math.round(num('size', 960) / 4) * 4)),
};
OPT.h = Math.round((OPT.w * 3) / 4);

const G = 9.81;
const DEG = Math.PI / 180;
/* Half widths, in seconds, of the stateless smoothing windows. */
const HEAD_WIN = 0.18;
const TURN_WIN = 0.2;
const BANK_WIN = 0.22;
const SPEED_WIN = 0.6;
const MAX_BANK = 35 * DEG;
const MAX_PITCH = 38 * DEG;
const DOC_SEAT = 'webfpv.trackbuilder.autosave.micro.v1';

/* ---- the frame: 4:3, before the shell sizes its renderer ---- */

/* shell.resize() reads window.innerWidth and innerHeight and nothing else, so
 * answering those is the whole of pinning the frame, with no edit to the
 * shell. The stylesheet rule keeps the canvas that size on the page. */
function pinFrame() {
  try {
    Object.defineProperty(window, 'innerWidth', { configurable: true, get: () => OPT.w });
    Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => OPT.h });
  } catch (e) {
    console.warn('flythrough: could not pin the frame size', e);
  }
  const st = document.createElement('style');
  st.id = 'fly-style';
  st.textContent = `#view{width:${OPT.w}px !important;height:${OPT.h}px !important;inset:0 auto auto 0 !important}`
    + 'html,body{background:#000 !important}'
    + '#fly-progress{position:fixed;left:6px;bottom:4px;z-index:2147483647;font:11px/1.2 ui-monospace,Menlo,monospace;'
    + 'color:#fff;background:rgba(0,0,0,.55);padding:2px 5px;border-radius:3px;pointer-events:none;visibility:visible !important}';
  document.head.appendChild(st);
  window.dispatchEvent(new Event('resize'));
}

function hideOverlays() {
  const st = document.createElement('style');
  st.id = 'fly-hide';
  st.textContent = 'body > *:not(#view):not(#fly-progress){visibility:hidden !important}'
    + 'body > *:not(#view):not(#fly-progress) *{visibility:hidden !important}';
  document.head.appendChild(st);
}

let progressEl = null;
function progress(text) {
  if (!progressEl) {
    progressEl = document.createElement('div');
    progressEl.id = 'fly-progress';
    document.body.appendChild(progressEl);
  }
  progressEl.textContent = text;
}

/* ---- the line ---- */

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => {
  const l = len(a);
  return l > 1e-9 ? mul(a, 1 / l) : [1, 0, 0];
};
const clamp = (v, lo, hi) => (v < lo ? lo : (v > hi ? hi : v));

/* One centripetal Catmull-Rom span between p1 and p2 (Barry and Goldman). */
function catmull(p0, p1, p2, p3, u) {
  const knot = (a, b) => Math.max(1e-4, Math.sqrt(len(sub(b, a))));
  const t0 = 0;
  const t1 = t0 + knot(p0, p1);
  const t2 = t1 + knot(p1, p2);
  const t3 = t2 + knot(p2, p3);
  const t = t1 + (t2 - t1) * u;
  const mix = (a, b, ta, tb) => add(mul(a, (tb - t) / (tb - ta)), mul(b, (t - ta) / (tb - ta)));
  const a1 = mix(p0, p1, t0, t1);
  const a2 = mix(p1, p2, t1, t2);
  const a3 = mix(p2, p3, t2, t3);
  const b1 = mix(a1, a2, t0, t2);
  const b2 = mix(a2, a3, t1, t3);
  return mix(b1, b2, t1, t2);
}

/*
 * The line as a table of points every few centimetres with the distance run
 * at each, the distance at each route point, and a monotone cubic (Fritsch
 * and Carlson) from t to distance through those. Positions are then read by
 * distance, so the camera's speed is continuous through the route's points
 * and it never runs backwards.
 */
function buildLine(route) {
  const P = route.map((r) => [r[0], r[1], r[2]]);
  const T = route.map((r) => r[3]);
  const n = P.length;
  const SUB = 24;
  const pts = [];
  const dist = [];
  const knotS = [0];
  let run = 0;
  for (let i = 0; i < n - 1; i += 1) {
    const p0 = i > 0 ? P[i - 1] : add(P[0], sub(P[0], P[1]));
    const p3 = i + 2 < n ? P[i + 2] : add(P[n - 1], sub(P[n - 1], P[n - 2]));
    for (let k = 0; k < SUB; k += 1) {
      const p = catmull(p0, P[i], P[i + 1], p3, k / SUB);
      /* The first sub-step of a span is the route point the last span ended on, and that step is already in
       * `run` (added below): adding it again here ran the camera at half speed for a sub-step at every point. */
      if (pts.length && k > 0) {
        run += len(sub(p, pts[pts.length - 1]));
      }
      pts.push(p);
      dist.push(run);
    }
    run += len(sub(P[i + 1], pts[pts.length - 1]));
    knotS.push(run);
    if (i === n - 2) {
      pts.push(P[n - 1]);
      dist.push(run);
    }
  }
  /* Monotone tangents of distance against t. */
  const d = [];
  const m = [];
  for (let i = 0; i < n - 1; i += 1) {
    d.push((knotS[i + 1] - knotS[i]) / (T[i + 1] - T[i]));
  }
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i += 1) {
    m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  }
  const total = run;
  function sAt(t) {
    if (t <= T[0]) {
      return 0;
    }
    if (t >= T[n - 1]) {
      return total;
    }
    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (T[mid] <= t) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    const h = T[hi] - T[lo];
    const u = (t - T[lo]) / h;
    const u2 = u * u;
    const u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * knotS[lo] + (u3 - 2 * u2 + u) * h * m[lo]
      + (-2 * u3 + 3 * u2) * knotS[hi] + (u3 - u2) * h * m[hi];
  }
  function atS(s) {
    if (s <= 0) {
      /* Run on straight past either end, so the look ahead has somewhere to
       * look on the last metre. */
      return add(pts[0], mul(unit(sub(pts[0], pts[1])), -s));
    }
    if (s >= total) {
      const e = pts.length - 1;
      return add(pts[e], mul(unit(sub(pts[e], pts[e - 1])), s - total));
    }
    let lo = 0;
    let hi = dist.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (dist[mid] <= s) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    const span = dist[hi] - dist[lo];
    const u = span > 1e-9 ? (s - dist[lo]) / span : 0;
    return add(mul(pts[lo], 1 - u), mul(pts[hi], u));
  }
  /* The speed the line is mostly flown at: the level pitch is hung on it. */
  const speeds = d.slice().sort((a, b) => a - b);
  const cruise = speeds[Math.floor(speeds.length * 0.6)] || 4;
  return { t0: T[0], t1: T[n - 1], total, sAt, atS, at: (t) => atS(sAt(t)), cruise };
}

/* Unit heading (flat) and climb angle towards the line a short way ahead. */
function aimAt(line, t) {
  const s = line.sAt(clamp(t, line.t0, line.t1));
  const dv = sub(line.atS(s + OPT.ahead), line.atS(s));
  const flat = Math.hypot(dv[0], dv[1]);
  return flat > 1e-6 ? [dv[0] / flat, dv[1] / flat, Math.atan2(dv[2], flat)] : [0, 0, dv[2] > 0 ? 1.2 : -1.2];
}

/* The same, averaged over a small window either side of t. */
function headingAt(line, t) {
  let x = 0;
  let y = 0;
  let rise = 0;
  const N = 5;
  for (let i = 0; i < N; i += 1) {
    const a = aimAt(line, t + ((i / (N - 1)) * 2 - 1) * HEAD_WIN);
    x += a[0];
    y += a[1];
    rise += a[2];
  }
  const l = Math.hypot(x, y);
  return l > 1e-6 ? [x / l, y / l, rise / N] : [1, 0, rise / N];
}

/* Speed along the line, over a window wide enough to ride out the steps in
 * a hand timed route. */
function speedAt(line, t) {
  const a = clamp(t - SPEED_WIN, line.t0, line.t1);
  const b = clamp(t + SPEED_WIN, line.t0, line.t1);
  return b > a ? (line.sAt(b) - line.sAt(a)) / (b - a) : 0;
}

/* The bank a coordinated turn at this speed and turn rate needs. */
function bankRaw(line, t) {
  const a = headingAt(line, t - TURN_WIN);
  const b = headingAt(line, t + TURN_WIN);
  const turn = Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]) / (2 * TURN_WIN);
  return clamp(Math.atan2(speedAt(line, t) * turn, G) * OPT.bank, -MAX_BANK, MAX_BANK);
}

/*
 * Look keys (fix round 2): /tools/look.json (look=<url>), optional. An array of runs, each run an array of
 * [t, yawDeg, elevDeg] with t increasing. yawDeg is the way the lens faces at t, in document axes (0 = +x,
 * 90 = +y); elevDeg (default 0) is how far the lens axis is above the horizon. A racing quad does not always look
 * where it is going: it backs away from a gate facing it, slides sideways through a hairpin, flips round before
 * its path does. Inside a run the look is interpolated between keys; LOOK_RAMP seconds before its first and after
 * its last key it blends from and to the line's own heading. No file, or an empty one: every pose is as before.
 */
const LOOK_RAMP = 0.3;
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function buildLook(raw) {
  const runs = [];
  (Array.isArray(raw) ? raw : []).forEach((r) => {
    const run = [];
    (Array.isArray(r) ? r : []).forEach((k) => {
      if (!Array.isArray(k) || !Number.isFinite(k[0]) || !Number.isFinite(k[1])) {
        return;
      }
      const key = { t: k[0], yaw: k[1] * DEG, elev: (Number.isFinite(k[2]) ? k[2] : 0) * DEG };
      if (run.length) {
        const prev = run[run.length - 1];
        if (!(key.t > prev.t)) {
          return;
        }
        key.yaw = prev.yaw + wrapPi(key.yaw - prev.yaw);
      }
      run.push(key);
    });
    if (run.length) {
      lookSlopes(run);
      runs.push(run);
    }
  });
  return runs;
}

/* Slopes for the cubic through a run's keys: monotone (Fritsch and Carlson's harmonic mean), so the lens never
 * swings past a key and back, and flat at both ends, where the run blends into the line's own heading. */
function lookSlopes(run) {
  ['yaw', 'elev'].forEach((f) => {
    const n = run.length;
    const d = [];
    for (let i = 0; i < n - 1; i += 1) {
      d.push((run[i + 1][f] - run[i][f]) / (run[i + 1].t - run[i].t));
    }
    for (let i = 0; i < n; i += 1) {
      let m = 0;
      if (i > 0 && i < n - 1 && d[i - 1] * d[i] > 0) {
        m = (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
      }
      run[i][`m${f}`] = m;
    }
  });
}

/*
 * Look data carried by the route itself (fix round 4): a route point may be [x, y, z, t, yawDeg, elevDeg]. The two
 * extra values mean what a look key's do (the way the lens faces at t, document axes, and how far it is above the
 * horizon; elevDeg may be left out). Neighbouring points that carry them make one run; a point without them ends
 * the run, and the lens goes back to the line's own heading there. Points with four values are what they always
 * were, so a route with no fifth value is flown exactly as before.
 */
function routeLook(route) {
  const runs = [];
  let run = null;
  route.forEach((r) => {
    if (r.length >= 5 && Number.isFinite(r[4])) {
      if (!run) {
        run = [];
        runs.push(run);
      }
      run.push([r[3], r[4], Number.isFinite(r[5]) ? r[5] : 0]);
    } else {
      run = null;
    }
  });
  return runs;
}
function lookAt(runs, t) {
  let best = null;
  for (let q = 0; q < runs.length; q += 1) {
    const run = runs[q];
    const a = run[0];
    const b = run[run.length - 1];
    if (t < a.t - LOOK_RAMP || t > b.t + LOOK_RAMP) {
      continue;
    }
    let w = 1;
    let yaw = a.yaw;
    let elev = a.elev;
    if (t < a.t) {
      w = 1 - (a.t - t) / LOOK_RAMP;
    } else if (t > b.t) {
      w = 1 - (t - b.t) / LOOK_RAMP;
      yaw = b.yaw;
      elev = b.elev;
    } else {
      for (let i = 0; i < run.length - 1; i += 1) {
        if (t >= run[i].t && t <= run[i + 1].t) {
          /* A cubic through the keys with the slopes lookSlopes gave them, so the lens has no step in its turn
           * rate at a key (fix round 4; it was a straight line from key to key, which showed as a jerk). */
          const h = run[i + 1].t - run[i].t;
          const u = (t - run[i].t) / h;
          const u2 = u * u;
          const u3 = u2 * u;
          const h00 = 2 * u3 - 3 * u2 + 1;
          const h10 = u3 - 2 * u2 + u;
          const h01 = -2 * u3 + 3 * u2;
          const h11 = u3 - u2;
          yaw = h00 * run[i].yaw + h10 * h * run[i].myaw + h01 * run[i + 1].yaw + h11 * h * run[i + 1].myaw;
          elev = h00 * run[i].elev + h10 * h * run[i].melev + h01 * run[i + 1].elev + h11 * h * run[i + 1].melev;
          break;
        }
      }
    }
    w = w * w * (3 - 2 * w);
    if (!best || w > best.w) {
      best = { w, yaw, elev };
    }
  }
  return best;
}

/*
 * The camera for time t, in document axes (z up): eye, forward, up. A pure
 * function of t, so any frame can be drawn on its own.
 *
 * The route's times are read off a video by hand, so its second derivative
 * is noise and the attitude is not taken from it. Instead:
 *   - heading is towards the line a short way ahead, averaged,
 *   - bank is what a coordinated turn needs at the (wide window) speed and
 *     the heading's turn rate, positive to the left, averaged again,
 *   - nose down pitch is what holds that speed against drag, with the drag
 *     constant set so that at the line's cruising speed the pitch equals the
 *     camera's uptilt. That is how a pilot sets the tilt: at pace the lens
 *     looks level and the horizon sits mid frame, and slowing down lifts the
 *     view towards the ceiling.
 * The camera is tilted up on that airframe, so a bank also swings the view
 * the way an uptilted camera's does.
 */
function cameraAt(line, t) {
  const tt = clamp(t, line.t0, line.t1);
  const s = line.sAt(tt);
  const eye = line.atS(s);
  const hd = headingAt(line, tt);
  const look = state.look && state.look.length ? lookAt(state.look, tt) : null;
  const lw = look ? look.w : 0;
  let h = [hd[0], hd[1], 0];
  if (look) {
    const a0 = Math.atan2(hd[1], hd[0]);
    const a = a0 + lw * wrapPi(look.yaw - a0);
    h = [Math.cos(a), Math.sin(a), 0];
  }
  const left = [-h[1], h[0], 0];
  const up = [0, 0, 1];
  const tilt = OPT.tiltDeg * DEG;
  const speed = speedAt(line, tt);
  const drag = (G * Math.tan(tilt)) / Math.max(0.5, line.cruise);
  /* Under a look key the airframe's pitch is not known from the line (it may be flying backwards): the key's
   * elevation is the lens axis itself. */
  const pitch = clamp(Math.atan2(drag * speed, G), 0, MAX_PITCH) * (1 - lw);
  let bank = 0;
  const N = 5;
  for (let i = 0; i < N; i += 1) {
    bank += bankRaw(line, tt + ((i / (N - 1)) * 2 - 1) * BANK_WIN) / N;
  }
  /* The camera is fixed to the airframe; a fifth of the line's climb or dive stands in for the pitch a pilot
   * holds into it (half was too much: a dive stared at the floor where the DVR stays level, 34.3 to 34.9). */
  bank *= 1 - 0.5 * lw;
  const camTilt = (tilt + 0.2 * clamp(hd[2], -40 * DEG, 40 * DEG)) * (1 - lw) + (look ? lw * look.elev : 0);
  const fb = add(mul(h, Math.cos(pitch)), mul(up, -Math.sin(pitch)));
  const ub0 = add(mul(up, Math.cos(pitch)), mul(h, Math.sin(pitch)));
  const ub = add(mul(ub0, Math.cos(bank)), mul(left, Math.sin(bank)));
  const fc = unit(add(mul(fb, Math.cos(camTilt)), mul(ub, Math.sin(camTilt))));
  const uc = unit(add(mul(ub, Math.cos(camTilt)), mul(fb, -Math.sin(camTilt))));
  return {
    t: tt, s, eye, fwd: fc, up: uc, speed, pitchDeg: pitch / DEG, bankDeg: bank / DEG,
  };
}

/* ---- document axes to the scene's ---- */

function docFrame() {
  let doc = null;
  try {
    doc = JSON.parse(localStorage.getItem(DOC_SEAT) || 'null');
  } catch (e) {
    doc = null;
  }
  const f = (doc && doc.field) || {};
  const micro = !doc || !doc.trackClass || doc.trackClass === 'micro';
  return {
    w: Number(f.width) || 0, d: Number(f.depth) || 0, k: micro ? MICRO_SCALE : 1, found: Boolean(doc && doc.field),
  };
}

/* ---- the run ---- */

const state = {
  line: null, look: null, frame: null, ready: false, busy: false, stop: false, last: null, sent: 0, failed: 0,
};
let grabCanvas = null;
let waiting = null;

/* Called by main.js straight after the draw, in the same task, which is the
 * only moment the drawing buffer can be read. */
function onDrawn(canvas) {
  if (!waiting) {
    return;
  }
  const done = waiting;
  waiting = null;
  if (done.copy) {
    if (!grabCanvas) {
      grabCanvas = document.createElement('canvas');
      grabCanvas.width = OPT.w;
      grabCanvas.height = OPT.h;
    }
    const g = grabCanvas.getContext('2d');
    g.drawImage(canvas, 0, 0, OPT.w, OPT.h);
  }
  done.resolve({ w: canvas.width, h: canvas.height });
}

function drawn(copy) {
  return new Promise((resolve) => {
    waiting = { resolve, copy };
  });
}

function setPose(t) {
  const c = cameraAt(state.line, t);
  const fr = state.frame;
  const toScene = (p) => [(p[0] - fr.w / 2) * fr.k, p[2] * fr.k, -(p[1] - fr.d / 2) * fr.k];
  const dir = (v) => [v[0], v[2], -v[1]];
  const e = toScene(c.eye);
  const f = dir(c.fwd);
  const u = dir(c.up);
  /* __setCam aims with the world's up and then rolls about the view axis, so
   * the roll is the angle from that level up to the one wanted. */
  let right = cross(f, [0, 1, 0]);
  right = len(right) > 1e-6 ? unit(right) : [1, 0, 0];
  const up0 = cross(right, f);
  const roll = Math.atan2(-dot(u, right), dot(u, up0));
  window.__setCam(e[0], e[1], e[2], e[0] + f[0], e[1] + f[1], e[2] + f[2], roll, OPT.fov, OPT.fish);
  state.last = {
    t: c.t, doc: c.eye, scene: e, rollDeg: roll / DEG, speed: c.speed, pitchDeg: c.pitchDeg, bankDeg: c.bankDeg,
  };
  return state.last;
}

/* NOT canvas.toBlob: its callback is starved in a page that is not the front tab (about one frame every two
 * seconds, measured in round 1), and a capture must not depend on which tab is in front. toDataURL is synchronous. */
const blobOf = (canvas) => {
  const url = canvas.toDataURL('image/jpeg', 0.85);
  const bin = atob(url.slice(url.indexOf(',') + 1));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return Promise.resolve(new Blob([bytes], { type: 'image/jpeg' }));
};

const frameName = (t) => `sim_${String(Math.round(t * 1000)).padStart(7, '0')}.jpg`;

async function capture(from, to, fps) {
  if (state.busy) {
    throw new Error('flythrough: a capture is already running');
  }
  state.busy = true;
  state.stop = false;
  const a = Number.isFinite(from) ? from : state.line.t0;
  const b = Number.isFinite(to) ? to : state.line.t1;
  const rate = fps || OPT.fps;
  const count = Math.max(1, Math.floor((b - a) * rate + 1e-6) + 1);
  const began = performance.now();
  try {
    for (let n = 0; n < count && !state.stop; n += 1) {
      const t = a + n / rate;
      setPose(t);
      /* One frame to settle anything that follows the camera a frame late
       * (shadow fit, culling), then the one that is kept. */
      if (n === 0) {
        await drawn(false);
        await drawn(false);
      }
      await drawn(true);
      const blob = await blobOf(grabCanvas);
      let ok = false;
      for (let attempt = 0; attempt < 3 && !ok; attempt += 1) {
        try {
          const res = await fetch(`/capture/${frameName(t)}`, {
            method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob,
          });
          ok = res.ok;
        } catch (e) {
          ok = false;
        }
      }
      if (ok) {
        state.sent += 1;
      } else {
        state.failed += 1;
      }
      const el = (performance.now() - began) / 1000;
      const left = (el / (n + 1)) * (count - n - 1);
      progress(`fly ${n + 1}/${count}  t ${t.toFixed(2)}  ${el.toFixed(0)}s, ${left.toFixed(0)}s left`
        + (state.failed ? `  ${state.failed} FAILED` : ''));
    }
    progress(`fly ${state.stop ? 'stopped' : 'done'}: ${state.sent} frames sent`
      + (state.failed ? `, ${state.failed} FAILED` : ''));
  } finally {
    state.busy = false;
  }
  return { sent: state.sent, failed: state.failed, frames: count };
}

const sleep = (ms) => new Promise((r) => {
  setTimeout(r, ms);
});

async function untilFlying() {
  let titleSince = 0;
  for (;;) {
    if (window.__shellReady && typeof window.__setCam === 'function' && window.__mode === 'flight') {
      return;
    }
    /* fly=1 already takes a linked map to the grid. If the shell is still on
     * its title after a while, press Fly for it. */
    if (window.__shellReady && window.__mode === 'title' && window.__ui) {
      titleSince += 1;
      if (titleSince === 30 || titleSince === 80) {
        try {
          window.__ui.act('fly');
        } catch (e) {
          console.warn('flythrough: could not press Fly', e);
        }
      }
    }
    await sleep(200);
  }
}

async function start() {
  progress('fly: loading the world');
  const res = await fetch(OPT.route, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`flythrough: ${OPT.route} answered ${res.status}`);
  }
  const route = await res.json();
  if (!Array.isArray(route) || route.length < 2) {
    throw new Error('flythrough: the route needs at least two [x, y, z, t] points');
  }
  for (let i = 0; i < route.length; i += 1) {
    const r = route[i];
    if (!Array.isArray(r) || r.length < 4 || !r.slice(0, 4).every(Number.isFinite) || (i > 0 && r[3] <= route[i - 1][3])) {
      throw new Error(`flythrough: route point ${i} is not [x, y, z, t] with t increasing`);
    }
  }
  state.line = buildLine(route);
  let lookRaw = [];
  try {
    const lr = await fetch(OPT.look, { cache: 'no-store' });
    if (lr.ok) {
      const lj = await lr.json();
      lookRaw = Array.isArray(lj) ? lj : [];
    }
  } catch (e) {
    lookRaw = [];
  }
  state.look = buildLook(routeLook(route).concat(lookRaw));
  api.route = route;
  api.t0 = state.line.t0;
  api.t1 = state.line.t1;
  await untilFlying();
  state.frame = docFrame();
  if (!state.frame.found) {
    console.warn('flythrough: no document in the autosave seat; the route is placed about the origin');
  }
  window.__onFrameDrawn = onDrawn;
  /* No gate is the next one: the craft is parked, and the glow would sit
   * on the first gate for the whole film. */
  if (typeof window.__gateGlow === 'function') {
    window.__gateGlow(-1, -1);
  }
  hideOverlays();
  window.dispatchEvent(new Event('resize'));
  setPose(Number.isFinite(OPT.still) ? OPT.still : (Number.isFinite(OPT.from) ? OPT.from : state.line.t0));
  await drawn(false);
  state.ready = true;
  api.isReady = true;
  if (Number.isFinite(OPT.still)) {
    progress(`fly still t ${state.last.t.toFixed(2)}`);
    return;
  }
  await capture(OPT.from, OPT.to, OPT.fps);
}

const api = {
  isReady: false,
  ready: null,
  route: null,
  t0: NaN,
  t1: NaN,
  opt: OPT,
  /* Put the camera at time t and resolve once that pose has been drawn. */
  async pose(t) {
    if (!state.ready) {
      await api.ready;
    }
    const p = setPose(t);
    progress(`fly still t ${p.t.toFixed(2)}`);
    await drawn(false);
    return p;
  },
  /* The current pose as a JPEG data URL, copied in the task of its draw. */
  async grab() {
    await drawn(true);
    return grabCanvas.toDataURL('image/jpeg', 0.85);
  },
  /* Where the line is at time t, in document metres, without drawing anything (tools/fly_race.js). */
  eye: (t) => (state.line ? state.line.at(t) : null),
  capture,
  stop() {
    state.stop = true;
  },
  info: () => ({
    ...state.last, ready: state.ready, busy: state.busy, sent: state.sent, failed: state.failed,
    lengthM: state.line ? state.line.total : 0, cruise: state.line ? state.line.cruise : 0, frame: state.frame,
  }),
};

/* The builder's Fly this track carries fly=1 too, and that is a pilot asking
 * to fly, not a capture. */
const fromBuilder = /\/trackbuilder\//.test(document.referrer || '');
if (!fromBuilder) {
  pinFrame();
  window.__fly = api;
  api.ready = start().then(() => true, (e) => {
    console.error(e);
    progress(String(e.message || e));
    return false;
  });
  /* pose() waits on this, and a still must not wait for a whole capture. */
  const whole = api.ready;
  api.done = whole;
  api.ready = (async () => {
    while (!state.ready) {
      if (await Promise.race([whole.then((ok) => !ok), sleep(100).then(() => false)])) {
        return false;
      }
    }
    return true;
  })();
}
