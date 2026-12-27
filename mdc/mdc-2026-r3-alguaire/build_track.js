// Mini Drone Championship 2026, prueba 3: el hangar del aeropuerto de Lleida-Alguaire (3 de octubre de 2026), como
// documento de circuito de whoop de WebFPV. Es la SEGUNDA VERSIÓN: el orden, el sentido y los giros de la vuelta salen
// ahora de las grabaciones de a bordo de varios pilotos de la prueba (once vueltas de tres pilotos, todas iguales).
//
// De dónde sale cada cosa (las lecturas no están en el repositorio; las guarda quien hizo el circuito):
//   - La sala: hangar de 40,7 x 29,8 m (medidas de un pliego público), cubierta de lona amarilla sobre arcos de
//     celosía, seis vanos de 4,97 m en la pared lateral. La pista ocupaba una esquina, unos 17 x 20 m.
//   - Las piezas y su orden: VISTO en las grabaciones de las gafas y de las cámaras de a bordo de tres pilotos, en un
//     vídeo de a bordo público y en fotos de la mañana y de la tarde. Posiciones en planta: las principales, a 0,3 o
//     0,5 m (comprobadas con una foto contra las columnas de la pared); el pórtico de tres huecos, a 0,6 m; el arco de
//     píxeles, a 1 m (DUDA grande). Alturas a 0,2 o 0,3 m. La escala entera puede ir un 8 % larga o corta.
//   - El cronometraje: en el ARCO GRANDE. DEDUCIDO (no se ve ningún aparato): de arco a arco, las vueltas de tres
//     mangas de un piloto duran lo que dice FPVScores con 0,1 s de error.
//   - Los tiempos de paso: los de dos vueltas limpias de entrenamiento de un piloto (33,05 y 33,30 s; la mediana de las
//     vueltas de carrera del día es 33,0 s), leídos de la grabación de sus gafas a 0,1 o 0,2 s.
//   - La línea ENTRE piezas está puesta a mano. La z es estimada en casi todas partes.
//
// Marco del documento: origen en la esquina interior de la pared del fondo (A, y = 0) con la pared lateral (B, x = 0);
// x a lo largo de la pared A, hacia dentro del hangar; y a lo largo de la pared B, hacia las puertas (pared C,
// y = 29,8); z hacia arriba. De pie en los pads mirando a la pared A, la pared B queda a la derecha.
// Giro 0 mira a +x, PI/2 a +y. Una puerta se vuela a favor de su giro cuando entry es +1.
//
// Lo dudoso está marcado con DUDA en el sitio. Lo más flojo: dónde estaba el arco de píxeles, dónde exactamente el
// pórtico de tres huecos y qué hueco punteado toca en cada pasada, si el poste que se rodea tras el tercer hexágono
// es su propio mástil, los postes sueltos (sitio y lado), la altura de las pasadas por la columna, y todo lo que no
// es pista (media nave del fondo, puertas, aviones).
//
// Cada estación de la vuelta es algo que se ve. Cuatro no tienen aro propio y su hueco lo forman piezas que sí están:
// los dos tubos de led de encima de la mesa, las patas de la mesa, el cordón iluminado de la columna con la pared, y
// la lona con la pared A.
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
  var EAVE = 8.0;                // arranque de la cubierta en las paredes laterales. DUDA: entre 8 y 9 m en una foto de la esquina
  var APEX = 12.7;               // cumbrera (mínimo del pliego)
  var FH = 13;                   // techo plano del motor, por encima de la lona dibujada
  var BAY = FD / 6;              // 4,97 m: los vanos de la pared lateral
  var TRUSS = 0.9;               // canto de los pilares de celosía. Leído unos 0,75 m; 0,9 deja pasar un whoop con margen
  var els = [], seq = [], n = 0;
  var r = function (v) { return Math.round(v * 1e4) / 1e4; };
  var WHITE = '#f4f4f1', STEEL = '#8f9498', PANEL = '#cdd1d3', FLOOR = '#b3b5b1', AMBER = '#f0bb2e', GREEN = '#2f7a4d', DARK = '#23262c';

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
    // la lona: translúcida, de un amarillo ámbar vivo con la luz de día detrás
    add('block', 'Roof fabric', (xa + xb) / 2, FD / 2, (za + zb) / 2 - 0.03, 0, { width: r(Lr + 0.08), depth: FD, height: 0.06 },
      { color: AMBER, emissive: '#ffd24a', glow: 1.0, solid: false, tilt: r(Math.atan2(zb - za, xb - xa) * 180 / PI) });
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
  // Las dos placas que se ven desde la pista (letras rojas) y la raya negra pintada que cruza la pista a lo largo de y.
  add('block', 'Floor number plate', 6.5, 16.7, 0, PI, { width: 0.32, depth: 0.22, height: 0.012 }, { look: 'banner', color: '#e8e8e2', text: '4B', textColor: '#c8241c', solid: false });
  add('block', 'Floor number plate', 6.3, 8.7, 0, PI, { width: 0.32, depth: 0.22, height: 0.012 }, { look: 'banner', color: '#e8e8e2', text: '4C', textColor: '#c8241c', solid: false });
  box('Floor painted line', 10.22, 10.28, 0.2, 20.0, 0, 0.01, MARK);   // DUDA: su x, más o menos 0,5 m
  box('Floor parking mark', 5.7, 6.9, 9.0, 9.1, 0, 0.012, MARK);
  box('Floor parking mark', 6.25, 6.35, 9.1, 9.8, 0, 0.012, MARK);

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
  // Los tres pilotos de la manga, sentados justo detrás de los pads y mirando a la pared A.
  [[7.15, 18.3, '#b9b7a8'], [7.95, 18.3, '#5f7466'], [8.75, 18.3, '#3a3d42']].forEach(function (c) { chair(c[0], c[1], S_); person(c[0], c[1], S_, c[2]); });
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
  var PADS_X = 7.95, PADS_Y = 17.2;
  add('startPads', '', PADS_X, PADS_Y, PAD, S_, { pads: 3, spacing: 0.8, padSize: 0.15 }, { color: '#ffffff', fade: ['#3a6bff', '#ff2a3a'], tube: 0.006 });
  add('block', 'LED floor mat', 7.9, 16.5, 0, Math.PI, { width: 2.3, depth: 0.7, height: 0.02 }, { look: 'banner', color: '#15161a', text: 'MINI DRONE', textColor: '#ffd23a', solid: false });
  // Una sola barra encendida, en el borde largo que da a la pared A.
  rope('LED floor mat edge', [[6.75, 16.13, 0.03], [9.05, 16.13, 0.03]], '#ff4a2a', 1.1, 0.03);

  // ---- las piezas, en el orden de la vuelta ----------------------------------------------------------------------
  // Arco blanco grande en el suelo: lo primero tras el despegue, y la LÍNEA DE CRONOMETRAJE de cada vuelta.
  // DUDA: que cronometrara él (no se ve ningún aparato; lo dicen los tiempos). Puede estar hasta 0,4 m más cerca de la pared A.
  var BIG = ap('hoop', 'Big white arch (timing)', 8.44, 13.47, S_, 0, 1.8, 1.35, led('#dcecff', { arch: true }));
  ring('White rope circle at the big arch', 8.44, 14.15, 1.0, '#ffffff', 18);   // los pies del arco pisan su mitad lejana
  box('Power box at the arch foot', 9.3, 9.6, 13.5, 13.7, 0, 0.12, { color: '#17181b', solid: false });
  // Mesa plegable blanca, con el lado largo a lo largo de y, y dos tubos de led de pie encima, uno hacia cada extremo.
  // Se pasa POR ENCIMA de través hacia dentro del hangar, entre los dos tubos; luego un giro de unos 225 grados a
  // izquierdas por el lado del público, y POR DEBAJO de través, de vuelta hacia la pared B y algo hacia la pared A.
  var TABLE = add('table', 'Folding table (flown over, then under)', 8.8, 9.9, 0, N_, { width: 1.8, depth: 0.75, height: 0.75 }, { color: '#f4f4f0' });
  [[9.3, '#3fe0d0'], [10.5, '#7dffb0']].forEach(function (c) {   // DUDA: que estén en el eje de la mesa
    ledPole('LED pole on the table', 8.8, c[0], 0.75, 1.1, c[1], { decor: true });
    for (var a = 0; a < 3; a++) seg('LED pole on the table (tripod foot)', [8.8, c[0], 0.88], [8.8 + 0.13 * Math.cos(a * 2 * PI / 3 + 0.5), c[0] + 0.13 * Math.sin(a * 2 * PI / 3 + 0.5), 0.76], 0.012, { color: DARK });
  });
  var G_OVER = window_('Over the table, between its two LED poles', 8.8, 9.9, E_, 0.8, 1.0, 1.0);
  var G_UNDER = window_('Under the table, between its legs', 8.8, 9.95, W_ + 0.35, 0.06, 1.4, 0.62);
  // Pórtico de tres huecos en fila a lo largo de x, de tubo de led: dos punteados (verde y blanco, cambian de color)
  // y uno azul en el extremo de la pared B, girado unos 18 grados hacia la pared A. Pies: dos trípodes negros de
  // 1,5 m, un poste fino entre los dos huecos punteados y el montante azul del extremo. Cuatro movimientos, todos
  // con giros a derechas: hueco punteado del este hacia la pared A, vuelta por encima de la barra, hueco punteado
  // del oeste hacia la pared A, y el azul hacia las puertas.
  // DUDA: su sitio (más o menos 0,6 m) y cuál de los dos punteados toca en cada pasada.
  var FG_Y = 7.55, FG_H = 1.1;
  var FG_E = ap('gate', 'Frame gate, east dotted opening', 6.975, FG_Y, N_, 0.03, 1.13, FG_H, led('#7dffb0', { dotted: true }));
  var FG_W = ap('gate', 'Frame gate, west dotted opening', 5.825, FG_Y, N_, 0.03, 1.13, FG_H, led('#ffffff', { dotted: true }));
  var FG_B = ap('gate', 'Frame gate, blue opening', 4.725, 7.375, N_ + 0.32, 0.03, 1.05, FG_H, led('#2f6bff'));
  [7.55, 5.25].forEach(function (x) {
    box('Frame gate stand', x - 0.015, x + 0.015, FG_Y - 0.015, FG_Y + 0.015, 0, 1.5, { color: '#17181b' });
    for (var a = 0; a < 3; a++) seg('Frame gate stand (tripod foot)', [x, FG_Y, 0.45], [x + 0.4 * Math.cos(a * 2 * PI / 3 + 0.5), FG_Y + 0.4 * Math.sin(a * 2 * PI / 3 + 0.5), 0.02], 0.02, { color: '#17181b' });
  });
  // Postes de led sueltos entre el pórtico y el aro bajo. DUDA: sitio (0,6 m) y por qué lado se pasa cada uno.
  ledPole('LED pole', 5.6, 10.6, 0, 1.4, '#3fe0d0', { fade: ['#ff5fa8', '#3fe0d0'], decor: true });
  ledPole('LED pole', 6.9, 10.3, 0, 1.4, '#ffffff', { decor: true });
  ledPole('LED pole', 3.12, 8.01, 0, 1.4, '#3f7bff', { decor: true });
  // Aro azul bajo, sobre un pie corto.
  var BR2 = ap('hoop', 'Low blue ring', 4.36, 12.12, W_, 0.25, 0.75, 0.75, led('#3fc8ff'));
  // La columna iluminada: el pilar de celosía del hangar en y = 5 de la pared B, con una tira blanca en el cordón
  // interior. Se rodea dos veces a izquierdas, pasando tres veces entre el cordón y la pared: visto en todas las
  // vueltas de todos los pilotos. DUDA: a qué altura.
  var CHORD = add('pole', 'Lit column chord', TRUSS, BAY, 0, 0, { height: 4.0, poleRadius: 0.03, clearance: 0.75 }, led('#ffffff', { tube: 0.03 }));
  box('Lattice column (inner chord, above the lights)', TRUSS - 0.04, TRUSS + 0.04, BAY - 0.04, BAY + 0.04, 4.0, EAVE, { color: STEEL });
  seg('Lit column (red K)', [TRUSS, BAY - 0.05, 2.2], [0.1, BAY - 0.05, 2.9], 0.04, { color: '#ff2a3a', emissive: '#ff2a3a', glow: 1.2 });
  seg('Lit column (red K)', [TRUSS, BAY - 0.05, 2.2], [0.1, BAY - 0.05, 1.5], 0.04, { color: '#ff2a3a', emissive: '#ff2a3a', glow: 1.2 });
  var G_GAP = window_('Between the lit chord and the wall', 0.46, BAY, S_, 0.3, 0.6, 1.7);
  // Aro rojo anaranjado sobre trípode, junto a la pared A.
  var PR = ap('hoop', 'Orange ring on a tripod', 3.57, 1.49, E_, 0.65, 0.65, 0.65, led('#ff5a24'));
  // Lona negra de 3,0 x 1,9 m sobre bastidor, paralela a la pared A y a 1,4 m de ella: se pasa POR DETRÁS.
  box('Banner frame', 6.31, 9.31, 1.38, 1.43, 0.3, 2.2, { color: '#15161a' });
  banner('Banner lettering', 7.81, 1.44, 1.6, 2.6, 0.5, 0, '#15161a', 'MINI', '#ffd23a');
  banner('Banner lettering', 7.81, 1.44, 0.9, 2.6, 0.65, 0, '#15161a', 'DRONE', '#ff3a3a');
  banner('Banner lettering', 7.81, 1.44, 0.55, 2.6, 0.28, 0, '#15161a', 'CHAMPIONSHIP', '#8fd0ff');
  [6.31, 9.31].forEach(function (x) { box('Banner frame foot', x - 0.03, x + 0.03, 1.1, 1.7, 0, 0.3, { color: '#5a5d61' }); });
  var G_BAN = window_('Behind the banner, between it and the wall', 7.8, 0.72, E_, 0.25, 1.1, 1.5);
  // Aro verde sobre trípode alto, al final de la lona: su borde de arriba queda a la altura del de la lona.
  var GR = ap('hoop', 'Green ring on a tripod', 10.1, 2.34, 3 * PI / 4, 1.2, 0.65, 0.65, led('#7dffb0'));
  // Arco blanco pequeño en el suelo: primero POR ENCIMA, luego giro cerrado a izquierdas y A TRAVÉS.
  var WA = ap('hoop', 'Small white arch', 2.52, 4.89, 0.62, 0, 1.2, 1.2, led('#ffffff', { arch: true }));
  ring('White rope circle', 3.3, 5.45, 0.7, '#ffffff', 14);
  // Aro azul y blanco sobre trípode alto, con el pie en la raya negra del suelo: se pasa UNA vez por vuelta. La
  // primera vez que la línea llega aquí pasa por su lado (el aro queda a la izquierda) camino del arco de píxeles.
  var BR1 = ap('hoop', 'Blue and white ring on a tripod', 10.28, 6.28, 0.2, 1.0, 0.8, 0.8, led('#9fc4ff'));
  // Arco de píxeles led: se pasa primero POR ENCIMA, media vuelta a derechas y A TRAVÉS hacia la lona.
  // DUDA grande: su sitio. Una foto de la mañana lo pone 1,6 m más hacia dentro del hangar (x 13,3; y 4,5); las
  // imágenes de la tarde y lo poco que se tarda de él a la bandera lo quieren aquí. Más o menos 1 m.
  var GA_YAW = Math.atan2(-0.25, -0.97);
  var GA = ap('hoop', 'Pixel LED arch', 12.0, 3.5, GA_YAW, 0, 1.35, 1.4, led('#bcd6ff', { arch: true, dotted: true }));
  ring('Rope loop at the pixel arch', 11.2, 3.7, 0.6, '#ffffff', 12);
  add('block', 'Chequered cloth on the floor', 14.3, 4.2, 0, 0.3, { width: 1.6, depth: 1.0, height: 0.012 }, { color: '#e9e9e4', solid: false });   // DUDA: sitio
  // Bandera de pluma blanca de 3,3 m: se rodea a derechas. El mástil hace de poste; la tela se puede rozar.
  var FLAG = add('pole', 'Feather flag mast', 6.15, 4.18, 0, 0, { height: 3.3, poleRadius: 0.02, clearance: 1.0 }, led('#e6e8ea', { tube: 0.016 }));
  banner('Feather flag', 6.15, 4.53, 0.6, 0.7, 2.6, N_, '#f4f4f1');
  // Panal: cuatro celdas hexagonales de cuerda de led roja, apiladas en zigzag sobre un pie, de la altura de una
  // persona, al lado de la bandera. Adorno: no se pasa. Por la tarde estaba; por la mañana, no.
  // DUDA: su sitio (más o menos 0,7 m).
  (function () {
    var X = 6.2, Y = 6.15, HW = 0.225, HH = 0.26, k, a, ps;
    box('Honeycomb stand', X - 0.015, X + 0.015, Y - 0.015, Y + 0.015, 0, 0.3, { color: '#17181b', solid: false });
    box('Honeycomb stand (foot)', X - 0.2, X + 0.2, Y - 0.2, Y + 0.2, 0, 0.02, { color: '#17181b', solid: false });
    for (k = 0; k < 4; k++) {
      var cy = Y + (k % 2 ? 0.115 : -0.115), cz = 0.25 + HH + k * 0.39;
      ps = [];
      for (a = 0; a <= 6; a++) ps.push([X, cy + HW * Math.sin(a * PI / 3) / Math.sin(PI / 3), cz + HH * Math.cos(a * PI / 3)]);
      rope('Honeycomb', ps, '#ff2a2a', 1.3, 0.025);
    }
  })();
  // Hexágono blanco alto sobre mástil: unas tres alturas de mesa.
  var HEX1 = ap('hexGate', 'High white hexagon', 9.35, 8.05, W_, 1.83, 0.85, 0.74, led('#f4f6ff'));
  // Fila de tres hexágonos sobre mástiles, delante de las mesas de los pilotos. Rojos en las carreras de la tarde.
  var HEXA = ap('hexGate', 'Hexagon row, first', 3.76, 10.46, N_, 1.58, 0.85, 0.74, led('#ff3a30'));
  var HEXB = ap('hexGate', 'Hexagon row, second', 3.48, 12.59, N_, 1.58, 0.85, 0.74, led('#ff3a30'));
  var HEXC = ap('hexGate', 'Hexagon row, third', 3.62, 14.61, N_, 1.58, 0.85, 0.74, led('#ff3a30'));
  // Tras el tercer hexágono, una vuelta entera a derechas a un poste: visto en cuatro pilotos.
  // DUDA: que el poste sea el propio mástil iluminado del hexágono (así se ha puesto) y no otro poste aparte.
  var MAST = add('pole', 'Lit mast of the third hexagon', 3.62, 14.61, 0, 0, { height: 1.55, poleRadius: 0.02, clearance: 0.6 }, led('#b07bff', { tube: 0.028 }));
  // Postes de led sobre trípode plano junto a la salida: el giro final los deja a la derecha. DUDA: sitio (0,6 m).
  [[4.0, 16.0, '#3f7bff'], [6.3, 15.0, '#bff4ff']].forEach(function (c) {
    ledPole('LED pole by the start', c[0], c[1], 0, 1.4, c[2], { decor: true });
    for (var a = 0; a < 3; a++) seg('LED pole by the start (flat foot)', [c[0], c[1], 0.015], [c[0] + 0.3 * Math.cos(a * 2 * PI / 3 + 0.5), c[1] + 0.3 * Math.sin(a * 2 * PI / 3 + 0.5), 0.015], 0.02, { color: '#17181b' });
  });

  // =====================================================================================
  // LA LÍNEA
  // =====================================================================================
  // Una vuelta, del arco grande a él mismo: 29 filas, 24 que cuentan. Cada punto lleva, si se leyó, los segundos tras
  // el cruce del arco en la vuelta 1 y en la 2; los demás tiempos los reparte smoothTimes(). `tape` se recorre dos veces.
  // Vuelta 1 y vuelta 2 son dos vueltas limpias de entrenamiento del mismo piloto: 33,05 y 33,30 s de arco a arco.
  var LIFT = 2.5, T0 = r(LIFT + 1.15), F1 = r(T0 + 33.05), F2 = r(F1 + 33.3);
  var tape = [], rows = [], nRow = 0;
  function P(x, y, z) { tape.push({ p: [r(x), r(y), r(z)], t: null }); }
  function T(x, y, z, a, b) { tape.push({ p: [r(x), r(y), r(z)], t: (a === undefined ? null : [r(T0 + a), r(F1 + b)]) }); return tape.length - 1; }
  // Pasar por un hueco: entrada en la secuencia y punto de la línea en su centro (o.dz lo sube o lo baja).
  function fly(el, entry, kind, colour, a, b, o) {
    o = o || {};
    seq.push({ id: 'sq-' + (seq.length + 1), elementId: el.id, apertureIndex: 0, entry: entry, passSide: null, clearance: null, overridden: true });
    var z = centreZ(el) + (o.dz || 0), at = T(el.position.x, el.position.y, z, a, b);
    rows.push({ n: ++nRow, at: at, kind: kind, colour: colour, counted: 'gate', x: el.position.x, y: el.position.y, z: r(z), seq: seq.length - 1, name: el.name, read: a !== undefined });
  }
  // Rodear un poste: la línea pasa por (x, y, z) con el poste a `side` del dron. Cómo cuenta el simulador un poste
  // está explicado en mdc/build_track.js (round): el cuadro cuelga del poste hacia donde mira su giro.
  function round(el, x, y, z, side, colour, a, b) {
    var dx = x - el.position.x, dy = y - el.position.y, d = Math.sqrt(dx * dx + dy * dy), clr = r(Math.max(0.6, d));
    el.yaw = r(Math.atan2(dy, dx));
    el.dims.clearance = clr;
    seq.push({ id: 'sq-' + (seq.length + 1), elementId: el.id, apertureIndex: null, entry: null, passSide: side === 'right' ? 'left' : 'right', clearance: clr, overridden: true });
    var at = T(x, y, z, a, b);
    rows.push({ n: ++nRow, at: at, kind: 'pole', colour: colour, counted: 'pole', x: r(x), y: r(y), z: r(z), seq: seq.length - 1, side: side, name: el.name, read: a !== undefined });
  }
  // Un punto de la vuelta que no es una puerta (un paso por encima, un giro). No cuenta.
  function mark(name, x, y, z, a, b) {
    var at = T(x, y, z, a, b);
    rows.push({ n: ++nRow, at: at, kind: 'other', colour: '', counted: 'flyover', x: r(x), y: r(y), z: r(z), seq: null, name: name, read: a !== undefined });
  }

  fly(BIG, 1, 'arch', 'white', 0, 0);                                         // 1  arco grande: cronometraje
  P(8.3, 12.3, 0.85); P(8.05, 11.3, 1.05); P(8.05, 10.45, 1.25); P(8.35, 9.98, 1.3);   // gancho por el extremo de la mesa
  fly(G_OVER, 1, 'window', 'none', 1.15, 0.85);                               // 2  sobre la mesa, de través, entre los tubos
  P(9.5, 9.85, 1.2); P(10.1, 10.0, 0.95); P(10.3, 10.4, 0.65); P(9.85, 10.45, 0.45);   // 225 grados a izquierdas, cayendo
  fly(G_UNDER, 1, 'window', 'none', 2.15, 2.1);                               // 3  bajo la mesa
  P(8.1, 9.55, 0.45); P(7.5, 9.0, 0.55); P(7.1, 8.3, 0.6);
  fly(FG_E, -1, 'square', 'green', 3.1, 2.8);                                 // 4  pórtico, hueco punteado del este, hacia la pared A
  P(6.95, 6.95, 0.65); P(6.6, 6.45, 0.85); P(5.95, 6.25, 1.15); P(5.25, 6.5, 1.45); P(4.9, 7.0, 1.6);   // horquilla a derechas, subiendo
  mark('Back over the frame gate', 4.8, 7.42, 1.65);                          // 5  de vuelta por encima de la barra
  P(4.9, 8.0, 1.5); P(5.3, 8.45, 1.2); P(5.75, 8.2, 0.85);
  fly(FG_W, -1, 'square', 'white', 4.8, 4.7);                                 // 6  hueco punteado del oeste, hacia la pared A
  P(5.8, 7.0, 0.6); P(5.5, 6.6, 0.6); P(5.0, 6.55, 0.6); P(4.72, 6.9, 0.58);
  fly(FG_B, 1, 'square', 'blue', 5.7, 6.2);                                   // 7  hueco azul, hacia las puertas
  P(4.8, 8.0, 0.7); P(5.3, 9.0, 0.8); P(6.0, 10.0, 0.85); P(6.45, 11.0, 0.85); P(6.45, 11.9, 0.8); P(6.0, 12.4, 0.7); P(5.2, 12.3, 0.65);   // entre los postes sueltos
  fly(BR2, 1, 'ring', 'blue', 8.25, 8.65);                                    // 8  aro azul bajo, hacia la pared B
  P(3.75, 11.9, 0.7); P(3.3, 11.2, 0.85); P(3.2, 10.3, 0.95); P(3.2, 9.3, 1.0); P(2.5, 8.0, 1.05); P(1.6, 6.9, 1.1); P(0.78, 6.2, 1.15); P(0.5, 5.6, 1.15);
  var CX = 1.06, CR = 0.6;       // las dos vueltas a la columna: un círculo que pasa por el hueco (x 0,46) y por x 1,66
  function arc(a0, a1) { for (var a = a0; a <= a1 + 1e-9; a += 45) P(CX + CR * Math.cos(a * PI / 180), BAY + CR * Math.sin(a * PI / 180), 1.15); }
  fly(G_GAP, 1, 'window', 'none', 9.9, 10.1);                                 // 9  entre el cordón y la pared
  arc(225, 315);
  round(CHORD, CX + CR, BAY, 1.15, 'left', 'white');                          // 10 por el lado de la nave
  arc(45, 135);
  fly(G_GAP, 1, 'window', 'none', 11.5, 11.6);                                // 11
  arc(225, 315);
  round(CHORD, CX + CR, BAY, 1.15, 'left', 'white');                          // 12
  arc(45, 135);
  fly(G_GAP, 1, 'window', 'none', 13.6, 13.6);                                // 13 y sale a lo largo de la pared A
  P(0.6, 4.5, 1.12); P(1.15, 4.0, 1.05); P(2.0, 3.3, 1.0); P(2.7, 2.25, 0.98); P(3.12, 1.63, 0.975);
  fly(PR, 1, 'ring', 'orange', 15.5, 15.15);                                  // 14 aro naranja
  P(4.3, 1.2, 0.97); P(5.2, 0.85, 1.0); P(6.3, 0.72, 1.0);
  fly(G_BAN, 1, 'window', 'none');                                            // 15 por detrás de la lona
  P(9.3, 0.72, 1.0); P(10.2, 0.88, 1.15); P(10.7, 1.38, 1.35); P(10.55, 1.92, 1.47);
  fly(GR, 1, 'ring', 'green', 17.7, 17.1);                                    // 16 aro verde, en diagonal
  P(9.3, 3.3, 1.55); P(8.0, 4.6, 1.6); P(6.6, 5.2, 1.6); P(4.8, 5.3, 1.62); P(3.4, 5.2, 1.62);   // bandera a la izquierda, panal a la derecha
  mark('Over the small white arch', 2.52, 5.05, 1.6, 19.1, 18.6);             // 17 por encima del arco pequeño
  P(1.85, 4.95, 1.3); P(1.45, 4.6, 0.92); P(1.5, 4.15, 0.68); P(1.95, 4.35, 0.6);
  fly(WA, 1, 'arch', 'white', 19.95, 19.4);                                   // 18 y a través, alejándose de la pared B
  P(4.5, 5.25, 0.9); P(6.2, 5.2, 1.0); P(8.5, 5.0, 1.25); P(10.2, 4.6, 1.55); P(11.2, 4.2, 1.8);   // por el lado del aro azul y blanco
  mark('Over the pixel arch', 12.0, 4.0, 1.9);                                // 19 por encima del arco de píxeles
  P(13.1, 4.4, 1.8); P(13.9, 4.6, 1.5); P(14.4, 4.2, 1.15); P(14.05, 3.75, 0.9); P(13.1, 3.65, 0.78);   // media vuelta a derechas, cayendo
  fly(GA, 1, 'arch', 'blue', 22.8, 21.9);                                     // 20 arco de píxeles, hacia la lona
  P(10.8, 3.2, 0.82); P(9.6, 2.95, 0.9); P(8.5, 2.9, 0.9); P(6.9, 2.82, 0.9); P(5.75, 3.05, 0.9);   // por delante de la lona
  round(FLAG, 5.12, 4.0, 0.9, 'right', 'white', 24.0, 23.2);                  // 21 alrededor de la bandera
  P(5.15, 4.75, 0.92); P(5.6, 5.15, 0.97); P(6.6, 5.25, 1.02); P(8.5, 5.7, 1.2);
  fly(BR1, 1, 'ring', 'blue', 25.6, 24.9);                                    // 22 aro azul y blanco
  P(11.4, 6.7, 1.55); P(12.0, 7.25, 1.8); P(11.9, 7.95, 2.05); P(11.2, 8.2, 2.2); P(10.2, 8.1, 2.2);   // media vuelta a izquierdas, subiendo
  fly(HEX1, 1, 'hex', 'white', 27.2, 26.0);                                   // 23 hexágono alto, hacia la pared B
  P(8.0, 8.2, 2.15); P(6.5, 8.75, 2.05); P(5.0, 9.1, 2.0); P(4.1, 9.45, 1.95); P(3.78, 9.95, 1.95);
  fly(HEXA, 1, 'hex', 'red', 28.85, 27.55);                                   // 24
  fly(HEXB, 1, 'hex', 'red', 29.25, 27.95);                                   // 25
  fly(HEXC, 1, 'hex', 'red', 29.7, 28.45);                                    // 26
  // La vuelta entera al mástil, cayendo. El simulador cuenta un poste que va justo detrás de un hueco en su mismo
  // sitio por el lado al que se vuelve, así que la pasada que cuenta es la del lado de dentro del hangar, hacia la
  // pared A; el paso de después por el lado de la pared B, ya hacia las puertas, es una fila con tiempo que no cuenta.
  P(3.8, 15.2, 1.8); P(4.2, 15.35, 1.6); P(4.45, 15.05, 1.42);
  round(MAST, 4.45, 14.61, 1.25, 'right', 'purple');                          // 27 vuelta entera al mástil del tercer hexágono
  P(4.1, 13.95, 1.0); P(3.5, 13.8, 0.9); P(3.1, 14.15, 0.9);
  mark('Under the third hexagon, its mast on the right', 3.02, 14.61, 0.9, 31.2, 30.9);   // 28 otra vez hacia las puertas
  P(3.1, 15.3, 0.95); P(3.4, 16.2, 1.0); P(4.1, 16.7, 1.0);
  mark('Final turn in front of the pilots', 5.3, 16.75, 1.0);                 // 29 media vuelta a derechas ante los pilotos
  P(6.5, 16.5, 1.0); P(7.3, 15.9, 0.95); P(7.9, 15.0, 0.85); P(8.3, 14.2, 0.75);

  // ---- la cuerda roja de led del suelo -----------------------------------------------------------------------------
  // En la pista había una cuerda roja que seguía la línea por el suelo. No se trazó: aquí sigue la línea del modelo
  // (menos las vueltas a la columna), así que es un adorno que además enseña por dónde se va.
  (function () {
    var ps = [];
    tape.forEach(function (c, j) {
      var inLoops = c.p[0] < 1.8 && c.p[1] > 4.2 && c.p[1] < 5.8;
      if (!inLoops) ps.push([c.p[0], c.p[1], 0.015]);
    });
    rope('Red LED rope on the floor', ps, '#ff2a2a', 0.9, 0.02);
  })();

  // ---- del pad a las dos vueltas -----------------------------------------------------------------------------------
  // Del despegue al arco grande, 1,15 s (visto: de 0,9 a 1,4 s). El arco es ya la línea de cronometraje.
  var route2 = [], passes = [], passes2 = [];
  function put(x, y, z, t) { route2.push([r(x), r(y), r(z), t === undefined ? null : t]); return route2.length - 1; }
  put(PADS_X, PADS_Y, PAD + 0.06, LIFT);
  put(8.05, 16.5, 0.95); put(8.3, 15.0, 0.85);
  var from = [], lap, j;
  for (lap = 0; lap < 2; lap++) {
    from.push(route2.length);
    for (j = 0; j < tape.length; j++) {
      var c = tape[j], at = put(c.p[0], c.p[1], c.p[2], c.t ? c.t[lap] : undefined);
      rows.forEach(function (w) { if (w.at === j) (lap ? passes2 : passes).push({ n: w.n, i: at, kind: w.kind, colour: w.colour, counted: w.counted, x: w.x, y: w.y, z: w.z, seq: w.seq, side: w.side, name: w.name, read: w.read }); });
    }
  }
  put(tape[0].p[0], tape[0].p[1], tape[0].p[2], F2);   // tercer cruce del arco grande: fin de la carrera
  put(tape[1].p[0], tape[1].p[1], tape[1].p[2], r(F2 + 0.3));
  var leido = route2.map(function (p) { return p[3] !== null; });
  smoothTimes(route2);
  brakeInTurns(route2, leido);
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

  // smoothTimes() reparte el tiempo entre dos lecturas a velocidad casi constante, y en una horquilla eso pide 6 g. Un
  // whoop frena en las horquillas y corre en las rectas. Aquí, entre cada dos tiempos LEÍDOS (que no se tocan), el
  // tiempo se reparte otra vez: cada tramo tiene un tope de velocidad según lo cerrada que sea la curva en sus
  // extremos (3 g de aceleración lateral), los topes de tramos vecinos no difieren en más de un 35 %, y el resto
  // del camino va a la velocidad única que hace cuadrar el tiempo leído.
  function brakeInTurns(route, fixed) {
    var N = route.length, AMAX = 30, d = [], rad = [], cap = [], i, k;
    var v3 = function (a, b) { return [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; }, ln = function (v) { return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); };
    for (i = 1; i < N; i++) d[i] = Math.max(0.05, ln(v3(route[i - 1], route[i])));
    rad[0] = rad[N - 1] = 1e9;
    for (i = 1; i < N - 1; i++) {
      var u = v3(route[i - 1], route[i]), w = v3(route[i], route[i + 1]), c = v3(route[i - 1], route[i + 1]);
      var cr = ln([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]);
      rad[i] = cr < 1e-6 ? 1e9 : ln(u) * ln(w) * ln(c) / (2 * cr);
    }
    for (i = 1; i < N; i++) cap[i] = Math.max(1.6, Math.min(12, Math.sqrt(AMAX * Math.min(rad[i - 1], rad[i]))));
    for (k = 0; k < 6; k++) for (i = 1; i < N; i++) {
      if (i > 1) cap[i] = Math.min(cap[i], cap[i - 1] * 1.35);
      if (i < N - 1) cap[i] = Math.min(cap[i], cap[i + 1] * 1.35);
    }
    for (var a = 0; a < N - 1;) {
      var b = a + 1;
      while (!fixed[b]) b++;
      var Dt = route[b][3] - route[a][3], need = function (V) { var q = 0; for (var j = a + 1; j <= b; j++) q += d[j] / Math.min(cap[j], V); return q; };
      var lo = 0.2, hi = 1e6;
      if (need(hi) < Dt) { for (k = 0; k < 60; k++) { var mid = Math.sqrt(lo * hi); if (need(mid) > Dt) lo = mid; else hi = mid; } }
      var tot = need(hi), acc = 0;
      for (i = a + 1; i < b; i++) { acc += d[i] / Math.min(cap[i], hi); route[i][3] = Math.round((route[a][3] + Dt * acc / tot) * 1000) / 1000; }
      a = b;
    }
    for (i = 1; i < N; i++) if (!(route[i][3] > route[i - 1][3])) throw new Error('route time not increasing at point ' + i);
  }

  // =====================================================================================
  // EL DOCUMENTO
  // =====================================================================================
  var now = '2026-12-27T04:00:00Z';
  var doc = {
    schemaVersion: 3, id: 'trk-mdc26r3a', name: 'MDC 2026 Round 3 - Hangar Lleida-Alguaire', createdUtc: now, modifiedUtc: now, trackClass: 'micro',
    field: { width: FW, depth: FD, gridSize: 0.0254, height: FH, exact: true, room: { wall: PANEL, floor: FLOOR, ceiling: AMBER, bare: true } },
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
    credit: { designer: 'Mini Drone Championship (original course)', series: 'Mini Drone Championship 2026, Round 3', sponsor: '', source: 'Reconstructed from pilots\' own onboard recordings, photos and visitor videos of the race day', broughtOverBy: '', note: 'Approximate fan reconstruction of the hangar and the lap. Second draft: order and directions are as flown; see the generator for what is guessed.' },
    elements: els, sequence: seq
  };
  var hover = [[LIFT, LIFT + 0.25, 0.3, 'on the pad, lifting off']];
  var laps = [
    { lap: 1, start: T0, finish: F1, from: 0, passes: passes, hover: hover },
    { lap: 2, start: F1, finish: F2, from: from[1] - 3, passes: passes2, hover: [], lapOnly: true }
  ];
  // El fantasma del circuito: la línea de referencia, que se corta tal cual (como «line» en mdc/tools/GHOSTS.md). Sus
  // tiempos de paso por cada pieza son los de dos vueltas limpias de entrenamiento de un piloto, leídos de la grabación
  // de sus gafas; la línea está dibujada a mano y no es la suya. Por eso no lleva su nombre (nota: 40 letras como mucho).
  var ref = { pilot: 'Reference line', note: 'drawn line, pace of a 33 s practice lap', track: doc.id, line: 'mdc-2026-r3-alguaire/tools/route2.json', laps: laps.map(function (L) {
    var o = { start: L.start, finish: L.finish, passes: {} };
    L.passes.forEach(function (w) { o.passes[w.n] = w.t; });
    return o;
  }) };
  return { doc: doc, route: route, passes: passes, hover: hover, looks: [], route2: route2, looks2: [], laps: laps, ref: ref, timing: { t0: T0, f1: F1, f2: F2, liftoff: LIFT } };
}
