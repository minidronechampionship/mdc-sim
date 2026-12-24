// This file is part of the MDC edition of WebFPV (GPLv3 or later).
// Ghost maker for the MDC track (run by tools/make_ghost.sh and tools/make_json.sh through JXA; plain JS, no imports).
// It turns a timed racing line into the simulator's own ghost recording, so a pilot's real lap can be chased in the sim.
// Needs tools/check_route.js loaded first: the line (mdcLine) and the sim's scoring (mdcScoreLaps) are the checker's.
//
//   mdcPilotGhost(ctx, pilot) -> { name, note, laps: [base64, ...], info: [...], lines: [...] }
//     ctx   = { doc, out }: the track document and buildMdc()'s result (route2, looks2, laps)
//     pilot = a ghosts/<pilot>.passes.json object (see tools/GHOSTS.md)
//   mdcGhostLap(doc, R, looks, lapStart, opts) -> one lap: { b64, durationMs, splits, count, ... }
//   mdcRetime(R, pairs) -> the route with its times moved so that every pairs[i][0] becomes pairs[i][1]
//
// THE GHOST FORMAT (src/share/ghostdata.js, "FPVGHST1", version 1, little-endian):
//   32-byte header: magic, version 1, rate (Hz), sample count, duration (ms), split count, 0;
//   split count x u32: ms from the lap start of every credited station, in flying order, the last one the finish;
//   per sample 20 bytes: position x y z as f32 (scene metres), attitude quaternion x y z w as i16 / 32767.
//   Sample i is the craft at i / rate seconds after the lap start, which is the crossing of the timing gate.
// SCENE SPACE (src/game/trackdoc.js toScene, src/flythrough.js): for a micro (whoop) document
//   x_scene = (x - width / 2) * K,  y_scene = z * K,  z_scene = -(y - depth / 2) * K,
// K = MICRO_SCALE of configs/airframes.js (the sweep of the five inch over the sweep of the whoop). It is
// typed here because that file is an ES module this script cannot load; the value was read from the running sim
// (import('/configs/airframes.js').MICRO_SCALE) and is checked there again: window.__fly.info().frame.k.
// ATTITUDE: the craft's quaternion in the three.js frame, nose = local -Z, up = +Y, right = +X
// (src/render/frame.js simQuatToThree). It is not in a DVR, so it is DERIVED from the line:
//   up     the direction of thrust a quad needs to fly this line: acceleration + gravity + drag (drag = DRAG x
//          velocity), so it leans forward with speed, into every turn, and back when braking;
//   nose   the heading in plan, turned as far up or down as `up` allows: the look keys of the route where it has
//          them (tools/look2.json: where the DVR shows the lens facing somewhere else than along the line), else the
//          direction of travel; held while the craft is nearly still.
// Both are low-pass filtered. It is a plausible attitude, not a measured one.
var MDC_K = 3.428853754940711;
var MDC_GHOST_HZ = 30;

function mdcB64(bytes) {
  var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', out = [], i;
  for (i = 0; i + 2 < bytes.length; i += 3) out.push(A[bytes[i] >> 2], A[((bytes[i] & 3) << 4) | (bytes[i + 1] >> 4)], A[((bytes[i + 1] & 15) << 2) | (bytes[i + 2] >> 6)], A[bytes[i + 2] & 63]);
  if (i + 1 === bytes.length) out.push(A[bytes[i] >> 2], A[(bytes[i] & 3) << 4], '=', '=');
  else if (i + 2 === bytes.length) out.push(A[bytes[i] >> 2], A[((bytes[i] & 3) << 4) | (bytes[i + 1] >> 4)], A[(bytes[i + 1] & 15) << 2], '=');
  return out.join('');
}
function mdcUnB64(s) {
  var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', map = {}, i, out = [];
  for (i = 0; i < 64; i++) map[A[i]] = i;
  s = s.replace(/=+$/, '');
  for (i = 0; i < s.length; i += 4) {
    var a = map[s[i]], b = map[s[i + 1]], c = map[s[i + 2]], d = map[s[i + 3]];
    out.push((a << 2) | (b >> 4));
    if (c !== undefined) out.push(((b & 15) << 4) | (c >> 2));
    if (d !== undefined) out.push(((c & 3) << 6) | d);
  }
  return new Uint8Array(out);
}
// The wire bytes, as encodeGhost in src/share/ghostdata.js writes them.
function mdcEncodeGhost(g) {
  var n = g.count, bytes = new Uint8Array(32 + g.splits.length * 4 + n * 20), view = new DataView(bytes.buffer), i, at = 32, M = 'FPVGHST1';
  for (i = 0; i < 8; i++) bytes[i] = M.charCodeAt(i);
  view.setUint32(8, 1, true); view.setUint32(12, g.rateHz, true); view.setUint32(16, n, true);
  view.setUint32(20, Math.round(g.durationMs), true); view.setUint32(24, g.splits.length, true); view.setUint32(28, 0, true);
  for (i = 0; i < g.splits.length; i++) { view.setUint32(at, Math.max(0, Math.round(g.splits[i])), true); at += 4; }
  var q16 = function (v) { return Math.max(-32767, Math.min(32767, Math.round(v * 32767))); };
  var px = 0, py = 0, pz = 0, pw = 1;
  for (i = 0; i < n; i++) {
    view.setFloat32(at, g.pos[i * 3], true); view.setFloat32(at + 4, g.pos[i * 3 + 1], true); view.setFloat32(at + 8, g.pos[i * 3 + 2], true);
    var qx = g.quat[i * 4], qy = g.quat[i * 4 + 1], qz = g.quat[i * 4 + 2], qw = g.quat[i * 4 + 3];
    if (qx * px + qy * py + qz * pz + qw * pw < 0) { qx = -qx; qy = -qy; qz = -qz; qw = -qw; }
    px = qx; py = qy; pz = qz; pw = qw;
    view.setInt16(at + 12, q16(qx), true); view.setInt16(at + 14, q16(qy), true); view.setInt16(at + 16, q16(qz), true); view.setInt16(at + 18, q16(qw), true);
    at += 20;
  }
  return bytes;
}
// And back (decodeGhost), for the checks: { rateHz, count, durationMs, splits, pos, quat } or throws.
function mdcDecodeGhost(bytes) {
  var view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), i, M = 'FPVGHST1';
  for (i = 0; i < 8; i++) if (bytes[i] !== M.charCodeAt(i)) throw new Error('ghost: wrong magic');
  var g = { rateHz: view.getUint32(12, true), count: view.getUint32(16, true), durationMs: view.getUint32(20, true), splits: [], pos: [], quat: [] }, ns = view.getUint32(24, true), at = 32;
  if (view.getUint32(8, true) !== 1) throw new Error('ghost: version');
  if (bytes.length !== 32 + ns * 4 + g.count * 20) throw new Error('ghost: ' + bytes.length + ' bytes for a header that describes ' + (32 + ns * 4 + g.count * 20));
  if ((g.count - 1) * 1000 / g.rateHz + 1000 / g.rateHz < g.durationMs) throw new Error('ghost: grid ends before the lap does');
  for (i = 0; i < ns; i++) { g.splits.push(view.getUint32(at, true)); at += 4; }
  for (i = 0; i < g.count; i++) {
    g.pos.push(view.getFloat32(at, true), view.getFloat32(at + 4, true), view.getFloat32(at + 8, true));
    g.quat.push(view.getInt16(at + 12, true) / 32767, view.getInt16(at + 14, true) / 32767, view.getInt16(at + 16, true) / 32767, view.getInt16(at + 18, true) / 32767);
    at += 20;
  }
  return g;
}

// Monotone cubic (Fritsch-Carlson) through (xs, ys), both rising; slope 1 outside. Used to move times.
function mdcMono(xs, ys) {
  var n = xs.length, d = [], m = [], i;
  for (i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  return function (x) {
    if (x <= xs[0]) return ys[0] + (x - xs[0]);
    if (x >= xs[n - 1]) return ys[n - 1] + (x - xs[n - 1]);
    var lo = 0, hi = n - 1;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (xs[mid] <= x) lo = mid; else hi = mid; }
    var h = xs[hi] - xs[lo], u = (x - xs[lo]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[lo] + (u3 - 2 * u2 + u) * h * m[lo] + (-2 * u3 + 3 * u2) * ys[hi] + (u3 - u2) * h * m[hi];
  };
}
// RETIME: the same line flown at other times. pairs = [[tOld, tNew], ...] rising in both; every route point's time
// goes through a monotone cubic drawn through the pairs (no steps in speed at a pass), and by the same shift as the
// nearest pair outside them. Positions are not touched. Look keys go through the same function (mdcRetimeLooks).
function mdcRetime(R, pairs) {
  var f = mdcMono(pairs.map(function (p) { return p[0]; }), pairs.map(function (p) { return p[1]; }));
  var out = R.map(function (p) { var q = p.slice(); q[3] = Math.round(f(p[3]) * 1000) / 1000; return q; });
  for (var i = 1; i < out.length; i++) if (!(out[i][3] > out[i - 1][3])) out[i][3] = Math.round((out[i - 1][3] + 0.001) * 1000) / 1000;
  out.timeOf = f;
  return out;
}
function mdcRetimeLooks(looks, f) { return (looks || []).map(function (run) { return run.map(function (k) { return [f(k[0]), k[1], k[2]]; }); }); }

// The look runs of a route: its own (points that carry yawDeg, elevDeg) and the look file's, as flythrough.js merges them.
function mdcLookRuns(R, looks) {
  var runs = (looks || []).map(function (r) { return r.slice(); }), cur = null;
  R.forEach(function (p) { if (p.length >= 6) { if (!cur) { cur = []; runs.push(cur); } cur.push([p[3], p[4], p[5]]); } else cur = null; });
  return runs.filter(function (r) { return r.length >= 1; }).sort(function (a, b) { return a[0][0] - b[0][0]; });
}

// ONE LAP as a ghost. R = route points [x, y, z, t] in document metres (a whole flight is fine: only the lap is cut
// out), looks = look runs, credits = this lap's credits from mdcScoreLaps (the start door first, then every station,
// the door again last). -> { b64, bytes, rateHz, count, durationMs, splits, t0, t1, pos, quat }.
function mdcGhostLap(doc, R, looks, credits, opts) {
  opts = opts || {};
  var hz = opts.hz || MDC_GHOST_HZ, K = opts.k || MDC_K, G = 9.81, DRAG = opts.drag === undefined ? 0.9 : opts.drag, AMAX = 16, TILT = Math.tan(62 * Math.PI / 180);
  var FW = doc.field.width, FD = doc.field.depth;
  var LN = mdcLine(R), t0 = credits[0].t, t1 = credits[credits.length - 1].t, dur = (t1 - t0) * 1000;
  var splits = credits.slice(1).map(function (c) { return (c.t - t0) * 1000; });
  var count = Math.floor(dur * hz / 1000) + 2;
  var P = function (t) { return LN.atS(LN.sAt(t)); };
  // fine samples for the derivatives: 240 Hz, from 1 s before the lap to 1 s after it
  var h = 1 / 240, pad = Math.round(1 / h), nF = Math.round((t1 - t0) / h) + 2 * pad + 1, F = [], i, k;
  for (i = 0; i < nF; i++) F.push(P(t0 + (i - pad) * h));
  var gauss = function (arr, sigmaS) {
    var w = Math.max(1, Math.round(3 * sigmaS / h)), ker = [], sum = 0, out = [];
    for (k = -w; k <= w; k++) { var g = Math.exp(-0.5 * Math.pow(k * h / sigmaS, 2)); ker.push(g); sum += g; }
    for (i = 0; i < arr.length; i++) {
      var a = [0, 0, 0];
      for (k = -w; k <= w; k++) { var q = arr[Math.max(0, Math.min(arr.length - 1, i + k))], g2 = ker[k + w] / sum; a[0] += q[0] * g2; a[1] += q[1] * g2; a[2] += q[2] * g2; }
      out.push(a);
    }
    return out;
  };
  var diff = function (arr) { var out = []; for (i = 0; i < arr.length; i++) { var a = arr[Math.max(0, i - 1)], b = arr[Math.min(arr.length - 1, i + 1)], d = (Math.min(arr.length - 1, i + 1) - Math.max(0, i - 1)) * h; out.push([(b[0] - a[0]) / d, (b[1] - a[1]) / d, (b[2] - a[2]) / d]); } return out; };
  var V = gauss(diff(F), 0.06), A = gauss(diff(V), 0.09);
  // heading in plan (radians, unwrapped): travel direction, held under 0.8 m/s; look keys where the route has them
  var runs = mdcLookRuns(R, looks), psi = [], last = null;
  var lookAt = function (t) {
    // -> { yaw (rad), w (0..1) } : the keyed heading and how much of it applies (blends over 0.3 s at each end of a run)
    for (var q = 0; q < runs.length; q++) {
      var run = runs[q], a = run[0][0], b = run[run.length - 1][0];
      if (t < a - 0.3 || t > b + 0.3) continue;
      var tt = Math.max(a, Math.min(b, t)), j = 0;
      while (j + 2 < run.length && run[j + 1][0] <= tt) j++;
      var u = run.length > 1 ? (tt - run[j][0]) / Math.max(1e-6, run[j + 1][0] - run[j][0]) : 0, y0 = run[j][1], y1 = run.length > 1 ? run[j + 1][1] : y0;
      var w = t < a ? 1 - (a - t) / 0.3 : (t > b ? 1 - (t - b) / 0.3 : 1);
      return { yaw: (y0 + (y1 - y0) * Math.max(0, Math.min(1, u))) * Math.PI / 180, w: w * w * (3 - 2 * w) };
    }
    return null;
  };
  var near = function (a, ref) { while (a - ref > Math.PI) a -= 2 * Math.PI; while (a - ref < -Math.PI) a += 2 * Math.PI; return a; };
  for (i = 0; i < nF; i++) {
    var hv = Math.sqrt(V[i][0] * V[i][0] + V[i][1] * V[i][1]), trav = hv > 0.8 || last === null ? Math.atan2(V[i][1], V[i][0]) : last;
    if (last !== null) trav = near(trav, last);
    var lk = lookAt(t0 + (i - pad) * h), ps = trav;
    if (lk) ps = trav + (near(lk.yaw, trav) - trav) * lk.w;
    psi.push(ps); last = ps;
  }
  // low-pass the heading (0.07 s) and the thrust direction (0.07 s)
  var psiS = gauss(psi.map(function (a) { return [a, 0, 0]; }), 0.07).map(function (a) { return a[0]; });
  var U = [];
  for (i = 0; i < nF; i++) {
    var ax = A[i][0], ay = A[i][1], az = A[i][2], al = Math.sqrt(ax * ax + ay * ay + az * az);
    if (al > AMAX) { ax *= AMAX / al; ay *= AMAX / al; az *= AMAX / al; }
    var ux = ax + DRAG * V[i][0], uy = ay + DRAG * V[i][1], uz = Math.max(3, az + G + DRAG * V[i][2]), uh = Math.sqrt(ux * ux + uy * uy), cap = TILT * uz;
    if (uh > cap) { ux *= cap / uh; uy *= cap / uh; }   // never leaning more than 62 degrees: the line's kinks are not the pilot's
    U.push([ux, uy, uz]);
  }
  U = gauss(U, 0.07);
  var pos = [], quat = [], tiltMax = 0, tilts = [];
  for (var s = 0; s < count; s++) {
    var t = t0 + s / hz, p = P(t), fi = Math.max(0, Math.min(nF - 1, Math.round((t - t0) / h) + pad));
    pos.push((p[0] - FW / 2) * K, p[2] * K, -(p[1] - FD / 2) * K);
    // body axes in the document frame, then into the scene frame: (x, y, z)doc -> (x, z, -y)scene
    var u = U[fi], ul = Math.sqrt(u[0] * u[0] + u[1] * u[1] + u[2] * u[2]); u = [u[0] / ul, u[1] / ul, u[2] / ul];
    var hd = [Math.cos(psiS[fi]), Math.sin(psiS[fi]), 0], dp = hd[0] * u[0] + hd[1] * u[1];
    var f = [hd[0] - dp * u[0], hd[1] - dp * u[1], -dp * u[2]], fl = Math.sqrt(f[0] * f[0] + f[1] * f[1] + f[2] * f[2]); f = [f[0] / fl, f[1] / fl, f[2] / fl];
    var rt = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]];   // right = nose x up
    var sc = function (v) { return [v[0], v[2], -v[1]]; }, X = sc(rt), Y = sc(u), Z = sc([-f[0], -f[1], -f[2]]);
    // rotation matrix with columns X (right), Y (up), Z (tail) -> quaternion
    var m00 = X[0], m10 = X[1], m20 = X[2], m01 = Y[0], m11 = Y[1], m21 = Y[2], m02 = Z[0], m12 = Z[1], m22 = Z[2], tr = m00 + m11 + m22, qx, qy, qz, qw, S;
    if (tr > 0) { S = Math.sqrt(tr + 1) * 2; qw = S / 4; qx = (m21 - m12) / S; qy = (m02 - m20) / S; qz = (m10 - m01) / S; }
    else if (m00 > m11 && m00 > m22) { S = Math.sqrt(1 + m00 - m11 - m22) * 2; qw = (m21 - m12) / S; qx = S / 4; qy = (m01 + m10) / S; qz = (m02 + m20) / S; }
    else if (m11 > m22) { S = Math.sqrt(1 + m11 - m00 - m22) * 2; qw = (m02 - m20) / S; qx = (m01 + m10) / S; qy = S / 4; qz = (m12 + m21) / S; }
    else { S = Math.sqrt(1 + m22 - m00 - m11) * 2; qw = (m10 - m01) / S; qx = (m02 + m20) / S; qy = (m12 + m21) / S; qz = S / 4; }
    quat.push(qx, qy, qz, qw);
    tilts.push(Math.acos(Math.max(-1, Math.min(1, u[2]))) * 180 / Math.PI);
    tiltMax = Math.max(tiltMax, tilts[tilts.length - 1]);
  }
  var g = { rateHz: hz, count: count, durationMs: Math.round(dur), splits: splits.map(Math.round), pos: pos, quat: quat };
  var bytes = mdcEncodeGhost(g);
  g.bytes = bytes; g.b64 = mdcB64(bytes); g.t0 = t0; g.t1 = t1; g.tiltMax = tiltMax; g.tiltMedian = tilts.slice().sort(function (x, y) { return x - y; })[tilts.length >> 1]; g.line = LN;
  return g;
}

// A pilot's ghost from a passes file. ctx = { doc, out (buildMdc()) }.
//   pilot.line given ("tools/route2.json"): the pilot's laps ARE the reference line; each lap is cut from it between
//     its own start and finish crossing, and the lap's start is pinned to pilot.laps[i].start (the lap-1 line is in
//     the door 0.09 s after the audited start, so the first leg is retimed by that much and the lap time is the DVR's).
//   otherwise: RETIME MODE. For lap i the reference lap `shape` (1 or 2 of the reference line; default 1 for the
//     first lap, 2 for the others, which start at speed) is flown at the pilot's pass times: the reference's start and
//     finish crossings go to the pilot's start and finish, every scored row's reference pass time to the pilot's,
//     the times in between through a monotone cubic. Unscored rows (funnels, fly-overs) are used only when the lap
//     says "anchorUnscored": true. "legs": { "3-4": [[x, y, z] or [x, y, z, f], ...] } replaces the reference points
//     between two rows by the pilot's own (f = fraction of the leg's time, else spread by distance).
function mdcPilotGhost(ctx, pilot, opts) {
  opts = opts || {};
  var doc = ctx.doc, out = ctx.out, R2 = out.route2, looks2 = out.looks2, refLaps = out.laps, lines = [], info = [], laps = [];
  var f2 = function (v) { return v.toFixed(2); }, f3 = function (v) { return v.toFixed(3); };
  var scoredRows = refLaps[0].passes.filter(function (p) { return p.seq !== null; }).map(function (p) { return p.n; });
  var refScore = mdcScoreLaps(doc, R2, refLaps.length).credits, nSt = doc.sequence.length;
  // credits of reference lap j (1-based): door, 35 stations, door
  var refCred = function (j) { return refScore.slice((j - 1) * nSt, j * nSt + 1); };
  var own = !!pilot.line && !opts.retime;
  (pilot.laps || []).forEach(function (pl, li) {
    var shape = own ? li + 1 : (pl.shape || opts.shape || (li === 0 ? 1 : 2));
    var ref = refLaps[shape - 1];
    if (!ref) throw new Error('lap ' + (li + 1) + ': no reference lap ' + shape);
    var rc = refCred(shape), tA = rc[0].t, tB = rc[rc.length - 1].t;
    if (rc.some(function (c) { return c.miss; })) throw new Error('the reference line does not score lap ' + shape);
    // the reference lap's own points, with a second of run-in and run-out
    var R = R2.filter(function (p) { return p[3] > tA - 1.6 && p[3] < tB + 0.9; }).map(function (p) { return p.slice(); });
    var looks = looks2;
    // per-leg shape overrides (retime mode): replace the points between two rows
    Object.keys(pl.legs || {}).forEach(function (key) {
      var ab = key.split('-').map(Number), pa = ref.passes.filter(function (p) { return p.n === ab[0]; })[0], pb = ref.passes.filter(function (p) { return p.n === ab[1]; })[0];
      if (!pa || !pb || !(ab[1] > ab[0])) throw new Error('lap ' + (li + 1) + ': leg "' + key + '" is not two rising row numbers');
      var near = function (pp) { var best = -1, bd = 1e9; for (var q = 0; q < R.length; q++) { var d = Math.abs(R[q][3] - pp.t); if (d < bd && Math.abs(R[q][0] - pp.x) < 0.02 && Math.abs(R[q][1] - pp.y) < 0.02) { bd = d; best = q; } } return best; };
      var ia = near(pa), ib = near(pb);
      if (ia < 0 || ib <= ia) throw new Error('lap ' + (li + 1) + ': leg "' + key + '": the rows are not points of the reference lap');
      var pts = pl.legs[key], chain = [R[ia]].concat(pts.map(function (p) { return [p[0], p[1], p[2], p.length > 3 ? R[ia][3] + p[3] * (R[ib][3] - R[ia][3]) : null]; })).concat([R[ib]]);
      for (var a = 0; a < chain.length - 1;) {
        var b = a + 1, len = 0, acc = 0, q;
        while (chain[b][3] === null) b++;
        for (q = a + 1; q <= b; q++) len += mdcV.len(mdcV.sub(chain[q], chain[q - 1]));
        for (q = a + 1; q < b; q++) { acc += mdcV.len(mdcV.sub(chain[q], chain[q - 1])); chain[q][3] = chain[a][3] + (chain[b][3] - chain[a][3]) * acc / Math.max(1e-6, len); }
        a = b;
      }
      R = R.slice(0, ia).concat(chain).concat(R.slice(ib + 1));
      looks = looks.filter(function (run) { return run[run.length - 1][0] < R[ia][3] || run[0][0] > R[ib][3]; });   // the lens faces along the new leg
      lines.push('  lap ' + (li + 1) + ': leg ' + key + ' replaced by ' + pts.length + ' point(s) of the pilot file');
    });
    // time pairs: reference -> pilot. The start and finish crossings go to the pilot's start and finish, so the lap
    // time is the pilot's. A scored row goes from where the reference line is credited to the pilot's pass time plus
    // the reference's own offset there (credit minus its pass time: the reference line is in an opening up to 0.1 s
    // after the frame that times the pass, and the same frame timed the pilot's). The pilot's own line: no change.
    var pairs = [[tA, pl.start]], refT = {};
    ref.passes.forEach(function (p) { refT[p.n] = p.t; });
    rc.slice(1, rc.length - 1).forEach(function (c) {
      var row = scoredRows[c.k], tp = pl.passes ? pl.passes[row] : undefined;
      if (typeof tp !== 'number') throw new Error('lap ' + (li + 1) + ': no pass time for row ' + row + ' (' + c.name + ')');
      pairs.push([c.t, tp + (c.t - refT[row])]);
    });
    if (!own && pl.anchorUnscored) ref.passes.forEach(function (p) { var tp = pl.passes[p.n]; if (p.seq === null && typeof tp === 'number') pairs.push([p.t, tp]); });
    pairs.push([tB, pl.finish]);
    pairs.sort(function (x, y) { return x[0] - y[0]; });
    if (own && (Math.abs(tA - pl.start) > 0.2 || Math.abs(tB - pl.finish) > 0.2)) throw new Error('lap ' + (li + 1) + ': the line crosses the start door at ' + f3(tA) + ' and ' + f3(tB) + ' s, the pilot file says ' + pl.start + ' and ' + pl.finish);
    for (var q = 1; q < pairs.length; q++) if (!(pairs[q][0] > pairs[q - 1][0]) || !(pairs[q][1] > pairs[q - 1][1])) throw new Error('lap ' + (li + 1) + ': pass times do not rise at ' + JSON.stringify(pairs[q - 1]) + ' -> ' + JSON.stringify(pairs[q]));
    var Rt = mdcRetime(R, pairs), lk = mdcRetimeLooks(looks, Rt.timeOf);
    var sc = mdcScoreLaps(doc, Rt, 1).credits;
    var miss = sc.filter(function (c) { return c.miss; });
    if (miss.length) throw new Error('lap ' + (li + 1) + ': the retimed line does not score ' + miss.map(function (c) { return c.name; }).join(', '));
    var g = mdcGhostLap(doc, Rt, lk, sc, opts);
    // how far every credit is from the pilot's pass time (solids: tools/make_ghost.sh --check, with the route checker)
    var worst = 0, worstRow = 0;
    sc.forEach(function (c, qi) {
      if (qi === 0 || qi === sc.length - 1) return;
      var tp = pl.passes && pl.passes[scoredRows[c.k]];
      if (typeof tp === 'number') { var e = Math.abs(c.t - tp); if (e > worst) { worst = e; worstRow = scoredRows[c.k]; } }
    });
    var back = mdcDecodeGhost(mdcUnB64(g.b64));
    if (back.count !== g.count || back.durationMs !== g.durationMs || back.splits.length !== nSt) throw new Error('lap ' + (li + 1) + ': the encoded ghost does not read back (' + back.splits.length + ' splits)');
    laps.push(g.b64);
    info.push({ lap: li + 1, shape: shape, mode: own ? 'own line' : 'retimed', startS: g.t0, finishS: g.t1, durationMs: g.durationMs, splits: g.splits, samples: g.count, bytes: g.bytes.length, route: Rt, looks: lk, ghost: g });
    lines.push('  lap ' + (li + 1) + ': ' + (own ? 'cut from the pilot\'s own line' : 'reference lap ' + shape + ' retimed through ' + pairs.length + ' pass times') + ', ' + f3(g.t0) + ' to ' + f3(g.t1) + ' s = ' + f2(g.durationMs / 1000) + ' s (pilot file ' + f2(pl.finish - pl.start) + ' s); ' + g.splits.length + ' splits, ' + g.count + ' samples at ' + g.rateHz + ' Hz, ' + g.bytes.length + ' bytes; greatest distance of a credit from its pass time ' + f3(worst) + ' s (row ' + worstRow + '); lean: median ' + g.tiltMedian.toFixed(0) + ', steepest ' + g.tiltMax.toFixed(0) + ' deg');
    if (Math.abs(g.durationMs / 1000 - (pl.finish - pl.start)) > 0.02) lines.push('  WARNING lap ' + (li + 1) + ': the ghost lap is ' + f3(g.durationMs / 1000) + ' s, the pilot file says ' + f3(pl.finish - pl.start));
  });
  return { name: String(pilot.pilot || 'Pilot'), note: String(pilot.note || ''), laps: laps, info: info, lines: lines };
}

// Compare two ghost laps (info entries of mdcPilotGhost): the splits, and the distance between the two craft at the
// same lap time, in document metres. -> lines.
function mdcCompareLaps(a, b, rows, label) {
  var lines = [], n = Math.min(a.ghost.count, b.ghost.count), K = MDC_K, sum = 0, mx = 0, mxT = 0, over = [], runStart = null, i, ds = [];
  for (i = 0; i < n; i++) {
    var d = Math.sqrt(Math.pow(a.ghost.pos[i * 3] - b.ghost.pos[i * 3], 2) + Math.pow(a.ghost.pos[i * 3 + 1] - b.ghost.pos[i * 3 + 1], 2) + Math.pow(a.ghost.pos[i * 3 + 2] - b.ghost.pos[i * 3 + 2], 2)) / K;
    ds.push(d); sum += d; if (d > mx) { mx = d; mxT = i / a.ghost.rateHz; }
    if (d > 1 && runStart === null) runStart = i;
    if ((d <= 1 || i === n - 1) && runStart !== null) { var m = 0; for (var q = runStart; q <= i; q++) m = Math.max(m, ds[q]); over.push((runStart / a.ghost.rateHz).toFixed(1) + '-' + (i / a.ghost.rateHz).toFixed(1) + ' s (up to ' + m.toFixed(1) + ' m)'); runStart = null; }
  }
  var sorted = ds.slice().sort(function (x, y) { return x - y; }), ws = 0, wk = 0;
  for (i = 0; i < Math.min(a.splits.length, b.splits.length); i++) { var e = Math.abs(a.splits[i] - b.splits[i]); if (e > ws) { ws = e; wk = i; } }
  lines.push(label + ': lap time ' + (a.durationMs / 1000).toFixed(2) + ' against ' + (b.durationMs / 1000).toFixed(2) + ' s; greatest split difference ' + (ws / 1000).toFixed(3) + ' s (station ' + (wk + 2) + ' of the sequence)');
  lines.push('  distance between the two craft at the same lap time: mean ' + (sum / n).toFixed(2) + ' m, median ' + sorted[n >> 1].toFixed(2) + ' m, 95 % under ' + sorted[Math.floor(n * 0.95)].toFixed(2) + ' m, greatest ' + mx.toFixed(2) + ' m at lap time ' + mxT.toFixed(1) + ' s');
  lines.push('  more than 1 m apart: ' + (over.length ? over.join(', ') : 'never'));
  return lines;
}

// Everything make_json.sh ships: one entry per pilot of ghosts/index.json, in that order (the first is the track's
// default ghost). readJson(path) reads a project file. -> { ghosts: [{ name, note, laps }], files: { path: text }, lines }.
function mdcBundle(ctx, readJson) {
  var index = readJson('ghosts/index.json'), ghosts = [], files = {}, lines = [], seen = {};
  (index.pilots || []).forEach(function (id) {
    if (!/^[a-z0-9][a-z0-9_-]{0,31}$/.test(id)) throw new Error('ghosts/index.json: "' + id + '" is not a file id (lower case letters, digits, - and _)');
    var pilot = readJson('ghosts/' + id + '.passes.json');
    if (pilot.track && pilot.track !== ctx.doc.id) throw new Error('ghosts/' + id + '.passes.json is for track ' + pilot.track + ', this is ' + ctx.doc.id);
    var g = mdcPilotGhost(ctx, pilot);
    if (!/^[A-Za-z0-9][A-Za-z0-9 ._-]{0,23}$/.test(g.name)) throw new Error('ghosts/' + id + '.passes.json: pilot name "' + g.name + '" must be 1 to 24 letters, digits, spaces, . _ -');
    if (seen[g.name.toLowerCase()]) throw new Error('two pilots are called ' + g.name);
    seen[g.name.toLowerCase()] = true;
    ghosts.push({ name: g.name, note: g.note.slice(0, 40), laps: g.laps });
    files['ghosts/' + id + '.ghost.json'] = JSON.stringify({ name: g.name, note: g.note, track: ctx.doc.id, madeBy: 'tools/make_ghost.js', laps: g.info.map(function (q) { return { lap: q.lap, mode: q.mode, shape: q.shape, startS: Math.round(q.startS * 1000) / 1000, finishS: Math.round(q.finishS * 1000) / 1000, durationMs: q.durationMs, splitsMs: q.splits, samples: q.samples, rateHz: MDC_GHOST_HZ, ghost: q.ghost.b64 }; }) }, null, 1);
    g.info.forEach(function (q) {
      files['ghosts/' + id + '.lap' + q.lap + '.route.json'] = JSON.stringify(q.route.map(function (p) { return p.slice(); }));
      files['ghosts/' + id + '.lap' + q.lap + '.look.json'] = JSON.stringify(q.looks.map(function (run) { return run.map(function (k) { return [Math.round(k[0] * 1000) / 1000, k[1], k[2]]; }); }));
    });
    lines.push(g.name + (g.note ? ' (' + g.note + ')' : '') + ', from ghosts/' + id + '.passes.json:');
    lines = lines.concat(g.lines);
  });
  return { ghosts: ghosts, files: files, lines: lines };
}

// Check one pilot's laps with the route checker (solids, 0.3 m offset, scoring, every pass within 0.1 s of the pilot's
// time, speed). truth = notes/gate_truth.json, plan = notes/plan.json. -> { lines, bad }.
function mdcCheckPilot(ctx, pilot, truth, plan, opts) {
  var g = mdcPilotGhost(ctx, pilot, opts), lines = [g.name + ':'].concat(g.lines), bad = 0;
  g.info.forEach(function (q) {
    var pl = pilot.laps[q.lap - 1], ref = ctx.out.laps[q.shape - 1], f = q.route.timeOf, t2 = JSON.parse(JSON.stringify(truth));
    t2.lapStart = pl.start; t2.lapEnd = pl.finish;
    t2.truth.forEach(function (w) { var refRow = ref.passes.filter(function (p) { return p.n === w.n; })[0], tp = pl.passes ? pl.passes[w.n] : undefined; w.t = w.n === 1 ? pl.start : (typeof tp === 'number' && (w.counted === 'gate' || w.counted === 'pole' || pl.anchorUnscored || q.mode === 'own line') ? tp : Math.round(f(refRow.t) * 1000) / 1000); });
    var passes = ref.passes.map(function (p) { var c = {}; for (var k in p) c[k] = p[k]; c.t = t2.truth.filter(function (w) { return w.n === p.n; })[0].t; return c; });
    var hover = (ref.hover || []).map(function (h) { return [f(h[0]), f(h[1]), h[2], h[3]]; });
    var res = checkMdc({ doc: ctx.doc, route: q.route.map(function (p) { return p.slice(); }), passes: passes, hover: hover, lapOnly: true }, t2, plan);
    // A retimed lap is another pilot's: its speed is theirs, so the 1 to 11 m/s band (set for the reference pilot's
    // line) is a warning there. It marks a leg worth a look: a shape override, or "anchorUnscored".
    var probs = res.lines.filter(function (l) { return /^[A-Z][A-Z0-9]+ /.test(l) && !/^(ROUTE CLEAR|NOT CLEAR)/.test(l); });
    var hard = q.mode === 'own line' ? probs : probs.filter(function (l) { return !/^SPEED /.test(l); });
    bad += hard.length;
    lines.push('  lap ' + q.lap + ' through the route checker: ' + (hard.length ? hard.length + ' PROBLEM(S)' : 'clear') + (probs.length > hard.length ? ', ' + (probs.length - hard.length) + ' speed warning(s)' : ''));
    probs.forEach(function (l) { lines.push('    ' + (hard.indexOf(l) < 0 ? 'warning: ' : '') + l.slice(0, 260)); });
    res.lines.filter(function (l) { return /^worst gate-centre|^sim scoring/.test(l); }).forEach(function (l) { lines.push('    ' + l.replace('; the slow place is the declared hover at the stand, 27.0-27.8)', ')').replace(/:$/, '')); });
  });
  return { lines: lines, bad: bad, ghost: g };
}

// PROOF OF THE RETIME MODE: the pilot's own lap 2, made a second time from the lap-1 shape and the lap-2 pass times
// alone (as a new pilot's lap would be), against the hand-built lap 2. -> { lines, bad }.
function mdcProveRetime(ctx, pilot, truth, plan) {
  var hand = mdcPilotGhost(ctx, pilot), lines = [], bad = 0;
  var only2 = { pilot: pilot.pilot, note: 'retime proof', laps: [{ start: pilot.laps[1].start, finish: pilot.laps[1].finish, passes: pilot.laps[1].passes, shape: 1 }] };
  var chk = mdcCheckPilot(ctx, only2, truth, plan, { retime: true }), re = chk.ghost;
  lines.push('RETIME PROOF: ' + pilot.pilot + '\'s lap 2 made from the LAP-1 SHAPE and the 35 lap-2 pass times (plus start and finish), against the hand-built lap 2');
  lines = lines.concat(chk.lines.slice(1));
  lines = lines.concat(mdcCompareLaps(re.info[0], hand.info[1], null, '  retimed against hand-built'));
  // and the trivial case: lap 1 retimed to its own times must be lap 1
  var only1 = { pilot: pilot.pilot, laps: [{ start: pilot.laps[0].start, finish: pilot.laps[0].finish, passes: pilot.laps[0].passes, shape: 1 }] };
  var same = mdcPilotGhost(ctx, only1, { retime: true });
  var cmp = mdcCompareLaps(same.info[0], hand.info[0], null, '  lap 1 retimed to its own pass times against lap 1 as built');
  lines = lines.concat(cmp);
  var m = /greatest ([0-9.]+) m/.exec(cmp[1]);
  if (!m || Number(m[1]) > 0.35) { bad++; lines.push('  PROOF FAILED: retiming a lap to its own times moved it by more than 0.35 m'); }
  if (Math.abs(re.info[0].durationMs - hand.info[1].durationMs) > 20) { bad++; lines.push('  PROOF FAILED: the retimed lap time is not the hand-built one'); }
  bad += chk.bad;
  lines.push(bad ? 'RETIME PROOF FAILED: ' + bad + ' problem(s)' : 'RETIME PROOF PASSED: the retimed lap scores all 35 stations and the finish, has the hand-built lap time, and every credit within 0.1 s of the pilot\'s pass time; where its path differs from the hand-built lap is listed above (those are the legs lap 2 was reshaped on)');
  return { lines: lines, bad: bad };
}
