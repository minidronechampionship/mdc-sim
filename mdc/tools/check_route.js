// Checker for the MDC track (run by tools/check_route.sh through JXA; plain JS, no imports).
// checkMdc(out, truth, plan) -> { lines: [...], bad: n }. out = buildMdc() result, truth = notes/gate_truth.json,
// plan = notes/plan.json. It rebuilds the racing line exactly as sim-fork/src/flythrough.js does (centripetal
// Catmull-Rom through tools/route.json's points, 24 sub-steps a span, monotone cubic from t to distance) and checks:
//   SOLID    the line stays 0.15 m off every solid: blocks (oriented boxes, bottom at position.z, skipped when
//            solid:false), table tops and legs, chairs, the Christmas tree (cone), LED poles, every gate frame (posts,
//            bars, ring, hexagon, arch, both levels of a doubleStack, stand posts; nothing for an unbuilt doorway),
//            and the hall shell (floor, four walls, ceiling). The closest approaches are listed.
//   OFFSET   (repair round) the line shifted 0.3 m to the left and to the right of travel (in plan) keeps the craft's
//            centre 0.10 m off every solid (whoop radius 0.051 m); the closest approaches are listed,
//   CENTRE   every sequenced opening has its centre within 0.2 m of the line,
//   DIRECTION and is flown in the declared direction (within 41 degrees of the gate's axis, entry sign applied),
//   TIME     at the audited time within 0.1 s (gates: closest approach to the centre; poles: the moment the pole is
//            abeam, i.e. square to the heading; funnels and fly-overs: the line is within 0.3 m of the declared point at the audited time),
//   SIDE     every pole is passed on the audited side, within 1.6 m, at pole height,
//   SPEED    the speed along the line stays within 1 to 11 m/s,
//   COUNT / ORDER / KIND / COLOUR / LEVEL / FLOOR   the sequence equals gate_truth one to one,
//   PLAN     every piece of the lap stands within 0.75 m (plan view) of its row in plan.json's lap.
//            Four rows are documented corrections of the plan (PLAN_FIX below: honeycomb pass 2, the white cell, and
//            slalom poles 2 and 4, which the pilot's note 16 of 20 Dec puts in a zig zag);
//            those pieces are held to 0.2 m of the corrected place instead, and are listed in the output.
// ---- shared by checkMdc, checkMdcLaps and tools/make_ghost.js (which loads this file) ----
var mdcV = {
  sub: function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; },
  addv: function (a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; },
  mul: function (a, q) { return [a[0] * q, a[1] * q, a[2] * q]; },
  len: function (a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); }
};
mdcV.segDist = function (p, a, b) {
  var ab = mdcV.sub(b, a), ap = mdcV.sub(p, a), q = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2];
  var u = q > 1e-12 ? Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / q)) : 0;
  return mdcV.len(mdcV.sub(p, mdcV.addv(a, mdcV.mul(ab, u))));
};
// The racing line through route points R = [[x, y, z, t, ...], ...], exactly as sim-fork/src/flythrough.js builds it:
// sAt(t) = distance along it at time t, atS(s) = the point at that distance.
function mdcLine(R) {
  var N = R.length, i, k;
  var sub = mdcV.sub, addv = mdcV.addv, mul = mdcV.mul, len = mdcV.len;
  function catmull(p0, p1, p2, p3, u) {
    var knot = function (a, b) { return Math.max(1e-4, Math.sqrt(len(sub(b, a)))); };
    var t0 = 0, t1 = t0 + knot(p0, p1), t2 = t1 + knot(p1, p2), t3 = t2 + knot(p2, p3), t = t1 + (t2 - t1) * u;
    var mix = function (a, b, ta, tb) { return addv(mul(a, (tb - t) / (tb - ta)), mul(b, (t - ta) / (tb - ta))); };
    var a1 = mix(p0, p1, t0, t1), a2 = mix(p1, p2, t1, t2), a3 = mix(p2, p3, t2, t3);
    var b1 = mix(a1, a2, t0, t2), b2 = mix(a2, a3, t1, t3);
    return mix(b1, b2, t1, t2);
  }
  var P = R.map(function (q) { return [q[0], q[1], q[2]]; }), T = R.map(function (q) { return q[3]; });
  var SUB = 24, pts = [], dist = [], knotS = [0], run = 0;
  for (i = 0; i < N - 1; i++) {
    var p0 = i > 0 ? P[i - 1] : addv(P[0], sub(P[0], P[1]));
    var p3 = i + 2 < N ? P[i + 2] : addv(P[N - 1], sub(P[N - 1], P[N - 2]));
    for (k = 0; k < SUB; k++) {
      var pp = catmull(p0, P[i], P[i + 1], p3, k / SUB);
      if (pts.length && k > 0) run += len(sub(pp, pts[pts.length - 1]));   // as flythrough.js (round-1 fix: the span's first sub-step is not counted twice)
      pts.push(pp); dist.push(run);
    }
    run += len(sub(P[i + 1], pts[pts.length - 1]));
    knotS.push(run);
    if (i === N - 2) { pts.push(P[N - 1]); dist.push(run); }
  }
  var dd = [], mm = [];
  for (i = 0; i < N - 1; i++) dd.push((knotS[i + 1] - knotS[i]) / (T[i + 1] - T[i]));
  mm[0] = dd[0]; mm[N - 1] = dd[N - 2];
  for (i = 1; i < N - 1; i++) mm[i] = dd[i - 1] * dd[i] <= 0 ? 0 : (2 * dd[i - 1] * dd[i]) / (dd[i - 1] + dd[i]);
  var total = run;
  function sAt(t) {
    if (t <= T[0]) return 0;
    if (t >= T[N - 1]) return total;
    var lo = 0, hi = N - 1;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (T[mid] <= t) lo = mid; else hi = mid; }
    var h = T[hi] - T[lo], u = (t - T[lo]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * knotS[lo] + (u3 - 2 * u2 + u) * h * mm[lo] + (-2 * u3 + 3 * u2) * knotS[hi] + (u3 - u2) * h * mm[hi];
  }
  function atS(s) {
    if (s <= 0) return pts[0];
    if (s >= total) return pts[pts.length - 1];
    var lo = 0, hi = dist.length - 1;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (dist[mid] <= s) lo = mid; else hi = mid; }
    var span = dist[hi] - dist[lo], u = span > 1e-9 ? (s - dist[lo]) / span : 0;
    return addv(mul(pts[lo], 1 - u), mul(pts[hi], u));
  }
  return { N: N, P: P, T: T, pts: pts, dist: dist, knotS: knotS, total: total, sAt: sAt, atS: atS };
}
// The sim's scoring stations of a document, in sequence order (see the SCORE comment in checkMdc for what is ported).
function mdcStations(doc) {
  var els = doc.elements, seq = doc.sequence, byId = {}, k, j;
  for (j = 0; j < els.length; j++) byId[els[j].id] = els[j];
  var sub = mdcV.sub, mul = mdcV.mul, len = mdcV.len, POLE_MIN = 14 * 0.0254;
  var stations = [], knotsS = [];
  var startEl = els.filter(function (q) { return q.type === 'startPads'; })[0];
  var hyp = function (x, y) { return Math.sqrt(x * x + y * y); };
  var raw = [];
  for (k = 0; k < seq.length; k++) {
    var e = byId[seq[k].elementId];
    if (!e) continue;
    var isAp = e.dims && e.dims.clearW !== undefined && e.type !== 'pole' && e.type !== 'flag' && e.type !== 'cone' && e.type !== 'waypoint';
    var pos;
    if (isAp) { var lv = Math.max(1, Math.round(e.dims.levels || 1)), ai = Math.min(Math.max(0, seq[k].apertureIndex || 0), lv - 1); pos = [e.position.x, e.position.y, (e.position.z || 0) + e.dims.sillH + ai * e.dims.levelPitch + e.dims.clearH / 2]; }
    else pos = [e.position.x, e.position.y, e.position.z || 0];
    raw.push({ pos: pos, sq: seq[k], el: e, ap: isAp, k: k });
  }
  for (var q = 0; q < raw.length; q++) {
    var rw = raw[q], e2 = rw.el, s2 = rw.sq;
    var before = raw[Math.max(0, q - 1)].pos, after = raw[Math.min(raw.length - 1, q + 1)].pos, cd = sub(after, before), cl = len(cd);
    var chainDir = cl > 1e-9 ? mul(cd, 1 / cl) : [1, 0, 0];
    if (rw.ap) {
      var nrm = [Math.cos(e2.yaw), Math.sin(e2.yaw), 0];
      var sgn = s2.entry === 0 || s2.entry == null ? ((nrm[0] * chainDir[0] + nrm[1] * chainDir[1]) >= 0 ? 1 : -1) : s2.entry;
      var kn = { pos: rw.pos, tan: mul(nrm, sgn) };
      knotsS.push(kn);
      var shape = e2.type === 'hoop' ? 'circle' : (e2.type === 'hexGate' ? 'hex' : 'square'), hw = e2.dims.clearW / 2, hh = e2.dims.clearH / 2, poly;
      if (e2.unbuilt === true && Array.isArray(e2.outline)) {   // CONTRACT.md 11: the opening's own corners, turned for the way it is flown
        poly = e2.outline.map(function (pt) { return [sgn * pt[0], pt[1]]; });
        shape = 'outline';
      } else if (e2.type === 'hoop' && e2.arch) {
        var rise = Math.min(hw, hh * 2), spring = hh - rise; poly = [[-hw, -hh], [hw, -hh]];
        for (var a8 = 0; a8 <= 16; a8++) poly.push([hw * Math.cos(Math.PI * a8 / 16), spring + rise * Math.sin(Math.PI * a8 / 16)]);
        shape = 'arch';
      } else if (shape === 'circle') { poly = []; for (var c8 = 0; c8 < 64; c8++) poly.push([hw * Math.cos(2 * Math.PI * c8 / 64), hh * Math.sin(2 * Math.PI * c8 / 64)]); }
      else if (shape === 'hex') poly = [[hw, 0], [hw / 2, hh], [-hw / 2, hh], [-hw, 0], [-hw / 2, -hh], [hw / 2, -hh]];
      else poly = [[hw, hh], [-hw, hh], [-hw, -hh], [hw, -hh]];
      stations.push({ k: rw.k, el: e2, virtual: false, C: rw.pos, n: [kn.tan[0], kn.tan[1]], poly: poly, shape: shape, w: e2.dims.clearW, h: e2.dims.clearH });
      continue;
    }
    var prev = knotsS.length ? knotsS[knotsS.length - 1] : (startEl ? { pos: [startEl.position.x, startEl.position.y, startEl.position.z || 0], tan: [Math.cos(startEl.yaw || 0), Math.sin(startEl.yaw || 0), 0] } : null);
    var clr = Math.max(0, s2.clearance != null ? s2.clearance : ((e2.dims && e2.dims.clearance) || 0)), travel = null, passDir;
    if (e2.yawOverridden) {
      passDir = [Math.cos(e2.yaw), Math.sin(e2.yaw)];
      if (prev) {
        var along = [-passDir[1], passDir[0]], pl = hyp(prev.tan[0], prev.tan[1]), pt2 = pl > 1e-9 ? [prev.tan[0] / pl, prev.tan[1] / pl] : [1, 0], stp = Math.max(0.05, clr);
        var sgn2 = along[0] * (e2.position.x - (prev.pos[0] + pt2[0] * stp)) + along[1] * (e2.position.y - (prev.pos[1] + pt2[1] * stp));
        if (Math.abs(sgn2) >= 1e-6) travel = sgn2 >= 0 ? along : [-along[0], -along[1]];
      }
      if (!travel) travel = [chainDir[0], chainDir[1]];
    } else {
      travel = [chainDir[0], chainDir[1]];
      var tl0 = hyp(travel[0], travel[1]), fl = tl0 > 1e-9 ? [travel[0] / tl0, travel[1] / tl0] : [1, 0], ps = s2.passSide === 'right' ? -1 : 1;
      passDir = [-fl[1] * ps, fl[0] * ps];
    }
    var tl = hyp(travel[0], travel[1]); travel = tl > 1e-9 ? [travel[0] / tl, travel[1] / tl] : [1, 0];
    knotsS.push({ pos: [e2.position.x + passDir[0] * clr, e2.position.y + passDir[1] * clr, rw.pos[2]], tan: [travel[0], travel[1], 0] });
    if (e2.type === 'waypoint' || clr < 0.05) { stations.push({ k: rw.k, el: e2, none: true }); continue; }
    var cw = Math.max(POLE_MIN * 2, clr * 2 + POLE_MIN), ch = Math.max(cw, (e2.dims && e2.dims.height) || 0);
    stations.push({ k: rw.k, el: e2, virtual: true, C: [e2.position.x + passDir[0] * cw / 2, e2.position.y + passDir[1] * cw / 2, rw.pos[2] + ch / 2], n: travel,
      poly: [[cw / 2, ch / 2], [-cw / 2, ch / 2], [-cw / 2, -ch / 2], [cw / 2, -ch / 2]], shape: 'square', w: cw, h: ch, passDir: passDir, clr: clr });
  }
  return { stations: stations, knots: knotsS };
}
// The line in FT-second steps, and the crossings of a station's plane by it.
function mdcFine(LN, FT) {
  var sub = mdcV.sub, len = mdcV.len, segDist = mdcV.segDist, T = LN.T, N = LN.N, sAt = LN.sAt, atS = LN.atS, i;
  var F = [], cumF = [0];
  for (var tf = T[0]; tf <= T[N - 1] + 1e-9; tf += FT) F.push({ t: tf, p: atS(sAt(tf)) });
  for (i = 1; i < F.length; i++) cumF.push(cumF[i - 1] + len(sub(F[i].p, F[i - 1].p)));
  function inside(poly, x, y) { var c = false; for (var a = 0, b = poly.length - 1; a < poly.length; b = a++) { if (((poly[a][1] > y) !== (poly[b][1] > y)) && (x < (poly[b][0] - poly[a][0]) * (y - poly[a][1]) / (poly[b][1] - poly[a][1]) + poly[a][0])) c = !c; } return c; }
  function edgeDist(poly, x, y) { var m = 1e9; for (var a = 0, b = poly.length - 1; a < poly.length; b = a++) { var d0 = segDist([x, y, 0], [poly[a][0], poly[a][1], 0], [poly[b][0], poly[b][1], 0]); if (d0 < m) m = d0; } return m; }
  function loc(st, p) { var dx = p[0] - st.C[0], dy = p[1] - st.C[1]; return [-dx * st.n[1] + dy * st.n[0], p[2] - st.C[2], dx * st.n[0] + dy * st.n[1]]; }
  // Crossings of a station's plane by the fine line from index i0 on: { i, t, x, y, fwd, in, edge }.
  function crossings(st, from, to) {
    var out2 = [], a = loc(st, F[from].p);
    for (var q = from + 1; q <= to; q++) {
      var b = loc(st, F[q].p);
      if ((a[2] < 0 && b[2] >= 0) || (a[2] > 0 && b[2] <= 0)) {
        var u = a[2] / (a[2] - b[2]), x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, isIn = inside(st.poly, x, y), ed = edgeDist(st.poly, x, y);
        out2.push({ i: q, t: F[q - 1].t + FT * u, x: x, y: y, fwd: b[2] > a[2], isIn: isIn, edge: isIn ? ed : -ed });
      }
      a = b;
    }
    return out2;
  }
  return { F: F, FT: FT, cumF: cumF, crossings: crossings };
}
function checkMdc(out, truth, plan) {
  var R = out.route, doc = out.doc, els = doc.elements, seq = doc.sequence, passes = out.passes || [];
  var lines = [], notes = [], M = 0.15;
  var bad = function (tag, s) { lines.push(tag + ' ' + s); };
  var f2 = function (v) { return v.toFixed(2); }, f3 = function (v) { return v.toFixed(3); };
  var N = R.length, i, j, k;
  var FW = doc.field.width, FD = doc.field.depth, FH = doc.field.height || 4;
  if (FW !== 22 || FD !== 34 || doc.field.exact !== true) bad('FIELD', 'field is ' + FW + ' x ' + FD + ', exact ' + doc.field.exact + ' (must be exactly 22 x 34, exact)');
  for (i = 0; i < N; i++) for (k = 0; k < 4; k++) if (typeof R[i][k] !== 'number' || !isFinite(R[i][k])) { bad('ROUTE', 'point ' + i + ' is not four numbers'); return { lines: lines.concat(['NOT CLEAR: route unreadable']), bad: 1 }; }
  var timeOk = true;
  for (i = 1; i < N; i++) if (!(R[i][3] > R[i - 1][3])) { bad('TIME', 'route time not increasing at point ' + i + ' (t ' + R[i - 1][3] + ' then ' + R[i][3] + ')'); timeOk = false; }
  if (!timeOk) return { lines: lines.concat(['NOT CLEAR: ' + lines.length + ' problem(s) above']), bad: lines.length };

  // ---- the line, as flythrough.js builds it (mdcLine above) ----
  var sub = mdcV.sub, addv = mdcV.addv, mul = mdcV.mul, len = mdcV.len;
  var LN = mdcLine(R), T = LN.T, total = LN.total, sAt = LN.sAt, atS = LN.atS;
  var DT = 0.01, S = [];   // samples: { t, p, v (unit tangent), sp (speed) }
  for (var t = T[0]; t <= T[N - 1] + 1e-9; t += DT) S.push({ t: t, p: atS(sAt(t)) });
  for (i = 0; i < S.length; i++) {
    var a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], dv = sub(b.p, a.p), l = len(dv);
    S[i].raw = l / (b.t - a.t); S[i].v = l > 1e-9 ? mul(dv, 1 / l) : [1, 0, 0];
  }
  // Speed = path run over a 0.1 s window; the slowest instant is reported as 'raw'. (Until round 1 flythrough.js counted
  // the first sub-step of every span twice; fixed there and here together.)
  var cum = [0]; for (i = 1; i < S.length; i++) cum.push(cum[i - 1] + len(sub(S[i].p, S[i - 1].p)));
  var rawMin = 1e9;
  for (i = 0; i < S.length; i++) { var i0w = Math.max(0, i - 5), i1w = Math.min(S.length - 1, i + 5); S[i].sp = (cum[i1w] - cum[i0w]) / (S[i1w].t - S[i0w].t); if (i > 0 && i < S.length - 1 && S[i].raw < rawMin) rawMin = S[i].raw; }
  function sampleAt(t) { return S[Math.max(0, Math.min(S.length - 1, Math.round((t - T[0]) / DT)))]; }

  // ---- solids ----
  var solids = [];
  function segDist(p, a, b) {
    var ab = sub(b, a), ap = sub(p, a), q = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2];
    var u = q > 1e-12 ? Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / q)) : 0;
    return len(sub(p, addv(a, mul(ab, u))));
  }
  function addBox(name, cx, cy, yaw, w, dp, z0, z1) {
    var c = Math.cos(-yaw), s = Math.sin(-yaw);
    solids.push({ name: name, d: function (p) {
      var dx = p[0] - cx, dy = p[1] - cy, lx = dx * c - dy * s, ly = dx * s + dy * c;
      var ax = Math.max(0, Math.abs(lx) - w / 2), ay = Math.max(0, Math.abs(ly) - dp / 2), az = Math.max(0, z0 - p[2], p[2] - z1);
      return Math.sqrt(ax * ax + ay * ay + az * az);
    } });
  }
  function addSegs(name, segs, rad) {
    solids.push({ name: name, d: function (p) { var m = 1e9; for (var q = 0; q < segs.length; q++) { var x = segDist(p, segs[q][0], segs[q][1]); if (x < m) m = x; } return Math.max(0, m - rad); } });
  }
  var kinds = {};
  for (j = 0; j < els.length; j++) {
    var e = els[j], d = e.dims || {}, z0 = e.position.z || 0, nm = (e.name || e.type) + ' (' + e.id + ')';
    kinds[e.type] = (kinds[e.type] || 0) + 1;
    if (e.type === 'block') { if (e.solid !== false) addBox(nm, e.position.x, e.position.y, e.yaw, d.width, d.depth, z0, z0 + d.height); }
    else if (e.type === 'barrier' || e.type === 'banner' || e.type === 'chair') addBox(nm, e.position.x, e.position.y, e.yaw, d.width, d.depth, z0, z0 + d.height);
    else if (e.type === 'table') {
      addBox(nm + ' top', e.position.x, e.position.y, e.yaw, d.width, d.depth, z0 + d.height - 0.05, z0 + d.height);
      var cy = Math.cos(e.yaw), sy = Math.sin(e.yaw);
      for (var sx = -1; sx <= 1; sx += 2) for (var sz = -1; sz <= 1; sz += 2) {
        var lx = sx * (d.width / 2 - 0.06), ly = sz * (d.depth / 2 - 0.06);
        addBox(nm + ' leg', e.position.x + lx * cy - ly * sy, e.position.y + lx * sy + ly * cy, e.yaw, 0.05, 0.05, z0, z0 + d.height);
      }
    }
    else if (e.type === 'xmasTree' || e.type === 'tree') (function (e, d, z0, nm) {
      var H = d.height || 2.6, Rr = d.radius || 0.9;
      solids.push({ name: nm, d: function (p) {
        var rho = Math.sqrt(Math.pow(p[0] - e.position.x, 2) + Math.pow(p[1] - e.position.y, 2)), z = p[2] - z0;
        if (z >= 0 && z <= H && rho <= Rr * (1 - z / H)) return 0;
        var q = [rho, z, 0];
        return Math.min(segDist(q, [Rr, 0, 0], [0, H, 0]), segDist(q, [0, 0, 0], [Rr, 0, 0]));
      } });
    })(e, d, z0, nm);
    else if (e.type === 'pole' || e.type === 'flag') addSegs(nm, [[[e.position.x, e.position.y, z0], [e.position.x, e.position.y, z0 + d.height]]], 0.03);
    else if (e.type === 'horizontalPole') { var hc = Math.cos(e.yaw), hs = Math.sin(e.yaw); addSegs(nm, [[[e.position.x - hc * d.width / 2, e.position.y - hs * d.width / 2, z0], [e.position.x + hc * d.width / 2, e.position.y + hs * d.width / 2, z0]]], 0.03); }
    else if (d.clearW !== undefined) {
      if (e.unbuilt) continue;
      var ux = -Math.sin(e.yaw), uy = Math.cos(e.yaw), half = d.clearW / 2, zb = z0 + d.sillH, lev = d.levels || 1, segs = [];
      var Q = function (u, z) { return [e.position.x + ux * u, e.position.y + uy * u, z]; };
      var poly = function (ps, closed) { for (var q = 0; q + 1 < ps.length; q++) segs.push([ps[q], ps[q + 1]]); if (closed) segs.push([ps[ps.length - 1], ps[0]]); };
      if (e.type === 'gate' || e.type === 'doubleStack' || e.type === 'ladder' || e.type === 'tower') {
        var top = zb + (lev - 1) * d.levelPitch + d.clearH, foot = (e.floating && d.sillH > 0) ? zb : z0;
        segs.push([Q(-half, foot), Q(-half, top)], [Q(half, foot), Q(half, top)], [Q(-half, top), Q(half, top)]);
        if (!e.portal) { if (d.sillH > 0.02) segs.push([Q(-half, zb), Q(half, zb)]); for (k = 1; k < lev; k++) segs.push([Q(-half, zb + k * d.levelPitch - 0.02), Q(half, zb + k * d.levelPitch - 0.02)]); }
      } else if (e.type === 'hoop' && e.arch) {
        var ry = Math.min(half, d.clearH), base = z0 + d.clearH - ry, ps = [Q(half, z0), Q(half, base)];
        for (k = 1; k < 16; k++) ps.push(Q(half * Math.cos(Math.PI * k / 16), base + ry * Math.sin(Math.PI * k / 16)));
        ps.push(Q(-half, base), Q(-half, z0)); poly(ps, false);
      } else if (e.type === 'hoop') {
        var zc = zb + d.clearH / 2, rr = [];
        for (k = 0; k < 24; k++) rr.push(Q(half * Math.cos(2 * Math.PI * k / 24), zc + (d.clearH / 2) * Math.sin(2 * Math.PI * k / 24)));
        poly(rr, true);
        if (!e.floating && d.sillH > 0.1) segs.push([Q(0, z0), Q(0, zb)]);
      } else if (e.type === 'hexGate') {
        var zh = zb + d.clearH / 2, hh = d.clearH / 2;
        poly([Q(half, zh), Q(half / 2, zh + hh), Q(-half / 2, zh + hh), Q(-half, zh), Q(-half / 2, zh - hh), Q(half / 2, zh - hh)], true);
        if (!e.floating && d.sillH > 0.1) segs.push([Q(0, z0), Q(0, zb)]);
      } else { bad('UNKNOWN', 'aperture type ' + e.type + ' (' + e.id + ') is not understood by the checker'); continue; }
      addSegs(nm + ' frame', segs, 0.03);
    }
    else if (e.type === 'startPads' || e.type === 'waypoint') { /* flat pads, points: nothing solid */ }
    else bad('UNKNOWN', 'element type ' + e.type + ' (' + e.id + ') is not understood by the checker');
  }
  solids.push({ name: 'hall floor', d: function (p) { return p[2]; } });
  solids.push({ name: 'hall ceiling', d: function (p) { return FH - p[2]; } });
  solids.push({ name: 'hall wall x=0', d: function (p) { return p[0]; } });
  solids.push({ name: 'hall wall x=' + FW, d: function (p) { return FW - p[0]; } });
  solids.push({ name: 'hall wall y=0', d: function (p) { return p[1]; } });
  solids.push({ name: 'hall wall y=' + FD, d: function (p) { return FD - p[1]; } });
  var mins = [];
  for (j = 0; j < solids.length; j++) {
    var best = 1e9, bt = 0, fn = solids[j].d;
    var nearI = [];   // samples within reach of a 0.3 m sideways error (for OFFSET below)
    for (i = 0; i < S.length; i++) { var x = fn(S[i].p); if (x < best) { best = x; bt = S[i].t; } if (x < 0.45) nearI.push(i); }
    solids[j].nearI = nearI;
    mins.push({ name: solids[j].name, d: best, t: bt });
    if (best < M) bad('SOLID', solids[j].name + ': the line comes within ' + f3(best) + ' m at t ' + f2(bt) + ' s (needs ' + M + ')');
  }
  mins.sort(function (a, b) { return a.d - b.d; });

  // ---- OFFSET (repair round): a pilot is never exactly on the line. The whole line is shifted 0.3 m to the left and
  //      0.3 m to the right of the travel direction (in plan) and must still keep the craft's centre OFFM off every
  //      solid (whoop radius 0.051 m + margin). This is what the sim's own contact test found on the round-4 track: at
  //      +0.3 m the craft scraped the bookshelf ends east of the slalom row (43.4, 46.6, 49.2 s).
  var OFF = 0.3, OFFM = 0.1, offMins = [];
  for (j = 0; j < solids.length; j++) {
    var ob = 1e9, obt = 0, obs = 0, ofn = solids[j].d;
    for (var ni = 0; ni < solids[j].nearI.length; ni++) {
      i = solids[j].nearI[ni];   // a 0.3 m shift cannot bring the craft within OFFM of a solid the line is 0.45 m from
      if (S[i].t < T[0] + 0.25) continue;                       // sitting on the pad: the floor is under it by design
      var vx = S[i].v[0], vy = S[i].v[1], vl = Math.sqrt(vx * vx + vy * vy);
      if (vl < 1e-6) continue;
      for (var sd = -1; sd <= 1; sd += 2) {
        var xo = ofn([S[i].p[0] - sd * OFF * vy / vl, S[i].p[1] + sd * OFF * vx / vl, S[i].p[2]]);
        if (xo < ob) { ob = xo; obt = S[i].t; obs = sd; }
      }
    }
    offMins.push({ name: solids[j].name, d: ob, t: obt, side: obs });
    if (ob < OFFM) bad('OFFSET', solids[j].name + ': 0.3 m ' + (obs > 0 ? 'left' : 'right') + ' of the line the craft centre is ' + f3(ob) + ' m from it at t ' + f2(obt) + ' s (needs ' + OFFM + ')');
  }
  offMins.sort(function (a, b) { return a.d - b.d; });

  // ---- speed ----
  var vmin = 1e9, vmax = 0, tvmin = 0, tvmax = 0, inBad = null;
  var HOV = (out.hover || []).filter(function (w) { return w && w.length >= 3 && w[1] > w[0] && w[1] - w[0] <= 3; });
  if ((out.hover || []).length !== HOV.length) bad('SPEED', 'a declared hover window is malformed or longer than 3 s');
  for (i = 0; i < HOV.length; i++) notes.push('  declared hover ' + f2(HOV[i][0]) + ' to ' + f2(HOV[i][1]) + ' s, floor ' + f2(Math.max(0.25, HOV[i][2])) + ' m/s: ' + (HOV[i][3] || ''));
  for (i = 1; i < S.length - 1; i++) {
    if (S[i].sp < vmin) { vmin = S[i].sp; tvmin = S[i].t; }
    if (S[i].sp > vmax) { vmax = S[i].sp; tvmax = S[i].t; }
    // A declared hover (out.hover = [[t0, t1, floor m/s, why], ...], at most 3 s each): where the race DVR shows the quad
    // standing off a piece, the line may creep; the floor there is the declared one (never under 0.25 m/s).
    var lowLim = 1;
    for (var hq = 0; hq < HOV.length; hq++) if (S[i].t >= HOV[hq][0] && S[i].t <= HOV[hq][1]) lowLim = Math.max(0.25, HOV[hq][2]);
    var ob = S[i].sp < lowLim ? 'below 1' : (S[i].sp > 11 ? 'above 11' : null);
    if (ob && !inBad) inBad = { what: ob, t0: S[i].t, ext: S[i].sp };
    if (inBad && ob) { inBad.t1 = S[i].t; inBad.ext = ob === 'below 1' ? Math.min(inBad.ext, S[i].sp) : Math.max(inBad.ext, S[i].sp); }
    if (inBad && !ob) { bad('SPEED', inBad.what + ' m/s from t ' + f2(inBad.t0) + ' to ' + f2(inBad.t1) + ' s (' + f2(inBad.ext) + ' m/s)'); inBad = null; }
  }
  if (inBad) bad('SPEED', inBad.what + ' m/s from t ' + f2(inBad.t0) + ' to ' + f2(inBad.t1) + ' s (' + f2(inBad.ext) + ' m/s)');

  // ---- the sequence against gate_truth ----
  var byId = {}; for (j = 0; j < els.length; j++) byId[els[j].id] = els[j];
  var rows = truth.truth, want = rows.filter(function (q) { return q.counted === 'gate' || q.counted === 'pole'; });
  var gateN = want.filter(function (q) { return q.counted === 'gate'; }).length, poleN = want.length - gateN;
  if (gateN !== truth.gateCount || poleN !== truth.poleCount) bad('TRUTH', 'gate_truth.json lists ' + gateN + ' gates and ' + poleN + ' poles but declares ' + truth.gateCount + ' and ' + truth.poleCount);
  if (seq.length !== want.length) bad('COUNT', 'the sequence has ' + seq.length + ' entries, the audit has ' + want.length + ' (' + gateN + ' gate passes + ' + poleN + ' poles)');
  function hueClass(hex) {
    var r = parseInt(hex.substr(1, 2), 16) / 255, g = parseInt(hex.substr(3, 2), 16) / 255, b = parseInt(hex.substr(5, 2), 16) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx > 0 ? (mx - mn) / mx : 0, h = 0;
    if (sat < 0.25) return 'white';
    if (mx === r) h = 60 * (((g - b) / (mx - mn)) % 6); else if (mx === g) h = 60 * ((b - r) / (mx - mn) + 2); else h = 60 * ((r - g) / (mx - mn) + 4);
    if (h < 0) h += 360;
    return h < 15 || h >= 346 ? 'red' : h < 45 ? 'orange' : h < 70 ? 'yellow' : h < 165 ? 'green' : h < 200 ? 'cyan' : h < 256 ? 'blue' : h < 290 ? 'purple' : 'pink';
  }
  var KIND = { portal: 'gate', square: 'gate', ring: 'hoop', hex: 'hexGate', arch: 'hoop', pole: 'pole' };
  // Places where the track deliberately leaves plan.json's lap row, with the frames that say so (notes/BUILD.md,
  // section 4). Everything else must be within 0.75 m of the plan.
  var PLAN_FIX = {
    13: { x: 11.86, y: 15, why: 'pass 2 is flown through cell B, the next cell east of A (DJIG0381 39.00-39.20), not through A again' },
    15: { x: 12.72, y: 15, why: 'the white cell D hangs directly UNDER cell C, sharing an edge (DJIG0381 38.6-39.2, 40.2-40.5), not in a fourth column' },
    // pilot note 16 (20 Dec, review of the side-by-side video): "the slalom was on a zig zag and you did it on a straight line"
    17: { x: 13.0, y: 9.1, why: 'pilot note 16: the slalom is a ZIG ZAG; pole 2 stands on the nave (west) side of its table (DJIG0381 44.35-44.45, 99.7-100.25), not on the straight row at x 14' },
    19: { x: 13.0, y: 5.7, why: 'pilot note 16: the slalom is a ZIG ZAG; pole 4 stands on the nave (west) corner of the block it shares with pole 3 (DJIG0381 47.1-48.25, 102.2-102.5), not on the straight row at x 14' }
  }, fixNotes = [];
  var passN = 0, worstC = 0, worstT = 0, lastTc = -1e9, gatesOk = 0, polesOk = 0;
  var lapRow = {}; (plan.lap || []).forEach(function (q) { lapRow[q.n] = q; });
  var passByRow = {}; passes.forEach(function (q) { passByRow[q.n] = q; });
  for (k = 0; k < Math.min(seq.length, want.length); k++) {
    var sq = seq[k], w = want[k], g = byId[sq.elementId], tag = 'row ' + w.n + ' (' + w.kind + ', t ' + w.t + ')';
    if (!g) { bad('ORDER', tag + ': sequence entry ' + sq.id + ' names a missing element'); continue; }
    tag += ' ' + (g.name || g.type);
    // kind
    var wantType = KIND[w.kind], kindOk = g.type === wantType || (w.kind === 'square' && g.type === 'doubleStack');
    if (w.kind === 'arch' && !g.arch) kindOk = false;
    if (w.kind === 'ring' && g.arch) kindOk = false;
    if (w.kind === 'portal' && !(g.unbuilt || g.portal)) kindOk = false;
    if (w.kind === 'square' && (g.unbuilt || g.portal)) kindOk = false;
    if (!kindOk) bad('KIND', tag + ': the audit says ' + w.kind + ', the sequence has a ' + g.type + (g.arch ? ' (arch)' : '') + (g.portal ? ' (portal)' : '') + (g.unbuilt ? ' (unbuilt)' : ''));
    // colour
    var wc = String(w.colour).toLowerCase();
    if (/^none/.test(wc)) { if (!g.unbuilt || g.color) bad('COLOUR', tag + ': the audit says a plain doorway with no outline, the piece is lit or built'); }
    else if (/rgb cycling/.test(wc)) { if (g.color !== 'cycle') bad('COLOUR', tag + ": the audit says RGB cycling, the piece's colour is " + g.color); }
    else if (!g.color || g.unbuilt) bad('COLOUR', tag + ': the audit says "' + w.colour + '", the piece has no LED colour');
    else if (g.color === 'cycle' || !/^#[0-9a-f]{6}$/i.test(g.color)) bad('COLOUR', tag + ': the audit says "' + w.colour + '", the piece is ' + g.color);
    else { var hc2 = hueClass(g.color); if (wc.indexOf(hc2) < 0) bad('COLOUR', tag + ': the audit says "' + w.colour + '", the piece is ' + g.color + ' (' + hc2 + ')'); }
    var decl = passByRow[w.n];
    if (!decl || decl.seq !== k) bad('ORDER', tag + ': the generator\'s pass table does not put row ' + w.n + ' at sequence place ' + (k + 1));
    else { if (decl.colour !== w.colour) bad('COLOUR', tag + ': declared colour "' + decl.colour + '" is not the audit\'s "' + w.colour + '"'); if (decl.kind !== w.kind) bad('KIND', tag + ': declared kind ' + decl.kind + ' is not the audit\'s ' + w.kind); if (Math.abs(decl.t - w.t) > 1e-6) bad('TIME', tag + ': declared time ' + decl.t + ' is not the audit\'s ' + w.t); }
    // plan position
    var lr = lapRow[w.n], fix = PLAN_FIX[w.n];
    if (lr && fix) {
      // a documented correction of plan.json: the piece must stand exactly at the corrected place (0.2 m)
      var fd = Math.sqrt(Math.pow(g.position.x - fix.x, 2) + Math.pow(g.position.y - fix.y, 2));
      if (fd > 0.2) bad('PLAN', tag + ' stands ' + f2(fd) + ' m from its CORRECTED place (' + fix.x + ', ' + fix.y + ')');
      fixNotes.push('  row ' + w.n + ' ' + (g.name || g.type) + ': plan.json has (' + lr.x + ', ' + lr.y + '), built at (' + g.position.x + ', ' + g.position.y + '): ' + fix.why);
    }
    else if (lr) { var pd = Math.sqrt(Math.pow(g.position.x - lr.x, 2) + Math.pow(g.position.y - lr.y, 2)); if (pd > 0.75) bad('PLAN', tag + ' stands ' + f2(pd) + ' m from its place in plan.json (' + lr.x + ', ' + lr.y + ')'); else if (pd > 0.2) notes.push('  row ' + w.n + ' ' + (g.name || g.type) + ': ' + f2(pd) + ' m from the plan position (' + lr.x + ', ' + lr.y + ') -> (' + g.position.x + ', ' + g.position.y + ')'); }
    else bad('PLAN', tag + ': no such row in plan.json lap');
    var i0 = Math.max(0, Math.round((w.t - 1.0 - T[0]) / DT)), i1 = Math.min(S.length - 1, Math.round((w.t + 1.0 - T[0]) / DT));
    if (w.counted === 'pole') {
      if (g.type !== 'pole') continue;
      // abeam: (pole - p) . tangent changes sign (plan view). In a hairpin wrapped round a pole there are several
      // such moments; the one nearest the audited time is taken.
      var bestI = -1, bestDt = 1e9, prev = null;
      for (i = i0; i <= i1; i++) {
        var hv = Math.sqrt(S[i].v[0] * S[i].v[0] + S[i].v[1] * S[i].v[1]) || 1;
        var f = ((g.position.x - S[i].p[0]) * S[i].v[0] + (g.position.y - S[i].p[1]) * S[i].v[1]) / hv;
        if (prev !== null && ((prev > 0 && f <= 0) || (prev < 0 && f >= 0)) && Math.abs(S[i].t - w.t) < bestDt) { bestDt = Math.abs(S[i].t - w.t); bestI = i; }
        prev = f;
      }
      if (bestI < 0) { bad('SIDE', tag + ': the line never passes this pole within 1 s of the audited time'); continue; }
      var sm = S[bestI], hd = Math.sqrt(Math.pow(g.position.x - sm.p[0], 2) + Math.pow(g.position.y - sm.p[1], 2));
      var cross = sm.v[0] * (g.position.y - sm.p[1]) - sm.v[1] * (g.position.x - sm.p[0]), side = cross > 0 ? 'left' : 'right';
      var m = /quad's (RIGHT|LEFT)/.exec(w.detail || ''), auditSide = m ? m[1].toLowerCase() : null;
      if (!auditSide) bad('TRUTH', tag + ': the audit does not say which side');
      if (auditSide && side !== auditSide) bad('SIDE', tag + ': passed with the pole on the ' + side + ', the audit says ' + auditSide);
      // passSide in the SIM's meaning (faces.js): the side of the marker the QUAD is on, i.e. the opposite of the side the pole is on
      if (sq.passSide !== (side === 'left' ? 'right' : 'left')) bad('SIDE', tag + ': the sequence declares passSide ' + sq.passSide + ' (the side of the pole the quad is on), but the line has the pole on the quad\'s ' + side);
      if (hd > 1.6) bad('SIDE', tag + ': the pole is ' + f2(hd) + ' m from the line when abeam (more than 1.6)');
      var pz0 = g.position.z || 0;
      if (sm.p[2] < pz0 - 0.3 || sm.p[2] > pz0 + g.dims.height + 0.3) bad('SIDE', tag + ': the line is at z ' + f2(sm.p[2]) + ', not at the height of the pole (' + f2(pz0) + ' to ' + f2(pz0 + g.dims.height) + ')');
      if (Math.abs(sm.t - w.t) > 0.1) bad('TIME', tag + ': abeam at t ' + f2(sm.t) + ' s, the audit says ' + w.t);
      if (sm.t <= lastTc) bad('ORDER', tag + ': passed at ' + f2(sm.t) + ' s, not after the previous pass (' + f2(lastTc) + ' s)');
      lastTc = sm.t; worstT = Math.max(worstT, Math.abs(sm.t - w.t)); polesOk++;
      continue;
    }
    if (g.dims.clearW === undefined) continue;
    var ai = sq.apertureIndex || 0;
    if (ai < 0 || ai >= (g.dims.levels || 1)) { bad('LEVEL', tag + ': opening ' + ai + ' does not exist'); continue; }
    if (g.type === 'doubleStack') { var up = /UPPER/.test(w.detail), lo2 = /LOWER/.test(w.detail); if ((up && ai !== 1) || (lo2 && ai !== 0) || (!up && !lo2)) bad('LEVEL', tag + ': the audit says the ' + (up ? 'UPPER' : lo2 ? 'LOWER' : '?') + ' opening, the sequence has opening ' + ai); }
    var C = [g.position.x, g.position.y, (g.position.z || 0) + g.dims.sillH + ai * g.dims.levelPitch + g.dims.clearH / 2];
    if (/^upper$/.test(w.floor) && C[2] < 3.8) bad('FLOOR', tag + ': the audit says upper floor, the opening is at z ' + f2(C[2]));
    if (/^ground$/.test(w.floor) && C[2] > 3.4) bad('FLOOR', tag + ': the audit says ground floor, the opening is at z ' + f2(C[2]));
    var bd = 1e9, bi = -1;
    for (i = i0; i <= i1; i++) { var q2 = len(sub(S[i].p, C)); if (q2 < bd) { bd = q2; bi = i; } }
    if (bi < 0) { bad('CENTRE', tag + ': no line near the audited time'); continue; }
    worstC = Math.max(worstC, bd);
    if (bd > 0.2) bad('CENTRE', tag + ': the opening\'s centre is ' + f2(bd) + ' m off the line (more than 0.2)');
    var nx = Math.cos(g.yaw) * (sq.entry < 0 ? -1 : 1), ny = Math.sin(g.yaw) * (sq.entry < 0 ? -1 : 1), cosang = S[bi].v[0] * nx + S[bi].v[1] * ny;
    if (sq.entry !== 1 && sq.entry !== -1) bad('DIRECTION', tag + ': entry is ' + sq.entry);
    if (cosang < 0.75) bad('DIRECTION', tag + ': flown ' + (Math.acos(Math.max(-1, Math.min(1, cosang))) * 180 / Math.PI).toFixed(0) + ' degrees off the declared direction');
    if (Math.abs(S[bi].t - w.t) > 0.1) bad('TIME', tag + ': flown at t ' + f2(S[bi].t) + ' s, the audit says ' + w.t);
    if (S[bi].t <= lastTc) bad('ORDER', tag + ': flown at ' + f2(S[bi].t) + ' s, not after the previous pass (' + f2(lastTc) + ' s)');
    lastTc = S[bi].t; worstT = Math.max(worstT, Math.abs(S[bi].t - w.t)); gatesOk++;
  }
  // ---- SCORE: the sim's own scoring geometry for every sequence entry, flown in order ----
  // A port of what the sim builds and tests (all in document metres; the sim scales positions and sizes by one factor):
  //   knots     sim-fork/src/trackbuilder/path.js buildKnots: an aperture's knot is its opening's centre with tangent
  //             = normal x entry; a marker's knot is pole + clearance x markerPassDir (faces.js: the pole's OWN YAW when
  //             yawOverridden, else left/right of travel by passSide = the side of the marker the QUAD is on), its
  //             travel square to that direction, signed by where the previous knot is (travelPastFixedMarker).
  //   stations  sim-fork/src/game/trackdoc.js: aperture = clearW x clearH about the opening's centre, shape square /
  //             circle (hoop) / hex (hexGate) / arch polygon; marker = a square hinged on the pole, inner edge ON the
  //             pole, width max(2 x 0.3556, 2 x clearance + 0.3556), height max(width, pole height), standing on the
  //             pole's foot (elements.js virtualApertureDims, micro class).
  //   pass      sim-fork/src/game/race.js tryPass / openingHits: only the NEXT station is tested; the travel must cross
  //             its plane in the direction of travel (dz > 0) inside the opening shrunk by 0.008 m.
  // The line must score every station in order, then the first one again (the lap closes on the timing gate), each
  // within 0.5 s of its audited time and no nearer than 0.15 m to the opening's edge.
  var POLE_MIN = 14 * 0.0254, PASS_MARGIN = 0.008, PASS_DEPTH = 0.045, EDGE = 0.15;
  var stations = [], knotsS = [], scoreNotes = [], scoredN = 0, minEdge = 1e9, minPoleEdge = 1e9;
  (function () {
    var SB = mdcStations(doc); stations = SB.stations; knotsS = SB.knots;
    // the fine line: 2 ms steps
    var FN = mdcFine(LN, 0.002), F = FN.F, FT = FN.FT, cumF = FN.cumF, crossings = FN.crossings;
    var cur = 1, order = [], lastS = -1;
    for (k = 0; k < stations.length; k++) if (!stations[k].none) order.push({ st: stations[k], close: false });
    if (order.length) order.push({ st: order[0].st, close: true });
    for (var o = 0; o < order.length; o++) {
      var st = order[o].st, w2 = want[st.k], sq2 = seq[st.k];
      var tAud = order[o].close ? truth.lapEnd : (w2 ? w2.t : NaN);
      var tag2 = order[o].close ? ('lap close (' + (st.el.name || st.el.type) + ', t ' + truth.lapEnd + ')') : ('row ' + (w2 ? w2.n : '?') + ' (' + (w2 ? w2.kind : '?') + ', t ' + tAud + ') ' + (st.el.name || st.el.type));
      var what = st.virtual ? 'pole square ' + f2(st.w) + ' x ' + f2(st.h) + ' m' : st.shape + ' opening ' + f2(st.w) + ' x ' + f2(st.h) + ' m';
      var cs = crossings(st, cur, F.length - 1), hit = null;
      for (var c = 0; c < cs.length && !hit; c++) {
        // the sim's test: forward, inside the opening less its fingernail margin, and PASS_DEPTH flown since the last credit
        if (cs[c].fwd && cs[c].edge >= PASS_MARGIN && cumF[cs[c].i] - lastS >= PASS_DEPTH) hit = cs[c];
      }
      if (!hit) {
        // say why: what the line does at this station's plane near the audited time
        var near = null;
        crossings(st, 0, F.length - 1).forEach(function (c2) { if (!near || Math.abs(c2.t - tAud) < Math.abs(near.t - tAud)) near = c2; });
        bad('SCORE', tag2 + ': NEVER SCORES in the sim (' + what + (st.virtual ? ', on the side yaw ' + (Math.atan2(st.passDir[1], st.passDir[0]) * 180 / Math.PI).toFixed(0) + ' deg of the pole, flown heading ' + (Math.atan2(st.n[1], st.n[0]) * 180 / Math.PI).toFixed(0) + ' deg' : '') + '): '
          + (near ? 'nearest crossing of its plane at t ' + f2(near.t) + ' s is ' + (near.fwd ? 'the right way' : 'the WRONG WAY') + ', ' + (near.isIn ? 'inside' : f2(-near.edge) + ' m OUTSIDE the opening') + ' (' + f2(near.x) + ' across, ' + f2(near.y) + ' up from its centre)' : 'the line never crosses its plane'));
        continue;   // the sim would wait here for ever; go on with the next station from the same place so each miss is reported once
      }
      scoredN++;
      if (Math.abs(hit.t - tAud) > 0.5) bad('SCORE', tag2 + ': scores at t ' + f2(hit.t) + ' s, ' + f2(Math.abs(hit.t - tAud)) + ' s from the audited time (the ' + what + ' is crossed somewhere else than intended)');
      if (hit.edge < EDGE) bad('SCORE', tag2 + ': the line is only ' + f3(hit.edge) + ' m inside the edge of the ' + what + ' (needs ' + EDGE + ')');
      if (hit.edge < minEdge) minEdge = hit.edge;
      if (st.virtual) {
        if (hit.edge < minPoleEdge) minPoleEdge = hit.edge;
        scoreNotes.push('  ' + tag2 + ': ' + what + ' on the side ' + (Math.atan2(st.passDir[1], st.passDir[0]) * 180 / Math.PI).toFixed(0) + ' deg of the pole, flown heading ' + (Math.atan2(st.n[1], st.n[0]) * 180 / Math.PI).toFixed(0) + ' deg; scored at t ' + f2(hit.t) + ' s, ' + f2(st.w / 2 + (hit.x * (-st.n[1] * st.passDir[0] + st.n[0] * st.passDir[1]))) + ' m from the pole, ' + f2(hit.edge) + ' m inside the nearest edge' + (hit.edge < 0.35 ? '  (UNDER the 0.35 m aimed for)' : ''));
      } else if (hit.edge < 0.3) scoreNotes.push('  ' + tag2 + ': ' + what + ', scored at t ' + f2(hit.t) + ' s, ' + f2(hit.edge) + ' m inside the edge');
      cur = hit.i; lastS = cumF[hit.i];
    }
    out.stations = stations.filter(function (q) { return !q.none; }).map(function (q) { return { seq: q.k, name: q.el.name, virtual: q.virtual, x: q.C[0], y: q.C[1], z: q.C[2], nx: q.n[0], ny: q.n[1], w: q.w, h: q.h, shape: q.shape }; });
    out.scoreTotal = order.length;
  })();

  // ---- funnels and fly-overs (not in the sequence): the line is at the declared point at the audited time ----
  var others = rows.filter(function (q) { return q.counted !== 'gate' && q.counted !== 'pole'; }), othersOk = 0;
  others.forEach(function (w) {
    var decl = passByRow[w.n], tag = 'row ' + w.n + ' (' + w.counted + ', t ' + w.t + ')';
    if (!decl || decl.seq !== null) { bad('ORDER', tag + ': not declared as a route point outside the sequence'); return; }
    if (decl.counted !== w.counted) bad('KIND', tag + ': declared as ' + decl.counted);
    var sm = sampleAt(w.t), q = len(sub(sm.p, [decl.x, decl.y, decl.z]));
    if (q > 0.3) bad('TIME', tag + ': at the audited time the line is ' + f2(q) + ' m from the declared point');
    var lr = lapRow[w.n], pd = lr ? Math.sqrt(Math.pow(decl.x - lr.x, 2) + Math.pow(decl.y - lr.y, 2)) : 99;
    // out.lapOnly (the lap-2 check): a funnel or fly-over row is a point of THAT lap's line, not a piece; the plan is not asked
    if (out.lapOnly) { if (pd > 0.75) notes.push('  row ' + w.n + ' ' + decl.name + ': this lap\'s point is ' + f2(pd) + ' m from the plan point (' + lr.x + ', ' + lr.y + ') -> (' + decl.x + ', ' + decl.y + '); not a piece, so not held to the plan'); }
    else if (pd > 0.75) bad('PLAN', tag + ': ' + f2(pd) + ' m from its place in plan.json'); else if (pd > 0.2) notes.push('  row ' + w.n + ' ' + decl.name + ': ' + f2(pd) + ' m from the plan point (' + lr.x + ', ' + lr.y + ') -> (' + decl.x + ', ' + decl.y + ')');
    othersOk++;
  });
  if (passes.length !== rows.length) bad('COUNT', 'the generator declares ' + passes.length + ' rows, the audit has ' + rows.length);
  // lap start and end
  if (!(T[0] < truth.lapStart && T[0] > truth.lapStart - 1.5)) bad('TIME', 'the route starts at ' + T[0] + ' s (must be a little before ' + truth.lapStart + ')');
  if (!(T[N - 1] > truth.lapEnd && T[N - 1] < truth.lapEnd + 1.0)) bad('TIME', 'the route ends at ' + T[N - 1] + ' s (must be just after ' + truth.lapEnd + ')');
  var first = byId[(seq[0] || {}).elementId];
  if (first) { var se = sampleAt(truth.lapEnd), q3 = len(sub(se.p, [first.position.x, first.position.y, (first.position.z || 0) + first.dims.sillH + first.dims.clearH / 2])); if (q3 > 0.2) bad('TIME', 'at the lap end (' + truth.lapEnd + ' s) the line is ' + f2(q3) + ' m from the START doorway centre'); }

  var nbad = lines.length;
  lines.push(N + ' route points, t ' + T[0] + ' to ' + T[N - 1] + ' s, line length ' + total.toFixed(1) + ' m, ' + S.length + ' samples; ' + els.length + ' elements (' + Object.keys(kinds).map(function (q) { return kinds[q] + ' ' + q; }).join(', ') + '), ' + solids.length + ' solids');
  lines.push('sequence: ' + seq.length + ' entries; matched to the audit: ' + gatesOk + ' of ' + gateN + ' gate passes, ' + polesOk + ' of ' + poleN + ' poles, ' + othersOk + ' of ' + others.length + ' funnels/fly-overs');
  lines.push('worst gate-centre offset ' + f3(worstC) + ' m (limit 0.2); worst time error ' + f3(worstT) + ' s (limit 0.1); speed ' + f2(vmin) + ' m/s (t ' + f2(tvmin) + ') to ' + f2(vmax) + ' m/s (t ' + f2(tvmax) + ') (limits 1 to 11, over 0.1 s windows; slowest instant ' + f2(rawMin) + ' m/s; the slow place is the declared hover at the stand, 27.0-27.8)');
  lines.push('sim scoring: ' + scoredN + ' of ' + out.scoreTotal + ' stations score in order (35 sequence entries + the lap-closing pass of the first); least distance inside an edge ' + f3(minEdge) + ' m (limit 0.15), poles ' + f3(minPoleEdge) + ' m:');
  lines = lines.concat(scoreNotes);
  lines.push('closest approaches of the line to a solid (limit ' + M + ' m):');
  for (j = 0; j < Math.min(14, mins.length); j++) lines.push('  ' + f3(mins[j].d) + ' m  ' + mins[j].name + '  at t ' + f2(mins[j].t) + ' s');
  lines.push('closest approaches with the line shifted 0.3 m left / right of travel (limit ' + OFFM + ' m, craft radius 0.051):');
  for (j = 0; j < Math.min(14, offMins.length); j++) lines.push('  ' + f3(offMins[j].d) + ' m  ' + offMins[j].name + '  at t ' + f2(offMins[j].t) + ' s, ' + (offMins[j].side > 0 ? 'left' : 'right'));
  if (fixNotes.length) { lines.push('documented corrections of plan.json lap rows (the piece is checked against the corrected place):'); lines = lines.concat(fixNotes); }
  if (notes.length) { lines.push('pieces more than 0.2 m (but within 0.75 m) from their plan.json lap position:'); lines = lines.concat(notes); }
  lines.push(nbad ? ('NOT CLEAR: ' + nbad + ' problem(s) above') : 'ROUTE CLEAR: 0.15 m from every solid; every station scores in the sim\'s own geometry, in order, 0.15 m inside its edge; ' + gateN + ' gate passes + ' + poleN + ' poles equal to gate_truth in count, order, kind and colour; every centre within 0.2 m, every direction right, every audited time within 0.1 s; speed within 1 to 11 m/s');
  return { lines: lines, bad: nbad };
}

// ---- the two-lap line (pilot note 23: the race is two laps) ----
// checkMdcLaps(out, truth, plan, pilot) -> { lines, bad }. out = buildMdc() result (route2, laps), pilot =
// ghosts/miquel.passes.json (the pilot's pass times of both laps, read from the DVR). It runs
//   LAP 1     checkMdc as it always was, on tools/route.json's line (out.route),
//   LAP1KEPT  the two-lap line begins with lap 1's points unchanged, and flies lap 1 exactly where the lap-1 line does
//             (sampled every 0.01 s up to the first finish),
//   LAP 2     the same checkMdc on the lap-2 part of the two-lap line (out.route2 from out.laps[1].from on), against a
//             copy of gate_truth whose times are the pilot file's lap-2 times: solids, 0.3 m offset, centres,
//             directions, every pass within 0.1 s, pole sides, speed, and all 35 stations plus the closing pass,
//   TWOLAP    the whole line from the pad scores the 35 stations in order TWICE and then the start door a third time
//             (71 credits), every one 0.15 m inside its edge, and the three door crossings give the two lap times of
//             the pilot file within 0.1 s; the generator's lap-2 times equal the pilot file's.
function checkMdcLaps(out, truth, plan, pilot) {
  var lines = [], bad = 0, i, k;
  var say = function (s) { lines.push(s); };
  var fail = function (tag, s) { lines.push(tag + ' ' + s); bad++; };
  var f2 = function (v) { return v.toFixed(2); }, f3 = function (v) { return v.toFixed(3); };
  var r1 = checkMdc(out, truth, plan);
  lines = lines.concat(r1.lines); bad += r1.bad;
  say('');
  say('==== TWO LAPS (tools/route2.json) ====');
  var R1 = out.route, R2 = out.route2, laps = out.laps;
  if (!R2 || !laps || laps.length !== 2) { fail('TWOLAP', 'the generator gives no two-lap line (route2, laps)'); say('TWO LAPS NOT CLEAR: ' + bad + ' problem(s) above'); return { lines: lines, bad: bad }; }
  // LAP1KEPT
  var kept = R2.length > R1.length;
  for (i = 0; kept && i < R1.length; i++) for (k = 0; k < R1[i].length; k++) if (R2[i][k] !== R1[i][k]) kept = false;
  if (!kept) fail('LAP1KEPT', 'the two-lap line does not begin with the lap-1 points of tools/route.json, value for value');
  for (i = 1; i < R2.length; i++) if (!(R2[i][3] > R2[i - 1][3])) { fail('TIME', 'two-lap route time not increasing at point ' + i + ' (t ' + R2[i - 1][3] + ' then ' + R2[i][3] + ')'); say('TWO LAPS NOT CLEAR: ' + bad + ' problem(s) above'); return { lines: lines, bad: bad }; }
  var LA = mdcLine(R1), LB = mdcLine(R2), worst = 0, wt = 0;
  for (var t = R1[0][3]; t <= truth.lapEnd + 1e-9; t += 0.01) { var d = mdcV.len(mdcV.sub(LA.atS(LA.sAt(t)), LB.atS(LB.sAt(t)))); if (d > worst) { worst = d; wt = t; } }
  if (worst > 0.001) fail('LAP1KEPT', 'the two-lap line leaves the lap-1 line by ' + f3(worst) + ' m at t ' + f2(wt) + ' s (lap 1 must be flown exactly as tools/route.json has it)');
  say('lap 1 kept: the first ' + R1.length + ' of ' + R2.length + ' points are tools/route.json value for value; greatest distance between the two lines from ' + R1[0][3] + ' to ' + truth.lapEnd + ' s: ' + f3(worst) + ' m');
  // the pilot file against the audit and the generator
  var pl = pilot && pilot.laps, L2 = laps[1];
  if (!pl || pl.length !== 2) { fail('TWOLAP', 'ghosts/miquel.passes.json does not list two laps'); say('TWO LAPS NOT CLEAR: ' + bad + ' problem(s) above'); return { lines: lines, bad: bad }; }
  if (Math.abs(pl[0].start - truth.lapStart) > 1e-6 || Math.abs(pl[0].finish - truth.lapEnd) > 1e-6) fail('TIME', 'the pilot file\'s lap 1 (' + pl[0].start + ' to ' + pl[0].finish + ') is not the audit\'s (' + truth.lapStart + ' to ' + truth.lapEnd + ')');
  truth.truth.forEach(function (w) { if (w.n > 1 && Math.abs(pl[0].passes[w.n] - w.t) > 1e-6) fail('TIME', 'row ' + w.n + ': the pilot file\'s lap-1 time ' + pl[0].passes[w.n] + ' is not the audit\'s ' + w.t); });
  if (Math.abs(pl[1].start - pl[0].finish) > 1e-6) fail('TIME', 'lap 2 of the pilot file starts at ' + pl[1].start + ', lap 1 ends at ' + pl[0].finish);
  if (Math.abs(L2.start - pl[1].start) > 1e-6 || Math.abs(L2.finish - pl[1].finish) > 1e-6) fail('TIME', 'the generator\'s lap 2 (' + L2.start + ' to ' + L2.finish + ') is not the pilot file\'s (' + pl[1].start + ' to ' + pl[1].finish + ')');
  // LAP 2: the same checker on the lap-2 part of the line, with the lap-2 times as the audit
  var truth2 = JSON.parse(JSON.stringify(truth));
  truth2.lapStart = pl[1].start; truth2.lapEnd = pl[1].finish;
  truth2.truth.forEach(function (w) { w.t = w.n === 1 ? pl[1].start : pl[1].passes[w.n]; if (typeof w.t !== 'number') fail('TIME', 'row ' + w.n + ' has no lap-2 time in the pilot file'); });
  var o2 = { doc: out.doc, route: R2.slice(L2.from), passes: L2.passes, hover: L2.hover, lapOnly: true };
  var r2 = checkMdc(o2, truth2, plan);
  say('');
  say('---- lap 2 alone (' + pl[1].start + ' to ' + pl[1].finish + ' s; route2 from point ' + L2.from + '), checked as lap 1 is ----');
  r2.lines.forEach(function (l) {
    l = l.replace('; the slow place is the declared hover at the stand, 27.0-27.8)', ')');
    if (/^ROUTE CLEAR: /.test(l)) l = 'LAP 2 CLEAR: ' + l.slice(13);
    if (/^NOT CLEAR: /.test(l)) l = 'LAP 2 NOT CLEAR: ' + l.slice(11);
    say(l);
  });
  bad += r2.bad;
  // TWOLAP: the whole line through the sim's scoring, twice round
  say('');
  say('---- both laps in one flight ----');
  var SC = mdcScoreLaps(out.doc, R2, 2), credit = SC.credits, missed = credit.filter(function (c) { return c.miss; });
  missed.forEach(function (c) { fail('TWOLAP', 'lap ' + c.lap + ', station ' + (c.k + 1) + ' (' + c.name + ') never scores on the two-lap line'); });
  var minE = 1e9; credit.forEach(function (c) { if (!c.miss && c.edge < minE) minE = c.edge; if (!c.miss && c.edge < 0.15) fail('TWOLAP', 'lap ' + c.lap + ', station ' + (c.k + 1) + ' (' + c.name + '): only ' + f3(c.edge) + ' m inside the edge at t ' + f2(c.t) + ' s'); });
  if (credit.length !== 2 * out.doc.sequence.length + 1) fail('TWOLAP', credit.length + ' credits wanted, not ' + (2 * out.doc.sequence.length + 1));
  var want = truth.truth.filter(function (q) { return q.counted === 'gate' || q.counted === 'pole'; }), worstS = 0;
  credit.forEach(function (c, q) {
    if (c.miss || q === 0) return;
    var lapI = c.lap - 1, wn = want[c.k], ta = c.k === 0 ? pl[lapI].finish : pl[lapI].passes[wn.n];
    if (typeof ta === 'number') { var e = Math.abs(c.t - ta); if (e > worstS) worstS = e; if (e > 0.5) fail('TWOLAP', 'lap ' + c.lap + ', station ' + (c.k + 1) + ' (' + c.name + ') scores at ' + f2(c.t) + ' s, ' + f2(e) + ' s from the pilot file\'s ' + ta); }
  });
  var doors = credit.filter(function (c) { return c.k === 0 && !c.miss; });
  if (doors.length === 3) {
    var l1 = doors[1].t - doors[0].t, l2 = doors[2].t - doors[1].t;
    if (Math.abs(doors[1].t - pl[0].finish) > 0.1) fail('TWOLAP', 'the first finish is crossed at ' + f3(doors[1].t) + ' s, the pilot file says ' + pl[0].finish);
    if (Math.abs(doors[2].t - pl[1].finish) > 0.1) fail('TWOLAP', 'the second finish is crossed at ' + f3(doors[2].t) + ' s, the pilot file says ' + pl[1].finish);
    say(credit.length - missed.length + ' of ' + (2 * out.doc.sequence.length + 1) + ' credits in order on one flight of the two-lap line (start door, 35 stations, door, 35 stations, door); least distance inside an edge ' + f3(minE) + ' m; greatest distance of a credit from the pilot file\'s pass time ' + f3(worstS) + ' s');
    say('start door crossed at ' + f3(doors[0].t) + ', ' + f3(doors[1].t) + ' and ' + f3(doors[2].t) + ' s: the line\'s lap 1 = ' + f2(l1) + ' s, lap 2 = ' + f2(l2) + ' s (the DVR: ' + f2(pl[0].finish - pl[0].start) + ' and ' + f2(pl[1].finish - pl[1].start) + ' s; the lap-1 line is in the door ' + f2(doors[0].t - pl[0].start) + ' s after the audited start)');
  } else fail('TWOLAP', 'the start door is credited ' + doors.length + ' times, not 3');
  say(bad ? ('TWO LAPS NOT CLEAR: ' + bad + ' problem(s) above') : 'TWO LAPS CLEAR: lap 1 as it was; lap 2 clear of every solid, every pass within 0.1 s of the pilot\'s lap-2 times; 71 credits in order on one flight');
  return { lines: lines, bad: bad };
}
// Fly the line R through the sim's scoring nLaps times: the start door, then every station in order, the door again,
// and so on. -> { credits: [{ lap, k (sequence index), name, t, edge, x, y } or { miss: true, ... }], line, stations }.
// The first credit (lap 1, k 0) starts the clock; a lap's last credit is the door that closes it (lap n, k 0 of the
// next round is stored as lap n's closing credit with close: true).
function mdcScoreLaps(doc, R, nLaps) {
  var LN = mdcLine(R), FN = mdcFine(LN, 0.002), st = mdcStations(doc).stations.filter(function (q) { return !q.none; });
  var PASS_MARGIN = 0.008, PASS_DEPTH = 0.045, order = [], credits = [], cur = 1, lastS = -1, lap, k;
  for (lap = 1; lap <= nLaps; lap++) for (k = 0; k < st.length; k++) order.push({ st: st[k], lap: (k === 0 && lap > 1) ? lap - 1 : lap, close: k === 0 && lap > 1, begin: k === 0 && lap === 1 });
  if (st.length) order.push({ st: st[0], lap: nLaps, close: true });
  for (var o = 0; o < order.length; o++) {
    var cs = FN.crossings(order[o].st, cur, FN.F.length - 1), hit = null;
    for (var c = 0; c < cs.length && !hit; c++) if (cs[c].fwd && cs[c].edge >= PASS_MARGIN && FN.cumF[cs[c].i] - lastS >= PASS_DEPTH) hit = cs[c];
    var rec = { lap: order[o].lap, k: order[o].st.k, name: order[o].st.el.name || order[o].st.el.type, close: !!order[o].close, begin: !!order[o].begin };
    if (!hit) { rec.miss = true; credits.push(rec); continue; }
    rec.t = hit.t; rec.edge = hit.edge; rec.x = hit.x; rec.y = hit.y;
    credits.push(rec);
    cur = hit.i; lastS = FN.cumF[hit.i];
  }
  return { credits: credits, line: LN, stations: st };
}

// ---- self-test: inject one fault at a time; every one must be reported with its tag ----
function selfTestMdc(build, truth, plan, pilot, onlyTwo) {
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var el = function (o, k) { var id = o.doc.sequence[k].elementId; return o.doc.elements.filter(function (e) { return e.id === id; })[0]; };
  var rowIdx = function (o, n) { var p = o.passes.filter(function (q) { return q.n === n; })[0]; for (var i = 0; i < o.route.length; i++) if (Math.abs(o.route[i][3] - p.t) < 1e-6) return i; return -1; };
  var faults = [
    ['route point pushed into the bridge-2 parapet board', 'SOLID', function (o) { o.route[rowIdx(o, 6)][1] += 1.1; }],
    ['a solid block put on the line over the void', 'SOLID', function (o) { o.doc.elements.push({ id: 'x-1', type: 'block', name: 'fault block', position: { x: 11, y: 7.3, z: 5 }, yaw: 0, dims: { width: 0.5, depth: 0.5, height: 0.6 } }); }],
    ['slalom tables raised to 1.5 m', 'SOLID', function (o) { o.doc.elements.forEach(function (e) { if (e.name === 'Library desk (black top)' && e.position.x > 13) e.position.z = 1.46; }); }],
    ['Christmas tree grown to 4 m and moved under the dive', 'SOLID', function (o) { o.doc.elements.forEach(function (e) { if (e.type === 'xmasTree') { e.dims.height = 4; e.position.x = 10.45; e.position.y = 25.38; }   /* repair round: the fly-over line is at x 10.62 at the audited time */ }); }],
    ['arch lowered to 0.5 m (line now passes over its crown)', 'CENTRE', function (o) { o.doc.elements.forEach(function (e) { if (e.arch) e.dims.clearH = 0.5; }); }],
    ['arch narrowed to 0.3 m between its legs', 'SOLID', function (o) { o.doc.elements.forEach(function (e) { if (e.arch) e.dims.clearW = 0.3; }); }],
    ['box gate narrowed to 0.3 m', 'SOLID', function (o) { el(o, 16).dims.clearW = 0.3; }],
    ['upper stair step raised 1.2 m into the descent', 'SOLID', function (o) { o.doc.elements.forEach(function (e) { if (e.name === 'West stair step 4') e.dims.height += 1.2; }); }],
    ['hall ceiling lowered to 5.5 m', 'SOLID', function (o) { o.doc.field.height = 5.5; }],
    ['a gate flown backwards (entry flipped)', 'DIRECTION', function (o) { o.doc.sequence[9].entry *= -1; }],
    ['a gate turned 90 degrees', 'DIRECTION', function (o) { el(o, 20).yaw += Math.PI / 2; }],
    ['one sequence entry removed', 'COUNT', function (o) { o.doc.sequence.splice(5, 1); }],
    ['one sequence entry repeated', 'COUNT', function (o) { o.doc.sequence.splice(5, 0, clone(o.doc.sequence[5])); }],
    ['two neighbouring entries swapped (ring and LED door)', 'ORDER', function (o) { var s = o.doc.sequence, a = s[21]; s[21] = s[22]; s[22] = a; }],
    ['two entries of the same kind swapped (rings 25 and 26)', 'ORDER', function (o) { var s = o.doc.sequence, a = s[19]; s[19] = s[20]; s[20] = a; }],
    ['green ring recoloured red', 'COLOUR', function (o) { el(o, 6).color = '#ff0000'; }],
    ['a plain doorway given an LED outline', 'COLOUR', function (o) { var e = el(o, 0); delete e.unbuilt; e.portal = true; e.color = '#ff0000'; }],
    ['box gate no longer colour-cycling', 'COLOUR', function (o) { el(o, 16).color = '#00ff00'; }],
    ['ring replaced by a square gate', 'KIND', function (o) { el(o, 6).type = 'gate'; }],
    ['arch flag removed from the floor arch', 'KIND', function (o) { o.doc.elements.forEach(function (e) { if (e.arch) delete e.arch; }); }],
    ['box gate levels swapped (lower flown first)', 'LEVEL', function (o) { o.doc.sequence[16].apertureIndex = 0; o.doc.sequence[17].apertureIndex = 1; }],
    ['a gate knot 0.3 s late', 'TIME', function (o) { var i = rowIdx(o, 28); o.route[i][3] += 0.3; o.route[i + 1][3] += 0.2; }],
    ['fly-over 0.4 s early', 'TIME', function (o) { var i = rowIdx(o, 11); o.route[i][3] -= 0.2; o.route[i - 1][3] -= 0.15; }],
    ['times not increasing', 'TIME', function (o) { o.route[40][3] = o.route[39][3]; }],
    ['a leg squeezed to more than 11 m/s', 'SPEED', function (o) { var i = rowIdx(o, 6); o.route[i - 1][3] = o.route[i][3] - 0.02; }],
    ['a 3 s pause put into one leg (less than 1 m/s)', 'SPEED below', function (o) { var i = rowIdx(o, 9); for (var q = i + 1; q < o.route.length; q++) o.route[q][3] += 3; }],
    ['a gate moved 0.5 m off the line', 'CENTRE', function (o) { el(o, 33).position.y += 0.5; }],
    ['a ring lifted 0.5 m off the line', 'CENTRE', function (o) { el(o, 6).dims.sillH += 0.5; }],
    ['pole passed on the wrong side (pole moved across the line)', 'SIDE', function (o) { el(o, 11).position.x = 15.5; }],
    ['passSide flipped in the sequence', 'SIDE', function (o) { var q = o.doc.sequence[12]; q.passSide = q.passSide === 'right' ? 'left' : 'right'; }],
    ['pole overflown instead of rounded (slalom pole 1 cut to a 0.2 m stub; the east-room pole now stands on a table 0.35 m under the line, so a stub of it is no longer overflown by more than the 0.3 m tolerance)', 'SIDE', function (o) { el(o, 11).dims.height = 0.2; }],
    ['upper-floor gate put on the ground floor', 'FLOOR', function (o) { el(o, 19).position.z = 0; }],
    ['a gate moved 1.2 m from its plan position (line moved with it)', 'PLAN', function (o) { var e = el(o, 26); e.position.x -= 1.2; o.route[rowIdx(o, 32)][0] -= 1.2; }],
    ['field widened to 24 m', 'FIELD', function (o) { o.doc.field.width = 24; }],
    // sim scoring geometry (fix round 4)
    // 0.3 m either side of the line (repair round)
    ['slalom shelf units out to x 14.9 (0.25 m east of the line)', 'OFFSET', function (o) { o.doc.elements.forEach(function (e) { if (e.name === 'Bookshelf' && e.position.z === 0 && e.position.x > 15 && e.position.x < 16) { e.dims.width += 0.6; e.position.x -= 0.3; } }); }],
    ['a post stood 0.35 m beside the line on bridge 2 (clear of the line, not of a 0.3 m error)', 'OFFSET', function (o) { o.doc.elements.push({ id: 'x-2', type: 'block', name: 'fault post', position: { x: 11, y: 26.8 + 0.37, z: 3.8 }, yaw: 0, dims: { width: 0.04, depth: 0.04, height: 1.6 } }); }],
    ['every pole turned back to yaw 0 (the round-3 state: squares all on the east side)', 'SCORE', function (o) { o.doc.elements.forEach(function (e) { if (e.type === 'pole') e.yaw = 0; }); }],
    ['slalom pole 4 given a 0.1 m clearance (square 0.71 m, line 0.62 m out: 0.09 m inside its outer edge)', 'SCORE', function (o) { o.doc.sequence[14].clearance = 0.1; }],
    ['start-room pole turned 180 degrees (square on the far side)', 'SCORE', function (o) { el(o, 1).yaw += Math.PI; }],
    ['slalom pole 2 turned 90 degrees (square lies along the line)', 'SCORE', function (o) { el(o, 12).yaw += Math.PI / 2; }],
    ['east-room pole square narrowed to 1.1 m (line 0.1 m inside its outer edge)', 'SCORE', function (o) { o.doc.sequence[23].clearance = 0.372; }],
    ['slalom pole 3 lifted 1 m (its square starts above the line)', 'SCORE', function (o) { el(o, 13).position.z += 1.0; }],
    ['pole squares not hand-turned (yawOverridden off) and passSide the wrong way round', 'SCORE', function (o) { o.doc.elements.forEach(function (e) { if (e.type === 'pole') e.yawOverridden = false; }); o.doc.sequence.forEach(function (q) { if (q.passSide) q.passSide = q.passSide === 'left' ? 'right' : 'left'; }); }],
    ['line 0.33 m high in the green ring (inside its box, 0.12 m from the rim)', 'SCORE', function (o) { o.route[rowIdx(o, 8)][2] += 0.33; }],
    ['a hexagon turned round with its entry kept (scored the other way)', 'SCORE', function (o) { el(o, 31).yaw += Math.PI; }],
    ['honeycomb cell shrunk to 0.35 m across (line 0.15 m or less from its edge)', 'SCORE', function (o) { var e = el(o, 7); e.dims.clearW = 0.35; e.dims.clearH = 0.3; }],
    ['the lap never closes: the route stops 2 m short of the start door', 'SCORE', function (o) { var n = o.route.length; while (o.route.length > 2 && o.route[o.route.length - 1][3] > 78.75) o.route.pop(); }]
  ];
  var out = [], miss = 0;
  var base = checkMdc(build(), truth, plan);
  out.push('self-test: the unmodified track gives ' + (base.bad ? 'NOT CLEAR (' + base.bad + ' problems): fault detection below is still valid, but the track itself fails' : 'ROUTE CLEAR'));
  if (onlyTwo) faults = [];
  for (var f = 0; f < faults.length; f++) {
    var o = clone(build()); faults[f][2](o);
    var res = checkMdc(o, truth, plan), hit = res.lines.filter(function (l) { return l.indexOf(faults[f][1] + ' ') === 0; });
    var ok = res.bad > 0 && hit.length > 0;
    if (!ok) miss++;
    out.push((ok ? 'caught  ' : 'MISSED  ') + faults[f][1] + ': ' + faults[f][0] + (ok ? '  -> ' + hit[0].slice(0, 150) : '  -> ' + res.lines[res.lines.length - 1].slice(0, 120)));
  }
  // The second lap (pilot note 23): faults in the lap-2 part of tools/route2.json and in the pilot's pass file, each
  // through checkMdcLaps. A fault here leaves lap 1 alone, so its tag can only come from the lap-2 or two-lap section.
  var total = faults.length;
  if (pilot) {
    var row2 = function (o, n) { var L = o.laps[1], p = L.passes.filter(function (q) { return q.n === n; })[0]; for (var i = L.from; i < o.route2.length; i++) if (Math.abs(o.route2[i][3] - p.t) < 1e-6) return i; return -1; };
    var faults2 = [
      ['lap 2: route point pushed into the bridge-2 parapet board', 'SOLID', function (o) { o.route2[row2(o, 6)][1] += 1.1; }],
      ['lap 2: a gate knot 0.3 s late', 'TIME', function (o) { var i = row2(o, 28); o.route2[i][3] += 0.3; o.route2[i + 1][3] += 0.2; }],
      ['lap 2: a pass time in the pilot file moved 0.3 s (line no longer on the pilot\'s time)', 'TIME', function (o, p) { p.laps[1].passes[20] += 0.3; }],
      ['lap 2: a leg squeezed to more than 11 m/s', 'SPEED', function (o) { var i = row2(o, 6); o.route2[i - 1][3] = o.route2[i][3] - 0.02; }],
      ['lap 2: line 0.33 m high in the green ring', 'SCORE', function (o) { o.route2[row2(o, 8)][2] += 0.33; }],
      ['lap 2: a pole passed on the wrong side (line moved across slalom pole 1)', 'SIDE', function (o) { var i = row2(o, 16); o.route2[i][0] += 1.3; }],
      ['a lap-1 point moved 0.2 m in the two-lap line', 'LAP1KEPT', function (o) { o.route2[50][0] += 0.2; }],
      ['a lap-1 time changed in the two-lap line', 'LAP1KEPT', function (o) { o.route2[50][3] += 0.01; }],
      ['lap 2 never closes: the two-lap line stops short of the start door', 'TWOLAP', function (o) { while (o.route2[o.route2.length - 1][3] > 133.3) o.route2.pop(); }],
      ['the pilot file\'s lap 2 does not start where lap 1 ends', 'TIME', function (o, p) { p.laps[1].start += 0.5; }],
      ['the generator gives no second lap', 'TWOLAP', function (o) { delete o.route2; }]
    ];
    var base2 = checkMdcLaps(build(), truth, plan, pilot);
    out.push('self-test, two laps: the unmodified line gives ' + (base2.bad ? 'NOT CLEAR (' + base2.bad + ' problems)' : 'TWO LAPS CLEAR'));
    if (base2.bad) miss++;
    for (f = 0; f < faults2.length; f++) {
      var o2 = clone(build()), p2 = clone(pilot); faults2[f][2](o2, p2);
      var res2 = checkMdcLaps(o2, truth, plan, p2), hit2 = res2.lines.filter(function (l) { return l.indexOf(faults2[f][1] + ' ') === 0; });
      var ok2 = res2.bad > 0 && hit2.length > 0;
      if (!ok2) miss++;
      out.push((ok2 ? 'caught  ' : 'MISSED  ') + faults2[f][1] + ': ' + faults2[f][0] + (ok2 ? '  -> ' + hit2[0].slice(0, 150) : '  -> ' + res2.lines[res2.lines.length - 1].slice(0, 120)));
    }
    total += faults2.length;
  }
  out.push(miss ? ('SELF-TEST FAILED: ' + miss + ' of ' + total + ' injected faults were not reported') : ('SELF-TEST PASSED: all ' + total + ' injected faults were reported with the right tag'));
  return { lines: out, bad: miss + (base.bad ? 1 : 0) };
}
