// Mini Drone Championship 2026, prueba 3: el hangar del aeropuerto de Lleida-Alguaire (3 de octubre de 2026), como
// documento de circuito de whoop de WebFPV. Es una PRIMERA VERSIÓN: sala reconocible, puertas en su orden y más o
// menos en su sitio, y una línea que se puede volar y que dura lo que duraron las vueltas de verdad.
//
// De dónde sale cada cosa (las lecturas no están en el repositorio; las guarda quien hizo el circuito):
//   - La sala: hangar de 40,7 x 29,8 m (medidas de un pliego público), cubierta de lona crema sobre arcos de celosía,
//     seis vanos de 4,97 m en la pared lateral. La pista ocupaba una esquina, unos 17 x 20 m.
//   - Las piezas y su orden: un vídeo de a bordo público con una carrera entera (salida y dos vueltas: cada pieza se
//     ve dos veces en el mismo orden) y dos paseos de un visitante alrededor de la pista. Posiciones en planta a unos
//     0,3 m las principales; alturas y tamaños, a ojo (un 20 %); la escala entera puede ir un 8 % larga o corta.
//   - Los tiempos de paso: leídos de ese vídeo de a bordo (0,05 a 0,1 s). Es la carrera «A Ronda 5» de FPVScores, y
//     las dos vueltas duran aquí lo que dice FPVScores (22,485 y 22,835 s).
//   - La línea ENTRE piezas está puesta a mano. La z es estimada en casi todas partes.
//
// Marco del documento: origen en la esquina interior de la pared del fondo (A, y = 0) con la pared lateral (B, x = 0);
// x a lo largo de la pared A, hacia dentro del hangar; y a lo largo de la pared B, hacia las puertas (pared C,
// y = 29,8); z hacia arriba. De pie en los pads mirando a la pared A, la pared B queda a la derecha.
// Giro 0 mira a +x, PI/2 a +y. Una puerta se vuela a favor de su giro cuando entry es +1.
//
// Lo dudoso está marcado con DUDA en el sitio. Lo más flojo: dónde estaba el cronometraje (se supone sobre la mesa),
// qué pasa exactamente en el cubo, cuántas vueltas y por qué huecos se rodea la columna iluminada, el arco de píxeles
// (su posición), y todo lo que no es pista (media nave del fondo, puertas, aviones).
//
// JS llano y sin imports, como mdc/build_track.js (de ahí vienen add, box, seg, rope, banner, ap, pt y smoothTimes:
// allí son funciones internas de buildMdc y no se pueden importar, así que aquí están copiadas).
// buildMdcR3() devuelve { doc, route, passes, hover, looks, route2, looks2, laps }, lo mismo que buildMdc(), para que
// mdc/tools/check_route.js (la línea y el contador de puertas) y mdc/tools/make_ghost.js (el fantasma) sirvan tal cual.
//   route2 = [[x, y, z, t], ...]: del pad al final de la segunda vuelta; t = segundos del vídeo de a bordo.
//   route  = lo mismo hasta el final de la primera vuelta.
//
// Se regenera con: node mdc/mdc-2026-r3-alguaire/tools/regenerar.cjs
//
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
function buildMdcR3() {
  var PI = Math.PI, N_ = PI / 2, S_ = -PI / 2, W_ = PI, E_ = 0;
  var FW = 40.7, FD = 29.8;      // la nave, entre esquinas
  var EAVE = 7.0;                // arranque de la cubierta en las paredes laterales. DUDA: entre 6 y 8 m
  var APEX = 12.7;               // cumbrera (mínimo del pliego)
  var FH = 13;                   // techo plano del motor, por encima de la lona dibujada
  var BAY = FD / 6;              // 4,97 m: los vanos de la pared lateral
  var TRUSS = 0.9;               // canto de los pilares de celosía. Leído unos 0,75 m; 0,9 deja pasar un whoop con margen
  var els = [], seq = [], n = 0;
  var r = function (v) { return Math.round(v * 1e4) / 1e4; };
  var WHITE = '#f4f4f1', STEEL = '#8f9498', PANEL = '#cdd1d3', FLOOR = '#b3b5b1', CREAM = '#efe3ad', GREEN = '#2f7a4d', DARK = '#23262c';

  function ext(a, b) { var o = {}, q; for (q in a) o[q] = a[q]; for (q in (b || {})) o[q] = b[q]; return o; }
  function add(type, name, x, y, z, yaw, dims, extra) {
    var el = { id: 'el-' + (++n), type: type, name: name, position: { x: r(x), y: r(y), z: r(z) }, yaw: r(yaw), pitch: 0, yawOverridden: true };
    if (dims) el.dims = dims;
    for (var q in (extra || {})) el[q] = extra[q];
    if (z > 0.05 && type !== 'block') el.raised = true;
    els.push(el);
    return el;
  }
  // Una caja por sus extremos.
  function box(name, x0, x1, y0, y1, z0, z1, extra) {
    return add('block', name, (x0 + x1) / 2, (y0 + y1) / 2, z0, 0, { width: r(x1 - x0), depth: r(y1 - y0), height: r(z1 - z0) }, ext({ color: WHITE }, extra));
  }
  // Una barra fina, solo dibujada, de a a b ([x, y, z], z = su eje). Las inclinadas usan `tilt` (CONTRACT.md, 7).
  function seg(name, a, b, th, extra) {
    var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], hz = Math.sqrt(dx * dx + dy * dy), L = Math.sqrt(hz * hz + dz * dz);
    if (hz < 0.03) return box(name, a[0] - th / 2, a[0] + th / 2, a[1] - th / 2, a[1] + th / 2, Math.min(a[2], b[2]), Math.max(a[2], b[2]), ext({ solid: false }, extra));
    var e = ext({ solid: false }, extra), tl = Math.atan2(dz, hz) * 180 / PI;
    if (Math.abs(tl) > 0.5) e.tilt = r(tl);
    return add('block', name, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - th / 2, Math.atan2(dy, dx), { width: r(L + th), depth: th, height: th }, e);
  }
  function rope(name, ps, colour, glow, th) {
    for (var q = 0; q + 1 < ps.length; q++) seg(name, ps[q], ps[q + 1], th || 0.025, { color: colour, emissive: colour, glow: glow || 1.2 });
  }
  function ring(name, cx, cy, rad, colour, nseg) {   // un círculo de cuerda en el suelo
    var ps = [], q;
    for (q = 0; q <= nseg; q++) ps.push([cx + rad * Math.cos(2 * PI * q / nseg), cy + rad * Math.sin(2 * PI * q / nseg), 0.02]);
    rope(name, ps, colour, 1.0, 0.025);
  }
  // Tela o panel con letras (CONTRACT.md, 6b). Solo letras lisas: nada de logotipos.
  function banner(name, x, y, z0, len, h, yaw, cloth, text, ink, extra) {
    var e = { look: 'banner', color: cloth, solid: false };
    if (text) { e.text = text; e.textColor = ink || '#ffffff'; }
    return add('block', name, x, y, z0, yaw, { width: r(len), depth: 0.03, height: r(h) }, ext(e, extra));
  }
  function tbl(x, y, yaw, long, color) { return add('table', 'Folding table', x, y, 0, yaw || 0, { width: long || 1.8, depth: 0.75, height: 0.75 }, { color: color || '#f1f1ee' }); }
  function chair(x, y, yaw, color) { return add('chair', 'Chair', x, y, 0, yaw || 0, { width: 0.45, depth: 0.45, height: 0.85 }, { color: color || '#3a3d42' }); }
  // Una persona sentada (solo dibujada). yaw = hacia dónde mira.
  function person(x, y, yaw, shirt) {
    add('block', 'Seated person (legs)', x + 0.18 * Math.cos(yaw), y + 0.18 * Math.sin(yaw), 0.42, yaw, { width: 0.45, depth: 0.36, height: 0.14 }, { color: '#3a3f4a', solid: false });
    add('block', 'Seated person (body)', x, y, 0.5, yaw, { width: 0.24, depth: 0.42, height: 0.58 }, { color: shirt || '#8b8f84', solid: false });
    add('block', 'Seated person (head)', x, y, 1.1, yaw, { width: 0.2, depth: 0.2, height: 0.22 }, { color: '#c9a184', solid: false });
  }
  function led(c, extra) { return ext({ color: c, tube: 0.022 }, extra); }
  // Una pieza con hueco. sill = borde de abajo del hueco sobre el suelo.
  function ap(type, name, x, y, yaw, sill, w, h, extra) {
    return add(type, name, x, y, 0, yaw, { levels: 1, sillH: r(sill), clearW: r(w), clearH: r(h), levelPitch: r(h + 0.04) }, extra);
  }
  // Un hueco que cuenta y no se dibuja: por dónde se pasó donde no había aro (sobre la mesa, bajo ella, tras la lona).
  function window_(name, x, y, yaw, sill, w, h) { return ap('gate', name, x, y, yaw, sill, w, h, { unbuilt: true }); }
  function ledPole(name, x, y, z, h, c, extra) {
    return add('pole', name, x, y, z, 0, { height: h, poleRadius: 0.02, clearance: 0.4 }, led(c, ext({ tube: 0.028 }, extra)));
  }
  function centreZ(el) { return el.position.z + el.dims.sillH + el.dims.clearH / 2; }

  // =====================================================================================
  // LA NAVE
  // =====================================================================================
  // Los arcos van de pared lateral a pared lateral (salen de los pilares de celosía de x = 0 y x = 40,7), así que la
  // cumbrera corre a lo largo de y, a media anchura. Perfil: parábola de EAVE a APEX. DUDA: la forma y el arranque.
  function roofZ(x) { var u = (x - FW / 2) / (FW / 2); return EAVE + (APEX - EAVE) * (1 - u * u); }
  var NR = 14, q, k, i;
  for (q = 0; q < NR; q++) {
    var xa = FW * q / NR, xb = FW * (q + 1) / NR, za = roofZ(xa), zb = roofZ(xb), Lr = Math.sqrt(Math.pow(xb - xa, 2) + Math.pow(zb - za, 2));
    // la lona: translúcida, clara de día
    add('block', 'Roof fabric', (xa + xb) / 2, FD / 2, (za + zb) / 2 - 0.03, 0, { width: r(Lr + 0.08), depth: FD, height: 0.06 },
      { color: CREAM, emissive: '#fff1b8', glow: 0.55, solid: false, tilt: r(Math.atan2(zb - za, xb - xa) * 180 / PI) });
  }
  var ARCH_Y = [0.14, BAY, 2 * BAY, 3 * BAY, 4 * BAY, 5 * BAY, FD - 0.14];
  ARCH_Y.forEach(function (y) {
    for (var s = 0; s < NR; s++) {
      var x0 = FW * s / NR, x1 = FW * (s + 1) / NR, t0 = roofZ(x0) - 0.14, t1 = roofZ(x1) - 0.14, b0 = roofZ(x0) - 0.95, b1 = roofZ(x1) - 0.95;
      seg('Roof arch (top chord)', [x0, y, t0], [x1, y, t1], 0.1, { color: STEEL });
      seg('Roof arch (bottom chord)', [x0, y, b0], [x1, y, b1], 0.1, { color: STEEL });
      seg('Roof arch (lacing)', s % 2 ? [x0, y, t0] : [x0, y, b0], s % 2 ? [x1, y, b1] : [x1, y, t1], 0.06, { color: STEEL });
    }
  });
  [5.1, 10.2, 15.3, 20.35, 25.4, 30.5, 35.6].forEach(function (x) { box('Roof purlin', x - 0.05, x + 0.05, 0.1, FD - 0.1, roofZ(x) - 0.22, roofZ(x) - 0.12, { color: STEEL, solid: false }); });
  // Pilares de celosía de las dos paredes laterales: cordón interior macizo, diagonales dibujadas.
  function leg(xw, y, dir, lit) {   // dir +1: pared x = 0; -1: pared x = FW
    var xi = xw + dir * TRUSS;
    box('Lattice column (outer chord)', Math.min(xw, xw + dir * 0.04), Math.max(xw, xw + dir * 0.04), y - 0.04, y + 0.04, 0, EAVE, { color: STEEL });
    if (!lit) box('Lattice column (inner chord)', xi - 0.04, xi + 0.04, y - 0.04, y + 0.04, 0, EAVE, { color: STEEL });
    for (var z = 0.3, up = true; z < EAVE - 0.5; z += 0.8, up = !up) {
      var a = up ? [xi, y, z] : [xw + dir * 0.06, y, z], b = up ? [xw + dir * 0.06, y, z + 0.8] : [xi, y, z + 0.8];
      // la columna iluminada: zigzag azul hasta unos 4 m
      seg('Lattice column (lacing)', a, b, 0.04, lit && z < 3.9 ? { color: '#2f6bff', emissive: '#2f6bff', glow: 1.2 } : { color: STEEL });
    }
  }
  for (k = 0; k <= 6; k++) {
    var yk = k === 0 ? 0.14 : k === 6 ? FD - 0.14 : k * BAY;
    leg(0, yk, 1, k === 1);
    leg(FW, yk, -1, false);
  }
  // Pared B (x = 0): correas horizontales, cruces de arriostramiento en dos vanos y lo que cuelga de ella.
  [2.8, 5.2, 6.75].forEach(function (z) {
    box('Wall rail', 0, 0.06, 0, FD, z - 0.06, z + 0.06, { color: STEEL, solid: false });
    box('Wall rail', FW - 0.06, FW, 0, FD, z - 0.06, z + 0.06, { color: STEEL, solid: false });
    box('Wall rail', 0, FW, 0, 0.06, z - 0.06, z + 0.06, { color: STEEL, solid: false });
  });
  [[0.2, BAY - 0.2], [3 * BAY + 0.2, 4 * BAY - 0.2]].forEach(function (b) {
    seg('Wall bracing rod', [0.1, b[0], 0.2], [0.1, b[1], EAVE - 0.3], 0.03, { color: STEEL });
    seg('Wall bracing rod', [0.1, b[1], 0.2], [0.1, b[0], EAVE - 0.3], 0.03, { color: STEEL });
  });
  box('Outlet box', 0, 0.08, 7.6, 7.8, 1.2, 1.4, { color: '#9a9ea2', solid: false });
  box('Electrical cabinet', 0, 0.25, 10.3, 11.1, 0.9, 1.9, { color: '#a4a8ab' });
  box('Cabinet warning label', 0.25, 0.26, 10.62, 10.78, 1.45, 1.6, { color: '#f2c81e', solid: false });
  box('Fire extinguisher', 0.03, 0.2, 11.32, 11.48, 0.75, 1.3, { color: '#d02a22' });
  box('Fire extinguisher sign', 0, 0.02, 11.28, 11.52, 1.7, 1.95, { color: '#d02a22', solid: false });
  box('Emergency exit door', 0, 0.04, 12.2, 13.1, 0, 2.0, { color: '#b9bec1', solid: false });
  box('Emergency exit sign', 0, 0.05, 12.45, 12.85, 2.1, 2.28, { color: '#1f9a54', emissive: '#35d07a', glow: 0.8, solid: false });
  // Pared A (y = 0): postes de cajón cada 5,9 m.
  [6.0, 11.8, 17.6, 23.4, 29.3, 35.1].forEach(function (x) { box('Gable wall post', x - 0.075, x + 0.075, 0, 0.15, 0, roofZ(x) - 0.1, { color: STEEL }); });
  // Pared C (y = 29,8): hojas correderas, verdes abajo y translúcidas arriba; dos tramos abiertos a la luz de fuera.
  // DUDA: se vio de pasada. Hojas cerradas junto a la pared B (x 0 a 10); abierto a partir de ahí.
  var DOORH = 6.4, YC = FD - 0.07;
  function leaf(x0, x1) {
    box('Hangar door (lower panel)', x0, x1, YC, FD, 0, 2.3, { color: GREEN, solid: false });
    box('Hangar door (translucent panel)', x0, x1, YC, FD, 2.3, DOORH, { color: '#f3f5ee', emissive: '#f6f8ee', glow: 0.9, solid: false });
    for (var x = x0; x <= x1 + 1e-6; x += (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 1.25))) box('Hangar door (mullion)', x - 0.03, x + 0.03, YC - 0.02, YC, 0, DOORH, { color: '#5e6a62', solid: false });
    box('Hangar door (rail)', x0, x1, YC - 0.02, YC, 2.25, 2.35, { color: '#5e6a62', solid: false });
  }
  function opening(x0, x1) {
    box('Open door (apron outside)', x0, x1, YC + 0.02, FD, 0, 1.3, { color: '#c9cbc4', emissive: '#d9dbd2', glow: 0.8, solid: false });
    box('Open door (daylight)', x0, x1, YC + 0.02, FD, 1.3, DOORH, { color: '#eaf3fb', emissive: '#eef6ff', glow: 1.1, solid: false });
  }
  leaf(0, 10); opening(10, 18); leaf(18, 23); opening(23, 35.5); leaf(35.5, FW);
  box('Door header', 0, FW, YC - 0.05, FD, DOORH, DOORH + 0.25, { color: STEEL, solid: false });
  // Suelo: marcas negras de aparcamiento de aviones (formas en L y en T, barras cortas) y una placa con número.
  var MARK = { color: '#1d1f22', solid: false };
  [[15.0, 21.5], [21.0, 9.0], [27.5, 21.0], [33.0, 12.0], [14.6, 26.0]].forEach(function (m) {
    box('Floor parking mark', m[0] - 0.9, m[0] + 0.9, m[1] - 0.06, m[1] + 0.06, 0, 0.012, MARK);
    box('Floor parking mark', m[0] - 0.06, m[0] + 0.06, m[1], m[1] + 1.2, 0, 0.012, MARK);
  });
  [[18.5, 4.0], [24.0, 24.5], [31.0, 5.5]].forEach(function (m) { box('Floor parking mark', m[0], m[0] + 1.4, m[1] - 0.06, m[1] + 0.06, 0, 0.012, MARK); });
  add('block', 'Floor number plate', 15.5, 20.0, 0, 0, { width: 0.32, depth: 0.22, height: 0.012 }, { look: 'banner', color: '#e8e8e2', text: '38', textColor: '#1d1f22', solid: false });

  // ---- la media nave del fondo: avionetas aparcadas, jaula hinchable ------------------------------------------------
  // DUDA: vistas de lejos. Tres avionetas blancas de ala alta, puestas a ojo más allá de x 25.
  function plane(x, y, ns) {   // ns true: morro hacia -y; false: morro hacia -x
    var P = function (name, u0, u1, v0, v1, z0, z1, extra) {   // u a lo largo del fuselaje (morro en u negativo), v a lo ancho
      if (ns) box(name, x + v0, x + v1, y + u0, y + u1, z0, z1, extra); else box(name, x + u0, x + u1, y + v0, y + v1, z0, z1, extra);
    };
    P('Parked aircraft (cabin)', -1.9, 1.3, -0.55, 0.55, 0.75, 2.0, { color: '#f3f3f0' });
    P('Parked aircraft (nose)', -2.9, -1.9, -0.45, 0.45, 0.85, 1.65, { color: '#f3f3f0' });
    P('Parked aircraft (tail cone)', 1.3, 4.6, -0.28, 0.28, 1.2, 1.85, { color: '#f3f3f0' });
    P('Parked aircraft (stripe)', -2.9, 4.6, -0.56, 0.56, 1.28, 1.4, { color: '#1c3f8a', solid: false });
    P('Parked aircraft (windows)', -1.75, 0.6, -0.56, 0.56, 1.55, 1.95, { color: '#2a3442', solid: false });
    P('Parked aircraft (wing)', -1.5, 0.05, -5.5, 5.5, 2.05, 2.22, { color: '#f3f3f0' });
    P('Parked aircraft (tailplane)', 3.7, 4.6, -1.7, 1.7, 1.55, 1.63, { color: '#f3f3f0' });
    P('Parked aircraft (fin)', 3.4, 4.7, -0.04, 0.04, 1.85, 2.75, { color: '#1c3f8a' });
    P('Parked aircraft (propeller)', -3.0, -2.95, -0.95, 0.95, 1.2, 1.3, { color: DARK, solid: false });
    P('Parked aircraft (nose gear)', -2.3, -2.2, -0.05, 0.05, 0, 0.85, { color: '#6d7175' });
    P('Parked aircraft (main gear)', -0.3, -0.2, -1.2, -1.1, 0, 0.8, { color: '#6d7175' });
    P('Parked aircraft (main gear)', -0.3, -0.2, 1.1, 1.2, 0, 0.8, { color: '#6d7175' });
  }
  plane(31.0, 7.5, false); plane(33.5, 17.5, true); plane(29.0, 24.0, false);
  // Jaula hinchable roja (otra actividad de la feria): tubo rojo, suelo verde. DUDA: sitio y tamaño aproximados.
  (function () {
    var x0 = 20.5, x1 = 26, y0 = 12.5, y1 = 19.5, H = 3.4, T = 0.35, C = { color: '#c9242c' };
    box('Inflatable cage floor', x0, x1, y0, y1, 0, 0.03, { color: '#2f8a4a', solid: false });
    [[x0, y0], [x1 - T, y0], [x0, y1 - T], [x1 - T, y1 - T]].forEach(function (c) { box('Inflatable cage post', c[0], c[0] + T, c[1], c[1] + T, 0, H, C); });
    [y0, y1 - T].forEach(function (y) { box('Inflatable cage beam', x0, x1, y, y + T, H - T, H, C); });
    [x0, x1 - T].forEach(function (x) { box('Inflatable cage beam', x, x + T, y0, y1, H - T, H, C); });
  })();

  // ---- alrededor de la pista: público, mesas, control de carrera ---------------------------------------------------
  // Vallas de público con lonas (lisas: los patrocinadores no se dibujan) y cuerda sobre postes hasta la pared A.
  [[[12.5, 21.0], [12.75, 18.0], '#1d1f22'], [[12.75, 18.0], [13.0, 15.0], '#2a56b0'], [[13.0, 15.0], [13.8, 13.0], '#e8e8e2']].forEach(function (b) {
    var a = b[0], c = b[1], yaw = Math.atan2(c[1] - a[1], c[0] - a[0]), L = Math.sqrt(Math.pow(c[0] - a[0], 2) + Math.pow(c[1] - a[1], 2));
    banner('Crowd barrier cloth', (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, 0.15, L - 0.1, 0.95, yaw, b[2]);
    seg('Crowd barrier rail', [a[0], a[1], 1.1], [c[0], c[1], 1.1], 0.04, { color: STEEL });
    [a, c].forEach(function (p) { box('Crowd barrier post', p[0] - 0.02, p[0] + 0.02, p[1] - 0.02, p[1] + 0.02, 0, 1.1, { color: STEEL }); });
  });
  var STAN = [[13.8, 13.0], [15.5, 11.0], [16.3, 8.0], [16.8, 5.0], [17.0, 0.3]];
  STAN.forEach(function (p, j) {
    box('Rope post', p[0] - 0.025, p[0] + 0.025, p[1] - 0.025, p[1] + 0.025, 0, 0.95, { color: '#c9a94a' });
    if (j) seg('Crowd rope', [STAN[j - 1][0], STAN[j - 1][1], 0.9], [p[0], p[1], 0.9], 0.03, { color: '#7a1d24' });
  });
  // Mesas de los pilotos, en fila a 2 m de la pared B, con gente detrás.
  [10.0, 12.0, 14.0, 16.0, 18.0].forEach(function (y, j) {
    tbl(1.9, y, N_);
    box('Kit bag', 1.65, 2.05, y - 0.35 + 0.2 * (j % 2), y + 0.1 + 0.2 * (j % 2), 0.75, 0.95, { color: ['#2b3a55', '#3d3f44', '#6a2f2f', '#30523c', '#4a4038'][j], solid: false });
    person(1.15, y + 0.3, 0, ['#b9b7a8', '#5f7466', '#3a3d42', '#7a6a8a', '#8a5a4a'][j]);
    chair(1.15, y + 0.3, 0);
  });
  // Pilotos sentados junto a los pads, con la hoja del número en el respaldo.
  [[9.7, 18.0, '#b9b7a8'], [10.4, 18.4, '#5f7466'], [11.0, 17.7, '#3a3d42']].forEach(function (c) { chair(c[0], c[1], S_); person(c[0], c[1], S_, c[2]); });
  // Control de carrera, hacia las puertas: mesas con pantallas.
  [6.6, 8.5, 10.4].forEach(function (x, j) {
    tbl(x, 24.0, 0);
    add('block', 'Race control screen', x, 23.95, 0.78, 0, { width: 0.56, depth: 0.03, height: 0.36 }, { look: 'screen', color: '#14161a', solid: false });
    chair(x, 24.7, S_);
    if (j !== 1) person(x, 24.7, S_, j ? '#30523c' : '#6a2f2f');
  });
  // Fondo blanco de fotos junto a la pared B.
  banner('Photo backdrop', 1.0, 22.5, 0.1, 3.0, 2.3, N_, '#f1f1ee');

  // =====================================================================================
  // LA PISTA
  // =====================================================================================
  // ---- la salida: tres pads sobre trípodes bajos mirando a la pared A, y la alfombra de led delante ----------------
  var PAD = 0.72;                // src/mdc/salida.js, ALTO_SOPORTE: la altura a la que la edición dibuja los soportes
  add('startPads', '', 8.0, 17.2, PAD, S_, { pads: 3, spacing: 0.7, padSize: 0.15 }, { color: '#ffffff', fade: ['#3a6bff', '#ff2a3a'], tube: 0.006 });
  add('block', 'LED floor mat', 9.0, 16.0, 0, Math.PI, { width: 2.3, depth: 0.7, height: 0.02 }, { look: 'banner', color: '#15161a', text: 'MINI DRONE', textColor: '#ffd23a', solid: false });
  rope('LED floor mat edge', [[7.85, 15.65, 0.025], [10.15, 15.65, 0.025], [10.15, 16.35, 0.025], [7.85, 16.35, 0.025], [7.85, 15.65, 0.025]], '#ff3a3a', 1.0, 0.02);

  // ---- las piezas, en el orden de la vuelta ----------------------------------------------------------------------
  // Mesa plegable blanca con dos postes de led encima: se pasa POR ENCIMA a lo largo y luego POR DEBAJO de través.
  var TABLE = add('table', 'Folding table (flown over, then under)', 8.8, 9.9, 0, N_, { width: 1.7, depth: 0.75, height: 0.75 }, { color: '#f4f4f0' });
  ledPole('LED pole on the table', 8.47, 9.45, 0.75, 1.05, '#3fe0d0', { decor: true });
  ledPole('LED pole on the table', 8.47, 10.35, 0.75, 1.05, '#ffffff', { decor: true });
  box('LED panel on the floor', 9.45, 9.75, 10.6, 10.8, 0, 0.04, { color: '#ffffff', emissive: '#bfe0ff', glow: 1.0, solid: false });
  // DUDA: el cronometraje no se ve en ningún vídeo. Se pone sobre la mesa: el piloto del vídeo deja la línea nada más
  // cruzarla al acabar, y del despegue a la mesa van 1,15 s, que con el tiempo de reacción dan las salidas de 1,45 a
  // 1,66 s de FPVScores (al arco grande, 3,7 m antes, solo 0,65 s).
  var G_OVER = window_('Timing line: over the table (not built)', 9.0, 9.9, S_, 0.8, 1.2, 1.1);
  var G_UNDER = window_('Under the table, crosswise (not built)', 8.8, 9.9, W_, 0.06, 1.5, 0.62);
  // Cubo de tubos de led azules, de unos 0,8 m, en el suelo. DUDA: puede que la primera pasada sea por encima.
  var CUBE_F = ap('gate', 'Blue LED cube (door side)', 5.83, 7.9, N_, 0.03, 0.8, 0.8, led('#2f6bff'));
  var CUBE_B = ap('gate', 'Blue LED cube (wall side)', 5.83, 7.1, N_, 0.03, 0.8, 0.8, led('#2f6bff', { dotted: true }));
  [5.43, 6.23].forEach(function (x) {
    box('Blue LED cube (top edge)', x - 0.015, x + 0.015, 7.1, 7.9, 0.815, 0.845, { color: '#2f6bff', emissive: '#2f6bff', glow: 1.3 });
    box('Blue LED cube (floor edge)', x - 0.015, x + 0.015, 7.1, 7.9, 0, 0.03, { color: '#2f6bff', emissive: '#2f6bff', glow: 1.3, solid: false });
  });
  ledPole('LED pole behind the cube', 5.72, 6.2, 0, 1.3, '#ffffff', { decor: true });   // DUDA: sitio a ojo (más o menos 1 m)
  // Aro azul bajo.
  var BR2 = ap('hoop', 'Low blue ring', 4.36, 12.12, W_, 0.1, 0.7, 0.7, led('#3fc8ff'));
  ledPole('LED pole (slalom)', 5.3, 11.1, 0, 1.4, '#3fe0d0', { fade: ['#ff5fa8', '#3fe0d0'], decor: true });
  ledPole('LED pole', 3.12, 8.01, 0, 1.4, '#3f7bff', { decor: true });
  // La columna iluminada: el pilar de celosía del hangar en y = 5 de la pared B, con una tira blanca en el cordón
  // interior. Se rodea dos veces a izquierdas, pasando cada vez entre el cordón y la pared.
  // DUDA: que sean dos vueltas (se ve igual en las dos vueltas de carrera), por qué huecos y a qué altura.
  var CHORD = add('pole', 'Lit column chord', TRUSS, BAY, 0, 0, { height: 4.0, poleRadius: 0.03, clearance: 0.75 }, led('#ffffff', { tube: 0.03 }));
  box('Lattice column (inner chord, above the lights)', TRUSS - 0.04, TRUSS + 0.04, BAY - 0.04, BAY + 0.04, 4.0, EAVE, { color: STEEL });
  seg('Lit column (red K)', [TRUSS, BAY - 0.05, 2.2], [0.1, BAY - 0.05, 2.9], 0.04, { color: '#ff2a3a', emissive: '#ff2a3a', glow: 1.2 });
  seg('Lit column (red K)', [TRUSS, BAY - 0.05, 2.2], [0.1, BAY - 0.05, 1.5], 0.04, { color: '#ff2a3a', emissive: '#ff2a3a', glow: 1.2 });
  var G_GAP = window_('Between the lit chord and the wall (not built)', 0.46, BAY, S_, 0.3, 0.6, 1.7);
  // Aro rosa sobre trípode, junto a la pared A.
  var PR = ap('hoop', 'Pink ring on a tripod', 3.57, 1.49, E_, 0.6, 0.6, 0.6, led('#ff3f7a'));
  // Lona negra de 3,0 x 1,9 m sobre bastidor, paralela a la pared A y a 1,4 m de ella: se pasa POR DETRÁS.
  box('Banner frame', 6.31, 9.31, 1.38, 1.43, 0.3, 2.2, { color: '#15161a' });
  banner('Banner lettering', 7.81, 1.44, 1.55, 2.6, 0.5, 0, '#15161a', 'MINI', '#ffd23a');
  banner('Banner lettering', 7.81, 1.44, 1.0, 2.6, 0.5, 0, '#15161a', 'DRONE', '#ff3a3a');
  banner('Banner lettering', 7.81, 1.44, 0.45, 2.6, 0.5, 0, '#15161a', 'CHAMPIONSHIP', '#8fd0ff');
  [6.31, 9.31].forEach(function (x) { box('Banner frame foot', x - 0.03, x + 0.03, 1.1, 1.7, 0, 0.3, { color: '#5a5d61' }); });
  var G_BAN = window_('Behind the banner (not built)', 7.8, 0.72, E_, 0.25, 1.1, 1.5);
  // Aro verde sobre trípode, al final de la lona.
  var GR = ap('hoop', 'Green ring on a tripod', 10.1, 2.34, 3 * PI / 4, 1.1, 0.6, 0.6, led('#7dffb0'));
  box('Unlit pole', 11.38, 11.42, 4.58, 4.62, 0, 1.5, { color: '#3a3d42' });   // DUDA: sitio a ojo
  // Arco blanco pequeño en el suelo: primero POR ENCIMA, luego giro cerrado a izquierdas y A TRAVÉS.
  var WA = ap('hoop', 'Small white arch', 2.52, 4.89, 0.62, 0, 1.2, 1.25, led('#ffffff', { arch: true }));
  ring('White rope circle', 3.3, 5.45, 0.7, '#ffffff', 14);
  // Aro azul y blanco sobre trípode: se pasa dos veces, las dos hacia dentro del hangar.
  // DUDA: la segunda pasada podría ser por otro aro que no se llegó a situar.
  var BR1 = ap('hoop', 'Blue and white ring on a tripod', 10.28, 6.28, 0.33, 0.7, 0.8, 0.8, led('#9fc4ff'));
  // Arco de píxeles led. DUDA: su sitio es lo peor leído (x 13,3 a 14,0; y 3,5 a 6); va en el extremo cercano, que es
  // el que da velocidades creíbles antes y después.
  var GA_YAW = Math.atan2(-0.37, -0.93);
  var GA = ap('hoop', 'Pixel LED arch', 13.3, 4.5, GA_YAW, 0, 1.5, 1.4, led('#bcd6ff', { arch: true, dotted: true }));
  ring('Rope loop at the pixel arch', 14.35, 4.95, 0.6, '#ffffff', 12);
  // Bandera de pluma blanca de 3,3 m: se rodea a derechas. El mástil hace de poste; la tela se puede rozar.
  var FLAG = add('pole', 'Feather flag mast', 6.15, 4.18, 0, 0, { height: 3.3, poleRadius: 0.02, clearance: 1.0 }, led('#e6e8ea', { tube: 0.016 }));
  banner('Feather flag', 6.15, 4.53, 0.6, 0.7, 2.6, N_, '#f4f4f1');
  // Hexágono blanco alto sobre mástil.
  var HEX1 = ap('hexGate', 'High white hexagon', 9.35, 8.05, W_, 1.5, 0.69, 0.6, led('#f4f6ff'));
  // Fila de tres hexágonos sobre mástiles iluminados, delante de las mesas de los pilotos.
  var HEXA = ap('hexGate', 'Hexagon row, first', 3.76, 10.46, N_, 1.4, 0.69, 0.6, led('#ff9fd0', { fade: ['#ffffff', '#ff5fa8'] }));
  var HEXB = ap('hexGate', 'Hexagon row, second', 3.48, 12.59, N_, 1.4, 0.69, 0.6, led('#ff9fd0', { fade: ['#ffffff', '#ff5fa8'] }));
  var HEXC = ap('hexGate', 'Hexagon row, third', 3.62, 14.61, N_, 1.4, 0.69, 0.6, led('#ff9fd0', { fade: ['#ffffff', '#3fe0d0'] }));
  // Postes de led junto a la salida. DUDA: el giro de vuelta hacia los pads los rodea, no se leyó cuáles ni por qué lado.
  ledPole('LED pole by the start', 6.25, 15.74, 0, 1.4, '#3fe0d0', { decor: true });
  ledPole('LED pole by the start', 7.5, 15.77, 0, 1.4, '#3f7bff', { decor: true });
  // Arco blanco grande en el suelo: lo primero tras el despegue y lo último de cada vuelta.
  var BIG = ap('hoop', 'Big white arch', 8.44, 13.47, S_, 0, 1.5, 1.2, led('#dcecff', { arch: true }));
  ring('White rope circle at the big arch', 8.45, 14.75, 1.0, '#ffffff', 18);

  // =====================================================================================
  // LA LÍNEA
  // =====================================================================================
  // Una vuelta, de la línea de cronometraje a ella misma. Cada punto lleva, si se leyó, su segundo del vídeo de a
  // bordo en la vuelta 1 y en la 2; los demás tiempos los reparte smoothTimes(). `tape` se recorre dos veces.
  var tape = [], rows = [], nRow = 0;
  function P(x, y, z) { tape.push({ p: [r(x), r(y), r(z)], t: null }); }
  function T(x, y, z, t1, t2) { tape.push({ p: [r(x), r(y), r(z)], t: (t1 === undefined ? null : [t1, t2]) }); return tape.length - 1; }
  // Pasar por un hueco: entrada en la secuencia y punto de la línea en su centro (o.dz lo sube o lo baja).
  function fly(el, entry, kind, colour, t1, t2, o) {
    o = o || {};
    seq.push({ id: 'sq-' + (seq.length + 1), elementId: el.id, apertureIndex: 0, entry: entry, passSide: null, clearance: null, overridden: true });
    var z = centreZ(el) + (o.dz || 0), at = T(el.position.x, el.position.y, z, t1, t2);
    rows.push({ n: ++nRow, at: at, kind: kind, colour: colour, counted: 'gate', x: el.position.x, y: el.position.y, z: r(z), seq: seq.length - 1, name: el.name, read: t1 !== undefined });
  }
  // Rodear un poste: la línea pasa por (x, y, z) con el poste a `side` del dron. Cómo cuenta el simulador un poste
  // está explicado en mdc/build_track.js (round): el cuadro cuelga del poste hacia donde mira su giro.
  function round(el, x, y, z, side, colour, t1, t2) {
    var dx = x - el.position.x, dy = y - el.position.y, d = Math.sqrt(dx * dx + dy * dy), clr = r(Math.max(0.6, d));
    el.yaw = r(Math.atan2(dy, dx));
    el.dims.clearance = clr;
    seq.push({ id: 'sq-' + (seq.length + 1), elementId: el.id, apertureIndex: null, entry: null, passSide: side === 'right' ? 'left' : 'right', clearance: clr, overridden: true });
    var at = T(x, y, z, t1, t2);
    rows.push({ n: ++nRow, at: at, kind: 'pole', colour: colour, counted: 'pole', x: r(x), y: r(y), z: r(z), seq: seq.length - 1, side: side, name: el.name, read: t1 !== undefined });
  }
  // Un punto con tiempo leído que no es una puerta (un paso por encima, una llegada).
  function mark(name, x, y, z, t1, t2) {
    var at = T(x, y, z, t1, t2);
    rows.push({ n: ++nRow, at: at, kind: 'other', colour: '', counted: 'flyover', x: r(x), y: r(y), z: r(z), seq: null, name: name, read: true });
  }
  // FPVScores, «A Ronda 5»: vueltas de 22,485 y 22,835 s. En el vídeo, la mesa se cruza en 3,65, 26,15 y 48,95.
  var T0 = 3.65, F1 = r(T0 + 22.485), F2 = r(F1 + 22.835);

  fly(G_OVER, 1, 'window', 'none', T0, F1);                                   // 1  sobre la mesa: cronometraje
  P(9.03, 9.05, 1.22); P(9.42, 8.58, 0.98); P(9.98, 8.72, 0.72); P(10.22, 9.3, 0.5); P(9.85, 9.8, 0.4);   // giro de 270 a izquierdas, cayendo
  fly(G_UNDER, 1, 'window', 'none', 4.42, 26.88);                             // 2  bajo la mesa, hacia la pared B
  P(7.6, 9.8, 0.5); P(6.6, 9.3, 0.58); P(6.0, 8.6, 0.5);
  fly(CUBE_F, -1, 'square', 'blue', 5.45, 27.9);                              // 3  cubo, hacia la pared A
  P(5.83, 7.1, 0.43);
  P(5.5, 6.62, 0.5); P(5.15, 6.2, 0.55); P(5.25, 5.7, 0.55); P(5.72, 5.52, 0.55); P(6.15, 5.75, 0.55); P(6.27, 6.25, 0.5); P(6.05, 6.75, 0.45);   // media vuelta al poste
  fly(CUBE_B, 1, 'square', 'blue', 6.58, 29.03);                              // 4  cubo otra vez, hacia las puertas
  P(5.83, 7.9, 0.43);
  P(6.0, 8.8, 0.7); P(6.55, 9.9, 0.8); P(6.5, 11.2, 0.8); P(6.35, 12.1, 0.7); P(5.75, 12.55, 0.55); P(5.1, 12.28, 0.47);   // DUDA: por qué lado de cada poste
  fly(BR2, 1, 'ring', 'blue', 8.32, 30.85);                                   // 5  aro azul bajo, hacia la pared B
  P(3.75, 11.9, 0.6); P(3.35, 11.2, 0.8); P(3.3, 10.3, 0.95); P(3.25, 9.3, 1.0); P(2.5, 8.0, 1.05); P(1.6, 6.9, 1.1);
  mark('Arriving at the lit column', 0.78, 6.2, 1.15, 9.5, 31.95);            // 6
  P(0.5, 5.6, 1.15);
  var CX = 1.06, CR = 0.6;       // las dos vueltas a la columna: un círculo que pasa por el hueco (x 0,46) y por x 1,66
  function arc(a0, a1) { for (var a = a0; a <= a1 + 1e-9; a += 45) P(CX + CR * Math.cos(a * PI / 180), BAY + CR * Math.sin(a * PI / 180), 1.15); }
  fly(G_GAP, 1, 'window', 'none');                                            // 7  entre el cordón y la pared
  arc(225, 315);
  round(CHORD, CX + CR, BAY, 1.15, 'left', 'white');                          // 8  por el lado de la nave
  arc(45, 135);
  fly(G_GAP, 1, 'window', 'none');                                            // 9
  arc(225, 315);
  round(CHORD, CX + CR, BAY, 1.15, 'left', 'white');                          // 10
  arc(45, 135);
  fly(G_GAP, 1, 'window', 'none', 11.8, 34.25);                               // 11 y sale a lo largo de la pared A
  P(0.6, 4.5, 1.12); P(1.15, 4.0, 1.05); P(2.0, 3.3, 1.0); P(2.7, 2.25, 0.93); P(3.12, 1.63, 0.9);
  fly(PR, 1, 'ring', 'pink', 13.02, 35.4);                                    // 12 aro rosa
  P(4.3, 1.2, 0.93); P(5.2, 0.85, 0.97); P(6.3, 0.72, 1.0);
  fly(G_BAN, 1, 'window', 'none');                                            // 13 por detrás de la lona
  P(9.3, 0.72, 1.0); P(10.2, 0.88, 1.12); P(10.7, 1.38, 1.27); P(10.55, 1.92, 1.36);
  fly(GR, 1, 'ring', 'green', 14.65, 36.88);                                  // 14 aro verde, en diagonal hacia los pilotos
  P(9.3, 3.3, 1.45); P(8.0, 4.6, 1.55); P(6.4, 5.3, 1.6); P(4.6, 5.35, 1.62); P(3.4, 5.2, 1.62);
  mark('Over the small white arch', 2.52, 5.05, 1.6, 15.85, 38.25);           // 15 por encima del arco pequeño
  P(1.75, 4.95, 1.25); P(1.3, 4.58, 0.88); P(1.32, 4.05, 0.66); P(1.85, 4.3, 0.6);
  fly(WA, 1, 'arch', 'white', 16.68, 39.02);                                  // 16 y a través, alejándose de la pared B
  P(4.5, 5.38, 0.9); P(6.5, 5.45, 1.0); P(8.5, 5.85, 1.08);
  fly(BR1, 1, 'ring', 'blue', 17.55, 40.12);                                  // 17 aro azul y blanco
  P(11.8, 6.6, 1.0); P(13.2, 6.5, 0.93); P(14.1, 6.0, 0.85); P(14.45, 5.3, 0.78); P(14.1, 4.75, 0.72);   // media vuelta a derechas
  fly(GA, 1, 'arch', 'blue', 18.45, 40.98);                                   // 18 arco de píxeles, hacia la lona
  P(12.0, 4.0, 0.8); P(10.3, 3.4, 0.9); P(8.5, 2.9, 0.9); P(6.9, 2.82, 0.9); P(5.75, 3.05, 0.9);   // entre la lona y la bandera
  round(FLAG, 5.12, 4.0, 0.9, 'right', 'white', 19.4, 42.0);                  // 19 alrededor de la bandera
  P(5.2, 4.75, 0.92); P(5.8, 5.32, 0.97); P(6.8, 5.55, 1.02); P(8.5, 5.85, 1.08);
  fly(BR1, 1, 'ring', 'blue', 20.52, 43.22);                                  // 20 el aro azul y blanco otra vez
  P(11.5, 6.75, 1.25); P(12.15, 7.3, 1.5); P(12.0, 8.0, 1.72); P(11.2, 8.25, 1.8); P(10.2, 8.1, 1.8);   // media vuelta a izquierdas, subiendo
  fly(HEX1, 1, 'hex', 'white', 21.45, 44.25);                                 // 21 hexágono alto, hacia la pared B
  P(8.0, 8.2, 1.8); P(6.5, 8.75, 1.78); P(5.0, 9.1, 1.72); P(4.1, 9.45, 1.7); P(3.78, 9.95, 1.7);
  fly(HEXA, 1, 'hex', 'pink', 22.8, 45.55);                                   // 22
  fly(HEXB, 1, 'hex', 'pink', 23.2, 45.9);                                    // 23
  fly(HEXC, 1, 'hex', 'pink', 23.55, 46.22);                                  // 24
  P(3.85, 16.2, 1.5); P(4.6, 17.5, 1.25); P(6.0, 18.15, 1.08); P(7.4, 17.85, 1.05); P(8.2, 16.9, 1.0); P(8.42, 15.6, 0.8);   // media vuelta a derechas por delante de los pilotos
  fly(BIG, 1, 'arch', 'white', 25.65, 48.5);                                  // 25 arco grande
  P(8.7, 11.6, 1.0);

  // ---- la cuerda roja de led del suelo -----------------------------------------------------------------------------
  // En la pista había una cuerda roja que seguía la línea por el suelo. No se trazó: aquí sigue la línea del modelo
  // (menos las vueltas a la columna), así que es un adorno que además enseña por dónde se va.
  (function () {
    var ps = [];
    tape.forEach(function (c, j) {
      var inLoops = c.p[0] < 1.8 && c.p[1] > 4.2 && c.p[1] < 5.8;
      if (!inLoops && j % 2 === 0) ps.push([c.p[0], c.p[1], 0.015]);
    });
    rope('Red LED rope on the floor', ps, '#ff2a2a', 0.9, 0.02);
  })();

  // ---- del pad a las dos vueltas -----------------------------------------------------------------------------------
  // El despegue se ve en 2,5 s; el arco grande se pasa en 3,15 (antes de que empiece a contar) y la mesa en 3,65.
  var route2 = [], passes = [], passes2 = [];
  function put(x, y, z, t) { route2.push([r(x), r(y), r(z), t === undefined ? null : t]); return route2.length - 1; }
  put(8.0, 17.2, PAD + 0.06, 2.5);
  put(8.08, 16.5, 0.92); put(8.3, 15.0, 0.82);
  put(BIG.position.x, BIG.position.y, centreZ(BIG), 3.15);
  put(8.7, 11.6, 1.0);
  var from = [], lap, j;
  for (lap = 0; lap < 2; lap++) {
    from.push(route2.length);
    for (j = 0; j < tape.length; j++) {
      var c = tape[j], at = put(c.p[0], c.p[1], c.p[2], c.t ? c.t[lap] : undefined);
      rows.forEach(function (w) { if (w.at === j) (lap ? passes2 : passes).push({ n: w.n, i: at, kind: w.kind, colour: w.colour, counted: w.counted, x: w.x, y: w.y, z: w.z, seq: w.seq, side: w.side, name: w.name, read: w.read }); });
    }
  }
  var iFin2 = put(tape[0].p[0], tape[0].p[1], tape[0].p[2], F2);   // tercer cruce de la mesa: fin de la carrera
  put(9.03, 9.05, 1.22, r(F2 + 0.13));
  smoothTimes(route2);
  passes.concat(passes2).forEach(function (w) { w.t = route2[w.i][3]; });
  // La primera vuelta sola (como mdc/tools/route.json): los mismos puntos, hasta poco después de cerrarla.
  var route = route2.slice(0, from[1] + 3).map(function (p) { return p.slice(); });

  // Tiempos de los puntos sin tiempo: velocidad constante entre los que lo tienen, y luego cada uno se mueve para que
  // la velocidad cambie lo menos posible de un tramo al siguiente. Es la de mdc/build_track.js.
  function smoothTimes(route) {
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
  // EL DOCUMENTO
  // =====================================================================================
  var now = '2026-12-24T03:30:00Z';
  var doc = {
    schemaVersion: 3, id: 'trk-mdc26r3a', name: 'MDC 2026 Round 3 - Hangar Lleida-Alguaire', createdUtc: now, modifiedUtc: now, trackClass: 'micro',
    field: { width: FW, depth: FD, gridSize: 0.0254, height: FH, exact: true, room: { wall: PANEL, floor: FLOOR, ceiling: CREAM, bare: true } },
    settings: { tangentScale: 1.1, minCurveRadius: 0.45, samplesPerSegment: 48 },
    branding: { logos: [] },
    race: { laps: 2 },
    rounds: 'mdc26r3',             // las mangas de la prueba, mdc/rounds/mdc26r3/ (mdc/notes/CONTRACT.md, 10): solo tiempos de vuelta
    // De día: la luz entra por la lona y por las puertas, pareja y algo cálida; los led son el único color fuerte.
    ambient: 1.0,
    lights: [
      { x: 7, y: 6, z: 6.5, color: '#fff4d8', intensity: 0.45, range: 16 },
      { x: 7, y: 15, z: 6.5, color: '#fff4d8', intensity: 0.45, range: 16 },
      { x: 20, y: 15, z: 10, color: '#fff4d8', intensity: 0.5, range: 30 },
      { x: 32, y: 15, z: 9, color: '#fff4d8', intensity: 0.4, range: 24 },
      { x: 14, y: 27.5, z: 3.5, color: '#ffffff', intensity: 0.6, range: 12 },   // la puerta abierta
      { x: 29, y: 27.5, z: 3.5, color: '#ffffff', intensity: 0.6, range: 14 },
      { x: 1.4, y: 5.0, z: 2.0, color: '#3f6bff', intensity: 1.2, range: 2.6 }    // la columna iluminada
    ],
    credit: { designer: 'Mini Drone Championship (original course)', series: 'Mini Drone Championship 2026, Round 3', sponsor: '', source: 'Reconstructed from public onboard and visitor videos of the race day', broughtOverBy: '', note: 'Approximate fan reconstruction of the hangar and the lap. First draft: see the generator for what is guessed.' },
    elements: els, sequence: seq
  };
  var hover = [[2.5, 2.75, 0.3, 'on the pad, lifting off']];
  var laps = [
    { lap: 1, start: T0, finish: F1, from: 0, passes: passes, hover: hover },
    { lap: 2, start: F1, finish: F2, from: from[1] - 3, passes: passes2, hover: [], lapOnly: true }
  ];
  // El fantasma del circuito: la línea de referencia, que se corta tal cual (como «line» en mdc/tools/GHOSTS.md). Sus
  // tiempos de paso por cada puerta son los de un piloto en una manga, leídos de su vídeo de a bordo; la línea está
  // dibujada a mano por las puertas y no es la suya. Por eso no lleva su nombre: lo dice la nota (40 letras como mucho).
  var ref = { pilot: 'Reference line', note: 'drawn line, pace of Drwhoop in A Ronda 5', track: doc.id, line: 'mdc-2026-r3-alguaire/tools/route2.json', laps: laps.map(function (L) {
    var o = { start: L.start, finish: L.finish, passes: {} };
    L.passes.forEach(function (w) { o.passes[w.n] = w.t; });
    return o;
  }) };
  return { doc: doc, route: route, passes: passes, hover: hover, looks: [], route2: route2, looks2: [], laps: laps, ref: ref, timing: { t0: T0, f1: F1, f2: F2, liftoff: 2.5 } };
}
