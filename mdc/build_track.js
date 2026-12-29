// Mini Drone Championship 2026 final, BCUM library (Manresa), as a WebFPV whoop track document.
// Built from the ACCEPTED venue plan notes/plan.json (pilot statement 14) and the audited lap notes/gate_truth.json.
// Document frame = plan frame: x across (0 = counter side, 22 = red side), y along (0 = projection-screen end,
// 34 = entrance end), z up; upper floor at z 3.8. Field exactly 22 x 34, hall 13 high (the plan's ridge).
// The lap is timed to the race DVR <videos>/DJIG0381.mp4, lap 1 = 23.75 s to 79.3 s.
// What stands where, every deviation from the plan and every guess: notes/BUILD.md.
// Plain JS, no imports (run through JXA by tools/make_json.sh): buildMdc() returns { doc, route, passes }.
//   route  = [[x, y, z, t], ...] document metres, t = race-DVR seconds, strictly increasing.
//   passes = one row per row of gate_truth (41): { n, t, kind, colour, counted, x, y, z, seq (index in doc.sequence or null) }.
// Yaw 0 faces +x, yaw PI/2 faces +y. A gate is flown along its yaw when entry is +1.
function buildMdc() {
  var PI = Math.PI, N_ = PI / 2, S_ = -PI / 2, W_ = PI, E_ = 0;   // headings: north (+y), south, west (-x), east
  var FW = 22, FD = 34, FH = 13;
  var UF = 3.8;                 // top of the upper floor
  var SOF = 3.0;                // underside of the galleries. Edición MDC: a ras de su canto blanco (DJI 0017, 43-52 s); era 3.4 con un faldón colgando
  var BSOF = 3.4;               // underside of the two bridges, algo más altos que las galerías (43,6 y 46 s)
  var LW = 6, LE = 16;          // the two lattice lines
  var VW = 8.8, VE = 13.2;      // edges of the voids (galleries are 2.8 deep)
  var B1 = [16.0, 18.0], B2 = [25.7, 28.1];   // bridges (y from, to)
  var LAT = 8.6, EAVE = 10.8;   // top of the lattice / clerestory sill, eaves
  var BAY = 34 / 7;
  var COLS = [4.86, 9.71, 14.57, 19.43, 24.29, 29.14];
  var DOORS = [2.4, 7.3, 12.1, 17.0, 26.8, 31.6];   // lattice doors, both sides
  var ST0 = 21.2, ST1 = 22.6;   // both staircases lie between these y
  var els = [], seq = [], route = [], passes = [], looks = [], n = 0, i, k;
  var ridx = {};                // audit row -> index of its point in `route` (read by the lap-2 line at the end)
  // Look keys (fix round 2): where the race DVR shows the quad NOT looking where it is going (backing off a gate,
  // sliding through a hairpin, looking at the tree while it circles it). One call = one run of [t, yawDeg, elevDeg]
  // keys: yaw in plan axes (0 = +x east, 90 = +y north, -90 = south, 180 = west), elev = lens axis above the horizon.
  // The flythrough blends from and to the line's own heading 0.3 s either side of a run (tools/look.json).
  function look(run) { looks.push(run); }
  var r = function (v) { return Math.round(v * 1e4) / 1e4; };
  var WHITE = '#f4f4f1', CARPET = '#5f666e', WOOD = '#c9a36b', GLASS = '#cfe4ea', DARK = '#23262c';

  function add(type, name, x, y, z, yaw, dims, extra) {
    var el = { id: 'el-' + (++n), type: type, name: name, position: { x: r(x), y: r(y), z: r(z) }, yaw: r(yaw), pitch: 0, yawOverridden: true };
    if (dims) el.dims = dims;
    for (var q in (extra || {})) el[q] = extra[q];
    if (z > 0.05 && type !== 'block' && type !== 'waypoint' && type !== 'xmasTree') el.raised = true;
    els.push(el);
    return el;
  }
  // --- building material: axis-aligned boxes given by their extents -------------------------
  function box(name, x0, x1, y0, y1, z0, z1, extra) {
    var e = { color: WHITE };
    for (var q in (extra || {})) e[q] = extra[q];
    return add('block', name, (x0 + x1) / 2, (y0 + y1) / 2, z0, 0, { width: r(x1 - x0), depth: r(y1 - y0), height: r(z1 - z0) }, e);
  }
  var NS = { solid: false };
  // Pilot corrections of 20 Dec (notes 15-21): a thin drawn-only bar from a to b ([x, y, z] each, z = its centre line),
  // for LED rope and light strings. Sloping pieces use the block's `tilt` (CONTRACT section 7), upright ones a plain box.
  function seg(name, a, b, th, extra) {
    var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], hz = Math.sqrt(dx * dx + dy * dy), L = Math.sqrt(hz * hz + dz * dz);
    if (hz < 0.03) return box(name, a[0] - th / 2, a[0] + th / 2, a[1] - th / 2, a[1] + th / 2, Math.min(a[2], b[2]), Math.max(a[2], b[2]), ext({ solid: false }, extra));
    var e = ext({ solid: false }, extra), tl = Math.atan2(dz, hz) * 180 / Math.PI;
    if (Math.abs(tl) > 0.5) e.tilt = r(tl);
    return add('block', name, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - th / 2, Math.atan2(dy, dx), { width: r(L + th), depth: th, height: th }, e);
  }
  function rope(name, ps, colour, glow, th) {
    for (var q = 0; q + 1 < ps.length; q++) seg(name, ps[q], ps[q + 1], th || 0.025, { color: colour, emissive: colour, glow: glow || 1.4 });
  }
  // A rope hanging between two fixings: `nseg` straight pieces along a parabola that sags `sag` in the middle.
  function sagRope(name, a, b, sag, nseg, colour, glow) {
    var ps = [];
    for (var q = 0; q <= nseg; q++) { var u = q / nseg; ps.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u - sag * 4 * u * (1 - u)]); }
    rope(name, ps, colour, glow);
  }
  function ext(a, b) { var o = {}, q; for (q in a) o[q] = a[q]; for (q in (b || {})) o[q] = b[q]; return o; }
  // A thin upright panel centred on (x, y), `len` long, bottom at z0, `h` high, turned by yaw (0 = along x, PI/2 = along y).
  function panel(name, x, y, z0, len, h, yaw, extra) {
    return add('block', name, x, y, z0, yaw, { width: r(len), depth: 0.04, height: r(h) }, ext({ color: WHITE, solid: false }, extra));
  }
  // A lettered cloth or printed board (CONTRACT 6b). Never solid: cloth may be brushed.
  function banner(name, x, y, z0, len, h, yaw, cloth, text, ink) {
    var e = { look: 'banner', color: cloth, solid: false };
    if (text) { e.text = text; e.textColor = ink || '#ffffff'; }
    return add('block', name, x, y, z0, yaw, { width: r(len), depth: 0.03, height: r(h) }, e);
  }
  // The same with the lettering running UP the cloth (feather flags, the championship board): engine round 3.
  function bannerUp(name, x, y, z0, len, h, yaw, cloth, text, ink) { var b = banner(name, x, y, z0, len, h, yaw, cloth, text, ink); b.vertical = true; return b; }
  // A potted plant: pot, stem and a crown of leaves (look 'foliage'). (x, y) centre, crown w wide from z0 to z1.
  function plant(name, x, y, w, zc0, zc1, green) {
    box(name + ' (pot)', x - 0.2, x + 0.2, y - 0.2, y + 0.2, 0, 0.38, { color: '#2b2d31' });
    box(name + ' (stem)', x - 0.025, x + 0.025, y - 0.025, y + 0.025, 0.38, zc0 + 0.3, { color: '#6b5a3a', solid: false });
    add('block', name + ' (leaves)', x, y, zc0, 0.5, { width: w, depth: w, height: r(zc1 - zc0) }, { look: 'foliage', color: green || '#3f8a3a', solid: false });
  }
  // A seated person (drawn only): legs, body, head. yaw = the way they face.
  function person(x, y, z, yaw, shirt) {
    add('block', 'Seated pilot (legs)', x + 0.18 * Math.cos(yaw), y + 0.18 * Math.sin(yaw), z + 0.42, yaw, { width: 0.45, depth: 0.36, height: 0.14 }, { color: '#3a3f4a', solid: false });
    add('block', 'Seated pilot (body)', x, y, z + 0.5, yaw, { width: 0.24, depth: 0.42, height: 0.58 }, { color: shirt || '#8b8f84', solid: false });
    add('block', 'Seated pilot (head)', x, y, z + 1.1, yaw, { width: 0.2, depth: 0.2, height: 0.22 }, { color: '#c9a184', solid: false });
  }
  // Edición MDC: TARDE = true da la luz de última hora de la tarde (menos luz general, ventanas de atardecer, luces de día
  // en ámbar, y los LED y las luces de color destacan); false, el día blanco del DVR de la carrera.
  var TARDE = false;
  var PANE = TARDE ? { look: 'window', color: '#f3d9bf', emissive: '#ffb878', glow: 1.15, solid: false }
    : { look: 'window', color: '#dfeaf2', emissive: '#d8ecff', glow: 1.3, solid: false };
  var SIDEWIN = TARDE ? { color: '#f6dcc0', emissive: '#ffc48a', glow: 1.0 } : { color: '#f6f5f0', emissive: '#fbf8ef', glow: 1.1 };
  function paneAlongX(name, x0, x1, y, z0, z1) { return add('block', name, (x0 + x1) / 2, y, z0, 0, { width: r(x1 - x0), depth: 0.04, height: r(z1 - z0) }, PANE); }
  function paneAlongY(name, x, y0, y1, z0, z1, look) { return add('block', name, x, (y0 + y1) / 2, z0, N_, { width: r(y1 - y0), depth: 0.04, height: r(z1 - z0) }, look ? ext(PANE, { look: look }) : PANE); }
  var SHELF = { look: 'shelf', color: '#e4e4df', muted: true }, SHELF_DARK = { look: 'shelf', color: '#34363b', muted: true };   // fix round 4: muted books everywhere (race DVR 55-56, 62.9)
  // fix round 4: ground-floor and east-room shelving is grey metal with pale, muted books (race DVR 42.3-43.3, 45.4, 47.9, 59.2)
  var SHELF_GREY = { look: 'shelf', color: '#b9bcbe', muted: true }, SHELF_GREY_DARK = { look: 'shelf', color: '#4a4d52', muted: true };
  // Las estanterías del piso de arriba, iguales (el piloto, 24-12-2026): de metal gris, 2,1 m de alto, con testero de cristal
  // hacia la sala y separadas de los cristales de fuera, con el pasillo por detrás. EST_LARGO es lo más que caben dejando 40 cm
  // a todos los vuelos registrados; las de EST_JUSTO tienen vuelos más cerca y no pueden pasar de EST_CORTA.
  // EST_PASILLO: del cristal de fuera a la estantería, en la sala de los aros, el pasillo del hexágono, el resto y el otro ala.
  var EST_LARGO = 2.1, EST_CORTA = 1.6, EST_JUSTO = { 'oeste 18.4': 1, 'oeste 19.6': 1, 'este 9.4': 1 };
  var EST_PASILLO = { aros: 0.95, hexagono: 1.15, oeste: 1.5, este: 0.5 };
  function estanteria(ala, y, carteles) {
    var O = ala !== 'este', L = EST_JUSTO[ala + ' ' + y] ? EST_CORTA : EST_LARGO, x0 = O ? EST_PASILLO[ala] : r(FW - EST_PASILLO.este - L), x1 = r(x0 + L), xt = O ? x1 : r(x0 - 0.03);
    shelfX(x0, x1, y, UF, 2.1, 'grey');
    box('Bookshelf glass end', xt, r(xt + 0.03), y - 0.24, y + 0.24, UF + 0.03, UF + 2.18, { color: '#9fc4cc' });
    if (carteles) [-0.12, 0.12].forEach(function (d, w) { banner('Bookshelf label', O ? r(xt + 0.045) : r(xt - 0.015), y + d, UF + 1.45, 0.17, 0.24, N_, '#fbfbf8', String(carteles + w), '#3a3f46'); });
  }
  // A bookshelf unit running along x (E-W) or along y.
  function shelfX(x0, x1, y, z0, h, dark) { return box('Bookshelf', x0, x1, y - 0.18, y + 0.18, z0, z0 + (h || 2), dark === 'grey' ? SHELF_GREY : dark === 'greydark' ? SHELF_GREY_DARK : dark ? SHELF_DARK : SHELF); }
  function shelfY(x, y0, y1, z0, h) { return box('Bookshelf', x - 0.18, x + 0.18, y0, y1, z0, z0 + (h || 2), SHELF); }
  // --- furniture ---------------------------------------------------------------------
  // A table: `long` (default 1.4) along x when yaw is 0, along y when yaw is PI/2.
  function tbl(x, y, z, yaw, color, long, deep) {
    return add('table', 'Table', x, y, z, yaw || 0, { width: long || 1.4, depth: deep || 0.7, height: 0.75 }, { color: color || '#f4f4f0' });
  }
  function chair(x, y, z, yaw, color) { return add('chair', 'Chair', x, y, z, yaw || 0, { width: 0.45, depth: 0.45, height: 0.85 }, { color: color || '#f2b417' }); }
  // --- gates ---------------------------------------------------------------------------
  // Tubo de 22 mm (era de 13): con luz de día los finos casi no se veían, y el piloto los pidió más vivos que en el vídeo.
  // Puertas que van pasando de color, despacio (src/mdc/neones.js): los otros dos tonos de cada familia. Las blancas, las
  // rojas y las azules de la sala de los aros se quedan fijas: son las que guían.
  var AMBAR = ['#ff9a3c', '#ff5f7a'], VIOLETA = ['#3fb4ff', '#e070ff'], PANAL = ['#ff5fa8', '#a070ff'], ROSA = ['#b060ff', '#ff8a3c'], HIELO = ['#5a8cff', '#ff6fd0'];
  function led(c, extra) { return ext({ color: c, tube: 0.022 }, extra); }
  // An aperture piece. z = floor it stands on, sill = bottom of the opening above that floor.
  function ap(type, name, x, y, z, yaw, sill, w, h, extra) {
    return add(type, name, x, y, z, yaw, { levels: 1, sillH: r(sill), clearW: r(w), clearH: r(h), levelPitch: r(h + 0.04) }, extra);
  }
  // A plain doorway cut in a wall: scores, nothing is drawn (the wall has the hole). 0.9 x 2.0 m.
  function plainDoor(name, x, y, z, yaw, sill) { return ap('gate', name, x, y, z, yaw, sill || 0, 0.9, 2.0, { unbuilt: true }); }
  // A doorway outlined in LED strip: left, top and right edges lit.
  function ledDoor(name, x, y, z, yaw, c, fade) { return ap('gate', name, x, y, z, yaw, 0, 0.9, 2.0, led(c, ext({ portal: true, dotted: true }, fade ? { fade: fade } : {}))); }
  // --- the line ----------------------------------------------------------------------
  // A route point; t may be left out and is then set by smoothTimes().
  // Optional yawDeg / elevDeg (fix round 4): look data carried by the point itself, see CONTRACT section 8. The look()
  // runs below are the same thing keyed by time, which is handier where the lens turns between route points.
  function pt(x, y, z, t, yawDeg, elevDeg) {
    var p = [r(x), r(y), r(z), (t === undefined ? null : t)];
    if (yawDeg !== undefined) p.push(yawDeg, elevDeg || 0);
    route.push(p); return route.length - 1;
  }
  function centreZ(el, apIndex) { return el.position.z + el.dims.sillH + (apIndex || 0) * el.dims.levelPitch + el.dims.clearH / 2; }
  // Fly through an aperture at DVR time t: sequence entry + route point at the opening's centre (o.dz lifts the point).
  function fly(nRow, el, t, entry, kind, colour, o) {
    o = o || {};
    seq.push({ id: 'sq-' + (seq.length + 1), elementId: el.id, apertureIndex: o.ap || 0, entry: entry, passSide: null, clearance: null, overridden: true });
    var z = centreZ(el, o.ap) + (o.dz || 0);
    ridx[nRow] = pt(el.position.x, el.position.y, z, t + (o.dt || 0));   // o.dt: the line is in the opening this much after the audited time
    passes.push({ n: nRow, t: t, kind: kind, colour: colour, counted: 'gate', x: el.position.x, y: el.position.y, z: r(z), seq: seq.length - 1, name: el.name });
  }
  // Round an LED pole: the pole stands at (px, py), the line passes it at (x, y, z) at time t with the pole on `side`
  // of the QUAD (the audit's wording: 'right' = the pole is on the quad's right).
  // How the sim scores a pole (sim-fork/src/trackbuilder/faces.js markerPassDir, path.js buildKnots, elements.js
  // virtualApertureDims, src/game/trackdoc.js): a square hinged on the pole, inner edge ON the pole, standing on the
  // pole's foot, on the side the pole's OWN YAW points to (every piece here carries yawOverridden, so the yaw decides
  // and passSide is not read), 2 x clearance + 0.356 m wide and at least as high as the pole, flown square to it.
  // So the pole is turned to face the route point where the line passes it, and the clearance is the distance from
  // the pole to that point (at least POLE_CLR_MIN): the line is then `d` inside the inner edge and at least
  // d + 0.356 m inside the outer one. Fix round 4: until now every pole had yaw 0 (square to the east), which left
  // the start-room pole and slalom poles 2 and 4 unscorable.
  // passSide is written in the SIM's meaning, the side of the marker the QUAD is on: the opposite of `side`.
  var POLE_CLR_MIN = 0.6;
  function round(nRow, el, x, y, z, t, side, colour) {
    var dx = x - el.position.x, dy = y - el.position.y, d = Math.sqrt(dx * dx + dy * dy), clr = r(Math.max(POLE_CLR_MIN, d));
    el.yaw = r(Math.atan2(dy, dx));
    el.dims.clearance = clr;
    seq.push({ id: 'sq-' + (seq.length + 1), elementId: el.id, apertureIndex: null, entry: null, passSide: side === 'right' ? 'left' : 'right', clearance: clr, overridden: true });
    ridx[nRow] = pt(x, y, z, t);
    passes.push({ n: nRow, t: t, kind: 'pole', colour: colour, counted: 'pole', x: r(x), y: r(y), z: r(z), seq: seq.length - 1, side: side, name: el.name });
  }
  // A timed route point that is a row of the audit but not a gate (bridge funnel, fly-over).
  function mark(nRow, counted, x, y, z, t, colour, name) {
    ridx[nRow] = pt(x, y, z, t);
    passes.push({ n: nRow, t: t, kind: 'other', colour: colour, counted: counted, x: r(x), y: r(y), z: r(z), seq: null, name: name });
  }
  function ledPole(name, x, y, z, h, c, extra) {
    return add('pole', name, x, y, z, 0, { height: h, poleRadius: 0.02, clearance: 0.4 }, led(c, ext({ tube: 0.028 }, extra)));
  }
  // Times for the untimed route points: constant speed between timed points, then each free time is moved so the
  // speeds of neighbouring legs differ as little as possible (least squares on the log of the speed ratio).
  function smoothTimes(route) {   // `route` shadows the lap-1 list on purpose: the lap-2 list is smoothed by the same code
    var N = route.length, i, k, a, d = [], free = [];
    if (route[0][3] === null || route[N - 1][3] === null) throw new Error('route ends need a time');
    for (i = 1; i < N; i++) d[i] = Math.max(0.05, Math.sqrt(Math.pow(route[i][0] - route[i - 1][0], 2) + Math.pow(route[i][1] - route[i - 1][1], 2) + Math.pow(route[i][2] - route[i - 1][2], 2)));
    for (a = 0; a < N - 1;) {
      var b = a + 1, len = 0, acc = 0;
      while (route[b][3] === null) b++;
      for (i = a + 1; i <= b; i++) len += d[i];
      for (i = a + 1; i < b; i++) { acc += d[i]; route[i][3] = route[a][3] + (route[b][3] - route[a][3]) * acc / len; free.push(i); }
      if (!(route[b][3] > route[a][3])) throw new Error('route time not increasing at t=' + route[b][3]);
      a = b;
    }
    var lv = function (j) { return Math.log(d[j] / (route[j][3] - route[j - 1][3])); };
    var cost = function (i) {
      var c = 0;
      for (var j = Math.max(1, i - 1); j <= Math.min(N - 2, i + 1); j++) { var q = lv(j + 1) - lv(j); c += q * q; }
      return c;
    };
    for (var sweep = 0; sweep < 300; sweep++) for (k = 0; k < free.length; k++) {
      i = free[k];
      var lo = route[i - 1][3] + 0.03, hi = route[i + 1][3] - 0.03;
      if (!(hi > lo)) continue;
      for (var it = 0; it < 28; it++) {
        var m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
        route[i][3] = m1; var c1 = cost(i); route[i][3] = m2; var c2 = cost(i);
        if (c1 < c2) hi = m2; else lo = m1;
      }
      route[i][3] = (lo + hi) / 2;
    }
    for (i = 0; i < N; i++) {
      route[i][3] = Math.round(route[i][3] * 1000) / 1000;
      if (i && !(route[i][3] > route[i - 1][3])) throw new Error('route time not increasing at point ' + i);
    }
  }

  // =====================================================================================
  // THE BUILDING
  // =====================================================================================
  // ---- upper floor slabs (z 3.0 to 3.8); the three voids x 8.8..13.2 stay open ------------
  // White slab (its underside is the light ceiling of the ground floor, race DVR 42.0-43.4, 73.5) with the carpet as
  // a thin top layer. The bridges' glass floors are one pale piece.
  function slab(name, x0, x1, y0, y1, extra) {
    if (extra) return box(name, x0, x1, y0, y1, SOF, UF, extra);
    box(name + ' (carpet)', x0, x1, y0, y1, UF - 0.05, UF, { color: CARPET });
    return box(name, x0, x1, y0, y1, SOF, UF - 0.05, { color: '#f1f1ee' });
  }
  // west: upper west room + west gallery in one piece, with the west stair hole x 0.7..5.4, y 21.2..22.6
  // Edición MDC: las galerías acaban a 1.9 m de la pared de la pantalla, con el final recto y barandilla de cara a la
  // pared; el hueco que queda es por donde sube la vuelta (DVR de la carrera, DJI_20261212145906_0018_D 18-21 s, y el
  // piloto). La sala de detrás de la celosía sí llega a la pared.
  var GE = 1.9;
  slab('Upper floor west room, south part', 0, LW + 0.06, 0, ST0);
  slab('West gallery, south part', LW + 0.06, VW, GE, ST0);
  slab('Upper floor west (room + gallery), north part', 0, VW, ST1, FD);
  slab('West stair top landing', 0, 0.7, ST0, ST1);
  slab('Upper floor west, between stair hole and void', 5.4, VW, ST0, ST1);
  // east: mirror, stair hole x 16.6..21.3
  slab('East gallery, south part', VE, LE - 0.06, GE, ST0);
  slab('Upper floor east room, south part', LE - 0.06, FW, 0, ST0);
  slab('Upper floor east (gallery + room), north part', VE, FW, ST1, FD);
  slab('East stair top landing', 21.3, FW, ST0, ST1);
  slab('Upper floor east, between void and stair hole', VE, 16.6, ST0, ST1);
  // Los dos puentes (DJI 0017, 43-47 s): suelo de tres cristales entre vigas blancas. Era un bloque verdoso de 40 cm, y su
  // canto se veía por fuera como una franja; ahora lo tapa el panel del lado, que baja hasta el techo (bridgeBoards).
  function bridgeFloor(name, ya, yb) {
    box(name, VW, VE, ya + 0.1, yb - 0.1, UF - 0.1, UF, { look: 'glass', color: '#b9d3d6' });
    box('Bridge beam', VW, VE, ya + 0.1, ya + 0.3, BSOF, UF - 0.1); box('Bridge beam', VW, VE, yb - 0.3, yb - 0.1, BSOF, UF - 0.1);
    var T = (VE - VW) / 3;
    [[VW, VW + 0.12], [VW + T - 0.06, VW + T + 0.06], [VE - T - 0.06, VE - T + 0.06], [VE - 0.12, VE]].forEach(function (b) { box('Bridge beam', b[0], b[1], ya + 0.3, yb - 0.3, BSOF + 0.05, UF - 0.1); });
  }
  bridgeFloor('Bridge 1 (TV bridge), glass floor', B1[0], B1[1]);
  bridgeFloor('Bridge 2, glass floor', B2[0], B2[1]);
  // rounded gallery corners at the end walls (plan gallery_corners)
  slab('West gallery rounded corner (entrance end)', VW, 9.1, 33.25, FD); slab('West gallery rounded corner (entrance end)', 9.1, 9.4, 33.7, FD);

  // ---- gallery edges: glass balustrade above the slab ------
  // Edición MDC: el canto blanco es el de la propia losa (SOF).
  // Cristal verdoso a tope, sin marco ni pasamanos, de 1,1 m (DJI 0017, 37 s). Choca entero: antes solo chocaban los 30 cm
  // de abajo y se podía pasar entre ellos y el pasamanos.
  function balustrade(x, y0, y1, side) {   // side: +1 = void is on +x, -1 = void is on -x
    box('Glass balustrade', x - 0.03, x + 0.03, y0, y1, UF, UF + 1.1, { look: 'glass', color: GLASS });
  }
  balustrade(VW, GE, B1[0], 1); balustrade(VW, B1[1], B2[0], 1); balustrade(VW, B2[1], 33.25, 1);
  balustrade(VE, GE, B1[0], -1); balustrade(VE, B1[1], B2[0], -1); balustrade(VE, B2[1], FD, -1);
  // final recto de cada galería, de cara a la pared de la pantalla
  function galleryEnd(x0, x1) {
    box('Glass balustrade', x0, x1, GE - 0.03, GE + 0.03, UF, UF + 1.1, { look: 'glass', color: GLASS });
  }
  galleryEnd(LW + 0.06, VW); galleryEnd(VE, LE - 0.06);
  // bridges: solid white parapet boards 1.2 m high (the two 'funnels' of the lap)
  function bridgeBoards(nm, ya, yb) {
    box(nm + ' parapet board', VW, VE, ya, ya + 0.1, BSOF, UF + 1.2);
    box(nm + ' parapet board', VW, VE, yb - 0.1, yb, BSOF, UF + 1.2);
  }
  bridgeBoards('Bridge 1', B1[0], B1[1]); bridgeBoards('Bridge 2', B2[0], B2[1]);

  // ---- the two lattice lines ---------------------------------------------------------------
  // Edición MDC, 22-12-2026, con las fotos de la biblioteca (images.jpg, default.jpg): la pared del piso de arriba es
  // blanca y lisa, y en cada tramo entre columnas lleva tres columnas de celosía: una a cada lado y la del medio
  // encima de la puerta (1.0 x 2.1 m, en las de DOORS; el tramo 5 no tiene puerta y la del medio baja como las otras).
  // Las de los lados empiezan por encima de las mesas y todas acaban en un remate escalonado bajo la banda de las
  // ventanas. Todo sólido, como antes: solo se pasa por las puertas.
  var PW = 1.0, PG = 0.4, P0 = UF + 1.3, P1 = UF + 4.3, DH = UF + 2.1;
  function latticeLine(x, nm) {
    var T = { look: 'lattice' };
    function wall(y0, y1, z0, z1) { if (y1 - y0 > 0.005 && z1 - z0 > 0.005) box(nm + ' upper wall', x - 0.06, x + 0.06, y0, y1, z0, z1); }
    function lat(y0, y1, z0, z1) {   // celosía con su remate escalonado (dos peldaños) hasta P1 + 0.4
      box(nm + ' lattice', x - 0.05, x + 0.05, y0, y1, z0, P1, T);
      var m = (y0 + y1) / 2, a = (y1 - y0) * 0.36, q = (y1 - y0) * 0.16;
      box(nm + ' lattice crown', x - 0.05, x + 0.05, m - a, m + a, P1, P1 + 0.22, T);
      box(nm + ' lattice crown', x - 0.05, x + 0.05, m - q, m + q, P1 + 0.22, P1 + 0.4, T);
      // pared alrededor del remate
      wall(y0, m - a, P1, P1 + 0.4); wall(m + a, y1, P1, P1 + 0.22); wall(m - a, m - q, P1 + 0.22, P1 + 0.4);
      wall(m + q, m + a, P1 + 0.22, P1 + 0.4); wall(m + a, y1, P1 + 0.22, P1 + 0.4);
    }
    for (var b = 0; b < 7; b++) {
      var y0 = b * BAY, y1 = (b + 1) * BAY, ym = (y0 + y1) / 2;
      var door = DOORS.filter(function (d) { return Math.abs(d - ym) < 0.3; })[0];
      var mid = door == null ? ym : door;
      var spans = [[mid - PW / 2 - PG - PW, mid - PW / 2 - PG], [mid - PW / 2, mid + PW / 2], [mid + PW / 2 + PG, mid + PW / 2 + PG + PW]];
      // pared lisa entre celosías, a toda altura del piso, y por encima de los remates hasta la banda de ventanas
      wall(y0, spans[0][0], UF, LAT); wall(spans[0][1], spans[1][0], UF, LAT); wall(spans[1][1], spans[2][0], UF, LAT); wall(spans[2][1], y1, UF, LAT);
      for (var s2 = 0; s2 < 3; s2++) {
        var a0 = spans[s2][0], a1 = spans[s2][1];
        if (s2 === 1 && door != null) {
          box('Door head', x - 0.06, x + 0.06, a0, a1, DH, DH + 0.15);
          lat(a0, a1, DH + 0.15);
        } else {
          wall(a0, a1, UF, P0);           // bajo la celosía: pared (las mesas están delante)
          lat(a0, a1, P0);
        }
        wall(a0, a1, P1 + 0.4, LAT);
      }
    }
    // ground storey: solid nave wall, stair doorway y 21.3..22.5 (2.8 m high opening)
    box(nm + ' ground-floor nave wall', x - 0.1, x + 0.1, 0, 21.3, 0, SOF);
    box(nm + ' ground-floor nave wall', x - 0.1, x + 0.1, 22.5, FD, 0, SOF);
    box(nm + ' wall over the stair doorway', x - 0.1, x + 0.1, 21.3, 22.5, 2.8, SOF);
    // columnas: pilar blanco abajo; arriba, columna redonda (look 'column') con basa, un anillo a media altura y
    // otro bajo el remate de la celosía, que sube por delante de la banda de ventanas hasta un capitel bajo el tirante
    // de la cercha (default.jpg). Por encima de la celosía solo se dibuja.
    for (var c = 0; c < COLS.length; c++) {
      var cy = COLS[c], CL = { look: 'column' }, CD = { look: 'column', solid: false };
      box('Pier', x - 0.25, x + 0.25, cy - 0.25, cy + 0.25, 0, SOF);
      box('Column base', x - 0.25, x + 0.25, cy - 0.25, cy + 0.25, UF, UF + 0.25, CL);
      box('Column', x - 0.2, x + 0.2, cy - 0.2, cy + 0.2, UF + 0.25, LAT, CL);
      box('Column ring', x - 0.25, x + 0.25, cy - 0.25, cy + 0.25, UF + 2.7, UF + 2.85, CD);
      box('Column ring', x - 0.25, x + 0.25, cy - 0.25, cy + 0.25, P1 - 0.15, P1, CD);
      box('Column (upper)', x - 0.18, x + 0.18, cy - 0.18, cy + 0.18, LAT, EAVE - 0.75, CD);
      box('Column capital', x - 0.24, x + 0.24, cy - 0.24, cy + 0.24, EAVE - 0.75, EAVE - 0.45, CD);
      box('Column capital', x - 0.32, x + 0.32, cy - 0.32, cy + 0.32, EAVE - 0.45, EAVE - 0.14, CD);
    }
    // clerestory: solid band above the lattice with one wide window per bay
    box(nm + ' clerestory wall', x - 0.1, x + 0.1, 0, FD, LAT, EAVE);
    // Edición MDC: la regleta de luz que cruza la celosía de punta a punta por delante de las columnas, a unos 3,5 m del
    // piso de arriba, bajo las coronas (images.jpg, DJI 0018 22 s): un perfil claro con la luz por debajo.
    var sx = x < 11 ? 1 : -1;
    box(nm + ' lattice light rail', Math.min(x + sx * 0.22, x + sx * 0.3), Math.max(x + sx * 0.22, x + sx * 0.3), 0.1, FD - 0.1, UF + 3.47, UF + 3.53, { color: '#ecebe6', solid: false });
    box(nm + ' lattice LED strip', Math.min(x + sx * 0.23, x + sx * 0.29), Math.max(x + sx * 0.23, x + sx * 0.29), 0.1, FD - 0.1, UF + 3.44, UF + 3.47, { color: '#fff4e0', emissive: '#fff1d6', glow: 1.8, solid: false });
    // cada ventana, tres luces altas entre dos montantes y sin travesaños (images.jpg), no la cuadrícula de serie
    for (var b = 0; b < 7; b++) paneAlongY('Clerestory window', x + (x < 11 ? 0.12 : -0.12), (b + 0.5) * BAY - 1.7, (b + 0.5) * BAY + 1.7, LAT + 0.25, EAVE - 0.35, 'archWindow').panes = [3, 1];
  }
  latticeLine(LW, 'West'); latticeLine(LE, 'East');

  // ---- roofs: white, pitched (stepped), ridge at 13 m; lean-to ceilings over the upper side rooms ----
  for (k = 0; k < 4; k++) {
    box('Nave roof (west slope)', LW + 1.25 * k, LW + 1.25 * (k + 1), 0, FD, EAVE + 0.5 * (k + 1), FH, { color: '#fbfaf6' });
    box('Nave roof (east slope)', LE - 1.25 * (k + 1), LE - 1.25 * k, 0, FD, EAVE + 0.5 * (k + 1), FH, { color: '#fbfaf6' });
  }
  // Edición MDC, 22-12-2026, con la foto de la biblioteca (default.jpg): por debajo, los faldones son lisos (no a
  // escalones) y cada cercha es un triángulo hueco: el tirante y los dos pares hasta la cumbrera, sin pendolón ni
  // jabalcones (revisado con la foto ampliada).
  // Las piezas inclinadas («tilt») solo se dibujan, así que los escalones de arriba siguen siendo el techo sólido y
  // quedan tapados por estos faldones.
  var TR = { color: '#e9e8e2', solid: false }, RA = Math.atan2(FH - EAVE, 11 - LW), RS = Math.sin(RA), RC = Math.cos(RA);
  // Una pieza recta entre dos puntos (x, z) del corte transversal, centrada en y; t de grueso, d de fondo.
  function lean(nm, xa, za, xb, zb, y, d, t, st) {
    var L = Math.sqrt((xb - xa) * (xb - xa) + (zb - za) * (zb - za));
    add('block', nm, r((xa + xb) / 2), r(y), r((za + zb) / 2 - t / 2), 0, { width: r(L), depth: r(d), height: t }, ext(st, { tilt: Math.atan2(zb - za, xb - xa) * 180 / PI }));
  }
  // Paralela a la cara de abajo del faldón oeste (de (LW, EAVE) a (11, FH)), off metros por debajo; el este, en espejo.
  function under(nm, off, y, d, t, st, f0, f1) {
    var a0 = f0 || 0, a1 = f1 == null ? 1 : f1;
    var xa = LW + (11 - LW) * a0 + RS * off, za = EAVE + (FH - EAVE) * a0 - RC * off;
    var xb = LW + (11 - LW) * a1 + RS * off, zb = EAVE + (FH - EAVE) * a1 - RC * off;
    lean(nm + ' (west)', xa, za, xb, zb, y, d, t, st);
    lean(nm + ' (east)', FW - xb, zb, FW - xa, za, y, d, t, st);
  }
  under('Nave roof soffit', -0.08, FD / 2, FD, 0.16, { color: '#fbfaf6', solid: false }, 0, 1.02);
  for (k = 0; k < COLS.length; k++) {
    box('Roof truss tie beam', LW, LE, COLS[k] - 0.09, COLS[k] + 0.09, EAVE - 0.14, EAVE + 0.12, TR);
    under('Roof truss principal rafter', 0.12, COLS[k], 0.16, 0.24, TR, 0, 1.0);
  }
  // correas a lo largo de la nave, pegadas al faldón
  for (i = 1; i < 4; i++) under('Roof purlin', 0.07, FD / 2, FD, 0.14, TR, i / 4 - 0.02, i / 4 + 0.02);
  box('Roof ridge beam', 10.94, 11.06, 0, FD, FH - 0.64, FH - 0.5, TR);
  var LEAN = [[0, 2, 6.6], [2, 4, 7.3], [4, 5.9, 8.0]];   // x from, x to, ceiling height: low at the outer wall, high at the lattice
  for (k = 0; k < LEAN.length; k++) {
    box('Upper west room ceiling (lean-to)', LEAN[k][0], LEAN[k][1], 0, FD, LEAN[k][2], FH, { color: '#f6f5f0' });
    box('Upper east room ceiling (lean-to)', FW - LEAN[k][1], FW - LEAN[k][0], 0, FD, LEAN[k][2], FH, { color: '#f6f5f0' });
  }

  // ---- end walls and outer walls: windows, clock door, vestibule ----------
  // Las dos ventanas altas de los extremos (entrada y fondo) son iguales. Repair round (race DVR 32.3-33.1): tres
  // luces altas entre montantes, con travesaño. Edición MDC, 22-12-2026, con la foto de la biblioteca
  // (bcum-carrussel-5): es UNA ventana con un solo arco rebajado que cubre las tres luces, montantes finos y una
  // franja oscura de travesaño; antes eran tres ventanas sueltas, cada una con su arco. En la pared del fondo no
  // había pantalla de proyección: el rectángulo blanco del DVR era una cortina (y la ventanita de encima, tampoco).
  // Edición MDC, 22-12-2026 (foto del pasillo de arriba): dos capas. Por fuera, la ventana antigua de arenisca rojiza,
  // con montantes gruesos y cada luz rematada por una cabeza lobulada (look 'tracery'); por dentro, la carpintería
  // moderna, fina y casi negra. Todo solo se dibuja.
  function endWindow(label, y) {
    // Toda la piedra va DENTRO del hueco (X0..X1), para que el perímetro sea el de la ventana: lados rectos y el arco.
    var X0 = 9.47, X1 = 12.53, W = X1 - X0, MUL = 0.22, JB = 0.1, LIGHT = (W - 2 * MUL - 2 * JB) / 3;
    var Z0 = UF + 1.0, ZT = UF + 4.25, ZU = UF + 4.65, ZA = UF + 6.4, HEAD = 0.95;
    var IN = y < 1 ? 1 : -1;   // hacia dentro de la nave
    var GLASS = ext(PANE, { look: 'window', color: '#eef5fb', emissive: '#f4f9ff', glow: 1.4 });
    var STONE = { color: '#9b6f5f', solid: false }, FRAME = { color: '#2a2b2e', solid: false };
    // Cada luz, en cuatro paños apilados: el simulador pone cabeza redonda a toda ventana más alta que ancha.
    var ROWS = 4, RH = (ZT - Z0) / ROWS;
    for (var q = 0; q < 3; q++) {
      var cx = r(X0 + JB + LIGHT / 2 + q * (LIGHT + MUL));
      for (var w = 0; w < ROWS; w++) {
        add('block', 'Tall end window, lower light ' + (q + 1) + ' pane ' + (w + 1) + ' (' + label + ')', cx, y, r(Z0 + w * RH), 0, { width: r(LIGHT), depth: 0.04, height: r(RH) }, GLASS);
      }
      add('block', 'Tall end window, cusped stone head ' + (q + 1) + ' (' + label + ')', cx, r(y + IN * 0.04), r(ZT - HEAD), 0, { width: r(LIGHT + 0.02), depth: 0.04, height: HEAD }, ext(STONE, { look: 'tracery' }));
    }
    add('block', 'Tall end window, stone transom (' + label + ')', 11, r(y + IN * 0.04), ZT, 0, { width: r(W), depth: 0.08, height: r(ZU - ZT) }, STONE);
    add('block', 'Tall end window, arched head (' + label + ')', 11, y, ZU, 0, { width: r(W), depth: 0.04, height: r(ZA - ZU) }, ext(PANE, { look: 'archWindow', color: '#eef5fb', emissive: '#f4f9ff', glow: 1.4, panes: [3, 2] }));
    for (q = 1; q < 3; q++) {   // montantes de piedra, gruesos, hasta casi el arco
      add('block', 'Tall end window, stone mullion ' + q + ' (' + label + ')', r(X0 + JB + q * (LIGHT + MUL) - MUL / 2), r(y + IN * 0.04), Z0, 0, { width: MUL, depth: 0.08, height: r(ZA - 0.08 - Z0) }, STONE);
    }
    for (q = 0; q < 2; q++) {   // jambas de piedra
      add('block', 'Tall end window, stone jamb (' + label + ')', q ? X1 - JB / 2 : X0 + JB / 2, r(y + IN * 0.04), Z0, 0, { width: JB, depth: 0.08, height: r(ZU - Z0) }, STONE);
    }
        // carpintería moderna por dentro: marco, dos montantes delante de los de piedra y un travesaño a la altura de las cabezas
    var fy = r(y + IN * 0.1), FT = 0.05;
    add('block', 'Tall end window, modern frame (' + label + ')', 11, fy, Z0, 0, { width: r(W), depth: 0.03, height: FT }, FRAME);
    add('block', 'Tall end window, modern frame (' + label + ')', 11, fy, r(ZT - HEAD * 0.55), 0, { width: r(W), depth: 0.03, height: FT }, FRAME);
    add('block', 'Tall end window, modern frame (' + label + ')', 11, fy, r(ZT - FT), 0, { width: r(W), depth: 0.03, height: FT }, FRAME);
    for (q = 0; q < 4; q++) {
      var fx = q === 0 ? X0 + FT / 2 : q === 3 ? X1 - FT / 2 : X0 + JB + q * (LIGHT + MUL) - MUL / 2;
      add('block', 'Tall end window, modern frame (' + label + ')', r(fx), fy, Z0, 0, { width: FT, depth: 0.03, height: r(ZT - Z0) }, FRAME);
    }
  }
  endWindow('entrance end', FD - 0.05);
  endWindow('screen end', 0.05);
  paneAlongX('Glazed opening left of the clock door', 8.3, 9.5, 0.05, 0.2, 2.4);
  paneAlongX('Glazed opening right of the clock door', 12.5, 13.7, 0.05, 0.2, 2.4);
  box('Clock door (double, panic bars)', 10.1, 11.9, 0.03, 0.08, 0, 2.2, { color: '#e3e1d8', solid: false });
  box('Clock door panic bars', 10.2, 11.8, 0.08, 0.11, 1.0, 1.08, { color: '#8d9399', solid: false });
  add('block', 'Round clock above the exit door', 11.0, 0.07, 2.32, 0, { width: 0.56, depth: 0.03, height: 0.56 }, { look: 'clock', solid: false });
  paneAlongX('Window in the south gable, upper east room', 17.6, 20.4, 0.05, UF + 0.7, UF + 2.3);
  // Edición MDC, 22-12-2026 (foto del exterior y de la reforma): las paredes exteriores de las salas de arriba tienen
  // una ventana por tramo, alineada con las de la banda alta, desde el suelo, 2.6 m de ancho (algo más de media
  // crujía) y un arco rebajado muy ancho que arranca a dos tercios de la altura (`rise`), con tres luces. Medido en la foto
  // de la fachada lateral de la ficha del Ayuntamiento (web.manresa.cat/filmoffice, BCUM, bc4.jpg), con el marco blanco y pared blanca en arco por encima (no llegan al techo). entre dos montantes. En el tramo 5 del este está la ventana del rellano.
  for (k = 0; k < 7; k++) {
    var wy = (k + 0.5) * BAY;
    add('block', 'Upper west outer window (wide arch, three lights)', 0.05, r(wy), UF + 0.05, N_, { width: 2.6, depth: 0.04, height: 2.3 }, ext(ext(PANE, { look: 'archWindow', panes: [3, 1], rise: 0.36, frame: '#d9d6cc' }), SIDEWIN));
    if (k !== 4) add('block', 'Upper east outer window (wide arch, three lights)', FW - 0.05, r(wy), UF + 0.05, N_, { width: 2.6, depth: 0.04, height: 2.3 }, ext(ext(PANE, { look: 'archWindow', panes: [3, 1], rise: 0.36, frame: '#d9d6cc' }), SIDEWIN));
  }
  paneAlongY('Arched window at the east stair landing', FW - 0.05, 21.3, 22.5, UF + 0.2, UF + 2.0);
  // entrance vestibule: white box 4.8 x 1.4 x 3 m with two arched glazed doors (their place on the box: a guess)
  box('Entrance vestibule', 8.6, 13.4, 32.6, FD, 0, 3.0);
  paneAlongX('Vestibule glazed door (west)', 9.0, 9.9, 32.57, 0.1, 2.3);
  paneAlongX('Vestibule glazed door (east)', 12.1, 13.0, 32.57, 0.1, 2.3);
  // wall lamps (4)
  box('Wall lamp', LW + 0.2, LW + 0.35, 4.76, 4.96, 7.4, 7.6, { color: '#ffffff', emissive: '#fff4d8', glow: 2, solid: false });
  box('Wall lamp', LE - 0.35, LE - 0.2, 4.76, 4.96, 7.4, 7.6, { color: '#ffffff', emissive: '#fff4d8', glow: 2, solid: false });
  box('Wall lamp', LW + 0.07, LW + 0.22, 32.7, 32.9, 7.4, 7.6, { color: '#ffffff', emissive: '#fff4d8', glow: 2, solid: false });
  // Beams under the lean-to ceilings (race DVR 27.0-28.3: parallel beams running from the outer wall up to the lattice
  // wall, about one every 1.2 m, and a plate along the lattice). Drawn only.
  var BEAM = { color: '#e9e8e2', solid: false }, BSL = Math.atan2(1.55, 5.9) * 180 / PI;
  for (k = 0; k < 28; k++) {
    add('block', 'West room ceiling beam', 2.95, 0.6 + 1.215 * k, 7.05, 0, { width: 6.1, depth: 0.14, height: 0.22 }, ext(BEAM, { tilt: BSL }));
    add('block', 'East room ceiling beam', FW - 2.95, 0.6 + 1.215 * k, 7.05, 0, { width: 6.1, depth: 0.14, height: 0.22 }, ext(BEAM, { tilt: -BSL }));
  }
  box('West room ceiling plate', 5.7, 5.86, 0, FD, 7.72, 7.94, BEAM);
  box('East room ceiling plate', FW - 5.86, FW - 5.7, 0, FD, 7.72, 7.94, BEAM);
  box('Wall lamp', LE - 0.22, LE - 0.07, 32.7, 32.9, 7.4, 7.6, { color: '#ffffff', emissive: '#fff4d8', glow: 2, solid: false });

  // ---- the two staircases (mirror images, y 21.2..22.6) -----------------------------------
  // Each: wooden plinth of 3 treads standing 1.1 m out into the nave (top 0.6 m), then one straight flight of 8
  // stepped blocks climbing OUTWARD (west stair: toward x = 0; east stair: toward x = 22) to the upper floor at the
  // outer wall, between white walls; at the upper floor an open stairwell fenced by solid white parapets.
  function stair(sign, nm) {             // sign -1 = west stair (climbs toward -x), +1 = east stair
    var X = function (d) { return sign < 0 ? LW - d : LE + d; };      // d = distance outward from the nave wall line
    var bx = function (name, d0, d1, y0, y1, z0, z1, extra) { return box(name, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1, extra); };
    var treadC = { color: '#d2d0c7' }, treadD = { color: '#bcbab0' }, PLINTH = { color: '#dddbd2' };   // pale carpeted treads (race DVR 73.5, 74.0, 75.0)
    // fix round 4: 20 risers of 0.16 m on 0.265 m treads (were 16 of 0.2 on 0.33), each with a darker nosing line
    for (var s = 0; s < 20; s++) {
      bx(nm + ' stair step ' + (s + 1), s * 0.265, (s + 1) * 0.265, 21.3, 22.5, 0, 0.6 + 0.16 * (s + 1), s % 2 ? treadC : treadD);
      bx(nm + ' stair nosing', s * 0.265, s * 0.265 + 0.03, 21.3, 22.5, 0.6 + 0.16 * (s + 1), 0.6 + 0.16 * (s + 1) + 0.006, { color: '#8f8d84', solid: false });
    }
    // plinth in the nave (wider than the doorway): three treads 0.6 / 0.4 / 0.2 high
    bx(nm + ' stair plinth', -0.4, 0, 20.9, 23.0, 0, 0.6, PLINTH);
    bx(nm + ' stair plinth tread', -0.75, -0.4, 20.9, 23.0, 0, 0.4, PLINTH);
    bx(nm + ' stair plinth tread', -1.1, -0.75, 20.9, 23.0, 0, 0.2, PLINTH);
    // white walls either side of the flight, ground storey
    bx(nm + ' stair side wall', 0.1, 5.3, 21.1, 21.3, 0, SOF);
    bx(nm + ' stair side wall', 0.1, 5.3, 22.5, 22.7, 0, SOF);
    // upper floor: parapets round the stairwell (1.1 m). The side toward the screen end is left open over the top
    // 1.2 m of the flight: that is where the lap turns into (west) or out of (east) the stairwell. See BUILD.md.
    bx(nm + ' stairwell parapet', 0.6, 5.3, 22.55, 22.65, UF, UF + 1.1);
    bx(nm + ' stairwell parapet', 0.6, 4.1, 21.15, 21.25, UF, UF + 1.1);
    bx(nm + ' stairwell parapet (nave end)', 0.55, 0.65, 21.15, 22.65, UF, UF + 1.1);
    // exit sign over the ground doorway (nave face)
    bx('Exit sign', -0.14, -0.11, 21.65, 22.15, 2.78, 2.97, { color: '#0c8f3a', emissive: '#20ff70', glow: 0.8, solid: false });
  }
  stair(-1, 'West'); stair(1, 'East');
  // Foot of the west stair (race DVR 68.3-69.0): the flight ends in a narrow doorway, 0.9 m wide, between jambs half a
  // metre deep, under a deep concrete-grey lintel (the edge of the upper floor). The quad is still between the jambs
  // at 68.95.
  box('West stair doorway jamb', 5.45, 5.9, 21.3, 21.45, 0, 2.35, { color: '#e9e8e2' });
  box('West stair doorway jamb', 5.45, 5.9, 22.35, 22.5, 0, 2.35, { color: '#e9e8e2' });
  box('West stair doorway lintel (concrete)', 5.45, 5.9, 21.3, 22.5, 2.35, SOF, { color: '#b4b2a8' });
  box('West stair doorway head (nave face)', 5.9, 6.1, 21.3, 22.5, 2.35, 2.8);
  box('West stair doorway jamb (nave face)', 5.9, 6.1, 21.3, 21.45, 0, 2.35);
  box('West stair doorway jamb (nave face)', 5.9, 6.1, 22.35, 22.5, 0, 2.35);

  // ---- ground floor: fixed pieces and furniture ------------------------------------------
  // (the four ground-floor aisle blocks behind the nave walls are UNKNOWN in the plan: they are simply closed)
  // Edición MDC: el mostrador de secretaría (DJI 0017, 46-50 s). Tapa negra a 0,76 m con un canto claro hacia el pasillo; el
  // frente son dos tableros de haya que no llegan al suelo (debajo se ve el hueco negro), entre costados que sí llegan.
  // La mesa larga tiene 0,75 m de fondo y detrás solo están las
  // sillas; en la punta de la entrada sale una mesita corta hacia la pared, abierta por dentro y con su cajonera; al fondo, un bloque más alto con la tapa también negra.
  // Entre el ala y la pared queda el paso para entrar (0,8 m), con su rejilla en el suelo: no taparlo.
  // Todo cabe en el sitio del mostrador de antes (7,05-8,65 x 13,9-19,9, hasta 1,05): los vuelos no encuentran nada nuevo.
  // Dos sillas detrás, en el lado de la pared, y cada puesto con su pantalla mirando a la silla y el teclado delante.
  var HAYA = '#c98a45', CANTO = '#d9ae74', TAPA = '#2a2d33', HUECO = '#17181b';
  box('Service counter worktop (black)', 7.85, 8.57, 14.7, 18.45, 0.72, 0.76, { color: TAPA });
  [[14.7, 16.87], [16.93, 18.45]].forEach(function (t) {
    box('Service counter front', 8.57, 8.61, t[0], t[1], 0.13, 0.72, { color: HAYA });
    box('Service counter lip', 8.57, 8.63, t[0], t[1], 0.72, 0.8, { color: CANTO });
    box('Service counter kick', 8.3, 8.34, t[0], t[1], 0, 0.72, { color: HUECO });
  });
  box('Service counter upright', 7.95, 8.65, 16.87, 16.93, 0, 0.72, { color: HAYA });
  box('Service counter upright', 8.57, 8.65, 16.87, 16.93, 0.72, 0.8, { color: HAYA });
  box('Service counter end', 7.85, 8.65, 18.45, 18.5, 0, 0.8, { color: HAYA });
  box('Service counter wing top (black)', 7.1, 7.8, 18.45, 19.25, 0.72, 0.76, { color: TAPA });
  box('Service counter wing side', 7.8, 7.85, 18.45, 19.3, 0, 0.8, { color: HAYA });
  box('Service counter wing side', 7.05, 7.1, 18.45, 19.3, 0, 0.8, { color: HAYA });
  box('Service counter wing front', 7.1, 7.8, 19.25, 19.29, 0.13, 0.72, { color: HAYA });
  box('Service counter wing lip', 7.1, 7.8, 19.25, 19.3, 0.72, 0.8, { color: CANTO });
  box('Service counter wing kick', 7.1, 7.8, 19.0, 19.04, 0, 0.72, { color: HUECO });
  box('Service counter tall block', 7.05, 8.65, 13.9, 14.7, 0, 0.72, { color: HAYA });
  box('Service counter tall block (upper)', 7.05, 8.65, 13.9, 14.7, 0.73, 1.05, { color: HAYA });
  box('Service counter tall block top (black)', 7.1, 8.6, 13.95, 14.65, 1.05, 1.055, { color: TAPA, solid: false });
  box('Counter microwave', 8.05, 8.5, 14.05, 14.4, 1.055, 1.3, { color: '#f1f1ee', solid: false });
  box('Counter microwave door', 8.5, 8.51, 14.14, 14.38, 1.09, 1.26, { color: '#23262c', solid: false });
  box('Counter drawer unit', 7.16, 7.6, 18.5, 18.96, 0.05, 0.62, { color: '#cbc6bd' });
  [0.2, 0.48].forEach(function (z) { box('Counter drawer handle', 7.28, 7.48, 18.485, 18.5, z, z + 0.015, { color: '#8d9399', solid: false }); });
  // La planta de la mesita, con la maceta envuelta en verde.
  box('Counter plant (pot)', 7.5, 7.68, 18.82, 19.0, 0.76, 0.93, { color: '#1f9a62', solid: false });
  add('block', 'Counter plant (leaves)', 7.59, 18.91, 0.9, 0.5, { width: 0.42, depth: 0.42, height: 0.5 }, { look: 'foliage', color: '#5a9a4a', solid: false });
  [15.42, 17.92].forEach(function (cy) {
    box('Counter monitor', 8.3, 8.33, r(cy - 0.27), r(cy + 0.27), 0.86, 1.2, { look: 'screen', color: DARK, solid: false });
    box('Counter monitor back', 8.33, 8.38, r(cy - 0.27), r(cy + 0.27), 0.86, 1.2, { color: '#2b2d31', solid: false });
    box('Counter monitor stand', 8.35, 8.41, r(cy - 0.04), r(cy + 0.04), 0.76, 0.86, { color: '#2b2d31', solid: false });
    box('Counter monitor foot', 8.25, 8.47, r(cy - 0.1), r(cy + 0.1), 0.76, 0.775, { color: '#2b2d31', solid: false });
    box('Counter keyboard', 7.98, 8.13, r(cy - 0.22), r(cy + 0.22), 0.76, 0.78, { color: '#33363b', solid: false });
    box('Counter mouse', 8.02, 8.09, r(cy + 0.32), r(cy + 0.36), 0.76, 0.785, { color: '#33363b', solid: false });
    chair(7.35, cy, 0, 0, '#3a3d42');
  });
  // timing screen on a stand, west of centre, facing the screen end
  // Edición MDC: con la emisión de OBS de la final (los tres pilotos en carrera, final E; chat difuminado).
  // Pegada a la punta del mostrador, de cara a las mesas (DJI 0018, 13 s; DJI 0017, 47 s).
  box('Timing screen', 7.05, 8.65, 13.72, 13.78, 0.95, 1.85, { look: 'screen', color: '#0c1a2a', emissive: '#1b9be0', glow: 0.9, image: 'mdc/img/emision-final-manresa.jpg' });
  box('Timing screen stand', 7.75, 7.95, 13.77, 13.83, 0.1, 0.95, { color: '#24272c' });
  box('Timing screen foot', 7.35, 8.35, 13.5, 13.85, 0.03, 0.1, { color: '#24272c' });
  // red-lit east wall with pilasters, red poster, tables with red chairs
  // fix round 4: by day the wall is a pale red (race DVR 69.3, 38.8); the strong colour is the light on the gallery
  // soffit above it (37.9, 39.6, 42.0-43.3: an orange-red glow overhead on the red side), drawn as a self-lit panel.
  panel('Red-lit wall', LE - 0.1, 16.95, 0, 5.3, SOF, N_, { color: '#efc0b6' });
  box('Red-lit soffit glow (east gallery underside)', VE + 0.05, LE - 0.15, 13.9, 19.6, SOF - 0.03, SOF - 0.01, { color: '#ff9a70', emissive: '#ff7a4a', glow: 0.55, solid: false });
  tbl(15.3, 14.6, 0, N_, '#f4f4f0'); chair(14.75, 14.6, 0, 0, '#d8262a');
  tbl(15.3, 18.6, 0, N_, '#f4f4f0'); chair(14.75, 18.6, 0, 0, '#d8262a');
  // catalogue desks south of each stair plinth, with monitors
  // Edición MDC: son muebles abiertos, pegados a la pared (DJI 0017, 4-5 y 46 s): dos costados, fondo, balda del ordenador y
  // el tablero gris del teclado, que sobresale. Entre el mueble y el pilar, el paso con la rejilla del suelo.
  [true, false].forEach(function (oeste) {
    var n = oeste ? ' (west)' : ' (east)', Y0 = 20.05, Y1 = 20.7;
    function b(name, a, c, y0, y1, z0, z1, look) { return oeste ? box(name + n, r(6.1 + a), r(6.1 + c), y0, y1, z0, z1, look) : box(name + n, r(15.9 - c), r(15.9 - a), y0, y1, z0, z1, look); }
    b('Catalogue desk side', 0, 0.5, Y0, Y0 + 0.03, 0, 1.0, { color: HAYA });
    b('Catalogue desk side', 0, 0.5, Y1 - 0.03, Y1, 0, 1.0, { color: HAYA });
    b('Catalogue desk back', 0, 0.03, Y0 + 0.03, Y1 - 0.03, 0, 1.0, { color: HAYA });
    b('Catalogue desk shelf', 0.03, 0.48, Y0 + 0.03, Y1 - 0.03, 0.5, 0.53, { color: HAYA });
    b('Catalogue desk top', 0.03, 0.72, Y0 + 0.03, Y1 - 0.03, 0.7, 0.73, { color: '#cbc6bd' });
    b('Catalogue desk computer', 0.08, 0.42, Y0 + 0.12, Y0 + 0.5, 0.53, 0.63, { color: DARK, solid: false });
    b('Catalogue desk monitor', 0.2, 0.24, Y0 + 0.07, Y1 - 0.07, 0.82, 1.18, { color: '#17181b', solid: false });
    b('Catalogue desk monitor stand', 0.14, 0.3, 20.29, 20.46, 0.73, 0.82, { color: DARK, solid: false });
    b('Catalogue desk keyboard', 0.42, 0.57, 20.14, 20.52, 0.73, 0.75, { color: DARK, solid: false });
    b('Catalogue desk mouse', 0.46, 0.53, 20.57, 20.61, 0.73, 0.755, { color: DARK, solid: false });
    b('Floor grille', 0.2, 0.85, 19.0, 19.95, 0, 0.008, { color: '#8d9294', solid: false });
  });
  // tree zone furniture
  tbl(7.7, 23.4, 0, 0, '#ffffff');                                              // jigsaw table
  box('Defibrillator cabinet (green)', LW + 0.1, LW + 0.2, 23.3, 23.7, 1.3, 1.8, { color: '#0a8f3a', solid: false });
  box('White display shelf unit', 6.6, 7.2, 25.2, 25.85, 0, 1.6, { color: '#fbfbf8' });
  [0.12, 0.5, 0.88, 1.26].forEach(function (z, q) {   // las casillas, alternadas, con un libro de cara
    var a = q % 2 ? 25.24 : 25.5;
    box('Display shelf niche', 7.2, 7.205, a, r(a + 0.31), z, r(z + 0.3), { color: '#b9bab4', solid: false });
    box('Display shelf book', 7.205, 7.215, r(a + 0.08), r(a + 0.22), z, r(z + 0.21), { color: ['#3c4652', '#7d8a94', '#e8e6df', '#a9443c'][q], solid: false });
  });
  plant('Tall potted plant', 15.5, 23.4, 0.85, 0.55, 2.0, '#4a9a3c');
  chair(15.2, 24.3, 0, W_, '#c8262a'); chair(15.2, 25.0, 0, W_, '#2b2d33'); chair(15.2, 25.7, 0, W_, '#e0b020');   // armchairs
  panel('Cork notice board, east wall', LE - 0.13, 25.3, 1.0, 1.4, 1.2, N_, { color: '#a8834f' });
  panel('Wire grid display panel', LE - 0.13, 29.6, 0.3, 1.2, 1.8, N_, { color: '#c9ccd0' });
  panel('Roller shutter', LE - 0.13, 32.0, 0, 1.6, 2.4, N_, { color: '#d5d7da' });
  // lobby
  box('Black sofa', 12.9, 14.7, 30.3, 31.0, 0, 0.75, { color: '#26282d' });
  box('Black sofa', 12.9, 14.7, 31.6, 32.3, 0, 0.75, { color: '#26282d' });
  tbl(13.8, 31.3, 0, 0, '#f4f4f0', 0.6, 0.6);
  tbl(7.3, 30.6, 0, 0, '#ffffff', 1.1, 1.1); chair(6.6, 30.6, 0, 0, '#d8262a'); chair(8.0, 30.6, 0, W_, '#d8262a'); chair(7.3, 31.35, 0, S_, '#d8262a');
  box('Lockers', 7.2, 8.4, 33.5, 34.0, 0, 1.8, { color: '#fbfbf8' });
  panel('Roller shutter (west)', LW + 0.13, 32.6, 0, 1.6, 2.4, N_, { color: '#d5d7da' });
  panel('Wire grid panel with advent calendar', LW + 0.13, 29.4, 0.3, 1.2, 1.8, N_, { color: '#c9ccd0' });
  box('White desk', 14.6, 15.8, 28.6, 29.2, 0, 0.75, { color: '#fbfbf8' });
  // nave south: bookshelves end-on against both side walls, crew tables in the west half
  // Edición MDC: los fluorescentes de la planta baja van atravesados, dos por tramo entre pilares, en las dos alas (DJI 0017,
  // 44-52 s); y uno a lo largo sobre el mostrador. Regletas claras sin luz propia; encendidas quemaban.
  for (k = 0; k < 14; k++) [7.35, 14.65].forEach(function (x) { box('Strip light under the galleries', r(x - 0.62), r(x + 0.62), r(1.15 + 2.43 * k), r(1.27 + 2.43 * k), SOF - 0.07, SOF - 0.01, { color: '#e4e4df', solid: false }); });
  box('Strip light over the counter', 8.3, 8.42, 16.3, 17.55, SOF - 0.07, SOF - 0.01, { color: '#e4e4df', solid: false });
  // Edición MDC (foto de la biblioteca de otros años): pasado el mostrador, las mesas van de dos en dos, a lo ancho,
  // pegadas por el lado largo con la canaleta de los enchufes en medio y una mampara de cristal en cada una. Tapa
  // negra con canto de madera y patas blancas con ruedas. Las librerías, pegadas a la pared a los lados de la columna,
  // con los libros hacia la nave y los costados de cristal verdoso; después, la puerta del Arxiu con sus puntos.
  var EDGE = '#c08a4e', LEG = '#f1f1ee', FROST = '#c3d6cf', DX0 = 7.55, DX1 = 9.35, DXM = 8.45, DYC = 10.4;
  function deskPair(yc, x0, x1, sillas, alto) {   // sillas [[x, y, giro], ...]; alto, lo que sube la mampara
    var DX0 = x0 || 7.55, DX1 = x1 || 9.35, DXM = (DX0 + DX1) / 2, H = alto || 0.5;
    var D = 0.72, G = 0.05;                                     // fondo de cada mesa y media canaleta
    [-1, 1].forEach(function (s) {
      var a = yc + s * G, b = yc + s * (G + D), y0 = Math.min(a, b), y1 = Math.max(a, b);
      box('Library desk (black top)', DX0, DX1, y0, y1, 0.71, 0.75, { color: '#2a2d33' });
      box('Library desk (wood edge)', DX0 - 0.02, DX0, y0, y1, 0.69, 0.75, { color: EDGE });
      box('Library desk (wood edge)', DX1, DX1 + 0.02, y0, y1, 0.69, 0.75, { color: EDGE });
      box('Library desk (wood edge)', DX0 - 0.02, DX1 + 0.02, s < 0 ? y0 - 0.02 : y1, s < 0 ? y0 : y1 + 0.02, 0.69, 0.75, { color: EDGE });
      box('Library desk (rail)', DX0, DX1, s < 0 ? y0 : y1 - 0.03, s < 0 ? y0 + 0.03 : y1, 0.64, 0.71, { color: LEG, solid: false });
      [DX0 + 0.03, DX1 - 0.03].forEach(function (x) {
        var y = s < 0 ? y0 + 0.03 : y1 - 0.03;
        box('Library desk leg', x - 0.025, x + 0.025, y - 0.025, y + 0.025, 0.07, 0.69, { color: LEG });
        box('Library desk castor', x - 0.02, x + 0.02, y - 0.035, y + 0.035, 0, 0.07, { color: '#1b1c20', solid: false });
      });
      box('Desk glass divider', DXM - 0.01, DXM + 0.01, y0 + 0.04, y1 - 0.04, 0.75 + 0.03, 0.75 + H, { color: FROST });
      box('Desk glass divider (base)', DXM - 0.02, DXM + 0.02, y0 + 0.04, y1 - 0.04, 0.75, 0.75 + 0.03, { color: '#8d9399', solid: false });
    });
    box('Desk cable rail', DX0, DX1, yc - G, yc + G, 0.68, 0.75 + 0.03, { color: '#d9dcde' });
    if (sillas) { sillas.forEach(function (c) { chair(c[0], c[1], 0, c[2], EDGE); }); return; }
    chair(DX0 + 0.45, yc - 1.12, 0, N_, EDGE); chair(DX1 - 0.45, yc - 1.12, 0, N_, EDGE);
    chair(DX0 + 0.45, yc + 1.12, 0, S_, EDGE);
  }
  function wallShelf(y0, y1, label, este) {
    function b(name, a, c, u, v, z0, z1, look) { return este ? box(name, LE - c, LE - a, u, v, z0, z1, look) : box(name, LW + a, LW + c, u, v, z0, z1, look); }
    b('Bookshelf', 0.1, 0.5, y0, y1, 0, 2.05, SHELF_GREY_DARK);
    b('Bookshelf glass end', 0.1, 0.56, y0 - 0.03, y0, 0.05, 2.1, { color: '#9fc2b8' });
    b('Bookshelf glass end', 0.1, 0.56, y1, y1 + 0.03, 0.05, 2.1, { color: '#9fc2b8' });
    banner('Bookshelf label', este ? LE - 0.36 : LW + 0.36, y1 + 0.045, 1.35, 0.22, 0.32, 0, '#fbfbf8', label, '#3a3f46');
  }
  // Con el DVR de la R4 (DJI 0018, 9-17 s): entre columna y columna, librería, puerta gris verdosa y librería; las
  // puertas llevan una letra entre ocho puntos. Y cuatro parejas de mesas: la del monitor es la de los whoops.
  [[0.75, 1.65, '67'], [3.6, 4.5, '68'], [5.25, 6.15, '69'], [8.4, 9.3, '70'], [10.1, 11.0, '71'], [12.9, 13.6, '72']].forEach(function (b) { wallShelf(b[0], b[1], b[2]); });
  // Las puertas llegan casi al techo; el rótulo y los puntos van impresos en la cara (mdc/img/puerta-*.png).
  function wallDoor(y, cual, este) { banner('Aisle door: ' + cual, este ? LE - 0.115 : LW + 0.115, y, 0, 1.04, 2.92, N_, '#ccd3cf').image = 'mdc/img/puerta-' + cual + '.png'; }
  // Las salas a oscuras: puerta cerrada de cristal transparente, que se ve casi negra, con el rótulo en claro, el canto de
  // luz de la barra y el montante gris con el tirador (DJI 0001, 15 y 119 s).
  function darkDoor(y, cual, oeste) {
    var s = oeste ? 1 : -1, X = oeste ? LW : LE;
    function pieza(n, a, b, y0, y1, z0, z1, c) { box('Glass door: ' + n, r(Math.min(X + s * a, X + s * b)), r(Math.max(X + s * a, X + s * b)), r(Math.min(y + s * y0, y + s * y1)), r(Math.max(y + s * y0, y + s * y1)), z0, z1, { color: c, solid: false }); }
    banner('Glass door: ' + cual, X + s * 0.115, y, 0, 1.04, 2.92, N_, '#4a5a5b').image = 'mdc/img/puerta-' + cual + '.png';
    pieza('sheen', 0.131, 0.134, -0.5, 0.5, 2.0, 2.06, '#6f7f86');
    pieza('post', 0.1, 0.17, 0.52, 0.66, 0, 2.92, '#8f9896');
    pieza('handle', 0.134, 0.2, 0.44, 0.5, 1.02, 1.08, '#c9cdce');
  }
  // Detrás del mostrador (DJI 0017, 46-50 s): «Treball intern» entre dos armarios de madera, con baldas arriba y cajones abajo.
  darkDoor(17.0, 'intern', true);
  function cabinet(y0, y1) {
    var x0 = LW + 0.1, x1 = LW + 0.48, ym = r((y0 + y1) / 2), q, h;
    box('Staff cabinet drawers', x0, x1, y0, y1, 0, 0.98, { color: '#c08a52' });
    box('Staff cabinet back', x0, x0 + 0.03, y0, y1, 0.98, 2.5, { color: '#9c6b3c' });
    [y0, r(ym - 0.015), r(y1 - 0.03)].forEach(function (yy) { box('Staff cabinet upright', x0 + 0.03, x1, yy, r(yy + 0.03), 0.98, 2.5, { color: '#c08a52' }); });
    [1.47, 1.96, 2.47].forEach(function (z) { box('Staff cabinet shelf', x0 + 0.03, x1, y0, y1, z, r(z + 0.03), { color: '#c08a52' }); });
    for (q = 0; q < 2; q++) for (h = 0; h < 3; h++) box('Staff cabinet handle', x1, x1 + 0.02, r(y0 + (q + 0.5) * (y1 - y0) / 2 - 0.09), r(y0 + (q + 0.5) * (y1 - y0) / 2 + 0.09), r(0.2 + 0.3 * h), r(0.22 + 0.3 * h), { color: '#c9cdce', solid: false });
    box('Staff cabinet books', x0 + 0.08, x1 - 0.06, r(ym + 0.08), r(ym + 0.42), 1.5, 1.6, { color: '#a83a34', solid: false });
    box('Staff cabinet books', x0 + 0.08, x1 - 0.08, r(ym + 0.1), r(ym + 0.38), 1.6, 1.68, { color: '#3b4a5c', solid: false });
    box('Staff cabinet box', x0 + 0.08, x1 - 0.08, r(y0 + 0.14), r(y0 + 0.4), 1.01, 1.2, { color: '#e6e4dc', solid: false });
    box('Staff cabinet poster', x0 + 0.1, x0 + 0.13, r(y0 + 0.12), r(y0 + 0.42), 1.99, 2.36, { color: '#4a86b8', solid: false });
  }
  cabinet(15.05, 16.3); cabinet(17.8, 19.05);
  // Serveis (DJI 0017, 9 s; DJI 0001, 124 s): la puerta, el tótem de cristal verde con la flecha, el tablón y el contenedor.
  // Ese día estaba abierta de par en par; aquí va cerrada, como las demás.
  wallDoor(26.9, 'serveis');
  box('Serveis door: post', LW + 0.1, LW + 0.17, 27.42, 27.54, 0, 2.92, { color: '#8f9896', solid: false });
  banner('Serveis totem (green glass)', LW + 0.2, 27.85, 0, 0.42, 1.75, N_, '#a5d2c3').image = 'mdc/img/totem-serveis.png';
  box('Notice board frame', LW + 0.1, LW + 0.13, 27.72, 28.88, 1.18, 2.02, { color: '#d9dbda', solid: false });
  box('Notice board (black)', LW + 0.13, LW + 0.14, 27.75, 28.85, 1.21, 1.99, { color: '#23262b', solid: false });
  [[27.8, 28.0, 1.5, 1.94, '#e0b060'], [28.04, 28.36, 1.56, 1.94, '#e08a3a'], [28.08, 28.34, 1.26, 1.48, '#eeeeea'], [28.55, 28.77, 1.55, 1.9, '#eeeeea']].forEach(function (a) {
    box('Notice', LW + 0.14, LW + 0.15, a[0], a[1], a[2], a[3], { color: a[4], solid: false });
  });
  box('Recycling bin (yellow)', LW + 0.14, LW + 0.5, 28.3, 28.75, 0, 0.72, { color: '#eec21c' });
  darkDoor(17.0, 'grup'); darkDoor(27.3, 'cartoteca');
  wallDoor(2.6, 'personal'); wallDoor(7.3, 'arxiu'); wallDoor(12.0, 'direccio');
  // La pared de enfrente, detrás del slalom, es su espejo (DJI 0018, 4-16 s): seis librerías pegadas a la pared, «Aula de
  // formació», «La factoria de recursos docents» y, junto a la pared roja, una sala que el día de la
  // carrera estaba abierta: aquí va cerrada, porque lo pidió la organización, y sin rótulo porque no sale en ningún vídeo.
  [[0.75, 1.65, '66'], [3.6, 4.5, '65'], [5.25, 6.15, '64'], [8.4, 9.3, '63'], [10.1, 11.0, '62'], [12.95, 13.85, '61']].forEach(function (b) { wallShelf(b[0], b[1], b[2], true); });
  darkDoor(12.0, 'puntos'); wallDoor(7.3, 'aula', true); wallDoor(2.6, 'factoria', true);
  // en la columna, pasada la última librería: extintor y su cartel
  box('Fire extinguisher', LE - 0.36, LE - 0.22, 15.05, 15.19, 0.45, 0.95, { look: 'column', color: '#d01c1c', solid: false });
  box('Fire extinguisher (valve)', LE - 0.31, LE - 0.27, 15.08, 15.16, 0.95, 1.03, { color: '#1b1c20', solid: false });
  panel('Fire extinguisher sign', LE - 0.15, 15.12, 1.75, 0.22, 0.22, N_, { color: '#d01c1c' });
  deskPair(3.2); deskPair(5.6); deskPair(8.0); deskPair(DYC);
  // lo que hay encima y debajo de las tres primeras (DJI 0018, 13-17 s): mochilas, maletines y un portátil
  box('Equipment case', 8.75, 9.1, 3.45, 3.7, 0.75, 0.87, { color: '#35b59a' }); box('Equipment case', 8.6, 8.9, 2.65, 2.9, 0.75, 0.85, { color: '#2aa7c4' });
  box('Equipment case', 7.75, 8.15, 2.7, 3.0, 0.75, 0.9, { color: '#1d1f23' });
  box('Backpack', 8.6, 9.1, 5.8, 6.15, 0.75, 1.05, { color: '#25272c' }); box('Equipment case', 8.65, 9.1, 5.0, 5.3, 0.75, 1.0, { color: '#2b2336' });
  box('Backpack', 7.75, 8.2, 5.05, 5.35, 0.75, 1.0, { color: '#2f3a2e' });
  box('Backpack', 8.6, 9.15, 8.2, 8.55, 0.75, 0.98, { color: '#25272c' }); box('Laptop', 8.7, 9.05, 7.45, 7.7, 0.75, 0.77, { color: '#1d1f23', solid: false });
  box('Bag on the floor', 9.55, 9.85, 3.3, 3.65, 0, 0.45, { color: '#23262b' }); box('Bag on the floor', 9.6, 9.95, 2.7, 3.05, 0, 0.26, { color: '#2b2e33' });
  box('Waste paper bin (blue)', 6.6, 6.95, 0.35, 0.7, 0, 0.62, { color: '#2467b0' });
  // La mesa de las tandas: casillas de cinta blanca (una columna por canal, una fila por tanda) y los whoops que esperan.
  // La casilla de una fila (0 = la de más cerca de la columna, junto al mostrador) y un canal (0 = junto a la nave).
  var GX = function (c) { return DX1 - 0.13 - 0.22 * c; }, GY = [0.57, 0.33, 0.13, -0.18, -0.4, -0.62].map(function (v) { return DYC + v; });
  var TAPE = { color: '#f4f4f1', solid: false };
  [1, 2].forEach(function (c) { [[DYC + 0.06, DYC + 0.7], [DYC - 0.7, DYC - 0.06]].forEach(function (g) { box('Heat grid tape', GX(c) + 0.1, GX(c) + 0.12, g[0], g[1], 0.734, 0.754, TAPE); }); });
  [DYC + 0.44, DYC + 0.22, DYC - 0.29, DYC - 0.51].forEach(function (y) { box('Heat grid tape', DXM + 0.21, DX1 - 0.03, y - 0.01, y + 0.01, 0.7345, 0.7545, TAPE); });
  function card(name, x, y, w, d, z, colour, text, ink) {
    add('block', name, x, y, 0.75 + z, PI, { width: w, depth: d, height: 0.02 }, { look: 'banner', color: colour, text: text, textColor: ink, solid: false });
  }
  [['R8', '#f4e02a', '#2a2d33'], ['R3', '#1f86dc', '#10294f'], ['R1', '#e0222c', '#4d0b10']].forEach(function (c, q) {
    box('Channel card', GX(q) - 0.095, GX(q) + 0.095, DYC + 0.5, DYC + 0.7, 0.737, 0.757, { color: '#fbfbf8', solid: false });
    card('Channel card ' + c[0], GX(q), DYC + 0.6, 0.15, 0.12, -0.009, c[1], c[0], c[2]);
  });
  GY.slice(1).forEach(function (y, q) {
    add('block', 'Heat card', DXM + 0.1, y, 0.738, PI, { width: 0.15, depth: 0.12, height: 0.02 }, { look: 'banner', color: q === 3 ? '#5b3d9a' : '#fbfbf8', text: 'TANDA', textColor: q === 3 ? '#ff9a3a' : '#2f6fd0', solid: false });
  });
  // [canal, fila, color, giro]: los de la foto (blanco, negro y verde en la mesa de delante; gris y azul en la otra)
  [[0, 1, '#eef0f2', 0.5], [0, 2, '#6f7683', -0.3], [1, 2, '#2fbf4a', 0.2], [0, 4, '#b9bec4', 0.1], [1, 5, '#3f86ff', -0.4]].forEach(function (d) {
    add('block', 'Waiting whoop', GX(d[0]), GY[d[1]], 0.75, d[3], { width: 0.13, depth: 0.13, height: 0.055 }, { look: 'whoop', color: d[2], solid: false });
  });
  box('Battery charger', DXM - 0.3, DXM - 0.14, DYC + 0.4, DYC + 0.6, 0.75, 0.87, { color: '#1d1f23' });
  plant('Potted tree', 13.7, 1.2, 1.15, 0.6, 2.0, '#5a9a4a');

  // ---- upper floor furniture ---------------------------------------------------------------
  var BT = '#2a2d33';   // black-top gallery tables
  // Edición MDC, 22-12-2026 (fotos de la biblioteca): las mesas de los pasillos de arriba están pegadas a la pared de
  // celosía, perpendiculares a ella, con sillas a los dos lados; el paso queda junto a la barandilla. Se dejan libres
  // las puertas (eje +-0.8 m), la salida, la mesa de la puerta doble de cajas y los carritos.
  function galleryTables(side, free) {
    var tx = side < 0 ? LW + 0.08 + 0.7 : LE - 0.08 - 0.7, cx = [tx - 0.33, tx + 0.33], UNIT = 1.6;
    for (var f = 0; f < free.length; f++) {
      var L = free[f][1] - free[f][0], nU = Math.floor(L / UNIT);
      if (nU === 0 && L >= 1.2) {   // cabe una mesa con sillas en un solo lado
        var y1 = free[f][0] + 0.35 + 0.05;
        tbl(tx, y1, UF, 0, BT);
        for (var q = 0; q < 2; q++) chair(cx[q], y1 + 0.57, UF, S_);
        continue;
      }
      var y0 = (free[f][0] + free[f][1]) / 2 - (nU - 1) * UNIT / 2;
      for (var u = 0; u < nU; u++) {
        var y = y0 + u * UNIT;
        tbl(tx, y, UF, 0, BT);
        for (q = 0; q < 2; q++) { chair(cx[q], y - 0.57, UF, N_); chair(cx[q], y + 0.57, UF, S_); }
      }
    }
  }
  galleryTables(-1, [[5.3, 6.5], [8.75, 11.3], [12.9, 14.3], [18.6, 21.5], [22.5, 26.0], [27.6, 30.8], [32.4, 33.7]]);
  galleryTables(1, [[3.2, 6.5], [8.1, 11.3], [12.9, 16.2], [19.1, 26.0], [27.6, 30.8], [32.4, 33.7]]);
  box('Wooden book trolley', 15.0, 15.6, 18.1, 19.1, UF, UF + 1.0, { color: WOOD });
  box('Wooden cart with a monitor', 8.0, 8.6, 18.25, 19.15, UF, UF + 1.0, { color: WOOD });
  box('Wooden shelf cart', 6.9, 7.5, 21.55, 22.45, UF, UF + 1.0, { color: WOOD });
  ledPole('Pink LED pole (decor)', 6.5, 8.4, UF, 2.0, '#ff3fa4', { fade: ROSA, decor: true });
  // Pilot note 18 (20 Dec): the two-high box gate stands ON a desk. Two black-top tables pushed together under it
  // (x 6.27-7.67, y 3.55-4.95), against the gallery row's own tables at x 7.67-8.37: race DVR 54.1-54.45 (bottom LED bar
  // and clamp feet on a black table top), 53.3-53.45 / 108.4-108.55 (two black tops side by side, seam north-south).
  tbl(6.62, 4.25, UF, N_, BT); tbl(7.32, 4.25, UF, N_, BT);
  // start area on the west gallery in front of the START door: mat, pads, pilots' chairs, table with yellow chairs
  box('Launch mat', 7.2, 7.95, 16.6, 17.4, UF, UF + 0.02, { color: '#c9cac4', solid: false });   // repair round: a small pale mat AHEAD of the pad (race DVR 23.3-23.5), not a sheet under the lens
// Edición MDC: los tres soportes de la salida (foto de otro año; DJI 0017, 23-25 s, al final del puente 1): un
  // trípode pequeño con un panel led tumbado, amarillo, azul y rojo de izquierda a derecha, y el dron encima (en el vídeo de día
  // el rojo y el amarillo están al revés; en la carrera iban así: R1, el rojo, y R8, el amarillo). `color` y
  // `fade` son los tres colores; el dibujo, en src/mdc/piezas.js (PAD = ALTO_SOPORTE, en salida.js). El dron de la carrera, en el azul.
  var PAD = 0.72;
  add('startPads', '', 8.3, 17.0, UF + PAD, W_, { pads: 3, spacing: 0.5, padSize: 0.15 }, { color: '#ffd23a', fade: ['#3a6bff', '#ff2a3a'], tube: 0.006 });
  [16.5, 17.0, 17.5].forEach(function (y) { box('Start stand post', 8.29, 8.31, y - 0.01, y + 0.01, UF, UF + 0.62, { color: '#1d1e22' }); });
  chair(6.7, 18.0, UF, S_, '#3a3d42'); chair(7.3, 18.25, UF, S_, '#3a3d42'); chair(6.7, 15.95, UF, N_, '#3a3d42');   // pilots' chairs
  tbl(7.6, 15.2, UF, 0, '#f4f4f0'); chair(7.6, 14.6, UF, N_); chair(8.0, 15.85, UF, S_);
  person(6.7, 18.0, UF, S_, '#b9b7a8'); person(7.3, 18.25, UF, S_, '#5f7466'); person(6.7, 15.95, UF, N_, '#3a3d42');
  // upper west room (race DVR only; partitions unknown, none built)
  tbl(4.2, 18.4, UF, 0, '#f4f4f0');                                              // table carrying the start-room pole
  tbl(5.1, 15.4, UF, N_, '#f4f4f0'); chair(4.55, 15.4, UF, 0);
  for (k = 0; k < 6; k++) estanteria('oeste', r(13.6 + 1.2 * k));              // stacks between the window corridor and the lattice-side tables
  estanteria('hexagono', 11.3); estanteria('hexagono', 12.9);
  box('Orange light on the aisle floor (self-lit, local)', 0.2, 3.0, 11.5, 12.7, UF + 0.052, UF + 0.058, { color: '#ff8a3a', emissive: '#ff6a1a', glow: 0.55, solid: false });              // the narrow aisle behind door D-W3
  // Sala de los aros: fila seguida de estanterías desde la ventana de la esquina hasta el pasillo del hexágono, con testero
  // de cristal y dos carteles cada una (DJI 0002, 35-66 s: 23 y 24, 25 y 26...). Eran cuatro, y quedaban huecos a los lados.
  [0.95, 2.2, 3.45, 4.75, 6.05, 7.35, 8.65, 9.95].forEach(function (y, q) {
    estanteria('aros', y, 23 + 2 * q);
  });
  [8.95, 10.35].forEach(function (y) { tbl(5.35, y, UF, N_, '#f4f4f0'); chair(4.8, y - 0.35, UF, 0); chair(4.8, y + 0.35, UF, 0); });   // las mesas siguen junto a la celosía
  tbl(5.35, 4.9, UF, N_, '#f4f4f0'); chair(5.35, 5.85, UF, S_); chair(5.35, 3.95, UF, N_);   // ring room table, yellow chairs
  tbl(4.5, 0.85, UF, 0, '#f4f4f0'); chair(4.2, 1.45, UF, S_); chair(4.85, 1.45, UF, S_);   // mesa blanca ante la tela BETAFPV (DJI 0002, 35 s)
  // upper east room: one long dark bookshelf room
  var es = [2.6, 4.0, 13.8, 15.0, 16.2];
  for (k = 0; k < es.length; k++) estanteria('este', es[k]);
  for (k = 0; k < 4; k++) estanteria('este', r(6.4 + 1.5 * k));   // los drones pasan a medio metro de sus testeros
  tbl(16.9, 9.7, UF, N_, '#f4f4f0'); chair(17.45, 9.7, UF, W_);
  // Pilot note 19 (20 Dec): the purple pole stands ON a table. A block of dark-top tables just inside door D-E2, north-east
  // of the door axis, the pole on its far (north-east) corner; the lap flies low over the top (race DVR 59.25-59.35,
  // 114.4-114.65). Footprint of the block: a guess.
  tbl(18.1, 8.75, UF, N_, BT, 1.5, 0.8); tbl(17.3, 8.4, UF, N_, BT, 1.0, 0.8);
  tbl(16.95, 18.7, UF, N_, '#f4f4f0'); chair(17.5, 18.7, UF, W_, '#f4f4f0');       // table with white chairs just inside door D-E4
  tbl(16.9, 14.4, UF, N_, '#f4f4f0'); chair(17.45, 14.4, UF, W_);
  banner("'SORTIDA' exit sign", 17.6, 23.0, UF + 2.1, 0.7, 0.22, 0, '#0c8f3a', 'SORTIDA', '#ffffff');

  // ---- Edición MDC: las dos alas de arriba, de la escalera a la pared de la entrada ----------
  // Un ventanal en pendiente en cada hastial, que sube con el techo hacia la celosía (DJI 0017, 30 s; foto del exterior).
  function gableWindow(este) {
    var X = function (x) { return este ? FW - x : x; }, y = FD - 0.05, A = 0.9, B = 5.0, Z = UF + 1.25, N = 24, q, x, D = { color: '#3a3d42', solid: false };
    var top = function (v) { return UF + 1.4 + 1.6 * Math.pow((v - A) / (B - A), 0.8); };
    for (q = 0; q < N; q++) {
      x = A + (B - A) * (q + 0.5) / N;
      paneAlongX('Sloping gable window', r(Math.min(X(x - (B - A) / N / 2), X(x + (B - A) / N / 2))), r(Math.max(X(x - (B - A) / N / 2), X(x + (B - A) / N / 2))), y, Z, r(top(x)));
    }
    for (q = 0; q < 6; q++) {
      x = A + (B - A) * q / 6;
      seg('Sloping gable window frame', [X(x), y - 0.05, top(x)], [X(x + (B - A) / 6), y - 0.05, top(x + (B - A) / 6)], 0.07, D);
    }
    [1.75, 2.75, 3.85].forEach(function (v) {   // pilares de ladrillo por fuera y montante por dentro
      box('Gable window brick pier', Math.min(X(v), X(v + 0.24)), Math.max(X(v), X(v + 0.24)), y - 0.035, y - 0.025, Z, r(top(v)), { color: '#a87862', solid: false });
      box('Gable window mullion', X(v) - 0.025, X(v) + 0.025, y - 0.08, y - 0.04, Z, r(top(v)), D);
    });
    box('Gable window sill', Math.min(X(A), X(B)), Math.max(X(A), X(B)), y - 0.1, y - 0.02, Z - 0.06, Z, D);
    box('Gable window jamb', X(B) - 0.03, X(B) + 0.03, y - 0.08, y - 0.02, Z, r(top(B)), D);
  }
  gableWindow(false); gableWindow(true);
  // Una pareja de mesas negras como las de abajo, subida a la planta de arriba.
  function deskUp(yc, x0, x1, sillas) {
    var i = els.length; deskPair(yc, x0, x1, sillas, 0.4);
    els.slice(i).forEach(function (e) { e.position.z = r(e.position.z + UF); if (e.type !== 'block') e.raised = true; });
  }
  function dos(yc, x0, x1) { return [[x0 + 0.4, yc - 1.05, N_], [x1 - 0.4, yc - 1.05, N_], [x0 + 0.4, yc + 1.05, S_], [x1 - 0.4, yc + 1.05, S_]]; }
  function extinguisher(x, y, s) {   // s: hacia dónde queda la sala desde la pared
    box('Fire extinguisher', x - 0.07, x + 0.07, y - 0.07, y + 0.07, UF + 0.35, UF + 0.85, { look: 'column', color: '#d01c1c', solid: false });
    box('Fire extinguisher (valve)', x - 0.02, x + 0.02, y - 0.04, y + 0.04, UF + 0.85, UF + 0.93, { color: '#1b1c20', solid: false });
    panel('Fire extinguisher sign', x - s * 0.06, y, UF + 1.75, 0.24, 0.32, N_, { color: '#d01c1c' });
  }
  // Ala oeste: el espacio de silencio (DJI 0017, 27-35 s; foto «Espai de silenci» de bibliotecnica.upc.edu).
  // En el murete de la escalera, por el lado de las estanterías: carrito, los tres cuadros de reciclaje y sus cubos.
  box('Recycling square', 3.55, 3.85, 21.135, 21.15, UF + 0.68, UF + 0.98, { color: '#3b4654', solid: false });
  add('block', 'Recycling square (Envasos)', 4.2, 21.142, UF + 0.68, 0, { width: 0.32, depth: 0.015, height: 0.32 }, { look: 'banner', color: '#e6a03a', text: 'Envasos', textColor: '#ffffff', solid: false });
  box('Recycling square', 4.55, 4.85, 21.135, 21.15, UF + 0.68, UF + 0.98, { color: '#3b4654', solid: false });
  box('Recycling bin (blue)', 3.5, 3.9, 20.75, 21.1, UF, UF + 0.62, { color: '#2467b0' });
  box('Recycling bin (yellow)', 4.0, 4.4, 20.75, 21.1, UF, UF + 0.62, { color: '#eec21c' });
  box('Waste bin (black)', 4.55, 4.8, 20.85, 21.1, UF, UF + 0.38, { color: '#23262b' });
  [[2.6, 2.63], [3.17, 3.2]].forEach(function (a) { box('Wooden book trolley side', a[0], a[1], 20.78, 21.1, UF + 0.1, UF + 1.05, { color: '#b5713f' }); });
  [0.1, 0.4, 0.7, 1.02].forEach(function (z) { box('Wooden book trolley shelf', 2.63, 3.17, 20.78, 21.1, UF + z, UF + z + 0.03, { color: '#c98850' }); });
  box('Wooden book trolley back', 2.63, 3.17, 21.08, 21.1, UF + 0.1, UF + 1.05, { color: '#a8683a' });
  box('Low concrete cabinet', 5.45, 5.88, 19.75, 21.1, UF, UF + 0.85, { color: '#a39a8c' });
  // y por el otro lado, la barra negra larga con sus cuatro sillas
  box('Long bar desk (black top)', 1.9, 4.95, 22.7, 23.2, UF + 0.71, UF + 0.75, { color: '#2a2d33' });
  box('Long bar desk (wood edge)', 1.88, 4.97, 23.2, 23.22, UF + 0.69, UF + 0.75, { color: EDGE });
  [1.95, 2.95, 3.95, 4.9].forEach(function (x) { box('Long bar desk leg', x - 0.025, x + 0.025, 23.12, 23.17, UF, UF + 0.7, { color: LEG }); });
  [2.35, 3.05, 3.75, 4.45].forEach(function (x) { chair(x, 23.32, UF, S_, EDGE); });
  extinguisher(5.84, 25.65, -1);
  // mesas negras con mamparas: dos junto a las ventanas y una hacia el centro
  deskUp(25.0, 0.6, 2.2, dos(25.0, 0.6, 2.2)); deskUp(25.0, 3.0, 4.6, dos(25.0, 3.0, 4.6)); deskUp(29.3, 0.6, 2.2, dos(29.3, 0.6, 2.2));
  // cabinas de estudio de madera, bajo el ventanal: cuatro sitios cada una, espalda con espalda
  [1.4, 3.7].forEach(function (x) {
    var W = { color: '#d2a878' }, y0 = 31.3, y1 = 33.4;
    [y0, (y0 + y1) / 2 - 0.015, y1 - 0.03].forEach(function (y) { box('Study carrel panel', x - 0.7, x + 0.7, r(y), r(y + 0.03), UF, UF + 1.2, W); });
    box('Study carrel spine', x - 0.015, x + 0.015, y0 + 0.03, y1 - 0.03, UF + 0.7, UF + 1.2, { color: '#e6e4dc' });
    box('Study carrel desk', x - 0.6, x + 0.6, y0 + 0.03, y1 - 0.03, UF + 0.7, UF + 0.74, W);
    box('Study carrel label (blue)', x - 0.62, x - 0.32, y0 - 0.01, y0, UF + 1.0, UF + 1.12, { color: '#2f86c8', solid: false });
    [y0 + 0.55, y1 - 0.55].forEach(function (y) { chair(x - 0.8, y, UF, 0, EDGE); chair(x + 0.8, y, UF, W_, EDGE); });
  });
  // El ascensor: la torre blanca con su rótulo y el murete que cierra el hueco hasta la celosía
  box('Lift tower', 4.35, 4.95, 28.2, 28.5, UF, UF + 2.45, { color: '#f1f1ed' });
  banner('Lift sign', 4.65, 28.185, UF + 0.95, 0.42, 0.7, 0, '#f1f1ed').image = 'mdc/img/elevador.png';
  box('Lift button plate', 4.84, 4.89, 28.19, 28.2, UF + 0.85, UF + 1.05, { color: '#9aa0a4', solid: false });
  box('Lift enclosure front', 4.95, 5.88, 28.3, 28.36, UF, UF + 1.1, { color: '#dfe0dc' });
  box('Lift enclosure side', 4.35, 4.41, 28.5, 30.0, UF, UF + 1.1, { color: '#e6e6e2' });
  box('Lift enclosure back', 4.41, 5.88, 29.94, 30.0, UF, UF + 1.1, { color: '#e6e6e2' });
  box('Lift platform', 4.41, 5.88, 28.5, 29.94, UF, UF + 0.02, { color: '#4a4d52', solid: false });
  // Ala este: del vídeo solo se ve, por la puerta del puente 2, la butaca giratoria negra ante la ventana de arco
  // (DJI 0017, 36-37 s). Lo demás sale de la web de la biblioteca (mostrador de información, estanterías y mesas a lo
  // largo) y su sitio es una suposición. El eje de la puerta (y 26.8) queda libre.
  function eggChair(x, y, yaw) {
    var c = { color: '#1d1f23' };
    box('Swivel armchair foot', x - 0.3, x + 0.3, y - 0.03, y + 0.03, UF, UF + 0.05, c); box('Swivel armchair foot', x - 0.03, x + 0.03, y - 0.3, y + 0.3, UF, UF + 0.05, c);
    box('Swivel armchair post', x - 0.03, x + 0.03, y - 0.03, y + 0.03, UF + 0.05, UF + 0.32, c);
    var ux = Math.cos(yaw), uy = Math.sin(yaw), P = function (n, d, l, z0, w, dp, h, tl) { add('block', n, x + ux * d - uy * l, y + uy * d + ux * l, UF + z0, yaw, { width: dp, depth: w, height: h }, ext({ color: '#1d1f23' }, tl ? { tilt: tl, solid: false } : {})); };
    P('Swivel armchair seat', 0.02, 0, 0.32, 0.6, 0.6, 0.16);
    P('Swivel armchair back', -0.3, 0, 0.4, 0.58, 0.12, 0.72);
    P('Swivel armchair wing', -0.18, 0.3, 0.42, 0.07, 0.34, 0.5); P('Swivel armchair wing', -0.18, -0.3, 0.42, 0.07, 0.34, 0.5);
    P('Swivel armchair arm', 0.1, 0.3, 0.42, 0.07, 0.3, 0.2); P('Swivel armchair arm', 0.1, -0.3, 0.42, 0.07, 0.3, 0.2);
  }
  eggChair(20.7, 26.5, 2.7); eggChair(20.6, 32.7, -2.4); eggChair(18.9, 32.8, -0.9);
  tbl(19.75, 32.9, UF, 0, '#f4f4f0', 0.55, 0.55);
  // mostrador de información, junto a la escalera
  box('Information desk front (white)', 18.0, 20.4, 23.95, 24.05, UF, UF + 1.05, { color: '#f1f1ed' });
  box('Information desk end (white)', 18.0, 18.1, 23.1, 23.95, UF, UF + 1.05, { color: '#f1f1ed' });
  box('Information desk top (wood)', 18.1, 20.4, 23.4, 23.95, UF + 0.71, UF + 0.75, { color: '#d2a878' });
  box('Information desk leg', 20.3, 20.4, 23.4, 23.95, UF, UF + 0.71, { color: '#d2a878' });
  box('Information desk monitor', 18.9, 19.4, 23.7, 23.73, UF + 0.84, UF + 1.16, { color: DARK, solid: false });
  box('Information desk monitor stand', 19.12, 19.18, 23.71, 23.77, UF + 0.75, UF + 0.86, { color: '#2b2d31', solid: false });
  chair(19.15, 23.05, UF, N_, '#3a3d42');
  // estanterías negras con testero de cristal y sus dos carteles, como las de la otra ala
  [28.5, 29.75, 31.0].forEach(function (y, q) {
    estanteria('este', y, 75 + 2 * q);
  });
  // mesas con mampara a lo largo de la celosía
  [24.6, 29.2, 32.6].forEach(function (y) {
    tbl(16.85, y, UF, N_, '#eceae4', 1.5, 0.8);
    box('Desk glass divider', 16.5, 17.2, y - 0.01, y + 0.01, UF + 0.76, UF + 1.12, { color: FROST });
    chair(17.45, y - 0.38, UF, W_, EDGE); chair(17.45, y + 0.38, UF, W_, EDGE);
  });
  extinguisher(LE + 0.18, 25.7, 1);

  // =====================================================================================
  // BANNERS, FLAGS AND PRINTED BOARDS (pilot statement 7): every one in the plan, lettered
  // =====================================================================================
  // 1. feather flag 'Federació Aèria Catalana' by the clock door. Edición MDC: rehecha con la de verdad (DJI 0018, 16-18 s, y
  //    las fotos del podio): tela de 0,70 x 3,20 m, mástil del lado de la puerta, unos 5 grados vencida hacia el lado libre, y pie
  //    de aluminio en cruz. El dibujo, de mdc/tools/bandera_fac.py. Girada para que se lea desde la planta, como en ese vídeo, y
  //    también al salir de la pared de pantallas (race DVR 49.3-49.9), nunca de canto.
  var FPX = 11.42, FPY = 2.02, FLA = 110 * PI / 180, FLT = 5 * PI / 180;
  // Un punto de la bandera: s, a lo largo del mástil; q, hacia el lado libre. Todo se inclina junto, desde el pie.
  function enBandera(s, q) {
    var e = s * Math.sin(FLT) + q * Math.cos(FLT);
    return [FPX + e * Math.cos(FLA), FPY + e * Math.sin(FLA), s * Math.cos(FLT) - q * Math.sin(FLT)];
  }
  var FFC = enBandera(0.3 + 1.6, 0.35), FFM = enBandera(1.33, 0.012);
  var FF = bannerUp('Feather flag: Federació Aèria Catalana', FFC[0], FFC[1], FFC[2] - 1.6, 0.7, 3.2, FLA, '#fbfbf8', 'Federació Aèria Catalana', '#2a3038');
  FF.feather = true;
  FF.image = 'mdc/img/bandera-fac.webp';
  FF.tilt = -5;
  add('block', 'Feather flag pole', r(FFM[0]), r(FFM[1]), r(FFM[2] - 1.33), FLA, { width: 0.03, depth: 0.03, height: 2.66 }, { color: '#17181b', solid: false, tilt: -5 });
  box('Feather flag foot', FPX - 0.41, FPX + 0.41, FPY - 0.015, FPY + 0.015, 0, 0.03, { color: '#c4c7c8', solid: false });
  box('Feather flag foot', FPX - 0.015, FPX + 0.015, FPY - 0.41, FPY + 0.41, 0, 0.03, { color: '#c4c7c8', solid: false });
  // 2. the 'mini DRONE CHAMPIONSHIP' board under bridge 2 (pilot statement 5): black cloth 2.4 m wide on two tripods,
  //    bright red LED bar along its top at 2.5 m. The logo is printed turned a quarter, in three columns of letters
  //    running UP the cloth: huge yellow 'mini', huge orange-red 'DRONE', small pale-blue 'CHAMPIONSHIP' (race DVR
  //    34.3-34.9 from the entrance side: yellow on the left, i.e. east; cinematic 151.1-153.5). Below the letters the
  //    cloth is plain black down to 0.6 m. Flown OVER, under the bridge (pilot statement 6).
  var BDY = 27.1, BDT = 2.5;
  // Edición MDC: el logo entero de la MDC (el apilado de la web, public/logo.svg) impreso en las dos caras, en lugar de los
  // trozos de letras que se veían en la carrera.
  banner("Board 'mini DRONE CHAMPIONSHIP' (black cloth)", 11.0, BDY, 0.6, 2.4, BDT - 0.6, 0, '#141518', '', '#ffffff').image = 'mdc/img/logo-mdc.png';
  // Fix round 2, cinematic 151.5-154.0 and race DVR 34.5-34.8: the logo is printed far larger than the frame and turned
  // a quarter, so only its head shows across the top metre of the cloth: a huge yellow 'm', a huge orange-red 'D' and
  // the pale-blue letters 'CHAM', all lying on their side. The rest of the cloth is plain black.
  // Fix round 4 (race DVR 34.3-34.8 and 71.0-71.15, cinematic 26.6 and 153.9): the cloth is ONE long print hung OVER the
  // bar. On the entrance (north) face only its head shows, across the top 0.9 m: a yellow 'm' two fifths of the cloth
  // wide, an orange-red 'D' a third wide and the pale-blue 'CHAM', lying on their side (legs of the m to the right).
  // The rest of the print hangs down the SOUTH face, reading downward: 'ini' in yellow, 'RONE' in red and 'PIONSHIP',
  // over the top 1.2 m; seen from the tree at 71.0 as big red and yellow blocks. Letters `fill` their panels (fat
  // block lettering, CONTRACT section 8). The panels sit 3 cm proud of the cloth on each face.
  var BL = function (name, x0, x1, z0, text, ink, south) {
    add('block', name, (x0 + x1) / 2, BDY + (south ? -0.03 : 0.03), z0, 0, { width: r(x1 - x0), depth: 0.02, height: r(BDT - 0.04 - z0) },
      ext({ look: 'banner', color: '#141518', text: text, textColor: ink, vertical: true, fill: true, solid: false }, south ? { down: true } : {}));
  };
  box('Board LED bar', 9.8, 12.2, BDY - 0.03, BDY + 0.03, BDT, BDT + 0.06, { color: '#ff6a5a', emissive: '#ff5a4a', glow: 3, solid: false });
  box('Board tripod', 9.74, 9.78, BDY - 0.02, BDY + 0.02, 0, BDT, { color: '#2a2d33' });
  box('Board tripod', 12.22, 12.26, BDY - 0.02, BDY + 0.02, 0, BDT, { color: '#2a2d33' });
  // 3. floor strip 'mini DRONE' on the entrance side of the board, lying flat, read from the entrance side (race DVR
  //    34.3; cinematic 152.9): yellow 'mini', orange-red 'DRONE' on black.
  add('block', "Floor strip 'mini'", 11.75, 28.9, 0, PI, { width: 0.9, depth: 0.55, height: 0.02 }, { look: 'banner', color: '#141518', text: 'mini', textColor: '#f6dc2a', solid: false });
  add('block', "Floor strip 'DRONE'", 10.6, 28.9, 0, PI, { width: 1.4, depth: 0.55, height: 0.02 }, { look: 'banner', color: '#141518', text: 'DRONE', textColor: '#f0452a', solid: false });
  // 4. 'GEMFAN' on the south-west corner glass, facing north-east into the void: flown over on the climb
  // Repair round (race DVR 50.2-50.9 at 0.1 s, 52.4, 54.2): the cloth hangs on the OUTSIDE of the west gallery's edge
  // glass, from about 1.3 m north of the corner by the screen wall (y 1.35 to 3.75), about 2.4 m long and from the slab edge to
  // above the handrail; it faces east into the void (read from the nave on the climb, the glass balustrade going on
  // to its right), and from the gallery it is a large mirrored cloth left of the box gate. It was a 2 x 1 m cloth
  // turned 40 degrees on the corner itself, which read as a small tag from the gallery.
  // Edición MDC: en la barandilla del final de la galería, de cara a la pared de la pantalla (el piloto).
  banner("Banner 'GEMFAN'", (LW + 0.06 + VW) / 2, GE - 0.07, UF - 0.2, 2.4, 1.35, E_, '#f8f8f6', 'GEMFAN', '#1d2a5a').mirror = true;
  // La tira de led rígida, roja, de la esquina de la galería a la pared del fondo (el piloto, 24-12-2026): después de la bandera hay
  // que subir por encima. A la altura del borde de la barandilla; los vuelos registrados la cruzan 46 cm más arriba.
  box('Rigid LED bar over the climb', VW - 0.02, VW + 0.02, 0, GE, UF + 1.1, UF + 1.14, { color: '#ff3a30', emissive: '#ff2418', glow: 2.6 });
  // Edición MDC: las bandas de cuadros rojos y blancos a cada lado de las pancartas de iFlight (dos columnas de cuadros).
  function iflightChecks(x, y, side) {
    var Q = 0.15, ends = [-1, 1], e, col, row;
    for (e = 0; e < 2; e++) for (col = 0; col < 2; col++) for (row = 0; row < 6; row++) {
      if ((col + row) % 2) continue;
      var yy = y + ends[e] * (0.9 - Q * (col + 0.5));
      add('block', 'iFlight banner check', r(x), r(yy), UF + 0.15 + Q * row, N_, { width: Q, depth: 0.01, height: Q }, { look: 'banner', color: '#ffffff', solid: false });
    }
  }
  // 5-8. the two pairs on the gallery glass over the south void
  // Edición MDC: según los vídeos de día de la R4 (DJI 0017, 42 s; DJI 0002, 0-10 s), las dos que se leían como Team
  // BlackSheep son de iFlight (rojas, letras blancas, bandas de cuadros a los lados) y la VCI de esta barandilla es roja.
  banner("Banner 'VCI' (west glass, south pair)", VW + 0.06, 7.3, UF + 0.15, 1.8, 0.9, N_, '#de3b33', 'VCI', '#1c1c1e');
  banner("Banner 'iFLIGHT' (east glass, south pair)", VE - 0.06, 7.3, UF + 0.15, 1.8, 0.9, N_, '#e01e2b', '', '#ffffff');
  banner("Banner 'iFLIGHT' (east glass, south pair): lettering", VE - 0.07, 7.3, UF + 0.42, 1.1, 0.36, N_, '#e01e2b', 'iFLIGHT', '#ffffff');
  iflightChecks(VE - 0.075, 7.3, -1);
  banner("Banner 'VCI' (east glass, north pair)", VE - 0.06, 12.1, UF + 0.15, 1.8, 0.9, N_, '#3c4046', 'VCI', '#f08a2a');
  banner("Banner 'iFLIGHT' (west glass, north pair)", VW + 0.06, 12.2, UF + 0.15, 1.8, 0.9, N_, '#e01e2b', '', '#ffffff');
  banner("Banner 'iFLIGHT' (west glass, north pair): lettering", VW + 0.07, 12.2, UF + 0.42, 1.1, 0.36, N_, '#e01e2b', 'iFLIGHT', '#ffffff');
  iflightChecks(VW + 0.075, 12.2, 1);
  // 9. 'iFLIGHT' on the outside of bridge 2's north parapet, facing the entrance: flown UNDER
  banner("Banner 'iFLIGHT' (cloth)", 11.0, B2[1] + 0.03, UF + 0.12, 2.9, 1.05, 0, '#ee4a1c', '', '#ffffff');
  banner("Banner 'iFLIGHT' (lettering)", 11.0, B2[1] + 0.04, UF + 0.42, 1.7, 0.45, 0, '#ee4a1c', 'iFLIGHT', '#ffffff');
  // 10. two flags side by side in the east stair landing window, dark blue-grey, each lettered 'RUSHFPV' in red-orange
  //     running up the cloth (race DVR 75.60-76.0, seen mirrored through the cloth; read by the first builder, medium).
  // Edición MDC: en el vídeo de día de la R4 (DJI 0017, 14-17 s) lo que cuelga delante de esta ventana es una tela grande de
  // BETAFPV, blanca con una banda de cuadros azules abajo; las banderas de RushFPV quedan detrás, en el cristal, mirando a
  // la calle, y RushFPV no es patrocinador de la MDC: fuera.
  banner("Cloth 'BETAFPV' (east stair window)", FW - 0.1, 21.9, UF + 0.3, 1.15, 1.55, N_, '#f4f6f8', 'BETAFPV', '#1b3f8f');
  for (var bq = 0; bq < 8; bq++) {
    for (var br = 0; br < 2; br++) {
      if ((bq + br) % 2) continue;
      add('block', 'BETAFPV cloth check', r(FW - 0.115), r(21.9 - 0.575 + 0.072 * (bq + 0.5)), r(UF + 0.3 + 0.072 * br), N_, { width: 0.072, depth: 0.01, height: 0.072 }, { look: 'banner', color: '#1f6fd6', solid: false });
    }
  }
  // 11-12. at the aisle-end window, upper west room: 'KONEX DRONE' above 'mini DRONE CHAMPIONSHIP'
  // Race DVR 63.3-63.42 (through the hexagon: 'mini' low under a bright window) and 64.8 ('KONEX' above a bright strip,
  // the big orange 'DRONE' below it): the lower banner hangs from the sill to the floor, the window shows between.
  // fix round 4 (64.4-64.9): the KONEX cloth is light blue and covers most of the window (2.4 x 1.5 m)
  banner("Banner 'KONEX DRONE'", 0.1, 12.1, UF + 1.3, 2.4, 1.5, N_, '#6f9bd0', 'KONEX DRONE', '#d9f0ff');
  paneAlongY('Aisle-end window between the banners', 0.07, 11.35, 12.85, UF + 1.05, UF + 1.95);
  banner("Banner 'mini DRONE CHAMPIONSHIP' (aisle window): cloth", 0.1, 12.1, UF + 0.02, 2.3, 1.03, N_, '#1b1d22', '', '#ffffff');
  // Repair round (race DVR 63.7-64.5): ONE row, a yellow 'mini' as tall as the orange 'DRONE' on its left (south),
  // 'CHAMPIONSHIP' small under 'DRONE'. ('mini' was a small tag above a 2.2 m 'DRONE'.)
  add('block', "Aisle banner: 'mini'", 0.13, 11.47, UF + 0.36, N_, { width: 0.92, depth: 0.02, height: 0.56 }, { look: 'banner', color: '#1b1d22', text: 'mini', textColor: '#f6dc2a', fill: true, solid: false });
  add('block', "Aisle banner: 'DRONE'", 0.13, 12.58, UF + 0.4, N_, { width: 1.22, depth: 0.02, height: 0.52 }, { look: 'banner', color: '#1b1d22', text: 'DRONE', textColor: '#ff6a1a', fill: true, solid: false });
  banner("Aisle banner: 'CHAMPIONSHIP'", 0.13, 12.58, UF + 0.14, 1.2, 0.2, N_, '#1b1d22', 'CHAMPIONSHIP', '#cfe0ff');
  // 13. Tela 'BETAFPV' tendida entre los testeros de las dos primeras estanterías, de cara a la puerta (DJI 0002, 35-40 s)
  banner("Cloth 'BETAFPV'", r(EST_PASILLO.aros + EST_LARGO + 0.1), 1.55, UF + 0.25, 1.7, 1.05, N_, '#f8f8f6', 'BETAFPV', '#1f6fd6');
  // posters on door jambs (blue ring posters at D-W1 and D-W3, blue sign at D-E6): no legible text
  panel('Blue ring poster', LW + 0.12, 3.05, UF + 1.3, 0.3, 0.42, N_, { color: '#2f7fe0' });
  panel('Blue ring poster', LW + 0.12, 11.45, UF + 1.3, 0.3, 0.42, N_, { color: '#2f7fe0' });
  panel('Blue sign', LE - 0.12, 30.95, UF + 1.3, 0.3, 0.42, N_, { color: '#2f7fe0' });
  // Pilot note 20 (20 Dec): "a red LED strip following as much of the track as possible in the floor". In the footage it
  // is one red LED rope lying loose under the racing line from the ring room to the bookshelf-aisle hexagon (race DVR
  // 56.5-63.2; cinematic 68.5-70.5): on the floors in slack curves, hung across the south void between the banner pairs
  // (sagging), over the table tops to the foot of the east-room pole. Drawn only, 2.5 cm thick. It replaces the two
  // straight ropes that crossed the void only (the second was 0.2 m off the door axis). Not laid where the floor is
  // seen without it (start room, bridges, nave floor, stairs, tree zone: see BUILD.md section 13).
  var RED = '#ff2a2a', RZ = UF + 0.018, RG = 2.2, HB = UF + 1.12;   // floor run height; la cuerda pasa por encima del canto del cristal
  rope('Red LED rope on the floor (ring room)', [[4.3, 6.7, RZ], [4.85, 7.05, RZ], [5.4, 7.22, RZ], [6.0, 7.3, RZ]], RED, RG);
  rope('Red LED rope on the floor (west gallery, south)', [[6.0, 7.3, RZ], [6.65, 7.52, RZ], [7.35, 7.36, RZ], [8.05, 7.1, RZ], [8.7, 7.3, RZ], [8.78, 7.3, HB]], RED, RG);
  sagRope('Red LED rope across the void (south crossing)', [8.78, 7.3, HB], [13.22, 7.3, HB], 0.7, 10, RED, RG);
  rope('Red LED rope on the floor (east gallery, south)', [[13.22, 7.3, HB], [13.3, 7.3, RZ], [14.6, 7.24, RZ], [16.0, 7.3, RZ]], RED, RG);
  rope('Red LED rope in the east room (floor, then over the tables to the pole)', [[16.0, 7.3, RZ], [16.6, 7.55, RZ], [16.95, 8.05, UF + 0.77], [17.6, 8.5, UF + 0.77], [18.05, 9.0, UF + 0.77], [18.3, 9.3, UF + 0.77]], RED, RG);
  rope('Red LED rope in the east room (from the pole back to the door)', [[18.3, 9.3, UF + 0.77], [18.4, 9.5, UF + 0.77], [18.3, 9.75, RZ], [17.7, 10.8, RZ], [16.8, 11.75, RZ], [16.0, 12.1, RZ]], RED, RG);
  rope('Red LED rope on the floor (east gallery, north)', [[16.0, 12.1, RZ], [14.6, 12.17, RZ], [13.3, 12.1, RZ], [13.22, 12.1, HB]], RED, RG);
  sagRope('Red LED rope across the void (north crossing)', [13.22, 12.1, HB], [8.78, 12.1, HB], 0.7, 10, RED, RG);
  rope('Red LED rope on the floor (west gallery, north)', [[8.78, 12.1, HB], [8.7, 12.1, RZ], [7.4, 12.02, RZ], [6.0, 12.1, RZ]], RED, RG);
  rope('Red LED rope on the floor (to the aisle hexagon)', [[6.0, 12.1, RZ], [4.8, 12.16, RZ], [3.5, 12.1, RZ]], RED, RG);
  // Pilot note 21 (20 Dec): the 'tunnel' of Christmas lights on bridge 2. A canopy of fairy-light strings stretched
  // ACROSS the bridge between the tops of its two parapet boards (cinematic 62.3, 134.3; race DVR 30.75-30.95,
  // 85.1-85.55; DJIG0382 35.0-35.6), over the middle of the bridge (x 9.7-11.3: overhead at 30.75-30.95, gone by 31.1). Dim, drawn only: the lap passes
  // about 0.35 m under it. Nine strings of fourteen small bulbs, blue-white to the west, red/yellow in the middle,
  // white/green to the east.
  var XM = [['#cfe0ff', '#2f80ff', '#20d0ff', '#cfe0ff'], ['#ff2a40', '#ffc010', '#ff8010', '#ff3a98'], ['#d8ffd8', '#20e860', '#cfe0ff', '#9040ff']];
  for (k = 0; k < 9; k++) {
    var cx = 9.7 + 0.2 * k, pal = XM[k < 3 ? 0 : k < 6 ? 1 : 2];
    seg('Christmas-light string (wire)', [cx, 25.76, UF + 1.21], [cx, 26.9, UF + 1.11], 0.02, { color: '#d9dbdc' });
    seg('Christmas-light string (wire)', [cx, 26.9, UF + 1.11], [cx, 28.04, UF + 1.21], 0.02, { color: '#d9dbdc' });
    for (i = 0; i < 14; i++) {
      var by = 25.9 + 0.154 * i + (k % 2 ? 0.07 : 0), bz = UF + 1.21 - 0.1 * (1 - Math.abs(by - 26.9) / 1.14) - 0.045, bc = pal[(k * 3 + i) % 4];
      box('Christmas light', cx - 0.014, cx + 0.014, by - 0.014, by + 0.014, bz + 0.004, bz + 0.032, { color: bc, emissive: bc, glow: 2.4, solid: false });
    }
  }
  // TVs on bridge 1 (one on each outer face)
  box('TV on bridge 1, south face', 10.3, 11.7, B1[0] - 0.06, B1[0] - 0.02, UF - 0.05, UF + 0.75, { look: 'screen', color: '#0c0d10', emissive: '#30343c', glow: 0.4, solid: false, image: 'mdc/img/emision-final-manresa.jpg' });
  box('TV on bridge 1, north face', 10.3, 11.7, B1[1] + 0.02, B1[1] + 0.06, UF - 0.05, UF + 0.75, { look: 'screen', color: '#0c0d10', emissive: '#30343c', glow: 0.4, solid: false, image: 'mdc/img/emision-final-manresa.jpg', imageFace: -1 });

  // =====================================================================================
  // SET PIECES NOT IN THE FLYING ORDER
  // =====================================================================================
  add('xmasTree', 'Christmas tree', 11.2, 25.0, 0, 0, { height: 2.8, radius: 0.75 });   // top just under the gallery soffit (race DVR 72.0, 35.0-35.2)
  // honeycomb rack: black bar at 2.6 m on two tripods (x 10.3 and 14.2, the plan's ends), plane across the nave at y 15.0
  box('Honeycomb bar', 10.3, 14.2, 14.98, 15.02, 2.56, 2.6, { color: '#15171b' });
  box('Honeycomb tripod', 10.28, 10.32, 14.98, 15.02, 0, 2.6, { color: '#15171b' });
  box('Honeycomb tripod', 14.18, 14.22, 14.98, 15.02, 0, 2.6, { color: '#15171b' });
  // slalom (pilot notes 15 and 16, 20 Dec: "the slalom was on a zig zag and you did it on a straight line"; "one extra
  // pole that was not needed"). Four table blocks in a row down the red side, the five poles standing alternately on
  // the shelf (east) side and the nave (west) side of them: 1 east, 2 west, 3 east and 4 west on opposite corners of
  // ONE block, 5 east (race DVR 43.2-49.2 and lap 2 99.0-103.7, DJIG0382 47.1-51.2). The un-flown spare pole that
  // stood 0.55 m from pole 5 is gone. LED rope from pole to pole over the tops, sagging between the tables, in blue
  // and red stretches (44.9 blue; 46.1-48.2 red; 48.5-48.8 blue). Positions: x +/- 0.3 m, y +/- 1 m (fisheye estimates).
  var TT = 0.75;
  var SP = [[14.05, 11.3], [13.0, 9.1], [14.05, 6.9], [13.0, 5.7], [14.0, 3.5]];
  // Las mesas son las mismas parejas negras del otro lado, con su canaleta, y los palos van en las puntas de la canaleta
  // o al lado (DJI 0018, 5-15 s). Las mamparas, 10 cm más bajas que allí: la línea de carrera pasa por encima.
  var SX0 = 12.75, SX1 = 14.3;
  deskPair(11.3, SX0, SX1, [[13.15, 12.42, S_], [13.9, 12.42, S_], [13.55, 10.2, N_]], 0.4);
  deskPair(9.1, SX0, SX1, [[13.9, 7.98, N_]], 0.4);
  deskPair(6.3, SX0, SX1, [[13.15, 7.42, S_], [13.9, 5.18, N_]], 0.4);
  deskPair(3.5, SX0, SX1, [[13.15, 4.62, S_], [13.15, 2.38, N_], [13.9, 2.38, N_]], 0.4);
  var RT = TT + 0.02, SLB = '#5a6cff', SLR = '#ff3a3a';
  rope('LED rope on the slalom tables (decor)', [[SP[0][0], SP[0][1], RT], [13.8, 10.6, RT], [13.5, 10.2, 0.6], [13.2, 9.82, RT], [SP[1][0], SP[1][1], RT]], SLB, 2.2);
  rope('LED rope on the slalom tables (decor)', [[SP[1][0], SP[1][1], RT], [13.3, 8.38, RT], [13.62, 7.7, 0.5], [13.92, 7.02, RT], [SP[2][0], SP[2][1], RT], [13.5, 6.35, RT], [SP[3][0], SP[3][1], RT]], SLR, 2.2);
  rope('LED rope on the slalom tables (decor)', [[SP[3][0], SP[3][1], RT], [13.15, 5.58, RT], [13.52, 4.9, 0.45], [13.88, 4.22, RT], [SP[4][0], SP[4][1], RT]], SLB, 2.2);

  // =====================================================================================
  // THE LAP: 28 gate passes + 7 poles in the audited order, and the racing line
  // =====================================================================================
  var Z1 = UF + 1.0;   // centre of a 2 m doorway on the upper floor
  // --- on the launch pad, then the START door (row 1, 23.75) ---
  // Race DVR 23.4: still on the pad, the door about 2.3 m ahead; 23.6: 1.7 m; 23.75: about 1.1 m; 24.0: inside. The
  // door plane is crossed at about 23.85, so the line is in the door 0.09 s after the audited 23.75 (limit 0.1).
  pt(8.3, 17.0, UF + PAD + 0.1, 23.3);
  pt(8.22, 17.0, UF + PAD + 0.13, 23.42);
  pt(7.6, 17.0, UF + 0.9, 23.6);
  pt(6.8, 17.0, UF + 0.93, 23.75);
  var startDoor = plainDoor('START / FINISH doorway (D-W4)', LW, 17.0, UF, W_);
  fly(1, startDoor, 23.75, 1, 'portal', 'none (plain white doorway, warm yellow light inside)', { dt: 0.09 });
  // --- immediate right turn; pole on a table 2 m inside, on the quad's right (row 2, 24.45) ---
  pt(5.3, 17.03, 4.9);
  pt(4.6, 17.35, 4.98);
  var startPole = ledPole('Start-room LED pole (on a table)', 4.2, 18.4, UF + TT, 1.5, '#ffe2b0');
  round(2, startPole, 3.75, 18.15, 5.1, 24.45, 'right', 'warm white / orange-white');
  // --- north along the room, over the west stair-head parapets, slightly climbing ---
  pt(3.6, 19.4, 5.25);
  pt(3.55, 21.9, 5.5);
  pt(3.6, 24.6, 5.7);
  // --- two-square stand: UPPER square flown north (row 3, 25.85) ---
  var sqUp = ap('gate', 'Two-square stand, upper square', 3.7, 26.9, UF, N_, 1.5, 1.0, 1.0, led('#ffedc2', { fade: AMBAR, dotted: true, floating: true, tube: 0.022 }));
  fly(3, sqUp, 25.85, 1, 'square', 'warm white');
  // --- 25.85-29.2, re-read at 0.2 s (fix round 2). The quad goes on north over the black tables, flips round (26.2:
  //     it looks back SOUTH and DOWN at the tables and the stand), comes back beside the stand and by 27.0 is right at
  //     it, 2 m above the floor, facing EAST at the lattice with the lens up at the ceiling beams. From 27.0 to 28.4
  //     it BACKS AWAY west, still facing the stand, and sinks; 28.4-28.8 it is level, 2.5 m off, the lower square and
  //     the door behind it dead ahead; then it goes. The look keys below carry the facing; the line is the position.
  pt(3.65, 27.9, 6.05);
  pt(3.45, 28.75, 6.2, 26.2);
  pt(3.0, 28.85, 6.2);
  // Repair round (26.6-27.1 at 0.1 s): by 26.7 the quad is already at the stand, the junction of the two squares
  // filling the middle of the picture; the line was still 1.5 m north of it at 26.6. It now also stays 0.55 m clear of
  // the upper square's west post (it was 0.33 m: 0.3 m wide of the line was inside the craft's radius of the frame).
  pt(2.55, 28.0, 6.1, 26.55);
  pt(2.5, 27.35, 5.9, 26.78);
  // Fix round 4 (race DVR 27.0-28.25 at 0.25 s): the quad hangs within a metre of the stand's post, BELOW its top,
  // lens 40 to 45 degrees up: the post runs up the middle of the picture and the lean-to ceiling with its beams fills
  // the top half. It only backs off after 27.8, sinking, and is level 2.5 m off the lower square by 28.5.
  pt(2.65, 27.0, 5.7, 27.0);
  pt(2.6, 26.82, 5.55, 27.4);
  pt(2.38, 26.8, 5.42, 27.8);
  pt(2.05, 26.8, 5.25, 28.05);
  pt(1.55, 26.8, 4.85, 28.3);
  pt(1.35, 26.8, 4.5, 28.52);
  pt(1.95, 26.8, 4.42, 28.8);
  pt(2.65, 26.8, 4.42, 29.0);
  look([[26.12, -80, -22], [26.25, -95, -30], [26.42, -100, -24], [26.58, -45, -5], [26.74, -8, 20], [26.9, 0, 36], [27.0, 0, 40],
        [27.4, 2, 45], [27.8, 2, 42], [28.05, 0, 36], [28.3, 0, 26], [28.5, 0, 15], [28.75, 0, 5], [28.95, 0, 2]]);
  // --- LOWER square flown east (row 4, 29.22), the doorway 2 m behind it (row 5, 29.75) ---
  var sqLo = ap('gate', 'Two-square stand, lower square', 3.9, 26.8, UF, E_, 0.1, 1.0, 1.0, led('#ffd24a', { fade: AMBAR, dotted: true, tube: 0.022 }));
  fly(4, sqLo, 29.22, 1, 'square', 'warm white / yellow');
  var doorW5 = plainDoor('Doorway onto bridge 2 (D-W5)', LW, 26.8, UF, E_);
  fly(5, doorW5, 29.75, 1, 'portal', 'none (plain white doorway)', { dt: 0.095 });   // repair round: race DVR 29.7 still 1.4 m short of the door, 29.8 between the jambs, 29.9 out (the limit is 0.1 s)
  // --- bridge 2 between its white boards (row 6, funnel, 30.95) ---
  pt(8.4, 26.8, 4.7);
  mark(6, 'funnel', 11.0, 26.8, 4.6, 30.95, 'white boards', 'Bridge 2 funnel');
  // --- blue LED-rope frame at the east end of bridge 2 (row 7, 31.45), rolling left ---
  // Pilot note 21 (20 Dec): "the blue square gate is too big and should be rotated as in the frame". It is a small
  // frame standing on the floor just off the bridge end, a little north of the door axis and turned to face the quad
  // as it rolls left (race DVR 30.75-31.45, 85.35-85.85; cinematic 134.3): about 0.7 m wide and 1.05 m high in the
  // footage. Built 0.88 m wide (the narrowest the +-0.3 m offset check passes), 1.05 m high, bottom rope on the floor,
  // yawed 22 degrees north of east. (Edición MDC: fuera el palo inclinado y la barra que lo sujetaban, a petición del
  // piloto.) It was 0.98 x 1.5 m, square-on, on the door axis.
  var RPY = 22 * PI / 180, RPX = 13.9, RPYY = 27.0;
  pt(12.75, 26.72, 4.55);
  var ropeG = ap('gate', 'LED-rope frame (east end of bridge 2)', RPX, RPYY, UF, RPY, 0.02, 0.88, 1.05, led('#8f8aff', { fade: VIOLETA, dotted: true, tube: 0.024 }));
  fly(7, ropeG, 31.45, 1, 'square', 'blue / purple LED rope', { dz: 0.12 });
  // --- left along the east gallery to the green ring in front of the tall window (row 8, 33.2) ---
  pt(14.7, 27.42, 4.8);
  pt(15.05, 28.5, 5.1);
  pt(15.0, 30.0, 5.3);
  pt(14.7, 31.4, 5.4);
  var ringN = ap('hoop', 'Green ring on a tall tripod', 13.6, 32.4, UF, 145 * PI / 180, 1.15, 0.9, 0.9, led('#c8ffdc', { tube: 0.022, rim: true }));   // seen against the tall end window (32.1-33.0)
  fly(8, ringN, 33.2, 1, 'ring', 'white with green tint');
  // --- hard left out over the entrance void, dive along the hall ---
  pt(12.9, 32.95, 5.5);
  pt(12.25, 32.85, 5.5);
  pt(11.85, 32.0, 5.3, 33.62);
  pt(11.65, 31.4, 4.7);
  // race DVR: 34.3 about 2.6 m short of the iFLIGHT banner and just under its height, 34.6 about 1.5 m, 34.8 under
  // the bridge edge, 34.9 over the board's LED bar: the dive is slow at first and very fast at the end.
  // Repair round (34.6-35.3 at 0.05 s): the sim was about 0.1 s AHEAD of the DVR through here. In the DVR the banner
  // on the bridge edge goes overhead at 34.8, the board's LED bar leaves the bottom of the picture at 34.95-35.0, the
  // bridge soffit leaves the top at 35.12 and the tree goes out at the lower left only at 35.25-35.3. So at the audited
  // 34.9 the quad is still half a metre short of the board and at 35.2 half a metre short of the tree. The line is
  // also back on x 10.6-10.8 (it had been pushed west to 10.3 to chase the hexagon, see the pink hexagon below).
  pt(11.45, 30.9, 3.95, 34.3);
  pt(11.15, 29.9, 3.4, 34.6);
  pt(10.93, 28.65, 3.04, 34.78);
  // --- row 9 (34.9): UNDER bridge 2 and the iFLIGHT banner, OVER the championship board (not a gate) ---
  mark(9, 'flyover', 10.84, 27.75, 2.9, 34.9, 'yellow/orange big letters, LED bar on top', 'Over the mini DRONE CHAMPIONSHIP board, under bridge 2');
  pt(10.74, 27.1, 2.86);
  pt(10.58, 26.3, 2.94);
  // --- row 10 (35.2): over the tree zone (pink hexagon right, tree and white hexagon left, arch below) ---
  // fix round 4 (34.9-35.2): the tree is lower LEFT and the pink hexagon passes just right of centre, under the lens,
  // with the TV dead ahead: the line is west of the tree's side of the hall axis, the lens straight down the nave.
  mark(10, 'flyover', 10.45, 25.38, 3.02, 35.2, '-', 'Over the tree, the hexagons and the arch');
  pt(10.42, 24.4, 3.1);
  pt(10.55, 22.0, 3.1);
  pt(10.95, 19.3, 3.1);
  // 34.9-35.3 the quad crabs: it travels a little west of south but the lens is turned a little east of south (tree left
  // of centre, pink hexagon just right of centre, TV dead ahead)
  // repair round: no crab, the lens points straight down the nave at the TV. Pitch read from where the TV on bridge 1
  // sits in the DVR picture: the quad pulls out of the dive nose-up under the bridge (TV low in the picture at
  // 34.85-34.95, the board's LED bar still in view at the bottom), then noses over (TV a quarter down from 35.05 on).
  look([[34.62, -90, -8], [34.75, -90, 4], [34.85, -90, 13], [34.9, -90, 13], [34.95, -90, 8], [35.0, -90, 2], [35.06, -90, -4], [35.2, -90, -4], [35.4, -90, -6], [35.6, -89, -6]]);
  pt(11.2, 17.0, 3.05, 36.3);                                                // under bridge 1 (TV on its north face dead ahead before)
  // --- row 11 (36.65): over the honeycomb, then a 180 to the left ---
  mark(11, 'flyover', 11.3, 15.0, 3.0, 36.65, '-', 'Over the honeycomb');
  // the DVR whips round to the left in a quarter of a second (red wall at 36.7-36.8) and is looking back at the rack
  // by 36.9; from 37.0 to 37.6 it hangs south of the rack, then goes through. Tight U here, finished at 36.9.
  // Fix round 2, re-read at 0.1 s: the quad yaws round in a quarter second but keeps travelling SOUTH: at 37.0 it is
  // 3 m south of the rack looking back at it, by 37.3 it is over by the counter's end (counter and the seated crew on
  // its left), 3.5 m off and above the bar's height; it hangs there to 37.6 and then covers the 3.5 m to cell A in
  // 0.6 s (37.9: 2 m out; 38.1: under a metre).
  pt(11.25, 14.1, 2.95);
  pt(11.0, 13.3, 2.9, 36.95);
  pt(10.55, 12.85, 2.65);
  pt(10.2, 12.8, 2.45, 37.35);
  pt(10.15, 13.0, 2.4, 37.62);
  pt(10.35, 13.7, 2.3, 37.9);
  pt(10.68, 14.35, 2.2);
  // fix round 4: the yaw starts 0.1 s earlier (red wall already sweeping past at 36.7)
  look([[36.6, -70, 0], [36.7, 0, 0], [36.82, 50, 0], [36.95, 75, 2], [37.2, 68, 4], [37.6, 62, 4]]);
  // --- honeycomb: four flat-top cells that tile like a real honeycomb, hung under the bar ---
  // West to east: A (upper), B (half a cell lower), then ONE column with C (upper) directly above D (the bright
  // white cell, lowest, on its own tripod): C's bottom edge is D's top edge. Race DVR 37.3-38.1 and 39.7-40.5 (seen
  // from the screen end), 38.6-39.2 and 41.0-41.8 (seen from the tree end); the audit says the same of pass 3.
  // plan.json draws D in a fourth column 0.8 m further east (13.5); A, B and C stand where the plan has them.
  var HXW = 1.15, HXH = 1.0, HXP = 0.75 * HXW;          // across the corners, across the flats, column pitch
  var HXA = 11.0, HXB = HXA + HXP, HXC = HXA + 2 * HXP;  // 11.0, 11.86, 12.72
  var hexA = ap('hexGate', 'Honeycomb cell A (upper, west)', HXA, 15.0, 0, N_, 2.0 - HXH / 2, HXW, HXH, led('#ffb070', { fade: PANAL, dotted: true, floating: true }));
  var hexB = ap('hexGate', 'Honeycomb cell B (half a cell lower)', HXB, 15.0, 0, N_, 1.5 - HXH / 2, HXW, HXH, led('#ffd0a0', { fade: PANAL, dotted: true, floating: true }));
  var hexC = ap('hexGate', 'Honeycomb cell C (upper, directly above the white cell)', HXC, 15.0, 0, N_, 2.0 - HXH / 2, HXW, HXH, led('#ff90b8', { fade: PANAL, dotted: true, floating: true }));
  var hexD = ap('hexGate', 'Honeycomb cell D (lowest, bright white, under cell C)', HXC, 15.0, 0, N_, 1.0 - HXH / 2, HXW, HXH, led('#ffffff', { rim: true }));
  // pass 1 (row 12, 38.2): cell A heading toward the tree (37.9-38.3: the cell hanging right under the bar, its
  // right-hand edges and then cell B and the white cell pass on the right)
  fly(12, hexA, 38.2, 1, 'hex', 'orange / pink / warm white, animated');
  // right-hand U-turn under bridge 1 (red wall sweeps past at 38.4-38.5)
  pt(10.95, 16.0, 2.0);
  pt(11.1, 16.85, 1.95);
  pt(11.45, 17.2, 1.85);
  pt(11.8, 16.85, 1.7);
  pt(11.88, 16.0, 1.55);
  // fix round 4: the lens leads this U-turn by 0.2 s (38.4: the red side dead ahead; 38.6: already on the rack)
  look([[38.28, 70, 4], [38.4, 0, 4], [38.5, -50, 4], [38.6, -84, 4], [38.85, -90, 4]]);
  // pass 2 (row 13, 39.27): back through cell B, the NEXT cell east of A. 39.0-39.2: the white cell is hard on the
  // left, its right-hand corner meets the bottom edge of the cell being flown, cell C is above the white cell.
  // (The audit and plan.json say 'cell A again', cell confidence medium; the frames show B.)
  fly(13, hexB, 39.27, -1, 'hex', 'orange / pink / warm white, animated');
  // left U-turn (red wall at 39.4), then a slow approach from 39.6 with the white cell dead ahead
  pt(11.9, 14.0, 1.55);
  pt(12.1, 13.0, 1.75);
  pt(12.45, 12.6, 1.9);
  pt(12.72, 12.9, 1.95, 39.82);
  pt(12.73, 13.15, 1.95, 40.28);       // hangs about 2 m south of the rack (39.8-40.3), then goes: 1.85 m in 0.27 s
  // pass 3 (row 14, 40.55): the cell directly above the white one, toward the tree
  fly(14, hexC, 40.55, 1, 'hex', 'orange / pink / warm white, animated', { dt: 0.05 });   // 40.5: just entering
  // left turn on the counter side (counter at 40.75), back round and down to the white cell (dead ahead from 41.0)
  pt(12.78, 16.1, 2.1);
  pt(12.75, 17.2, 2.2);
  pt(12.3, 17.9, 2.2);
  pt(11.85, 17.5, 2.05);
  pt(11.95, 16.8, 1.75);
  pt(12.4, 16.15, 1.35);
  pt(12.68, 15.6, 1.1);
  // fix round 4: and this one (40.7: the counter; 40.9: already facing the rack from the tree side)
  look([[40.62, 110, 4], [40.75, 170, 4], [40.9, 235, 2], [41.05, 262, 0], [41.3, 270, -2]]);
  // pass 4 (row 15, 41.88): the bright white cell, away from the tree
  fly(15, hexD, 41.88, -1, 'hex', 'bright white, pink edge');
  // on down the hall, banked left to the red-side wall under the gallery
  // 42.0: the DVR still faces down the middle of the nave; it swings to the red side only after
  // fix round 2: by 42.35 it is over by the shelf ends that stand against the red-side wall south of the red-lit
  // stretch, and runs along them (shelves on the left, the table row with the poles on the right) to the first pole
  // fix round 4: under the gallery edge half a metre sooner (shelving close on the left from 42.3)
  pt(13.05, 14.25, 1.0);
  pt(13.85, 13.7, 1.1);
  pt(14.5, 13.2, 1.2);
  pt(14.62, 12.6, 1.3);
  pt(14.63, 12.05, 1.33);
  look([[42.25, -40, 4], [42.6, -50, 4], [43.0, -75, 4], [43.4, -90, 4]]);
  // --- slalom: five short LED poles standing ON the tables in a ZIG ZAG (pilot note 16), R, L, R, L (left hairpin), R ---
  // The line passes east of poles 1, 3 and 5 (between them and the shelf ends), west of 2 and 4 (on the nave side), and
  // crosses west over the top of the block that carries poles 3 and 4 (race DVR 46.5-46.7).
  var ZS = 1.35;
  var sp = [
    ledPole('Slalom pole 1', SP[0][0], SP[0][1], TT, 1.5, '#cfe0ff', { fade: HIELO }), ledPole('Slalom pole 2', SP[1][0], SP[1][1], TT, 1.5, '#7fe8ff', { fade: HIELO }),
    ledPole('Slalom pole 3', SP[2][0], SP[2][1], TT, 1.5, '#40ff80', { fade: HIELO }), ledPole('Slalom pole 4', SP[3][0], SP[3][1], TT, 1.5, '#ffa040', { fade: HIELO }),
    ledPole('Slalom pole 5', SP[4][0], SP[4][1], TT, 1.5, '#cfe0ff', { fade: HIELO })];
  round(16, sp[0], 14.65, 11.3, ZS, 43.95, 'right', 'white / blue');
  pt(14.45, 10.6, ZS);
  pt(13.55, 10.15, ZS);
  pt(12.7, 9.75, ZS);
  round(17, sp[1], 12.4, 9.1, ZS, 45.45, 'left', 'white / cyan (animated)');
  pt(12.7, 8.45, ZS);
  pt(13.4, 7.9, ZS);
  pt(14.3, 7.55, ZS);
  round(18, sp[2], 14.65, 6.9, ZS, 46.7, 'right', 'green');
  pt(14.45, 6.4, ZS);
  pt(13.6, 6.25, ZS);
  pt(12.7, 6.28, ZS);
  round(19, sp[3], 12.38, 5.7, ZS, 47.6, 'left', 'orange, then white (animated)');
  pt(12.7, 5.12, ZS);
  pt(13.3, 4.75, ZS);
  pt(14.1, 4.55, ZS);
  pt(14.5, 4.15, ZS);
  round(20, sp[4], 14.63, 3.5, ZS, 49.17, 'right', 'white / blue');
  // fix round 2: through the left hairpin the lens swings from the end wall to the shelving on the red-side wall
  // (47.9-48.4 it faces east), then back right to the corner with the potted tree (race DVR 47.3-49.0 at 0.1 s)
  // fix round 4: the left yaw starts 0.25 s earlier (47.3 the end wall and clock, 47.6 already on the shelving wall)
  // repair round (46.5-47.7 at 0.1 s): passing pole 3 the lens is NOT on the row: from 46.6 to 47.0 it looks west
  // across the nave at the crew tables under the west gallery, whips back to the end wall by 47.2 and is on the
  // shelving wall (east) by 47.6.
  look([[46.35, -100, 4], [46.5, -140, 0], [46.62, -170, -6], [46.8, -176, -6], [47.0, -170, -4], [47.1, -130, 2], [47.2, -88, 6], [47.32, -78, 6], [47.45, -55, 6], [47.6, -8, 8], [47.8, 2, 8], [48.0, 5, 8], [48.2, 0, 8], [48.4, -10, 8], [48.6, -45, 6], [48.85, -72, 4]]);
  // fix round 4, 44.0-46.0: between poles 1 and 3 the quad travels south-west and back but the lens stays on the row
  // and the shelving beyond it: along the row at 44.2-44.8 (shelving on the left), then turned onto the shelving wall
  // while it passes pole 2 on the nave side (45.1-45.5), back down the row by 46.0.
  look([[44.0, -98, 4], [44.2, -88, 4], [44.5, -80, 4], [44.8, -76, 4], [45.1, -55, 4], [45.45, -30, 4], [45.8, -62, 4], [46.05, -95, 4]]);
  // --- past the potted tree (left) and the feather flag (right), along the screen wall under the clock, steep climb ---
  pt(14.48, 2.68, 1.4);
  pt(13.8, 2.1, 1.6);
  pt(12.4, 1.55, 2.0);
  pt(10.9, 1.3, 2.8, 50.2);
  pt(9.85, 1.2, 4.2);
  // --- row 21 (50.95): over the GEMFAN banner on the south-west corner glass (not a gate), then north on the gallery ---
  mark(21, 'flyover', 9.0, 0.95, 5.3, 50.95, 'white banner', 'Over the GEMFAN banner');
  pt(8.3, 1.9, 5.45);
  pt(8.05, 3.5, 5.5);
  pt(7.95, 4.9, 5.62);
  pt(7.55, 5.75, 5.85);
  pt(7.0, 5.35, 6.05);
  // 51.2-52.4 the lens swings left ahead of the line: lattice and the ring-room door (51.5-51.65), the gate from the
  // north-east (51.8-52.1), then through it
  look([[51.2, 110, 0], [51.35, 140, 2], [51.5, 170, 4], [51.65, 185, 4], [51.8, 200, 4], [51.95, 215, 4], [52.1, 235, 4], [52.25, 255, 2], [52.4, 265, 0]]);
  // --- two-high box gate against the lattice: UPPER opening heading at the screen wall (row 22, 52.63) ---
  // Pilot note 18 (20 Dec): it stands ON the desk (tables above, in the furniture), its bottom bar on the table top:
  // openings at UF + 0.77..1.77 and UF + 1.81..2.81 (they were UF + 0.2..1.2 and 1.24..2.24, on the floor). The two
  // passes and the loop between them are 0.55 m higher; the plan of the line is unchanged.
  var boxG = add('doubleStack', 'Two-high LED box gate', 6.9, 3.7, UF + TT, S_, { levels: 2, sillH: 0.02, clearW: 0.95, clearH: 1.0, levelPitch: 1.04 }, led('cycle', { dotted: true }));
  fly(22, boxG, 52.63, 1, 'square', 'RGB cycling', { ap: 1 });
  // left 360: out over the void edge (52.7-52.9), north past the gate's post (53.0-53.5), left at the lattice
  // fix round 2: the loop is tight and stays beside the gate (its east post is in the picture from 52.85 to 53.45)
  pt(6.98, 3.05, 6.12);
  pt(7.35, 2.7, 6.0, 52.85);
  pt(7.72, 2.68, 5.95, 53.0);
  pt(7.88, 3.15, 5.9, 53.3);
  pt(7.8, 4.1, 5.85, 53.6);
  pt(7.55, 4.85, 5.62, 53.9);
  pt(7.05, 4.85, 5.28);
  // fix round 2 (re-cut at 0.15 s): the lens leads the loop. 52.85 it looks out EAST and down across the void, 53.0
  // north-east, 53.15-53.3 north along the gallery (the gate's post in the middle of the picture), 53.45-53.6 at the
  // lattice and the ring-room door, 53.75-53.9 south-west at the gate, 54.05 south again, lower.
  look([[52.7, -62, -2], [52.85, -5, -8], [53.0, 42, -8], [53.15, 78, -4], [53.3, 92, 0], [53.45, 135, 4], [53.6, 178, 6],
        [53.78, 215, 6], [53.92, 245, 4], [54.08, 265, 2], [54.25, 270, 2]]);
  // --- LOWER opening, same heading (row 23, 54.52), then right into the blue ring-room door (row 24, 54.95) ---
  fly(23, boxG, 54.52, 1, 'square', 'RGB cycling (red, then green)', { ap: 0 });
  pt(6.85, 2.95, 4.98);
  pt(6.55, 2.5, 4.86);
  var doorW1 = ledDoor('Ring-room doorway (D-W1, blue LED)', LW, 2.4, UF, W_, '#30a0ff');
  fly(24, doorW1, 54.95, 1, 'portal', 'green/blue LED strip on the right jamb');
  // --- ring room: two rings in line flown north (rows 25, 26), immediate right to the LED door (row 27) ---
  pt(5.0, 2.45, 4.85);
  pt(4.1, 2.95, 4.95);
  // Más luz, a petición del piloto: tubo casi blanco (el azul puro no pasa el umbral del resplandor) y pegado por fuera otro
  // azul que le da el halo, como se ve en el DVR (DJI 0002, 40-63 s). El azul es solo dibujo.
  function blueEdge(x, y, yaw, c) {   // borde azul de 40 tramos alrededor de un aro de 1 m con el centro a UF + 1.2
    var R = 0.553, n = 40, at = function (q) { var a = 2 * PI * q / n; return [x + R * Math.cos(a) * Math.sin(yaw), y - R * Math.cos(a) * Math.cos(yaw), UF + 1.2 + R * Math.sin(a)]; };
    for (var q = 0; q < n; q++) {
      var a = at(q), b = at(q + 1);
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.03) { a[0] = b[0] = (a[0] + b[0]) / 2; a[1] = b[1] = (a[1] + b[1]) / 2; }   // casi verticales: seg los pone a plomo en `a`
      seg('Ring room: blue edge of a ring', a, b, 0.026, { color: c, emissive: c, glow: 2.2 });
    }
  }
  blueEdge(3.6, 4.0, N_, '#4a30ff'); blueEdge(3.7, 6.5, 1.2, '#2048ff');
  var ringA = ap('hoop', 'Ring room, ring 1', 3.6, 4.0, UF, N_, 0.7, 1.0, 1.0, led('#c0a4ff', { tube: 0.02 }));
  fly(25, ringA, 55.95, 1, 'ring', 'white / purple');
  var ringB = ap('hoop', 'Ring room, ring 2', 3.7, 6.5, UF, 1.2, 0.7, 1.0, 1.0, led('#a0b2ff', { tube: 0.02 }));
  fly(26, ringB, 56.45, 1, 'ring', 'white / blue');
  pt(4.15, 7.15, 4.95);
  pt(5.0, 7.32, 4.85);
  var doorW2 = ledDoor('LED doorway out of the ring room (D-W2)', LW, 7.3, UF, E_, '#ff3030');
  fly(27, doorW2, 57.28, 1, 'portal', 'red LED outline (reads yellow/orange in the second DVR)');
  // --- straight across the south void: over VCI (west glass), over Team BlackSheep (east glass) ---
  pt(7.4, 7.3, 5.0);
  pt(8.8, 7.3, 5.25);
  pt(11.0, 7.3, 5.3);
  pt(13.2, 7.3, 5.25);
  pt(14.6, 7.3, 5.0);
  var doorE2 = ledDoor('Red-LED doorway into the east room (D-E2)', LE, 7.3, UF, E_, '#ff2a2a');
  fly(28, doorE2, 58.96, 1, 'portal', 'red LED outline');
  // --- east room: 180 left round the purple pole (row 29, 59.62), back out by the next red door (row 30) ---
  pt(17.5, 7.45, 4.9);
  pt(18.9, 8.2, 4.9);
  var polE = ledPole('LED pole in the east room', 18.3, 9.3, UF + TT, 1.4, '#b070ff', { fade: VIOLETA, dotted: true });   // pilot note 19: ON the table (was on the floor)
  round(29, polE, 19.3, 9.3, 4.9, 59.62, 'left', 'purple / white (animated)');
  pt(18.9, 10.6, 4.9);
  pt(18.1, 11.65, 4.9);
  pt(17.2, 12.05, 4.85);
  var doorE3 = ledDoor('Red-LED doorway back out (D-E3)', LE, 12.1, UF, W_, '#ff5a28');
  fly(30, doorE3, 60.68, 1, 'portal', 'red / orange LED outline');
  // --- back across the void: over VCI (east glass), over Team BlackSheep (west glass) ---
  pt(14.6, 12.1, 5.0);
  pt(13.2, 12.1, 5.25);
  pt(11.0, 12.1, 5.3);
  pt(8.8, 12.1, 5.25);
  pt(7.4, 12.1, 5.0);
  var doorW3 = ledDoor('Pink-LED doorway, hexagon behind it (D-W3)', LW, 12.1, UF, W_, '#ff4070', ROSA);
  fly(31, doorW3, 62.72, 1, 'portal', 'red / pink LED outline');
  // --- hexagon at the mouth of the bookshelf aisle (row 32), ring at the aisle-end window (row 33) ---
  // fix round 4 (62.8-63.4): the hexagon is still small at 63.0 and low in the picture (lens ~12 deg up, ceiling on top)
  pt(4.95, 12.1, 4.85, 63.0);
  pt(4.3, 12.1, 4.85, 63.2);
  look([[62.75, 180, 8], [63.0, 180, 14], [63.3, 180, 12], [63.5, 180, 8]]);
  var hexW = ap('hexGate', 'Hexagon at the mouth of the bookshelf aisle', 3.4, 12.1, UF, W_, 0.65, 1.0, 0.9, led('#fff6ee', { tube: 0.03, rim: true }));   // fix round 4: bright white, thick, on the orange of the aisle (63.0-63.4)
  fly(32, hexW, 63.42, 1, 'hex', 'white, red/orange lit');
  pt(2.0, 11.95, 4.9);
  var ringW = ap('hoop', 'Ring at the aisle-end window', 0.95, 12.15, UF, 2.4, 0.65, 0.9, 0.9, led('#ffe6c8', { tube: 0.024, rim: true }));
  fly(33, ringW, 64.75, 1, 'ring', 'white / orange');
  // fix round 4 (64.4-65.1): through the ring the lens is still on the cloths at the aisle end (KONEX filling the
  // left half) and only then comes round to the corridor
  look([[64.2, 150, 8], [64.45, 162, 10], [64.65, 152, 10], [64.9, 126, 8], [65.15, 104, 6]]);
  // --- right, north along the window corridor to the ring standing on the floor (row 34, 67.53) ---
  pt(0.7, 13.0, 4.85);
  pt(0.8, 14.5, 4.8);
  pt(0.9, 16.5, 4.7);
  pt(0.95, 18.5, 4.55);
  var ringF = ap('hoop', 'Floor ring at the end of the window corridor', 1.15, 20.4, UF, Math.atan2(1, 0.12), 0.05, 0.9, 0.9, led('#7ab8ff'));
  fly(34, ringF, 67.53, 1, 'ring', 'blue / white');
  // --- sharp right round the end of the white parapet into the stairwell, down the west stair ---
  pt(1.3, 21.3, 4.5);
  pt(1.85, 21.85, 4.5);
  pt(2.7, 21.9, 4.2, 68.0);
  pt(3.8, 21.9, 3.4);
  pt(4.9, 21.9, 2.35);
  var doorSt = plainDoor('Doorway at the foot of the west stair', LW, 21.9, 0, E_, 0.3);
  fly(35, doorSt, 68.95, 1, 'portal', 'none (plain doorway, grey jambs)', { dt: 0.07 });   // 68.95: still between the jambs
  // --- white LED floor arch, turned 45 degrees (row 36, 69.85) ---
  pt(7.5, 21.75, 0.95);
  pt(9.25, 21.05, 0.75);
  var arch = add('hoop', 'White LED floor arch', 10.6, 21.9, 0, PI / 4, { levels: 1, sillH: 0, clearW: 1.8, clearH: 1.45, levelPitch: 1.49 }, led('#ffffff', { arch: true, rim: true }));
  fly(36, arch, 69.85, 1, 'arch', 'white');
  box('LED ring on the floor round the arch (decor)', 9.6, 11.6, 21.88, 21.92, 0.005, 0.03, { color: '#ffffff', emissive: '#ffffff', glow: 2.4, solid: false });
  // --- white/cyan hexagon on a low tripod, east of the tree (row 37, 70.95); tree on the quad's left ---
  pt(11.9, 23.35, 0.95);
  var hexE = ap('hexGate', 'White/cyan hexagon on a low tripod (east of the tree)', 13.1, 25.2, 0, Math.atan2(2.8, 1.55), 1.3 - 0.4, 0.92, 0.8, led('#f4ffff', { rim: true }));
  fly(37, hexE, 70.95, 1, 'hex', 'white');
  // --- left 180 round the north side of the tree (anticlockwise, tree on the left), under bridge 2 ---
  // fix round 2 (re-read at 0.2 s): the quad circles close, about 1.2 m from the trunk, LOOKING AT THE TREE: 71.3 it
  // is north-east of it looking west past it at the white shelf unit on the counter-side wall (the board only at the
  // right-hand edge of the picture), 71.5-72.1 north of it looking south with the tree in the middle and the nave
  // beyond, then it slides west with the tree going off to the left and the pink hexagon coming up ahead.
  // fix round 4 (70.95-71.8): closer still, about 1.3 m from the trunk, so the tree fills the height of the picture
  // from 71.3 and the board's back is only at the right-hand edge (it filled the right third).
  pt(13.35, 25.7, 1.4);
  pt(13.0, 26.08, 1.42);
  pt(12.35, 26.05, 1.45, 71.3);
  pt(11.7, 26.25, 1.5, 71.52);
  pt(11.15, 26.2, 1.55, 71.75);
  // Repair round: the pink hexagon stands 0.45 m nearer the tree than plan.json has it (see below); the quad comes
  // at it from the north, face on, with the TV on bridge 1 dead ahead through it (72.7-73.1), about 1.2 m out at 72.8.
  pt(10.7, 26.4, 1.85, 72.15);
  pt(10.25, 26.65, 2.02);
  pt(9.86, 26.4, 2.15, 72.78);
  look([[71.12, 140, 6], [71.3, -150, 14], [71.5, -134, 18], [71.72, -104, 20], [72.1, -96, 16], [72.5, -84, 8], [72.9, -78, 4]]);
  // --- pink hexagon on a tall pole, west of the tree, flown back into the hall (row 38, 73.26) ---
  // Repair round: at (10.05, 25.0), plan.json (9.6, 25.0). Race DVR 72.7-73.1: the hexagon's east edge is against the
  // tree's branches (no gap between them; the sim had a metre of air there), and 35.0-35.15: heading south over the
  // board with the TV dead ahead, the tree is just left of centre and this hexagon just right of it, about a metre
  // apart, not 1.6 m. 0.45 m is inside the 0.75 m the checker allows a piece from its plan row; listed in BUILD.md.
  var hexP = ap('hexGate', 'Pink/red hexagon on a tall pole (west of the tree)', 10.05, 25.0, 0, Math.atan2(-1.9, 0.6), 2.2 - 0.475, 1.1, 0.95, led('#ff9cc0', { fade: ROSA, rim: true }));
  fly(38, hexP, 73.26, 1, 'hex', 'white with pink / red');
  // --- over the arch (below right), left to the east stair by the plant and armchairs, up the flight ---
  // fix round 2: the left turn starts in the hexagon. 73.5: already looking east-south-east at the armchairs, the
  // plant and the stair plinth; 73.9: plant dead ahead; 74.1-74.3: past the plant (left) onto the plinth.
  pt(10.9, 24.3, 1.9, 73.5);
  pt(12.4, 24.3, 1.5, 73.75);
  pt(13.75, 24.15, 1.25, 73.9);
  pt(14.55, 23.4, 1.2, 74.1);
  pt(15.1, 22.5, 1.3);
  look([[73.38, -45, 6], [73.5, -22, 8], [73.9, -5, 8], [74.1, -25, 8], [74.28, -38, 10]]);
  pt(16.0, 21.9, 1.45, 74.45);
  pt(17.3, 21.9, 2.25);
  pt(18.6, 21.9, 3.15);
  pt(19.7, 21.9, 4.05);
  // Edición MDC, a petición del piloto: al acabar la vuelta al árbol no se veía que hay que subir por la escalera. Tira de
  // led amarilla, la del cuadrado de arriba, alrededor del hueco y subiendo por los dos lados de los escalones, y tres
  // flechas en el suelo desde el árbol. Solo se dibuja.
  var STY = '#ffd21a', STG = 2.4;
  rope('Stair LED outline (decor)', [[15.87, 21.32, 0.64], [15.87, 21.32, 2.77], [15.87, 22.48, 2.77], [15.87, 22.48, 0.64]], STY, STG, 0.035);
  [21.335, 22.465].forEach(function (y) { rope('Stair LED strip (decor)', [[16.0, y, 0.82], [21.25, y, 0.82 + 5.25 * 0.16 / 0.265]], STY, STG, 0.03); });
  [[12.75, 23.75], [13.4, 23.25], [14.05, 22.75]].forEach(function (c) {
    var ux = 0.79, uy = -0.61, L = 0.24;   // hacia el pie de la escalera
    rope('Floor LED arrow (decor)', [[c[0] - ux * L - uy * L, c[1] - uy * L + ux * L, 0.02], [c[0], c[1], 0.02], [c[0] - ux * L + uy * L, c[1] - uy * L - ux * L, 0.02]], STY, STG, 0.04);
  });
  // --- yellow LED square at the head of the east stair (row 39, 76.0), turning right ---
  // Pilot note 17 (20 Dec): "not centered but put on the floor and on the right". It stands ON the floor at the stair
  // head, pushed to the right (south): bottom tube on the top step, right post 0.3 m right of the stair's right edge,
  // 0.4 m of air on its left (race DVR 75.6-76.05, 130.65-131.1; DJIG0382 84.6-85.0). It was centred on the stair axis,
  // 0.4 m up on two legs. Flown through heading east-south-east, already turning right (top tube overhead at 76.0).
  var ysq = ap('gate', 'Yellow LED square at the east stair head', 21.1, 21.55, UF, E_, 0.02, 1.15, 1.15, led('#ffd21a', { dotted: true }));
  fly(39, ysq, 76.0, 1, 'square', 'yellow / warm white', { dz: 0.18 });
  // --- right into the bookshelf room (shelves on the left), right again to the plain doorway (row 40, 77.85) ---
  pt(21.52, 21.2, 4.82);
  pt(21.42, 20.5, 4.9);
  pt(20.2, 19.3, 4.9);
  pt(19.0, 18.0, 4.85);
  pt(17.6, 17.2, 4.8);
  var doorE4 = plainDoor('Doorway onto bridge 1 (D-E4)', LE, 17.0, UF, W_);
  fly(40, doorE4, 77.85, 1, 'portal', 'none (plain white doorway)');
  // --- bridge 1 between its white boards (row 41, funnel, 78.7); the lap closes through the START door at 79.3 ---
  // fix round 4 (78.3-78.9): the quad crosses ABOVE the tops of the 1.2 m boards (they are low in the picture, the
  // lattice wall and its windows fill the top), lens a little up, and sinks to the start door only after the bridge.
  pt(13.5, 17.0, 5.15);
  look([[78.0, 180, 6], [78.3, 180, 12], [78.7, 180, 12], [79.0, 180, 8], [79.25, 180, 4]]);
  mark(41, 'funnel', 11.0, 17.0, 5.25, 78.7, 'white boards', 'Bridge 1 funnel');
  pt(8.5, 17.0, 5.15);
  pt(6.0, 17.0, Z1, 79.3);
  pt(5.0, 17.2, 4.9, 79.48);
  smoothTimes(route);

  var now = '2026-12-18T23:30:00Z';
  var doc = {
    schemaVersion: 3, id: 'trk-mdc26r5a', name: 'MDC 2026 Final - Biblioteca UPC Manresa', createdUtc: now, modifiedUtc: now, trackClass: 'micro',
    field: { width: FW, depth: FD, gridSize: 0.0254, height: FH, exact: true, room: { wall: '#f4f4f1', floor: CARPET, ceiling: '#fbfbf8', bare: true } },
    settings: { tangentScale: 1.1, minCurveRadius: 0.45, samplesPerSegment: 48 },
    branding: { logos: [] },
    // Pilot note 23: "make the race 2 laps". Read by the fork (CONTRACT section 9); the pilots' ghosts (doc.ghosts) are
    // added by tools/make_json.sh from ghosts/*.passes.json.
    race: { laps: 2 },
    rounds: 'mdc26', /* the heats of the real race, rounds/mdc26/ (notes/CONTRACT.md 10, tools/ROUNDS.md) */
    // DAYTIME look, as in the race DVR: a bright white hall; the coloured lights are local accents only.
    ambient: TARDE ? 0.4 : 1.0,
    lights: [
      { x: 11, y: 31.5, z: 7.5, color: TARDE ? '#ffb070' : '#ffffff', intensity: TARDE ? 0.45 : 0.4, range: 14 },   // daylight from the tall entrance window
      { x: 11, y: 3, z: 7.5, color: TARDE ? '#ffb070' : '#ffffff', intensity: TARDE ? 0.4 : 0.35, range: 14 },      // screen end
      { x: 11, y: 17, z: 9, color: TARDE ? '#ffd2a0' : '#ffffff', intensity: TARDE ? 0.3 : 0.35, range: 16 },       // middle of the nave
      // Doc lights shine through walls and floors (no occlusion in the engine), so every coloured one is kept short
      // and away from the wall or floor it must not tint (fix round 2: violet on the west gallery lattice, pink on
      // bridge 1 and its door, tints on bridge 2 are gone; the green-ring and pink-hexagon lights are removed).
      // Fix round 4: confined further. The red wall is a paler panel with a self-lit soffit above it and one weak
      // lamp; the ring room keeps its strong blue-violet (55.2-56.4) but closer to the outer wall and well short of the lattice (it showed
      // through the lattice holes from the gallery, 50.8-54.3); the orange is two small lamps INSIDE the bookshelf
      // aisle (x 1.6-3.0, y 11.5-12.7), not one that washed the whole west room (62.8-63.3).
      { x: 15.3, y: 16.5, z: 2.2, color: '#ff4a30', intensity: 0.9, range: 2.6 },  // red-lit wall, ground floor east: stays under the gallery
      { x: 1.9, y: 3.4, z: 5.2, color: '#4656ff', intensity: 3.6, range: 3.5 },    // ring room: blue / violet
      { x: 2.0, y: 6.6, z: 5.2, color: '#4656ff', intensity: 3.2, range: 3.4 },
      { x: 2.75, y: 12.1, z: 4.7, color: '#ff6a10', intensity: 4.0, range: 1.25 }, // bookshelf aisle: orange between the two stacks (race DVR 63.0-63.42)
      { x: 1.6, y: 12.1, z: 4.7, color: '#ff6a10', intensity: 4.0, range: 1.45 },
      { x: 4.3, y: 17.3, z: 5.4, color: '#ffc23a', intensity: 2.0, range: 3.6 }, // start room: warm yellow in the doorway (23.4-23.75)
      { x: 3.0, y: 21.9, z: 4.4, color: '#ffd28a', intensity: 1.1, range: 3.0 },   // west stairwell: warm light (67.8)
      { x: 18.7, y: 21.9, z: 3.0, color: '#ffffff', intensity: 0.3, range: 3.2 } // east stair: white walls (74.5-75.5)
    ],
    credit: { designer: 'Mini Drone Championship (original course)', series: 'Mini Drone Championship 2026, Grand Final', sponsor: '', source: 'Reconstructed from pilot DVR footage and a cinematic video of the venue', broughtOverBy: '', note: 'Approximate fan reconstruction of the building and the lap. See notes/BUILD.md.' },
    elements: els, sequence: seq
  };
  // Where the race DVR shows the quad standing still or standing off a piece, the line may creep (tools/check_route.js).
  var hover = [
    [23.3, 23.55, 0.3, 'on the launch pad, lifting off (race DVR 23.3-23.5)'],
    [26.9, 28.7, 0.3, 'backing away from the two-square stand, facing it (race DVR 27.0-28.8)'],
    [37.2, 37.75, 0.3, 'hanging south-west of the honeycomb before pass 1 (race DVR 37.3-37.6)'],
    [39.8, 40.4, 0.3, 'hanging 2 m south of the honeycomb before pass 3 (race DVR 39.8-40.3)']
  ];
  // =====================================================================================
  // LAP 2 of the race DVR (DJIG0381.mp4, 79.30 to 133.87 s; pilot note 23: the race is two laps and the ghost flies both).
  // route2 = the lap-1 list above, untouched, followed by lap 2: one continuous line from the pad to the second
  // finish. Lap 2 is the same course, so every leg starts from lap 1's own points; a leg is one of
  //   same(a, b)      lap 1's points between audit rows a and b, their times scaled onto the lap-2 leg,
  //   same(a, b, 1)   the same points at an even speed (where lap 1 had a slow phase that lap 2 has not),
  //   put([...])      new points, where the lap-2 frames show another line (each with the frames that say so).
  // T2 = the lap-2 pass times, read from the DVR at 0.05 s by matching each lap-1 pass frame; the same numbers are
  // in ghosts/miquel.passes.json, which tools/check_route.sh holds this line to. Distances in the reshaped legs are
  // estimates from the apparent size of things in a fisheye picture.
  var T2 = { 1: 79.3, 2: 80.05, 3: 81.75, 4: 83.5, 5: 84.2, 6: 85.5, 7: 85.9, 8: 87.7, 9: 89.2, 10: 89.5, 11: 90.75, 12: 93.1, 13: 94.45,
    14: 95.7, 15: 97.3, 16: 99.1, 17: 100.4, 18: 101.6, 19: 102.5, 20: 103.8, 21: 106.05, 22: 107.9, 23: 109.85, 24: 110.1, 25: 111.4,
    26: 111.85, 27: 112.55, 28: 114.15, 29: 114.9, 30: 115.85, 31: 118.05, 32: 118.85, 33: 120.45, 34: 123.4, 35: 124.85, 36: 125.6,
    37: 126.45, 38: 128.05, 39: 131.0, 40: 132.8, 41: 133.5 }, FIN2 = 133.87;
  // The line is in the opening this much after the pass time: lap 1's own offsets (rows 5, 14, 35: the same frames
  // define the pass in both laps), and row 24, where the jamb sweeps past from 110.00 to 110.20.
  var DT2 = { 5: 0.095, 14: 0.05, 24: 0.08, 35: 0.07 };
  var route2 = route.slice(), looks2 = [], passes2 = [], warp = [];   // warp: [lap-1 time, lap-2 time] at every row
  (function () {
    var iFin = route.length - 2;                                       // lap 1's finish point (6, 17) at 79.3
    var a2 = function (nRow) { return T2[nRow] + (DT2[nRow] || 0); };
    function put(list) { for (var q = 0; q < list.length; q++) { var p = list[q]; route2.push([r(p[0]), r(p[1]), r(p[2]), p[3] === undefined ? null : p[3]]); } }
    function row(nRow) { var p = route[ridx[nRow]]; route2.push([p[0], p[1], p[2], a2(nRow)]); }
    function same(a, b, even) {
      var i0 = ridx[a], i1 = b === 'fin' ? iFin : ridx[b], ta = route[i0][3], tb = route[i1][3], ua = a2(a), ub = b === 'fin' ? FIN2 : a2(b);
      for (var q = i0 + 1; q < i1; q++) route2.push([route[q][0], route[q][1], route[q][2], even ? null : Math.round((ua + (route[q][3] - ta) * (ub - ua) / (tb - ta)) * 1000) / 1000]);
    }
    var go = function (a, b, even) { same(a, b, even); row(b); };
    // 78.7 to 80.05: lap 2 comes off bridge 1 at race speed (lap 1 lifted off the pad and went in slowly), crosses the
    // door at 79.30 already rolling right and wraps the pole a little wider: the pole sits mid-frame 79.45-79.90 and
    // leaves the right edge at 80.05. The first point is lap 1's own run-out point (already in route2).
    put([[4.25, 17.55, 5.0]]);
    row(2);
    go(2, 3);                 // 80.05-81.75: the same line along the long room, 0.3 s slower
    // 81.75 to 83.5: THE BIGGEST DIFFERENCE. Lap 1 took 3.37 s here, with a 2 s back-off facing the lattice wall;
    // lap 2 takes 1.75 s in one compact left turn: post still on the left at 81.8-81.9, 82.0-82.5 heading back down
    // the room west of the stand (stand on the left, windows on the right, about upper-square height), 82.6-83.0 yawing
    // left onto the lattice wall while coming down, 83.1-83.4 square on to the lower square, through at 83.5.
    put([[3.55, 27.75, 6.0], [3.05, 28.3, 6.05], [2.5, 28.05, 5.95], [2.25, 27.45, 5.7, 82.4], [2.05, 27.0, 5.3], [2.0, 26.8, 4.85, 82.9], [2.7, 26.8, 4.5, 83.22]]);
    looks2.push([[81.85, 130, 0], [81.95, 190, -4], [82.05, 250, -8], [82.2, 275, -8], [82.5, 285, -6], [82.65, 315, -2], [82.8, 345, 2], [82.95, 360, 4], [83.3, 360, 2]]);
    row(4);
    go(4, 5); go(5, 6); go(6, 7); go(7, 8);   // square, door, bridge 2, rope frame, green ring: the same line (0.17 and 0.1 s slower)
    go(8, 9); go(9, 10); go(10, 11);          // dive under bridge 2 and down the hall: the same, 0.2 s quicker each
    // 90.75 to 93.1: after the 180 (90.8-91.15) the quad stops much closer to the rack than in lap 1 (cells fill half
    // the frame 91.25-91.75, facing the tree end), pitches back and balloons 91.8-92.35 (looking up at bridge 1 and its
    // TV, the rack's top bar along the bottom of the frame), comes down 92.4-92.75 and goes through at 93.1.
    put([[11.3, 14.35, 2.95], [11.15, 13.8, 2.8, 91.0], [10.9, 13.72, 2.62, 91.25], [10.85, 13.95, 2.55, 91.6], [10.9, 13.6, 2.8, 92.0], [10.95, 13.45, 2.95, 92.3], [10.98, 13.75, 2.6, 92.65]]);
    looks2.push([[90.72, -75, -6], [90.85, 0, -10], [91.0, 60, -10], [91.15, 86, -6], [91.5, 88, -2], [91.8, 90, 16], [92.1, 90, 22], [92.35, 90, 16], [92.6, 90, 6], [92.9, 90, 4]]);
    row(12);
    // 93.1 to 94.45: the U-turn after pass 1 runs about a metre further past the rack (cells small at 93.6) and comes
    // back on a longer straight run-in (93.6-94.35). 1.35 s (lap 1 1.07 s).
    put([[10.95, 16.1, 2.0], [11.05, 17.2, 1.95], [11.45, 17.95, 1.85], [11.82, 17.3, 1.7], [11.88, 16.1, 1.55]]);
    row(13);
    // 94.45 to 95.7: a tighter turn, then hanging about 1 m south of the rack (cells fill the frame 94.8-95.5; lap 1
    // hung about 2 m off), camera pitched back with the TV at the top of the frame.
    put([[11.9, 14.25, 1.55], [12.1, 13.75, 1.75], [12.42, 13.55, 1.9], [12.68, 13.7, 1.95, 95.0], [12.72, 13.95, 1.97, 95.45]]);
    row(14);
    // 95.7 to 97.3: a fast U-turn (95.8-96.1), then a longer, straighter run-in from further back (white cell small
    // at 96.6), level and centred through the white cell. 1.6 s (lap 1 1.33 s).
    put([[12.78, 16.1, 2.1], [12.8, 17.3, 2.15], [12.55, 18.15, 2.05], [12.2, 18.05, 1.75], [12.25, 17.3, 1.35, 96.6], [12.6, 16.2, 1.08], [12.7, 15.6, 1.02]]);
    row(15);
    // 97.3 to 99.1: turns left earlier and tighter than lap 1 (banking at 97.45; lap 1 flew on to about 42.3) and
    // lower, skimming an orange chair and a table edge 97.55-97.95, then along the shelves as lap 1. 1.8 s (2.07 s).
    put([[13.15, 14.4, 0.95], [13.95, 13.85, 1.0], [14.5, 13.25, 1.12], [14.62, 12.6, 1.25], [14.63, 12.05, 1.32]]);
    row(16);
    go(16, 17); go(17, 18); go(18, 19);       // slalom: same sides, same shape, a little quicker
    go(19, 20);                               // the hairpin exit: pole 5 comes 0.3 s sooner (1.3 s, lap 1 1.57 s)
    go(20, 21);                               // flag, wall clock, climb over GEMFAN: the same plan, 0.47 s slower
    go(21, 22); go(22, 23); go(23, 24);       // gallery 180, box gate upper, the 360, box gate lower, wall opening: the same
    go(24, 25); go(25, 26); go(26, 27);       // ring room (0.3 s slower to ring 1), LED door
    go(27, 28); go(28, 29); go(29, 30);       // atrium crossing 1, east-room pole, LED door
    // 115.85 to 118.05: pitched back and slow over the first railing just outside the door (ceiling fills the frame
    // 115.95-116.35), then crosses as lap 1. 2.2 s (lap 1 2.04 s).
    put([[14.6, 12.1, 5.0, 116.32], [13.2, 12.1, 5.25, 116.66], [11.0, 12.1, 5.3], [8.8, 12.1, 5.25], [7.4, 12.1, 5.0]]);
    row(31);
    go(31, 32); go(32, 33); go(33, 34);       // hexagon, aisle (0.27 s slower), glass corridor
    go(34, 35); go(35, 36); go(36, 37);       // stairwell, arch, tree hexagon: the same line, 0.4 s quicker out of the stairwell
    go(37, 38, 1);                            // round the back of the tree in 1.6 s (lap 1 2.31 s): same orbit, no slow phase
    // 128.05 to 131.0: banks hard left straight after the hexagon (128.1-128.3; lap 1 ran on for 0.3 s first) and cuts
    // inside lap 1's line, low past the armchairs (128.5-128.65); at the stair foot at 129.2, then up the stairs a
    // little slower, close over the treads.
    put([[10.8, 24.4, 1.9], [12.3, 24.0, 1.45], [13.7, 23.65, 1.22], [14.65, 23.0, 1.2], [15.3, 22.35, 1.3], [16.0, 21.9, 1.45, 129.2], [17.3, 21.9, 2.25], [18.6, 21.9, 3.15], [19.7, 21.9, 4.05]]);
    row(39);
    // 131.0 to 132.8: a tighter right turn after the square, close past the white table and a chair (131.45-131.8).
    put([[21.52, 21.2, 4.82], [21.38, 20.5, 4.9], [20.1, 19.25, 4.9], [18.95, 18.0, 4.85], [17.6, 17.2, 4.8]]);
    row(40);
    // 132.8 to 133.87: bridge 1 at about 9.3 m/s, 10 m in 1.07 s (lap 1 took 1.45 s). The frame that times row 41 (the
    // parapet boards leaving the picture, 133.50) is the quad leaving the WEST end of the funnel in this lap: a line
    // that put it mid-bridge at 133.5 (lap 1's point, x 11) would need 13.5 m/s to the door. So lap 2's row-41
    // point is at x 9.6, and the mid-bridge point carries no time.
    put([[13.5, 17.0, 5.15], [11.0, 17.0, 5.25], [9.6, 17.0, 5.2, T2[41]], [8.0, 17.0, 5.08]]);
    route2.push([route[iFin][0], route[iFin][1], route[iFin][2], FIN2]);   // FINISH: the second crossing of the start door, 133.87
    // After the finish the DVR flies on as if into a third lap (start-room pole on the right at about 134.55) before
    // it turns back and lands; the line runs out the same way so the ghost crosses the line at speed.
    put([[5.0, 17.2, 4.9, 134.05], [4.25, 17.55, 5.0], [3.75, 18.15, 5.1, 134.6]]);
    smoothTimes(route2);
    for (var q = 0; q < route.length; q++) if (route2[q] !== route[q]) throw new Error('lap 1 changed');
    // Look keys: lap 1's runs carried onto lap 2 by the same leg-by-leg time scaling, except where the leg was
    // rebuilt above (those have their own keys, or none: the lens then faces along the line).
    warp.push([route[ridx[1]][3], T2[1]]);
    for (var n2 = 2; n2 <= 40; n2++) warp.push([route[ridx[n2]][3], a2(n2)]);   // not row 41: its lap-2 time is another place on the bridge
    warp.push([route[iFin][3], FIN2]);
    var wt = function (t) { for (var q = 1; q < warp.length; q++) if (t <= warp[q][0] || q === warp.length - 1) return warp[q - 1][1] + (t - warp[q - 1][0]) * (warp[q][1] - warp[q - 1][1]) / (warp[q][0] - warp[q - 1][0]); };
    var REBUILT = [[25.85, 29.22], [36.65, 38.2]];                     // lap-1 windows whose look runs are replaced above
    looks.forEach(function (run) {
      var t0 = run[0][0], t1 = run[run.length - 1][0];
      for (var q = 0; q < REBUILT.length; q++) if (t0 >= REBUILT[q][0] && t1 <= REBUILT[q][1]) return;
      looks2.push(run.map(function (kq) { return [Math.round(wt(kq[0]) * 1000) / 1000, kq[1], kq[2]]; }));
    });
    looks2.sort(function (x, y) { return x[0][0] - y[0][0]; });
    passes.forEach(function (p) {
      var c = {}; for (var kq in p) c[kq] = p[kq];
      c.t = T2[p.n];
      if (p.n === 41) { c.x = 9.6; c.z = 5.2; c.name = 'Bridge 1 funnel, west end'; }
      passes2.push(c);
    });
  })();
  var hover2 = [
    [91.2, 92.75, 0.3, 'stopped close in front of the honeycomb, then the pitch-back and balloon before pass 1 (race DVR 91.25-92.75)'],
    [94.9, 95.55, 0.3, 'hanging about 1 m south of the honeycomb before pass 3 (race DVR 94.8-95.5)']
  ];
  // The two laps as the tools read them: tools/route2.json (route2), tools/look2.json (lap-1 runs + looks2), and one
  // entry per lap for tools/check_route.js and tools/make_ghost.js. `from` = index of the lap's first point in route2
  // for a check of that lap alone (the last three points before its start door, so the spline is the two-lap one).
  var laps = [
    { lap: 1, start: 23.75, finish: 79.3, from: 0, passes: passes, hover: hover },
    { lap: 2, start: T2[1], finish: FIN2, from: route.length - 5, passes: passes2, hover: hover2, lapOnly: true }
  ];
  return { doc: doc, route: route, passes: passes, hover: hover, looks: looks, route2: route2, looks2: looks.concat(looks2), laps: laps, warp: warp };
}
