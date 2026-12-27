// Comprobación de la línea de la prueba 1 (Drift Monkeys BCN, de día). JS llano, sin imports, como
// mdc/tools/check_route.js, que hay que cargar ANTES: de él son la línea (mdcLine, la misma curva que dibuja
// src/flythrough.js), las estaciones como las cuenta el simulador (mdcStations) y el vuelo de la línea por ese
// contador (mdcScoreLaps). Su checkMdc no sirve aquí: está atado a la biblioteca de Manresa (sala de 22 x 34, la
// auditoría de puertas notes/gate_truth.json, el plano notes/plan.json). Está hecho sobre el comprobador de la
// prueba 2 (mdc/mdc-2026-r2-driftmonkeys/tools/check_route.js), con lo de esta pista.
//
//   checkMdcR1(out) -> { lines: [...], bad: n }      out = buildMdcR1() (mdc/mdc-2026-r1-driftmonkeys/build_track.js)
//   selfTestMdcR1(build) -> { lines, bad }           mete fallos de uno en uno: cada uno tiene que salir con su etiqueta
//
// Qué mira, sobre la línea de las dos vueltas (out.route2):
//   FIELD     la nave es exactamente la del documento (28,5 x 20,5, exact);
//   ROUTE     puntos de cuatro números y tiempos que suben;
//   SOLID     la línea pasa a 0,15 m o más de todo lo macizo: bloques (no los solid:false), mesas (tablero y patas),
//             sillas, postes, el marco de cada aro, cuadro o hexágono (con su pie si no cuelga) y la caja de la nave;
//   OFFSET    movida 0,3 m a un lado y a otro, el centro del dron sigue a 0,10 m de todo. En los marcos de las
//             piezas el desvío es de 0,12 m: por un aro no se pasa con 0,3 m de error;
//   SPEED     entre 1 y 11 m/s (ventanas de 0,1 s), salvo en las paradas declaradas (out.hover);
//   SCORE     el contador del simulador da las 27 estaciones en orden dos veces y el arco una tercera (55 pasos),
//             cada uno 0,15 m dentro del borde de su hueco;
//   CENTRE    cada hueco se cruza a 0,2 m o menos de su centro;
//   DIRECTION y a menos de 41 grados de su eje;
//   TIME      cada paso, a 0,1 s o menos del tiempo declarado por el generador;
//   LAPTIME   los tres cruces del arco dan las dos vueltas declaradas (0,05 s);
//   PACE      la longitud de la vuelta lanzada, a la vuelta más rápida creíble de la prueba (26,671 s), pide entre
//             4,5 y 8 m/s de media: un whoop de carreras.
// Y, solo para leerlo (no es un fallo): CLOCK, a qué fracción de la vuelta lanzada pasa la línea por las siete
// piezas en las que el resumen de la prueba deja ver a un piloto con el reloj de carrera en pantalla. Los tiempos
// de la línea no son leídos: los pone el modelo de ritmo del generador. Y el ORDEN de las puertas no lo comprueba
// nadie: no hay con qué (ningún vídeo enseña una vuelta entera); aquí solo se mira que la línea pase por las
// piezas en el orden que el generador propone.
//
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
var R1_BEST_LAP_S = 26.671;   // la vuelta más rápida creíble de la prueba en FPVScores (clasificación)
var R1_FRONT_LAP_S = 31.0;    // el grupo de cabeza en las carreras: 28 a 34 s
var R1_MEDIAN_LAP_S = 39.3;   // la mediana de todas las vueltas de carrera

// Lo macizo de un documento, como lo arma checkMdc (portado de allí; los tipos que esta pista no usa no están).
function r1Solids(doc, bad) {
  var els = doc.elements, solids = [], j, k;
  var sub = mdcV.sub, len = mdcV.len, segDist = mdcV.segDist;
  var FW = doc.field.width, FD = doc.field.depth, FH = doc.field.height || 4;
  function addBox(name, cx, cy, yaw, w, dp, z0, z1, frame) {
    var c = Math.cos(-yaw), s = Math.sin(-yaw);
    solids.push({ name: name, frame: !!frame, d: function (p) {
      var dx = p[0] - cx, dy = p[1] - cy, lx = dx * c - dy * s, ly = dx * s + dy * c;
      var ax = Math.max(0, Math.abs(lx) - w / 2), ay = Math.max(0, Math.abs(ly) - dp / 2), az = Math.max(0, z0 - p[2], p[2] - z1);
      return Math.sqrt(ax * ax + ay * ay + az * az);
    } });
  }
  function addSegs(name, segs, rad, frame) {
    solids.push({ name: name, frame: !!frame, d: function (p) { var m = 1e9; for (var q = 0; q < segs.length; q++) { var x = segDist(p, segs[q][0], segs[q][1]); if (x < m) m = x; } return Math.max(0, m - rad); } });
  }
  for (j = 0; j < els.length; j++) {
    var e = els[j], d = e.dims || {}, z0 = e.position.z || 0, nm = (e.name || e.type) + ' (' + e.id + ')';
    if (e.type === 'block') { if (e.solid !== false) addBox(nm, e.position.x, e.position.y, e.yaw, d.width, d.depth, z0, z0 + d.height, false); }
    else if (e.type === 'chair') addBox(nm, e.position.x, e.position.y, e.yaw, d.width, d.depth, z0, z0 + d.height);
    else if (e.type === 'table') {
      addBox(nm + ' top', e.position.x, e.position.y, e.yaw, d.width, d.depth, z0 + d.height - 0.05, z0 + d.height);
      var cy = Math.cos(e.yaw), sy = Math.sin(e.yaw);
      for (var sx = -1; sx <= 1; sx += 2) for (var sz = -1; sz <= 1; sz += 2) {
        var lx = sx * (d.width / 2 - 0.06), ly = sz * (d.depth / 2 - 0.06);
        addBox(nm + ' leg', e.position.x + lx * cy - ly * sy, e.position.y + lx * sy + ly * cy, e.yaw, 0.05, 0.05, z0, z0 + d.height);
      }
    }
    else if (e.type === 'pole') addSegs(nm, [[[e.position.x, e.position.y, z0], [e.position.x, e.position.y, z0 + d.height]]], 0.03);
    else if (d.clearW !== undefined) {
      if (e.unbuilt) continue;
      var ux = -Math.sin(e.yaw), uy = Math.cos(e.yaw), half = d.clearW / 2, zb = z0 + d.sillH, segs = [];
      var Q = (function (e, ux, uy) { return function (u, z) { return [e.position.x + ux * u, e.position.y + uy * u, z]; }; })(e, ux, uy);
      var poly = function (ps, closed) { for (var q = 0; q + 1 < ps.length; q++) segs.push([ps[q], ps[q + 1]]); if (closed) segs.push([ps[ps.length - 1], ps[0]]); };
      if (e.type === 'gate') {
        var top = zb + d.clearH, foot = e.floating ? zb : z0;   // un cuadro colgado no tiene patas hasta el suelo
        segs.push([Q(-half, foot), Q(-half, top)], [Q(half, foot), Q(half, top)], [Q(-half, top), Q(half, top)]);
        if (!e.portal && d.sillH > 0.02) segs.push([Q(-half, zb), Q(half, zb)]);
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
      } else { bad('UNKNOWN', 'aperture type ' + e.type + ' (' + e.id + ') is not understood by this checker'); continue; }
      addSegs(nm + ' frame', segs, 0.03, true);
    }
    else if (e.type === 'startPads') { /* pads planos: nada macizo */ }
    else bad('UNKNOWN', 'element type ' + e.type + ' (' + e.id + ') is not understood by this checker');
  }
  solids.push({ name: 'hall floor', d: function (p) { return p[2]; } });
  solids.push({ name: 'hall ceiling', d: function (p) { return FH - p[2]; } });
  solids.push({ name: 'hall wall x=0', d: function (p) { return p[0]; } });
  solids.push({ name: 'hall wall x=' + FW, d: function (p) { return FW - p[0]; } });
  solids.push({ name: 'hall wall y=0', d: function (p) { return p[1]; } });
  solids.push({ name: 'hall wall y=' + FD, d: function (p) { return FD - p[1]; } });
  return solids;
}

function checkMdcR1(out) {
  var R = out.route2, doc = out.doc, els = doc.elements, seq = doc.sequence, laps = out.laps || [];
  var lines = [], M = 0.15, OFFM = 0.1, i, j, k;
  var bad = function (tag, s) { lines.push(tag + ' ' + s); };
  var f2 = function (v) { return v.toFixed(2); }, f3 = function (v) { return v.toFixed(3); };
  var done = function () { var nb = lines.length; return { lines: lines.concat(['NOT CLEAR: ' + nb + ' problem(s) above']), bad: Math.max(1, nb) }; };
  var sub = mdcV.sub, len = mdcV.len, mul = mdcV.mul;
  if (doc.field.width !== 28.5 || doc.field.depth !== 20.5 || doc.field.exact !== true) bad('FIELD', 'field is ' + doc.field.width + ' x ' + doc.field.depth + ', exact ' + doc.field.exact + ' (must be exactly 28.5 x 20.5, exact)');
  if (!R || R.length < 4 || laps.length !== 2) { bad('ROUTE', 'the generator gives no two-lap line (route2, laps)'); return done(); }
  var N = R.length;
  for (i = 0; i < N; i++) for (k = 0; k < 4; k++) if (typeof R[i][k] !== 'number' || !isFinite(R[i][k])) { bad('ROUTE', 'point ' + i + ' is not four numbers'); return done(); }
  for (i = 1; i < N; i++) if (!(R[i][3] > R[i - 1][3])) { bad('ROUTE', 'time not increasing at point ' + i + ' (t ' + R[i - 1][3] + ' then ' + R[i][3] + ')'); return done(); }

  // ---- la línea, muestreada cada 0,01 s ----
  var LN = mdcLine(R), T = LN.T, DT = 0.01, S = [];
  for (var t = T[0]; t <= T[N - 1] + 1e-9; t += DT) S.push({ t: t, p: LN.atS(LN.sAt(t)) });
  for (i = 0; i < S.length; i++) {
    var a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], dv = sub(b.p, a.p), l = len(dv);
    S[i].v = l > 1e-9 ? mul(dv, 1 / l) : [1, 0, 0];
  }
  var cum = [0]; for (i = 1; i < S.length; i++) cum.push(cum[i - 1] + len(sub(S[i].p, S[i - 1].p)));
  for (i = 0; i < S.length; i++) { var i0w = Math.max(0, i - 5), i1w = Math.min(S.length - 1, i + 5); S[i].sp = (cum[i1w] - cum[i0w]) / (S[i1w].t - S[i0w].t); }
  var sampleAt = function (tt) { return S[Math.max(0, Math.min(S.length - 1, Math.round((tt - T[0]) / DT)))]; };
  var distAt = function (tt) { return cum[Math.max(0, Math.min(S.length - 1, Math.round((tt - T[0]) / DT)))]; };

  // ---- SOLID y OFFSET ----
  var solids = r1Solids(doc, bad), mins = [], offMins = [];
  for (j = 0; j < solids.length; j++) {
    var fn = solids[j].d, best = 1e9, bt = 0, ob = 1e9, obt = 0, obs = 0, OFF = solids[j].frame ? 0.12 : 0.3;
    for (i = 0; i < S.length; i++) {
      var x = fn(S[i].p);
      if (x < best) { best = x; bt = S[i].t; }
      if (x >= OFF + 0.15 || S[i].t < T[0] + 0.25) continue;
      var vx = S[i].v[0], vy = S[i].v[1], vl = Math.sqrt(vx * vx + vy * vy);
      if (vl < 1e-6) continue;
      for (var sd = -1; sd <= 1; sd += 2) {
        var xo = fn([S[i].p[0] - sd * OFF * vy / vl, S[i].p[1] + sd * OFF * vx / vl, S[i].p[2]]);
        if (xo < ob) { ob = xo; obt = S[i].t; obs = sd; }
      }
    }
    mins.push({ name: solids[j].name, d: best, t: bt });
    if (best < M) bad('SOLID', solids[j].name + ': the line comes within ' + f3(best) + ' m at t ' + f2(bt) + ' s (needs ' + M + ')');
    offMins.push({ name: solids[j].name, d: ob, t: obt, side: obs, off: OFF });
    if (ob < OFFM) bad('OFFSET', solids[j].name + ': ' + OFF + ' m ' + (obs > 0 ? 'left' : 'right') + ' of the line the craft centre is ' + f3(ob) + ' m from it at t ' + f2(obt) + ' s (needs ' + OFFM + ')');
  }
  mins.sort(function (p, q) { return p.d - q.d; });
  offMins.sort(function (p, q) { return p.d - q.d; });

  // ---- SPEED ----
  var HOV = (out.hover || []).filter(function (w) { return w && w.length >= 3 && w[1] > w[0] && w[1] - w[0] <= 3; });
  var vmin = 1e9, vmax = 0, tvmin = 0, tvmax = 0, inBad = null;
  for (i = 1; i < S.length - 1; i++) {
    if (S[i].sp < vmin) { vmin = S[i].sp; tvmin = S[i].t; }
    if (S[i].sp > vmax) { vmax = S[i].sp; tvmax = S[i].t; }
    var lowLim = 1;
    for (var hq = 0; hq < HOV.length; hq++) if (S[i].t >= HOV[hq][0] && S[i].t <= HOV[hq][1]) lowLim = Math.max(0.25, HOV[hq][2]);
    var ob2 = S[i].sp < lowLim ? 'below 1' : (S[i].sp > 11 ? 'above 11' : null);
    if (ob2 && !inBad) inBad = { what: ob2, t0: S[i].t, t1: S[i].t, ext: S[i].sp };
    if (inBad && ob2) { inBad.t1 = S[i].t; inBad.ext = ob2 === 'below 1' ? Math.min(inBad.ext, S[i].sp) : Math.max(inBad.ext, S[i].sp); }
    if (inBad && !ob2) { bad('SPEED', inBad.what + ' m/s from t ' + f2(inBad.t0) + ' to ' + f2(inBad.t1) + ' s (' + f2(inBad.ext) + ' m/s)'); inBad = null; }
  }
  if (inBad) bad('SPEED', inBad.what + ' m/s from t ' + f2(inBad.t0) + ' to ' + f2(inBad.t1) + ' s (' + f2(inBad.ext) + ' m/s)');

  // ---- SCORE, CENTRE, DIRECTION, TIME: la línea entera por el contador del simulador, dos vueltas ----
  var nSt = seq.length, SC = mdcScoreLaps(doc, R, 2), credit = SC.credits, st = SC.stations;
  var scored = laps.map(function (L) { return L.passes.filter(function (p) { return p.seq !== null; }); });
  for (k = 0; k < 2; k++) {
    if (scored[k].length !== nSt) bad('ORDER', 'lap ' + (k + 1) + ': the generator declares ' + scored[k].length + ' scored rows, the sequence has ' + nSt + ' entries');
    for (j = 0; j < Math.min(scored[k].length, nSt); j++) {
      var el = els.filter(function (q) { return q.id === seq[j].elementId; })[0];
      if (scored[k][j].seq !== j || !el || el.name !== scored[k][j].name) bad('ORDER', 'lap ' + (k + 1) + ', row ' + scored[k][j].n + ' (' + scored[k][j].name + ') is not sequence entry ' + (j + 1) + ' (' + (el ? el.name : 'missing element') + ')');
    }
  }
  if (st.length !== nSt) bad('SCORE', 'the sim would make ' + st.length + ' stations out of ' + nSt + ' sequence entries');
  if (credit.length !== 2 * nSt + 1) bad('SCORE', credit.length + ' passes wanted by the scorer, not ' + (2 * nSt + 1));
  var minEdge = 1e9, worstC = 0, worstT = 0, worstA = 0, got = 0, doors = [];
  credit.forEach(function (c, q) {
    var lapI = Math.min(1, Math.floor(q / nSt)), tag = 'lap ' + (lapI + 1) + ', station ' + (c.k + 1) + ' (' + c.name + ')';
    if (q === 2 * nSt) tag = 'race end (' + c.name + ')';
    if (c.miss) { bad('SCORE', tag + ': NEVER SCORES in the sim on this line'); return; }
    got++;
    if (c.k === 0) doors.push(c.t);
    if (c.edge < minEdge) minEdge = c.edge;
    if (c.edge < 0.15) bad('SCORE', tag + ': the line is only ' + f3(c.edge) + ' m inside the edge of its opening at t ' + f2(c.t) + ' s (needs 0.15)');
    var s0 = st.filter(function (w) { return w.k === c.k; })[0];
    if (s0 && !s0.virtual) {
      var off = Math.sqrt(c.x * c.x + c.y * c.y);
      if (off > worstC) worstC = off;
      if (off > 0.2) bad('CENTRE', tag + ': crossed ' + f2(off) + ' m from the centre of the opening (more than 0.2)');
      var sm = sampleAt(c.t), cosang = sm.v[0] * s0.n[0] + sm.v[1] * s0.n[1], ang = Math.acos(Math.max(-1, Math.min(1, cosang))) * 180 / Math.PI;
      if (ang > worstA) worstA = ang;
      if (cosang < 0.75) bad('DIRECTION', tag + ': flown ' + ang.toFixed(0) + ' degrees off its axis');
    }
    var want = q === 2 * nSt ? laps[1].finish : (scored[lapI][c.k] || {}).t;
    if (typeof want !== 'number') return;
    var e = Math.abs(c.t - want);
    if (e > worstT) worstT = e;
    if (e > 0.1) bad('TIME', tag + ': scores at t ' + f2(c.t) + ' s, the generator declares ' + want);
  });
  // los puntos con tiempo que no son puerta
  var marks = 0;
  laps.forEach(function (L) {
    L.passes.forEach(function (p) {
      if (p.seq !== null) return;
      marks++;
      var q = len(sub(sampleAt(p.t).p, [p.x, p.y, p.z]));
      if (q > 0.3) bad('TIME', 'lap ' + L.lap + ', row ' + p.n + ' (' + p.name + '): at t ' + p.t + ' s the line is ' + f2(q) + ' m from the declared point');
    });
  });

  // ---- LAPTIME y PACE ----
  var lapLen = [], lapS = [];
  if (doors.length === 3) {
    for (k = 0; k < 2; k++) {
      lapS.push(doors[k + 1] - doors[k]);
      lapLen.push(distAt(doors[k + 1]) - distAt(doors[k]));
      var decl = laps[k].finish - laps[k].start;
      if (Math.abs(lapS[k] - decl) > 0.05) bad('LAPTIME', 'lap ' + (k + 1) + ' is ' + f3(lapS[k]) + ' s on the line, the generator declares ' + f3(decl));
    }
    var pace = lapLen[1] / R1_BEST_LAP_S;
    if (pace < 4.5 || pace > 8) bad('PACE', 'the flying lap is ' + lapLen[1].toFixed(1) + ' m: the best real lap (' + R1_BEST_LAP_S + ' s) would need ' + f2(pace) + ' m/s on average (4.5 to 8 is a racing whoop)');
  } else bad('LAPTIME', 'the timing line is credited ' + doors.length + ' times, not 3');

  var nbad = lines.length, kinds = {};
  els.forEach(function (q) { kinds[q.type] = (kinds[q.type] || 0) + 1; });
  lines.push(N + ' route points, t ' + T[0] + ' to ' + T[N - 1] + ' s, ' + LN.total.toFixed(1) + ' m from the pad to the end of lap 2; ' + els.length + ' elements (' + Object.keys(kinds).map(function (q) { return kinds[q] + ' ' + q; }).join(', ') + '), ' + solids.length + ' solids');
  lines.push('sim scoring: ' + got + ' of ' + (2 * nSt + 1) + ' passes in order on one flight (' + nSt + ' stations twice, then the timing line); least distance inside an edge ' + f3(minEdge) + ' m (limit 0.15); worst centre offset ' + f3(worstC) + ' m (limit 0.2); worst angle off an axis ' + worstA.toFixed(0) + ' deg (limit 41); worst time error ' + f3(worstT) + ' s (limit 0.1); ' + marks + ' timed points that are not gates');
  if (doors.length === 3) {
    lines.push('timing line crossed at ' + f3(doors[0]) + ', ' + f3(doors[1]) + ' and ' + f3(doors[2]) + ' s: lap 1 = ' + f3(lapS[0]) + ' s over ' + lapLen[0].toFixed(1) + ' m (' + f2(lapLen[0] / lapS[0]) + ' m/s), lap 2 = ' + f3(lapS[1]) + ' s over ' + lapLen[1].toFixed(1) + ' m (' + f2(lapLen[1] / lapS[1]) + ' m/s); pad to timing line ' + distAt(doors[0]).toFixed(1) + ' m');
    lines.push('pace: the best real lap of the day (' + R1_BEST_LAP_S + ' s) on this line is ' + f2(lapLen[1] / R1_BEST_LAP_S) + ' m/s on average; a front group lap (' + R1_FRONT_LAP_S + ' s) ' + f2(lapLen[1] / R1_FRONT_LAP_S) + ', a median lap (' + R1_MEDIAN_LAP_S + ' s) ' + f2(lapLen[1] / R1_MEDIAN_LAP_S));
  }
  lines.push('speed ' + f2(vmin) + ' m/s (t ' + f2(tvmin) + ') to ' + f2(vmax) + ' m/s (t ' + f2(tvmax) + ') (limits 1 to 11 over 0.1 s windows)');
  lines.push('sector speeds between passes, lap 1 | lap 2 (m/s):');
  for (j = 0; j + 1 <= nSt; j++) {
    var qa = credit[j], qb = credit[j + 1], qc = credit[nSt + j], qd = credit[nSt + j + 1];
    if (!qa || !qb || !qc || !qd || qa.miss || qb.miss || qc.miss || qd.miss) continue;
    var d1 = distAt(qb.t) - distAt(qa.t), d2 = distAt(qd.t) - distAt(qc.t);
    lines.push('  ' + (qa.name + ' -> ' + qb.name).slice(0, 86) + ': ' + d1.toFixed(1) + ' m, ' + f2(d1 / (qb.t - qa.t)) + ' | ' + f2(d2 / (qd.t - qc.t)));
  }
  if (out.clock && out.clock.length) {
    var cw = 0, cn = '';
    lines.push('clock: fraction of the flying lap at each piece, this line | a pilot seen there with the race clock on screen (not a check: the line is timed by a pace model, and these are seven single moments of different pilots):');
    out.clock.forEach(function (w) {
      var dc = w.line - w.seen;
      if (Math.abs(dc) > Math.abs(cw)) { cw = dc; cn = w.name; }
      lines.push('  ' + (w.n + ' ' + w.name).slice(0, 44) + ': ' + f2(w.line) + ' | ' + f2(w.seen) + '  (' + (dc >= 0 ? '+' : '') + f2(dc) + ')  ' + w.note);
    });
    lines.push('clock: the greatest difference is ' + f2(cw) + ' of a lap (' + cn + ')');
  }
  lines.push('closest approaches of the line to a solid (limit ' + M + ' m):');
  for (j = 0; j < Math.min(12, mins.length); j++) lines.push('  ' + f3(mins[j].d) + ' m  ' + mins[j].name + '  at t ' + f2(mins[j].t) + ' s');
  lines.push('closest approaches with the line shifted sideways (0.3 m; 0.12 m at gate frames; limit ' + OFFM + ' m):');
  for (j = 0; j < Math.min(12, offMins.length); j++) lines.push('  ' + f3(offMins[j].d) + ' m  ' + offMins[j].name + '  at t ' + f2(offMins[j].t) + ' s, ' + offMins[j].off + ' m ' + (offMins[j].side > 0 ? 'left' : 'right'));
  lines.push(nbad ? ('NOT CLEAR: ' + nbad + ' problem(s) above') : 'ROUTE CLEAR: 0.15 m from every solid; ' + (2 * nSt + 1) + ' passes score in the sim\'s own geometry, in order, 0.15 m inside their edges, within 0.2 m of each centre and 0.1 s of each declared time; both laps last what was declared; speed within 1 to 11 m/s');
  return { lines: lines, bad: nbad, lapLen: lapLen, lapS: lapS, doors: doors };
}

// ---- autoprueba: un fallo cada vez; cada uno tiene que salir con su etiqueta ----
function selfTestMdcR1(build) {
  var el = function (o, name) { return o.doc.elements.filter(function (e) { return e.name === name; })[0]; };
  var rowI = function (o, name, lap) { return o.laps[lap || 0].passes.filter(function (p) { return p.name === name; })[0].i; };
  var faults = [
    ['a solid block put on the line between two hung rings', 'SOLID', function (o) { var q = o.route2[rowI(o, 'Blue double, far side ring', 0) - 2]; o.doc.elements.push({ id: 'x-1', type: 'block', name: 'fault block', position: { x: q[0], y: q[1], z: q[2] - 0.2 }, yaw: 0, dims: { width: 0.4, depth: 0.4, height: 0.4 } }); }],
    ['a roof truss chord lowered into the green pair', 'SOLID', function (o) { o.doc.elements.forEach(function (e) { if (/bottom chord/.test(e.name) && Math.abs(e.position.x - 19.0) < 0.01) e.position.z = 4.4; }); }],
    ['hall ceiling lowered to 5 m', 'SOLID', function (o) { o.doc.field.height = 5; }],
    ['the pallet stack raised to 1.5 m under the blue square', 'SOLID', function (o) { o.doc.elements.forEach(function (e) { if (e.name === 'Pallet stack') e.dims.height = 1.5; }); }],
    ['a post stood 0.37 m beside the line (clear of the line, not of a 0.3 m error)', 'OFFSET', function (o) { var q = o.route2[rowI(o, 'Mid floor hexagon', 0) - 1]; o.doc.elements.push({ id: 'x-2', type: 'block', name: 'fault post', position: { x: q[0], y: q[1] + 0.37, z: 0 }, yaw: 0, dims: { width: 0.04, depth: 0.04, height: 1.6 } }); }],
    ['a ring flown backwards (entry flipped)', 'SCORE', function (o) { o.doc.sequence[8].entry *= -1; }],
    ['the cyan floor ring turned 90 degrees (edge on: the line goes through its rim)', 'SOLID', function (o) { el(o, 'Cyan floor ring').yaw += Math.PI / 2; }],
    ['the green hoop turned 50 degrees', 'DIRECTION', function (o) { el(o, 'Green hoop by the pads').yaw += 50 * Math.PI / 180; }],
    ['the End B hexagon moved 0.7 m off the line', 'SCORE', function (o) { el(o, 'End B hexagon on the floor').position.y += 0.7; }],
    ['a hexagon lifted 0.25 m off the line', 'CENTRE', function (o) { el(o, 'Hexagon pair, drivers side hexagon').dims.sillH += 0.25; }],
    ['a hung ring 1 m lower than the line', 'SCORE', function (o) { el(o, 'Green pair, drivers side ring').dims.sillH -= 1; }],
    ['the cube entry face 1.5 m higher than the line', 'SCORE', function (o) { el(o, 'Yellow cube (entry face)').dims.sillH += 1.5; }],
    ['one sequence entry removed', 'ORDER', function (o) { o.doc.sequence.splice(11, 1); }],
    ['two neighbouring entries swapped', 'SCORE', function (o) { var s = o.doc.sequence, a = s[12]; s[12] = s[13]; s[13] = a; }],
    ['the End B pole square turned to the far side', 'SCORE', function (o) { el(o, 'End B pole').yaw += Math.PI; }],
    ['lap 2: the purple ring declared 0.3 s away from where the line passes it', 'TIME', function (o) { o.laps[1].passes.filter(function (p) { return p.name === 'Purple pair, wall side ring'; })[0].t -= 0.3; }],
    ['times not increasing', 'ROUTE', function (o) { o.route2[40][3] = o.route2[39][3]; }],
    ['a leg squeezed to more than 11 m/s', 'SPEED', function (o) { var i = rowI(o, 'Cyan floor ring', 0); o.route2[i - 1][3] = o.route2[i][3] - 0.02; }],
    ['the race never ends: the line stops short of the third crossing', 'SCORE', function (o) { o.route2.pop(); o.route2.pop(); o.route2.pop(); }],
    ['the declared lap 1 is 0.3 s longer than the line', 'LAPTIME', function (o) { o.laps[0].finish += 0.3; }],
    ['field widened to 30 m', 'FIELD', function (o) { o.doc.field.width = 30; }]
  ];
  var lines = [], miss = 0, base = checkMdcR1(build());
  lines.push('self-test: the unmodified track gives ' + (base.bad ? 'NOT CLEAR (' + base.bad + ' problems)' : 'ROUTE CLEAR'));
  faults.forEach(function (f) {
    var o = build(); f[2](o);
    var res = checkMdcR1(o), hit = res.lines.filter(function (l) { return l.indexOf(f[1] + ' ') === 0; }), ok = res.bad > 0 && hit.length > 0;
    if (!ok) miss++;
    lines.push((ok ? 'caught  ' : 'MISSED  ') + f[1] + ': ' + f[0] + (ok ? '  -> ' + hit[0].slice(0, 140) : '  -> ' + res.lines[res.lines.length - 1].slice(0, 120)));
  });
  lines.push(miss ? ('SELF-TEST FAILED: ' + miss + ' of ' + faults.length + ' injected faults were not reported') : ('SELF-TEST PASSED: all ' + faults.length + ' injected faults were reported with the right tag'));
  return { lines: lines, bad: miss + (base.bad ? 1 : 0) };
}
