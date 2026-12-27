/*
 * rounds.js: MDC fork (mdc/notes/CONTRACT.md 10). The heats of a real race,
 * flown again: every pilot of a heat as a ghost on one race clock.
 *
 * WHAT A ROUND GHOST IS. Not a recording, a RECIPE: the reference pilot's
 * line (the two laps that ship with the track as its first ghost, lap one
 * from the standing start and lap two at speed), flown so that the pilot is
 * where the measurements say at the moments they say. Where it is between
 * them is the reference pilot's line and nobody else's, and every screen
 * that shows one says so.
 *
 * GATE BY GATE (the set that ships). The set has the gate readings of the
 * live stream (gates.json): a pilot is at every station of every lap at the
 * moment the stream shows, on the race timer's clock, sits on the floor
 * where they crashed until they took off again, goes back for a gate they
 * flew twice, and stays down where their race ended: GateFlight below.
 *
 * LAP TIMES ONLY (a set built without readings, or a seat whose readings do
 * not load). The race timer's holeshot (start signal to the first crossing
 * of the timing gate) and lap times are then all that is known: each lap is
 * the reference lap at whatever constant speed makes it last what the timer
 * said. A pilot whose own video has been turned into a ghost
 * (mdc/tools/ROUNDS.md) brings those laps instead, and is marked.
 *
 * Nothing here draws or touches the shell: main.js owns the rigs and the
 * clock, ui.js the menu. This file reads the two data files, builds the
 * heat's pack, and answers "where is this pilot at t" and "who is ahead
 * at this gate".
 *
 * The few words a seat's line needs come from src/mdc/rondas.js, in the
 * language of the simulator.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */

import { rondaTexto } from '../mdc/rondas.js';

export const ROUNDS_SET = /^[a-z0-9-]{1,24}$/;
const NAME = /^[A-Za-z0-9 ._-]{1,24}$/;
const COLOR = /^#[0-9a-f]{6}$/i;
const MAX_HEATS = 96;
const MAX_SEATS = 8;
const MAX_LAPS = 60;
const MAX_MS = 600000;
/* A start entry the timer does not have: the middle of the ones it has. */
export const HOLESHOT_GUESS_MS = 1900;
/* A holeshot longer than this was a pilot who did not leave at the tone:
 * the ghost waits on its pad and leaves late, rather than creeping. */
const HOLESHOT_FLOWN_MS = 4000;
const HOLESHOT_LEG_MS = 1800;

const FLOOR = 1;
const DIM = 2;
/* A fall to the floor, a take off, the turn of the nose when going back. */
const FALL_MS = 600;
const RISE_MS = 500;
const TURN_MS = 250;
const MISS_MS = 700;

function ms(v, lo = 1) {
  return Number.isFinite(v) && v >= lo && v <= MAX_MS ? Math.round(v) : null;
}

/*
 * The index, held to its shape. It is a file beside the track and not part
 * of it, so it is read as untrusted: anything that does not fit is dropped
 * (a lap, a pilot, a heat), and an index for another track is no index.
 */
export function readRoundsIndex(raw, trackId) {
  if (!raw || typeof raw !== 'object' || raw.track !== trackId || !Array.isArray(raw.heats) || !Array.isArray(raw.pilots)) {
    return null;
  }
  const names = new Map();
  for (const p of raw.pilots.slice(0, 64)) {
    if (p && typeof p.id === 'string' && typeof p.name === 'string' && NAME.test(p.name)) {
      names.set(p.id, p.name);
    }
  }
  const colors = Array.isArray(raw.seatColors) ? raw.seatColors.filter((c) => typeof c === 'string' && COLOR.test(c)) : [];
  const text = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').slice(0, n) : '');
  const heats = [];
  for (const h of raw.heats.slice(0, MAX_HEATS)) {
    if (!h || typeof h.id !== 'string' || !/^[a-z0-9]{1,16}$/.test(h.id) || !Array.isArray(h.seats)) {
      continue;
    }
    const seats = [];
    for (const s of h.seats.slice(0, MAX_SEATS)) {
      if (!s || !names.has(s.pilot) || !Array.isArray(s.laps)) {
        continue;
      }
      const laps = [];
      for (const l of s.laps.slice(0, MAX_LAPS)) {
        const t = l && ms(l.ms);
        if (t != null) {
          laps.push({ ms: t, skip: l.skip === true });
        }
      }
      seats.push({
        pilot: s.pilot,
        name: names.get(s.pilot),
        seat: Number.isInteger(s.seat) && s.seat >= 0 && s.seat < MAX_SEATS ? s.seat : seats.length,
        rank: Number.isInteger(s.rank) && s.rank > 0 ? s.rank : null,
        /* With gate readings a pilot can be through the gate before the signal. */
        holeshotMs: Array.isArray(s.x) ? ms(s.holeshotMs, -3000) : ms(s.holeshotMs),
        gated: Array.isArray(s.x) && typeof s.xs === 'string',
        x: Array.isArray(s.x) ? s.x.slice(0, MAX_LAPS).map((v) => ms(v, -3000)).filter((v) => v != null) : null,
        ev: Array.isArray(s.ev) && s.ev.length === 5 && s.ev.every((v) => Number.isInteger(v) && v >= 0 && v < 1000) ? s.ev.slice() : null,
        q: Array.isArray(s.q) && s.q.length === 4 && s.q.every((v) => Number.isInteger(v) && v >= 0 && v < 1000) ? s.q.slice() : null,
        line: s.line === 'own' ? 'own' : 'ref',
        laps,
        end: ['finished', 'dnf', 'dns', 'timed', 'nolap'].includes(s.end) ? s.end : 'timed',
        own: typeof s.own === 'string' && /^own\/[a-z0-9.-]{1,60}\.json$/.test(s.own) ? s.own : null,
        flags: Array.isArray(s.flags) ? s.flags.slice(0, 6).map((f) => text(f, 280)).filter(Boolean) : [],
      });
    }
    if (!seats.length) {
      continue;
    }
    heats.push({
      id: h.id,
      cls: text(h.class, 24) || 'Race',
      kind: h.kind === 'race' ? 'race' : 'timed',
      /* «A Roun 1»: sic in the timing data, which stays as it came. */
      name: text(h.name, 32).replace(/\bRoun\b/, 'Round') || h.id,
      round: Number.isInteger(h.round) ? h.round : 1,
      rounds: Number.isInteger(h.rounds) ? h.rounds : 1,
      streamAt: h.stream && typeof h.stream.at === 'string' ? text(h.stream.at, 12) : '',
      seats,
    });
  }
  if (!heats.length) {
    return null;
  }
  const raceLaps = Number.isInteger(raw.raceLaps) && raw.raceLaps >= 1 && raw.raceLaps <= 20 ? raw.raceLaps : 2;
  return { set: text(raw.set, 24), event: text(raw.event, 80), raceLaps, colors, heats, gates: raw.gates === 'gates.json' };
}

/*
 * The gate file, held to its shape: per seat the table of station times and
 * the knots of the motion. A seat that does not fit is dropped, and flies
 * the older way (its lap times alone).
 */
export function readRoundsGates(raw, trackId) {
  if (!raw || typeof raw !== 'object' || raw.track !== trackId || !raw.seats || typeof raw.seats !== 'object') {
    return null;
  }
  const stations = Number.isInteger(raw.stations) && raw.stations > 0 && raw.stations <= 200 ? raw.stations : 0;
  const scale = Number.isFinite(raw.scale) && raw.scale > 0.1 && raw.scale < 100 ? raw.scale : 1;
  const seats = new Map();
  for (const key of Object.keys(raw.seats).slice(0, MAX_HEATS * MAX_SEATS)) {
    const f = raw.seats[key];
    if (!f || !Array.isArray(f.g) || !Array.isArray(f.k) || f.k.length < 6 || f.k.length % 3 || f.k.length > 9000) {
      continue;
    }
    if (!f.k.every(Number.isFinite) || !f.g.every((row) => Array.isArray(row) && row.length === stations
      && row.every((v) => v === null || Number.isFinite(v)))) {
      continue;
    }
    let rising = true;
    for (let i = 3; i < f.k.length; i += 3) {
      rising = rising && f.k[i] > f.k[i - 3];
    }
    if (!rising) {
      continue;
    }
    const pairs = (list) => (Array.isArray(list) ? list.filter((p) => Array.isArray(p) && p.length === 2 && Number.isFinite(p[0])).slice(0, 64) : []);
    seats.set(key, {
      g: f.g.slice(0, MAX_LAPS),
      k: f.k,
      dim: pairs(f.dim).filter((p) => Number.isFinite(p[1])),
      miss: pairs(f.miss).filter((p) => typeof p[1] === 'string' && /^[LROU?]$/.test(p[1])),
    });
  }
  return { stations, scale, seats };
}

/* A reference lap flown in another time: the same line, the clock scaled.
 * The interface of GhostLap, so everything that poses a ghost can pose it. */
export class WarpedLap {
  constructor(shape, durationMs, name) {
    this.shape = shape;
    this.durationMs = durationMs;
    this.k = shape.durationMs / durationMs;
    this.name = name;
    this.source = 'round';
    this.label = 'Round ghost';
  }

  sample(tMs, out) {
    return this.shape.sample(Math.max(0, Math.min(this.durationMs, tMs)) * this.k, out);
  }

  /* The reference's own split, in proportion: an estimate of where in the
   * lap this pilot was at that gate, exact only at the finish. */
  splitMs(k) {
    const s = this.shape.splitMs(k);
    if (s == null) {
      return null;
    }
    return k === this.shape.splits.length - 1 ? this.durationMs : s / this.k;
  }
}

/*
 * From the pad to the timing gate, in the pilot's holeshot. The two ends
 * are known (the pad, and the gate at the measured moment); the path is a
 * straight climb from standing, which is a drawing and not a measurement.
 */
class PadLeg {
  constructor(pad, first, durationMs, name) {
    this.durationMs = durationMs;
    this.waitMs = durationMs > HOLESHOT_FLOWN_MS ? durationMs - HOLESHOT_LEG_MS : 0;
    this.name = name;
    this.source = 'round';
    this.pad = pad;
    this.door = first.sample(0, { px: 0, py: 0, pz: 0, qx: 0, qy: 0, qz: 0, qw: 1, cut: false });
    /* Level on the pad, nose where it will point in the gate. */
    const d = this.door;
    const yaw = Math.atan2(2 * (d.qw * d.qy + d.qx * d.qz), 1 - 2 * (d.qy * d.qy + d.qx * d.qx));
    this.sy = Math.sin(yaw / 2);
    this.cy = Math.cos(yaw / 2);
  }

  sample(tMs, out) {
    const span = this.durationMs - this.waitMs;
    return this.at(Math.max(0, Math.min(1, (tMs - this.waitMs) / span)), out);
  }

  /* The pose a fraction u of the way from the pad to the gate. */
  at(u, out) {
    const along = u * u;
    const up = 1 - (1 - u) * (1 - u);
    const d = this.door;
    out.px = this.pad[0] + (d.px - this.pad[0]) * along;
    out.py = this.pad[1] + (d.py - this.pad[1]) * up;
    out.pz = this.pad[2] + (d.pz - this.pad[2]) * along;
    let qx = d.qx * u;
    let qy = this.sy + (d.qy - this.sy) * u;
    let qz = d.qz * u;
    let qw = this.cy + (d.qw - this.cy) * u;
    /* The short way round. */
    if (this.sy * d.qy + this.cy * d.qw < 0) {
      qx = -d.qx * u;
      qy = this.sy + (-d.qy - this.sy) * u;
      qz = -d.qz * u;
      qw = this.cy + (-d.qw - this.cy) * u;
    }
    const n = Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw) || 1;
    out.qx = qx / n;
    out.qy = qy / n;
    out.qz = qz / n;
    out.qw = qw / n;
    out.cut = false;
    return out;
  }

  splitMs() {
    return null;
  }
}

/* Crossings of the gate that were not laps (a re-trigger, a turn back):
 * the timer's clock ran on, so the ghost waits them out in the gate, dimmed. */
class GateWait {
  constructor(at, durationMs, name) {
    this.at = at;
    this.durationMs = durationMs;
    this.name = name;
    this.source = 'round';
  }

  sample(tMs, out) {
    this.at.sample(0, out);
    out.cut = true;
    return out;
  }

  splitMs() {
    return null;
  }
}

/*
 * The two reference laps as one line, measured along itself: 0 in the
 * timing gate at the start, lap two after lap one. A place on it is kept in
 * the data as the moment of the reference lap at which the reference was
 * there, so the data does not depend on how the length is summed here.
 */
export class GateCourse {
  constructor(l1, l2) {
    this.laps = [l1, l2];
    this.arc = this.laps.map((lap) => {
      const arc = new Float64Array(lap.count);
      for (let i = 1; i < lap.count; i += 1) {
        arc[i] = arc[i - 1] + Math.hypot(
          lap.pos[i * 3] - lap.pos[(i - 1) * 3],
          lap.pos[i * 3 + 1] - lap.pos[(i - 1) * 3 + 1],
          lap.pos[i * 3 + 2] - lap.pos[(i - 1) * 3 + 2],
        );
      }
      return arc;
    });
    this.len1 = this.arcAt(0, l1.durationMs);
    this.end = this.len1 + this.arcAt(1, l2.durationMs);
  }

  arcAt(n, tMs) {
    const lap = this.laps[n];
    const s = Math.max(0, Math.min(lap.count - 1, (tMs * lap.rateHz) / 1000));
    const i = Math.min(Math.floor(s), lap.count - 2);
    return this.arc[n][i] + (this.arc[n][i + 1] - this.arc[n][i]) * (s - i);
  }

  /* A place as the data has it, in length along the line. */
  place(code, padLen) {
    if (code < 0) {
      return (Math.max(-1000, code) / 1000) * padLen;
    }
    const d1 = this.laps[0].durationMs;
    return code <= d1 ? this.arcAt(0, code) : this.len1 + this.arcAt(1, code - d1);
  }

  /* The reference's pose at a length along the line (0 or more). */
  pose(s, out) {
    const n = s < this.len1 ? 0 : 1;
    const lap = this.laps[n];
    const arc = this.arc[n];
    const a = Math.max(0, Math.min(arc[lap.count - 1], s - (n ? this.len1 : 0)));
    let lo = 0;
    let hi = lap.count - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (arc[mid] <= a) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    const span = arc[hi] - arc[lo];
    return lap.sample(Math.min(lap.durationMs, ((lo + (span > 0 ? (a - arc[lo]) / span : 0)) * 1000) / lap.rateHz), out);
  }
}

const smooth = (u) => {
  const v = Math.max(0, Math.min(1, u));
  return v * v * (3 - 2 * v);
};

/*
 * One pilot's race from the gate readings: knots (a moment, a place on the
 * line) joined by a monotone cubic, so the ghost is
 * at every knot at its moment, never overshoots one, stands still between
 * two knots at the same place and never jumps in speed. A knot's flag says
 * what the stretch after it is: down on the floor, or off the line with the
 * place not read (drawn dimmed where it left). Going back along the line,
 * to fly a gate again, is drawn dimmed and nose first: the way back was not
 * read, only that the gate was flown again and when.
 */
export class GateFlight {
  constructor(course, pad, file, { floorAt = null, scale = 1, name = '' } = {}) {
    this.course = course;
    this.pad = pad;
    this.scale = scale;
    this.floorAt = floorAt;
    this.name = name;
    this.source = 'round';
    const d = pad.door;
    this.padLen = Math.hypot(d.px - pad.pad[0], d.py - pad.pad[1], d.pz - pad.pad[2]) || 1;
    const n = file.k.length / 3;
    this.n = n;
    this.t = new Float64Array(n);
    this.s = new Float64Array(n);
    this.f = new Uint8Array(n);
    for (let i = 0; i < n; i += 1) {
      this.t[i] = file.k[i * 3];
      this.s[i] = course.place(file.k[i * 3 + 1], this.padLen);
      this.f[i] = file.k[i * 3 + 2] & 7;
    }
    /* The slope at each knot: the mean of the two beside it, weighted by
     * their lengths in time, held to three times the lesser (which keeps
     * the curve monotone), zero where they differ in sign or one is flat. */
    const h = new Float64Array(n - 1);
    const sec = new Float64Array(n - 1);
    for (let i = 0; i < n - 1; i += 1) {
      h[i] = this.t[i + 1] - this.t[i];
      sec[i] = (this.s[i + 1] - this.s[i]) / h[i];
    }
    this.m = new Float64Array(n);
    for (let i = 1; i < n - 1; i += 1) {
      if (sec[i - 1] * sec[i] > 0) {
        const mean = (sec[i - 1] * h[i] + sec[i] * h[i - 1]) / (h[i] + h[i - 1]);
        const least = Math.min(Math.abs(sec[i - 1]), Math.abs(sec[i]));
        this.m[i] = Math.sign(mean) * Math.min(Math.abs(mean), 3 * least);
      }
    }
    /* Standing on the pad at the first knot; at the last, as it arrives. */
    this.m[n - 1] = this.f[n - 1] & FLOOR ? 0 : sec[n - 2];
    this.dim = file.dim || [];
    this.miss = file.miss || [];
    this.floorY = new Float64Array(n).fill(NaN);
    this.at = 0;
    this.tmp = { px: 0, py: 0, pz: 0, qx: 0, qy: 0, qz: 0, qw: 1, cut: false };
    this.al = { s: 0, v: 0, i: -1 };
  }

  /* Length along the line and speed (length per ms) at race time tMs. The
   * answer is one object, written again by the next call. */
  along(tMs) {
    const { t, s, m, n } = this;
    const out = this.al;
    if (tMs <= t[0]) {
      out.s = s[0];
      out.v = 0;
      out.i = -1;
      return out;
    }
    if (tMs >= t[n - 1]) {
      out.s = s[n - 1];
      out.v = 0;
      out.i = n - 1;
      return out;
    }
    let i = this.at;
    if (i > n - 2 || tMs < t[i]) {
      i = 0;
    }
    while (tMs >= t[i + 1]) {
      i += 1;
    }
    this.at = i;
    const h = t[i + 1] - t[i];
    const u = (tMs - t[i]) / h;
    const u2 = u * u;
    const u3 = u2 * u;
    out.s = (2 * u3 - 3 * u2 + 1) * s[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * s[i + 1] + (u3 - u2) * h * m[i + 1];
    out.v = ((6 * u2 - 6 * u) * s[i] + (3 * u2 - 4 * u + 1) * h * m[i] + (-6 * u2 + 6 * u) * s[i + 1] + (3 * u2 - 2 * u) * h * m[i + 1]) / h;
    out.i = i;
    return out;
  }

  poseAt(s, out) {
    if (s < 0) {
      return this.pad.at(Math.max(0, 1 + s / this.padLen), out);
    }
    return this.course.pose(s, out);
  }

  /* The floor under knot i, where the craft comes to rest. */
  restY(i) {
    if (Number.isNaN(this.floorY[i])) {
      const p = this.poseAt(this.s[i], this.tmp);
      let y = this.floorAt ? this.floorAt(p.px, p.py, p.pz) : NaN;
      if (!Number.isFinite(y) || y > p.py) {
        y = p.py - 0.6 * this.scale;
      }
      this.floorY[i] = y + 0.033 * this.scale;
    }
    return this.floorY[i];
  }

  sample(tMs, out) {
    const { t, s, f, n } = this;
    const a = this.along(tMs);
    this.poseAt(a.s, out);
    out.cut = false;
    const i = a.i;
    /* Down: how far to the floor, and whose floor. */
    let down = 0;
    let rest = 0;
    if (i >= 0 && (f[i] & FLOOR)) {
      const len = i < n - 1 ? t[i + 1] - t[i] : Infinity;
      down = i > 0 && (f[i - 1] & FLOOR) ? 1 : smooth((tMs - t[i]) / Math.min(FALL_MS, len));
      rest = this.restY(i);
    }
    /* Just up from the floor: still climbing away from it. */
    for (let k = i; k > 0 && tMs - t[k] < RISE_MS; k -= 1) {
      if (!(f[k] & FLOOR) && (f[k - 1] & FLOOR)) {
        const up = 1 - smooth((tMs - t[k]) / RISE_MS);
        if (up > down) {
          down = up;
          rest = this.restY(k - 1);
        }
        break;
      }
    }
    if (i >= 0 && (f[i] & DIM)) {
      out.cut = true;
    }
    /* Going back along the line: dimmed, the nose turned round. */
    if (i >= 0 && i < n - 1 && s[i + 1] < s[i] - 1e-6) {
      const w = Math.min(smooth((tMs - t[i]) / TURN_MS), smooth((t[i + 1] - tMs) / TURN_MS));
      out.cut = true;
      /* A turn of w half turns about the vertical, on the left. */
      const half = (w * Math.PI) / 2;
      const sy = Math.sin(half);
      const cy = Math.cos(half);
      const qx = cy * out.qx + sy * out.qz;
      const qy = cy * out.qy + sy * out.qw;
      const qz = cy * out.qz - sy * out.qx;
      const qw = cy * out.qw - sy * out.qy;
      out.qx = qx;
      out.qy = qy;
      out.qz = qz;
      out.qw = qw;
    }
    for (let k = 0; k < this.dim.length; k += 1) {
      if (tMs >= this.dim[k][0] && tMs <= this.dim[k][1] && down < 1) {
        out.cut = true;
      }
    }
    /* Beside a gate, not through it: moved off the line to the side read. */
    for (let k = 0; k < this.miss.length; k += 1) {
      const dt = Math.abs(tMs - this.miss[k][0]);
      if (dt < MISS_MS) {
        const side = this.miss[k][1];
        const w = Math.cos((dt / MISS_MS) * (Math.PI / 2)) ** 2;
        if (side === '?') {
          out.cut = true;
        } else if (side === 'O' || side === 'U') {
          out.py += (side === 'O' ? 0.9 : -0.6) * this.scale * w;
        } else if (a.s > 0) {
          const p0 = this.course.pose(Math.max(0, a.s - 0.15 * this.scale), this.tmp);
          const x0 = p0.px;
          const z0 = p0.pz;
          const p1 = this.course.pose(a.s + 0.15 * this.scale, this.tmp);
          const dx = p1.px - x0;
          const dz = p1.pz - z0;
          const len = Math.hypot(dx, dz) || 1;
          const sign = (side === 'R' ? 1 : -1) * 0.8 * this.scale * w;
          out.px += (-dz / len) * sign;
          out.pz += (dx / len) * sign;
        }
      }
    }
    if (down > 0) {
      out.py += (rest - out.py) * down;
      /* Level on the floor, nose where it pointed. */
      const yaw = Math.atan2(2 * (out.qw * out.qy + out.qx * out.qz), 1 - 2 * (out.qy * out.qy + out.qx * out.qx));
      let ly = Math.sin(yaw / 2);
      let lw = Math.cos(yaw / 2);
      if (ly * out.qy + lw * out.qw < 0) {
        ly = -ly;
        lw = -lw;
      }
      const qx = out.qx * (1 - down);
      const qy = out.qy + (ly - out.qy) * down;
      const qz = out.qz * (1 - down);
      const qw = out.qw + (lw - out.qw) * down;
      const norm = Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw) || 1;
      out.qx = qx / norm;
      out.qy = qy / norm;
      out.qz = qz / norm;
      out.qw = qw / norm;
    }
    return out;
  }

  /* True while the craft is down on the floor (harness and checks). */
  downAt(tMs) {
    const i = this.along(tMs).i;
    return i >= 0 && (this.f[i] & FLOOR) !== 0 && tMs - this.t[i] >= (i === this.n - 1 ? FALL_MS : Math.min(FALL_MS, this.t[i + 1] - this.t[i]));
  }
}

/* One stretch of a GateFlight (the pad, a lap) with the face of a lap:
 * sample from its own start, and the lap's own gate times. */
function gateStretch(flight, t0, row, endMs) {
  return {
    name: flight.name,
    source: 'round',
    durationMs: endMs == null ? null : endMs - t0,
    sample: (tMs, out) => flight.sample(tMs + t0, out),
    splitMs: (k) => (row && k >= 0 && k < row.length && row[k] != null ? row[k] - t0 : null),
  };
}

/* Where each seat sits before the start. The player has the middle pad, so
 * a ghost seated there takes a pad nobody of this pack is on, and with all
 * three taken a place beside them that is no pad at all. */
function padFor(seat, taken, shapes, env = {}, rest = 0) {
  const pads = shapes.pads;
  const mid = 1;
  let at = Math.max(0, Math.min(pads.length - 1, seat));
  if (env.watched) { /* the broadcast: no player, every pilot on their own stand */
    return pads[at];
  }
  /* The middle stand is the player's: the middle seat takes a free side stand. */
  if (at === mid) {
    at = [0, 2].find((i) => !taken.has(i));
    if (at == null) {
      /* Four craft and three stands: this one waits on the floor beside
       * them, not in the air at stand height. One step further along the
       * row, whichever way the row runs in this hall. */
      const p = pads[2];
      const x = p[0] + (p[0] - pads[1][0]);
      const z = p[2] + (p[2] - pads[1][2]);
      const floor = typeof env.floorAt === 'function' ? env.floorAt(x, p[1], z) : null;
      return [x, Number.isFinite(floor) && floor < p[1] ? floor + rest : p[1], z];
    }
  }
  taken.add(at);
  return pads[at];
}

/*
 * One heat's ghosts on the race clock, t = 0 at the start signal: for each
 * seat but the one the player takes, the pad leg, then every recorded lap
 * in order. shapes = { l1, l2: GhostLap, pads: [[x, y, z] x 3] }; own maps
 * a seat's `own` file to that pilot's own GhostLaps.
 */
export function buildRoundPack(index, shapes, heat, asPilot, own = {}, gates = null, env = {}) {
  const taken = new Set();
  for (const s of heat.seats) {
    /* Who did not start has no craft out there, so that stand stays free
     * for the middle seat's ghost. */
    if (s.pilot !== asPilot && s.end !== 'dns' && s.seat !== 1 && s.seat >= 0 && s.seat <= 2) {
      taken.add(s.seat);
    }
  }
  const pack = [];
  const rest = 0.033 * ((gates && gates.scale) || 1);
  for (const s of heat.seats) {
    if (s.pilot === asPilot || s.end === 'dns') {
      continue;
    }
    const file = gates && s.gated && shapes.course ? gates.seats.get(`${heat.id}:${s.pilot}`) : null;
    if (file && s.x.length) {
      /* Gate by gate: one flight for the whole race, cut into its stretches. */
      const leg = new PadLeg(padFor(s.seat, taken, shapes, env, rest), shapes.l1, Math.max(1, s.x[0]), s.name);
      const flight = new GateFlight(shapes.course, leg, file, { floorAt: env.floorAt, scale: gates.scale, name: s.name });
      const segs = [{ lap: gateStretch(flight, 0, null, null), t0: 0, kind: 'pad' }];
      const laps = [];
      for (let n = 0; n + 1 < s.x.length; n += 1) {
        const lap = gateStretch(flight, s.x[n], file.g[n], s.x[n + 1]);
        laps.push(lap);
        segs.push({ lap, t0: s.x[n], kind: 'lap', n });
      }
      /* The lap a pilot did not close: flown as far as it went. */
      const open = s.end !== 'finished' && file.g[laps.length] ? gateStretch(flight, s.x[laps.length], file.g[laps.length], null) : null;
      if (open) {
        segs.push({ lap: open, t0: s.x[laps.length], kind: 'out', n: laps.length });
      }
      pack.push({
        pilot: s.pilot,
        name: s.name,
        seat: s.seat,
        color: index.colors[s.seat] || '#7dffb4',
        end: s.end,
        ownLine: s.line === 'own',
        gated: true,
        flight,
        holeshotMs: s.x[0],
        holeshotGuessed: false,
        segs,
        laps,
        open,
        lapStart: s.x.slice(0, laps.length + (open ? 1 : 0)),
        lapEnd: s.x.slice(1),
        /* Who did not finish stays where they went down. */
        totalMs: s.end === 'finished' ? s.x[s.x.length - 1] : Infinity,
      });
      continue;
    }
    const mine = own[s.own] || null;
    const full = s.laps.filter((l) => !l.skip);
    const laps = [];
    full.forEach((l, i) => {
      /* A pilot's own line is flown in the timer's lap time too (a video
       * times a lap a few hundredths off the gate's own clock), so every
       * pilot of the heat is in the timing gate when FPVScores says. */
      laps.push(new WarpedLap(mine && mine[i] ? mine[i] : (i === 0 ? shapes.l1 : shapes.l2), l.ms, s.name));
    });
    /* Never before the signal here: a jump start is only flown gate by gate. */
    const holeshot = s.holeshotMs != null ? Math.max(1, s.holeshotMs) : HOLESHOT_GUESS_MS;
    const segs = [{ lap: new PadLeg(padFor(s.seat, taken, shapes, env, rest), laps[0] || shapes.l1, holeshot, s.name), t0: 0, kind: 'pad' }];
    const lapStart = [];
    const lapEnd = [];
    let t = holeshot;
    let n = 0;
    for (const l of s.laps) {
      if (l.skip) {
        segs.push({ lap: new GateWait(laps[n] || shapes.l2, l.ms, s.name), t0: t, kind: 'wait' });
        t += l.ms;
      } else {
        const lap = laps[n];
        segs.push({ lap, t0: t, kind: 'lap', n });
        lapStart.push(t);
        t += lap.durationMs;
        lapEnd.push(t);
        n += 1;
      }
    }
    pack.push({
      pilot: s.pilot,
      name: s.name,
      seat: s.seat,
      color: index.colors[s.seat] || '#7dffb4',
      end: s.end,
      ownLine: Boolean(mine),
      holeshotMs: holeshot,
      holeshotGuessed: s.holeshotMs == null,
      segs,
      laps,
      lapStart,
      lapEnd,
      totalMs: t,
    });
  }
  return pack;
}

/* Which stretch of its race a pilot is on at t. */
export function roundSegAt(g, tMs) {
  let i = 0;
  while (i + 1 < g.segs.length && tMs >= g.segs[i + 1].t0) {
    i += 1;
  }
  return g.segs[i];
}

/* The pilot's race clock at gate k (0 based) of their lap n (0 based), or
 * at the gate that starts it when k is -1, at its finish when k is
 * Infinity; null for a lap never flown. */
export function roundTimeAt(g, n, k) {
  if (n >= g.laps.length) {
    if (g.open && n === g.laps.length) {
      /* The lap that was not closed: the gates passed before going down. */
      const s = k < 0 ? 0 : (k === Infinity ? null : g.open.splitMs(k));
      return s == null ? null : g.lapStart[n] + s;
    }
    return n === 0 && k < 0 ? g.holeshotMs : null;
  }
  if (k < 0) {
    return g.lapStart[n];
  }
  if (k === Infinity) {
    return g.lapEnd[n];
  }
  const s = g.laps[n].splitMs(k);
  return s == null ? null : g.lapStart[n] + s;
}

/*
 * The order at one gate: the player's race clock there against every
 * ghost's. Position counts the ghosts that were there first; the gap is to
 * the first of them (negative: the player leads them all).
 */
export function roundOrderAt(pack, n, k, mineMs) {
  let ahead = 0;
  let first = null;
  let firstName = '';
  for (const g of pack) {
    const t = roundTimeAt(g, n, k);
    if (t == null) {
      continue;
    }
    if (t < mineMs) {
      ahead += 1;
    }
    if (first == null || t < first) {
      first = t;
      firstName = g.name;
    }
  }
  return { pos: ahead + 1, of: pack.length + 1, gapMs: first == null ? null : mineMs - first, to: firstName };
}

/* m:ss.cc for a race total, s.cc under a minute. */
export function roundTime(t) {
  if (t == null) {
    return '';
  }
  /* Whole hundredths first: 55.555 s is 55.56, as the rig's tag has it. */
  const s = Math.round(t / 10) / 100;
  return s >= 60 ? `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}` : s.toFixed(2);
}

/* One line for a seat on the menu: its laps as the timer has them. */
export function roundSeatLine(s, kind, raceLaps) {
  const full = s.laps.filter((l) => !l.skip);
  if (!full.length) {
    return rondaTexto(s.end === 'dns' ? 'seatDns' : (kind === 'race' ? 'seatNoLapRace' : 'seatNoLap'));
  }
  const laps = full.map((l) => roundTime(l.ms)).join(' + ');
  if (kind === 'race') {
    return full.length >= raceLaps
      ? `${roundTime((s.holeshotMs || 0) + s.laps.reduce((a, l) => a + l.ms, 0))}  (${laps})`
      : rondaTexto('seatThenDnf', laps);
  }
  return laps;
}

/* What a seat's row says below its times: the start, what its line and its
 * times are made of, what the stream reading holds, and the remarks. */
export function roundSeatNote(s) {
  const out = [];
  if (s.holeshotMs == null) {
    out.push(rondaTexto('holeshotGuess', roundTime(HOLESHOT_GUESS_MS)));
  } else if (s.holeshotMs >= 0) {
    /* A start before the signal is told by its own remark in the index. */
    out.push(rondaTexto('holeshot', roundTime(s.holeshotMs)));
  }
  if (s.own) {
    out.push(rondaTexto('ownLine'));
  } else if (s.gated) {
    /* The reference pilot's line is said once for the whole set, by the row. */
    if (s.line === 'own') {
      out.push(rondaTexto('gatesOwn'));
    }
    if (s.ev) {
      const [down, bump, off, again, loss] = s.ev;
      const parts = [
        down ? rondaTexto(down === 1 ? 'evDown1' : 'evDown', down) : '',
        bump ? rondaTexto(bump === 1 ? 'evBump1' : 'evBump', bump) : '',
        off ? rondaTexto(off === 1 ? 'evOff1' : 'evOff', off) : '',
        again ? rondaTexto(again === 1 ? 'evAgain1' : 'evAgain', again) : '',
        loss ? rondaTexto(loss === 1 ? 'evLoss1' : 'evLoss', loss) : '',
      ].filter(Boolean);
      out.push(parts.length ? rondaTexto('evList', parts.join(', ')) : rondaTexto('evNone'));
    }
    if (s.q && s.q[2]) {
      out.push(rondaTexto(s.q[2] === 1 ? 'gateLoose1' : 'gateLoose', s.q[2], s.q[0] + s.q[1] + s.q[2] + s.q[3]));
    }
    if (s.q && s.q[3]) {
      out.push(rondaTexto(s.q[3] === 1 ? 'gateGuess1' : 'gateGuess', s.q[3]));
    }
  }
  return out;
}
