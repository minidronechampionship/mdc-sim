// La nave de Drift Monkeys BCN (Palau-solità i Plegamans), donde se corrieron las pruebas 1 y 2 de la Mini Drone
// Championship 2026: la sala que comparten los dos circuitos, como piezas de un documento de circuito de WebFPV.
// Es una PRIMERA VERSIÓN: una nave reconocible, no un plano.
//
// De dónde sale (las lecturas no están en el repositorio; las guarda quien hizo el circuito):
//   - La planta: unos 28,5 x 20,5 m por dentro, medida sobre un mapa (más o menos 1,5 m; no está confirmado qué
//     módulo del edificio es).
//   - Todo lo demás, a ojo, de vídeos públicos de la nave: cubierta a dos aguas con la cumbrera a lo largo, cinco
//     cerchas blancas de celosía, alero (ver EAVE abajo: 6,5 m a ojo al principio; 5,7 más o menos 0,5 medido después
//     sobre dos vistas, una con gente de pie junto a la pared y otra fija de la nave entera), paredes, tarima,
//     cuarto blanco, persiana, mural, lonas y el circuito de drift del suelo. DUDA marca lo más flojo en su sitio.
//
// Marco del documento: origen en la esquina del suelo de la pared del mural (testero B, x = 0) con la pared de la
// tarima (y = 0); x a lo largo de la nave hasta el testero de la persiana (A, x = 28,5); y a lo ancho hasta la pared
// larga del otro lado (y = 20,5); z hacia arriba. Mirando hacia +x, la tarima queda a la derecha.
// Giro 0 mira a +x, PI/2 a +y.
//
// JS llano, sin imports ni exports, como mdc/build_track.js: no es un módulo, es texto que se evalúa. El
// regenerar.cjs de cada prueba lo lee y lo pone DELANTE de su generador:
//   const src = leer('mdc/driftmonkeys/hall.js') + '\n' + leer('<prueba>/build_track.js');
//   const build = () => (0, eval)(src + '\n;buildMdcR2();');
// (ejemplo entero: mdc/mdc-2026-r2-driftmonkeys/tools/regenerar.cjs). Da cuatro funciones:
//
//   dmKit() -> las herramientas con las que se escribe un circuito (las de mdc/build_track.js, que allí son
//     internas de buildMdc y no se pueden importar): { els, seq, add, box, seg, rope, ring, banner, tbl, chair,
//     person, led, ap, window_, ledPole, centreZ, r, ext }. Cada llamada da un juego nuevo, con su lista de piezas.
//   dmHall(kit, { night, eave }) -> añade la nave a kit.els y devuelve lo que el circuito necesita de ella:
//     { FW, FD, EAVE, RIDGE, FH, TRUSS_X, roofZ(y), hang(nombre, x, y, z), field, ambient, lights, islands }
//     field, ambient y lights van tal cual al documento (el circuito puede añadir luces hasta 12 en total).
//     night: false = la nave de día con sus tubos encendidos (prueba 1); true = luces apagadas y baño azul violeta
//     (prueba 2). Las piezas son las mismas; cambia lo que está encendido.
//     eave: la altura del alero. Sin decirla son 6,5 m, la primera estimación, para no mover el circuito de la
//     prueba 1 mientras no se rehaga; la medida buena es 5,7 (la que usa la prueba 2), y la cumbrera va 2,5 m más
//     arriba. Cuando la prueba 1 pase a los aros de dmHung, debe pedir también 5,7 y este valor por defecto sobra.
//   dmHung(hall) -> los aros que cuelgan de la cubierta, como datos llanos: { ring, list: [{ id, group, kind, x, y,
//     z, face, d, ... }] }. Son de la nave y no se mueven de una prueba a otra (cuesta moverlos): cada prueba vuela
//     unos y deja otros de adorno. Sitios, alturas y tamaño salen de la vista fija de la nave entera (ver la tabla).
//   dmHungDraw(kit, hall, { colour, yaw, flown, skip }) -> los dibuja todos, con sus barras y cintas, y devuelve
//     { id: pieza }. colour[id] y yaw[id] (hacia dónde se vuela en esta prueba) son de cada prueba; flown[id] = true
//     en los que cuentan en la vuelta (los demás salen como adorno); skip[id] = true no dibuja ese.
//
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
function dmKit() {
  var PI = Math.PI, els = [], seq = [], n = 0;
  var r = function (v) { return Math.round(v * 1e4) / 1e4; };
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
    return add('block', name, (x0 + x1) / 2, (y0 + y1) / 2, z0, 0, { width: r(x1 - x0), depth: r(y1 - y0), height: r(z1 - z0) }, ext({ color: '#f4f4f1' }, extra));
  }
  // Una barra fina, solo dibujada, de a a b ([x, y, z], z = su eje). Las inclinadas usan `tilt` (CONTRACT.md, 7).
  function seg(name, a, b, th, extra) {
    var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], hz = Math.sqrt(dx * dx + dy * dy), L = Math.sqrt(hz * hz + dz * dz);
    if (hz < 0.03) return box(name, a[0] - th / 2, a[0] + th / 2, a[1] - th / 2, a[1] + th / 2, Math.min(a[2], b[2]), Math.max(a[2], b[2]), ext({ solid: false }, extra));
    var e = ext({ solid: false }, extra), tl = Math.atan2(dz, hz) * 180 / PI;
    if (Math.abs(tl) > 0.5) e.tilt = r(tl);
    return add('block', name, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - th / 2, Math.atan2(dy, dx), { width: r(L + th), depth: th, height: th }, e);
  }
  // Una cuerda de led por sus puntos.
  function rope(name, ps, colour, glow, th) {
    for (var q = 0; q + 1 < ps.length; q++) seg(name, ps[q], ps[q + 1], th || 0.025, { color: colour, emissive: colour, glow: glow || 1.2 });
  }
  // Un círculo de cuerda en el suelo.
  function ring(name, cx, cy, rad, colour, nseg, glow) {
    var ps = [], q;
    for (q = 0; q <= nseg; q++) ps.push([cx + rad * Math.cos(2 * PI * q / nseg), cy + rad * Math.sin(2 * PI * q / nseg), 0.02]);
    rope(name, ps, colour, glow || 1.0, 0.025);
  }
  // Tela o panel con letras (CONTRACT.md, 6b). Solo letras lisas: nada de logotipos.
  function banner(name, x, y, z0, len, h, yaw, cloth, text, ink, extra) {
    var e = { look: 'banner', color: cloth, solid: false };
    if (text) { e.text = text; e.textColor = ink || '#ffffff'; }
    return add('block', name, x, y, z0, yaw, { width: r(len), depth: 0.03, height: r(h) }, ext(e, extra));
  }
  function tbl(x, y, yaw, long, color, z) { return add('table', 'Folding table', x, y, z || 0, yaw || 0, { width: long || 1.8, depth: 0.75, height: 0.75 }, { color: color || '#f1f1ee' }); }
  function chair(x, y, yaw, color, z) { return add('chair', 'Chair', x, y, z || 0, yaw || 0, { width: 0.45, depth: 0.45, height: 0.85 }, { color: color || '#3a3d42' }); }
  // Una persona sentada (solo dibujada). yaw = hacia dónde mira; z = el suelo sobre el que está la silla.
  function person(x, y, yaw, shirt, z) {
    z = z || 0;
    add('block', 'Seated person (legs)', x + 0.18 * Math.cos(yaw), y + 0.18 * Math.sin(yaw), z + 0.42, yaw, { width: 0.45, depth: 0.36, height: 0.14 }, { color: '#3a3f4a', solid: false });
    add('block', 'Seated person (body)', x, y, z + 0.5, yaw, { width: 0.24, depth: 0.42, height: 0.58 }, { color: shirt || '#8b8f84', solid: false });
    add('block', 'Seated person (head)', x, y, z + 1.1, yaw, { width: 0.2, depth: 0.2, height: 0.22 }, { color: '#c9a184', solid: false });
  }
  function led(c, extra) { return ext({ color: c, tube: 0.022 }, extra); }
  // Una pieza con hueco. sill = borde de abajo del hueco sobre el suelo.
  function ap(type, name, x, y, yaw, sill, w, h, extra) {
    return add(type, name, x, y, 0, yaw, { levels: 1, sillH: r(sill), clearW: r(w), clearH: r(h), levelPitch: r(h + 0.04) }, extra);
  }
  // Un hueco que cuenta y no se dibuja: por dónde se pasó donde no había aro.
  function window_(name, x, y, yaw, sill, w, h) { return ap('gate', name, x, y, yaw, sill, w, h, { unbuilt: true }); }
  function ledPole(name, x, y, z, h, c, extra) {
    return add('pole', name, x, y, z, 0, { height: h, poleRadius: 0.02, clearance: 0.4 }, led(c, ext({ tube: 0.028 }, extra)));
  }
  function centreZ(el) { return el.position.z + el.dims.sillH + el.dims.clearH / 2; }
  return { els: els, seq: seq, add: add, box: box, seg: seg, rope: rope, ring: ring, banner: banner, tbl: tbl, chair: chair, person: person, led: led, ap: ap, window_: window_, ledPole: ledPole, centreZ: centreZ, r: r, ext: ext };
}

function dmHall(kit, opts) {
  opts = opts || {};
  var night = !!opts.night;
  var PI = Math.PI, N_ = PI / 2, S_ = -PI / 2;
  var add = kit.add, box = kit.box, seg = kit.seg, banner = kit.banner, tbl = kit.tbl, chair = kit.chair, r = kit.r, ext = kit.ext;
  var FW = 28.5, FD = 20.5;      // por dentro, del mapa. DUDA: más o menos 1,5 m
  var EAVE = opts.eave || 6.5;   // alero. Medido sobre dos vistas: 5,7 (5,2 a 6,2). 6,5 es la primera estimación, a ojo
  var RIDGE = EAVE + 2.5;        // cumbrera, a media anchura y a lo largo de x
  var FH = 9.3;                  // techo plano del motor, por encima de la cubierta dibujada
  var TRUSS_X = [4.75, 9.5, 14.25, 19.0, 23.75];   // cinco cerchas entre los testeros. DUDA: pueden ser cuatro o seis
  var WHITE = '#f1f0ea', BLACK = '#17181b', GREYA = '#4b4f55', FLOOR = '#9b9d9a', ROOF = '#34373d', STEEL = '#eceff0';
  var GREEN = '#3f8f4c', KERB_R = '#c8322c', KERB_W = '#ecece6';
  var FLOOR_NIGHT = '#3a3c48';   // de noche el suelo se ve oscuro y neutro: más oscuro, para que los focos de color no lo pinten
  function roofZ(y) { return EAVE + (RIDGE - EAVE) * (1 - Math.abs(y - FD / 2) / (FD / 2)); }
  var q, k;

  // ---- la cubierta: dos faldones oscuros, lucernarios a lo largo y filas de tubos led ------------------------------
  var SLOPE = Math.atan2(RIDGE - EAVE, FD / 2) * 180 / PI, LSL = Math.sqrt(Math.pow(FD / 2, 2) + Math.pow(RIDGE - EAVE, 2));
  [[0, 1], [1, -1]].forEach(function (s) {
    var y0 = s[0] ? FD / 2 : 0, y1 = y0 + FD / 2, ym = (y0 + y1) / 2;
    // el faldón: una losa inclinada, solo dibujada (lo macizo es el techo plano de la sala, por encima)
    add('block', 'Roof sheeting', FW / 2, ym, roofZ(ym) - 0.03 + 0.05, N_, { width: r(LSL + 0.1), depth: FW, height: 0.06 }, { color: ROOF, solid: false, tilt: r(s[1] * SLOPE) });
    // dos lucernarios por faldón: claros de día, casi negros de noche
    [0.3, 0.68].forEach(function (u) {
      var ya = y0 + (FD / 2) * (u - 0.07), yb = y0 + (FD / 2) * (u + 0.07);
      var sky = night ? { color: '#23233a', solid: false } : { color: '#dfe7ee', emissive: '#eef4fa', glow: 0.9, solid: false };
      add('block', 'Skylight strip', FW / 2, (ya + yb) / 2, roofZ((ya + yb) / 2) - 0.07, N_, { width: r((yb - ya) / Math.cos(SLOPE * PI / 180)), depth: r(FW - 0.6), height: 0.03 }, ext(sky, { tilt: r(s[1] * SLOPE) }));
    });
  });
  // tubos led bajo la cubierta, en cuatro filas a lo largo: encendidos de día, apagados de noche
  [3.6, 7.6, 12.9, 16.9].forEach(function (y) {
    for (k = 0; k <= TRUSS_X.length; k++) {
      var xa = (k ? TRUSS_X[k - 1] : 0) + 0.9, xb = (k < TRUSS_X.length ? TRUSS_X[k] : FW) - 0.9;
      box('LED tube light', xa, xb, y - 0.04, y + 0.04, roofZ(y) - 0.34, roofZ(y) - 0.28, night ? { color: '#3a3c44', solid: false } : { color: '#ffffff', emissive: '#ffffff', glow: 1.4, solid: false });
    }
  });
  // las cerchas: cordón inferior horizontal (macizo: de él cuelgan cosas), cordones superiores, montantes y diagonales
  var POSTS = 10, TW = { color: STEEL };
  TRUSS_X.forEach(function (x) {
    box('Roof truss (bottom chord)', x - 0.05, x + 0.05, 0, FD, EAVE - 0.1, EAVE, TW);
    seg('Roof truss (top chord)', [x, 0, EAVE + 0.02], [x, FD / 2, RIDGE - 0.1], 0.1, TW);
    seg('Roof truss (top chord)', [x, FD / 2, RIDGE - 0.1], [x, FD, EAVE + 0.02], 0.1, TW);
    for (q = 1; q < POSTS; q++) {
      var y = FD * q / POSTS, top = roofZ(y) - 0.12;
      seg('Roof truss (post)', [x, y, EAVE], [x, y, top], 0.06, TW);
      if (q === POSTS / 2) continue;
      var yn = q < POSTS / 2 ? y + FD / POSTS : y - FD / POSTS;   // diagonales hacia la cumbrera
      seg('Roof truss (diagonal)', [x, y, EAVE], [x, yn, roofZ(yn) - 0.12], 0.05, TW);
    }
  });
  // correas a lo largo, sobre las cerchas
  [2.05, 6.15, 14.35, 18.45].forEach(function (y) { box('Roof purlin', 0.05, FW - 0.05, y - 0.04, y + 0.04, roofZ(y) - 0.14, roofZ(y) - 0.06, { color: '#55585e', solid: false }); });
  // Algo colgado de la cubierta: una cinta fina desde (x, y, z) hasta el cordón de la cercha si cae bajo una, o hasta
  // el faldón si no. Solo dibujada.
  function hang(name, x, y, z, colour) {
    var under = TRUSS_X.some(function (tx) { return Math.abs(tx - x) < 0.08; });
    return seg(name, [x, y, z], [x, y, under ? EAVE - 0.1 : roofZ(y) - 0.05], 0.015, { color: colour || '#2a2c30' });
  }

  // ---- pared de la tarima (y = 0): blanca con pilastras, zócalo negro y lonas -------------------------------------
  box('Wall base band', 0, 24.0, 0, 0.02, 0, 1.7, { color: BLACK, solid: false });
  [0.12].concat(TRUSS_X).concat([FW - 0.12]).forEach(function (x) { box('Wall pilaster', x - 0.12, x + 0.12, 0, 0.1, 0, EAVE, { color: WHITE }); });
  // Lonas, del testero A al B. Lisas menos la grande, que lleva sus letras. DUDA: sitios a ojo.
  banner('Framed poster', 22.3, 0.04, 2.6, 0.9, 1.2, 0, '#1b1c1f');
  banner('Wall banner', 20.6, 0.04, 2.9, 1.3, 0.8, 0, '#e9c61f');
  banner('Wall banner', 18.4, 0.04, 2.9, 1.6, 0.9, 0, '#b3221f');
  banner('Big wall banner', 15.0, 0.04, 3.0, 4.0, 1.3, 0, '#1f4fb0', 'RC FUEL', '#f4c81e');
  banner('Vertical wall banner', 11.9, 0.04, 2.2, 0.8, 2.4, 0, '#17181b');
  banner('Wall banner', 10.6, 0.04, 3.0, 0.9, 0.6, 0, '#e9c61f');
  box('Doorway with a curtain', 8.6, 9.5, 0, 0.03, 0.5, 2.6, { color: '#7a1a1c', solid: false });   // sobre la tarima
  banner('Wall banner', 7.0, 0.04, 2.8, 1.5, 0.9, 0, '#1f4fb0');
  banner('Wall banner', 4.9, 0.04, 2.8, 1.4, 0.9, 0, '#d8a51c');
  banner('Wall banner', 2.6, 0.04, 2.8, 1.3, 0.9, 0, '#b3221f');
  // La tarima de los pilotos de coches: negra, 0,5 m de alto y 3 de fondo, con baranda de cinta, mesas naranjas y
  // sillas blancas; lonas de colores en su frente (lisas). En las carreras de drones se sienta ahí el público.
  var PX0 = 3, PX1 = 19, PD = 3, PH = 0.5;
  box('Drivers platform', PX0, PX1, 0, PD, 0, PH, { color: '#1c1d20' });
  ['#1d2f6b', '#f1f1ee', '#b3221f', '#f1f1ee', '#17181b', '#e9c61f', '#1d2f6b', '#b3221f'].forEach(function (c, j) {
    banner('Platform front banner', PX0 + 1 + j * 2, PD + 0.02, 0.03, 1.8, 0.44, 0, c);
  });
  for (q = 0; q <= 8; q++) box('Platform rail post', PX0 + q * 2 - 0.02, PX0 + q * 2 + 0.02, PD - 0.08, PD - 0.04, PH, PH + 1.0, { color: '#6d7175', solid: false });
  for (q = 0; q < 16; q++) box('Platform tape rail', PX0 + q, PX0 + q + 1, PD - 0.07, PD - 0.05, PH + 0.92, PH + 0.98, { color: q % 2 ? KERB_W : KERB_R, solid: false });
  [5.0, 8.0, 11.0, 14.0, 17.0].forEach(function (x) {
    tbl(x, 1.9, 0, 1.8, '#e2772b', PH);
    chair(x - 0.45, 1.15, N_, '#eceae2', PH);
    chair(x + 0.45, 1.15, N_, '#eceae2', PH);
  });
  box('Platform steps', PX1, PX1 + 0.5, 0.4, 2.4, 0, 0.25, { color: '#8a6a45' });
  box('Wooden bench', PX1 + 0.6, PX1 + 1.0, 0.2, 2.0, 0, 0.45, { color: '#8a6a45' });

  // ---- testero A (x = 28,5): gris oscuro, persiana, ventanas de cuadrícula, cuarto blanco -------------------------
  box('End wall (dark grey)', FW - 0.02, FW, 0, FD, 0, FH, { color: GREYA, solid: false });
  // Persiana gris de unos 4 x 4 m. DUDA: su sitio a lo ancho.
  box('Roller door', FW - 0.05, FW - 0.02, 11.5, 15.5, 0, 4.0, { color: '#8b8f93', solid: false });
  for (q = 1; q < 10; q++) box('Roller door slat', FW - 0.06, FW - 0.05, 11.5, 15.5, q * 0.4 - 0.01, q * 0.4 + 0.01, { color: '#6e7276', solid: false });
  [[3.6, 7.4], [16.6, 19.9]].forEach(function (w) {
    box('Grid window', FW - 0.05, FW - 0.03, w[0], w[1], 3.6, 5.2, night ? { color: '#151826', solid: false } : { look: 'window', color: '#dfe9f2', solid: false });
  });
  // El cuarto blanco de la esquina, con cajas y una escalera encima.
  var BX0 = 24.0, BY1 = 3.0, BH = 2.6;
  box('White box room', BX0, FW, 0, BY1, 0, BH, { color: '#f4f4f1' });
  box('Box room door', 25.4, 26.3, BY1, BY1 + 0.02, 0, 2.05, { color: '#3a3d42', solid: false });
  box('Cardboard box', 25.0, 25.6, 0.6, 1.2, BH, BH + 0.45, { color: '#b08a58', solid: false });
  box('Cardboard box', 25.8, 26.5, 0.5, 1.1, BH, BH + 0.35, { color: '#a47c4c', solid: false });
  box('Cardboard box', 27.0, 27.6, 1.4, 2.0, BH, BH + 0.5, { color: '#b08a58', solid: false });
  box('Ladder (lying)', 24.6, 27.4, 2.3, 2.7, BH, BH + 0.08, { color: '#b9bec1', solid: false });
  box('Red post', 23.7, 23.8, 3.15, 3.25, 0, 2.2, { color: '#c8322c' });   // no se sabe para qué es
  // Control de carrera y zona de boxes del drift, sobre suelo más oscuro, delante del cuarto.
  box('Pit zone floor', 20.0, 23.6, 0.3, 2.9, 0, 0.012, { color: '#6f7174', solid: false });
  [20.9, 22.7].forEach(function (x) {
    tbl(x, 1.3, 0, 1.6);
    add('block', 'Race control screen', x, 1.2, 0.78, 0, { width: 0.6, depth: 0.03, height: 0.38 }, { look: 'screen', color: '#14161a', emissive: '#6fa8ff', glow: 0.8, solid: false });
    chair(x, 0.6, N_);
  });
  // Mesas de boxes con lonas negras y amarillas y una estantería, hacia la esquina de la otra pared.
  [16.6, 18.4].forEach(function (y, j) {
    tbl(26.6, y, N_, 1.6);
    banner('Pit table cloth', 26.2, y, 0.05, 1.6, 0.68, N_, j ? '#e9c61f' : '#17181b');
  });
  box('Shelving', FW - 0.5, FW - 0.05, 16.0, 19.6, 0, 2.0, { color: '#74787c' });

  // ---- pared larga del otro lado (y = 20,5) ------------------------------------------------------------------------
  box('Wall base band', 0, 14.25, FD - 0.02, FD, 0, 2.2, { color: BLACK, solid: false });
  banner('Big red wall banner', 7.0, FD - 0.04, 0.4, 6.0, 1.5, 0, '#b3221f');
  banner('White wall banner', 7.0, FD - 0.04, 2.5, 3.2, 0.9, 0, '#f1f1ee', 'RCD', '#17181b');
  box('Tall black wall panel', 16.5, 24.5, FD - 0.03, FD, 0, 4.0, { color: BLACK, solid: false });
  // maquetas de edificios, amarillas y blancas, al pie del panel
  [[16.9, 0.9, 0.7, '#e9c61f'], [18.1, 0.7, 1.0, '#f1f1ee'], [19.2, 1.0, 0.6, '#f1f1ee'], [20.6, 0.8, 0.9, '#e9c61f'], [21.8, 0.9, 0.55, '#f1f1ee'], [23.1, 0.8, 0.8, '#e9c61f']].forEach(function (m) {
    box('Scale model building', m[0], m[0] + m[1], FD - 0.75, FD - 0.15, 0, m[2], { color: m[3] });
    box('Scale model roof', m[0] - 0.03, m[0] + m[1] + 0.03, FD - 0.78, FD - 0.12, m[2], m[2] + 0.05, { color: '#5a5d61', solid: false });
  });

  // ---- testero B (x = 0): blanco con zócalo negro y el mural -------------------------------------------------------
  box('Wall base band', 0, 0.02, 0, FD, 0, 1.6, { color: BLACK, solid: false });
  // El mural: solo las letras del nombre. El dibujo de la pared (una cara pintada) no se reproduce ni se sustituye
  // por otro: nada de ilustraciones, solo letras lisas. DUDA: su sitio a lo ancho (y 10, más o menos 1,5).
  var MY = 10.0;
  banner('Mural lettering', 0.04, MY, 4.05, 3.4, 0.6, N_, '#f1f0ea', 'DRIFT MONKEYS', '#17181b', { fill: true });
  box('Wall bracket', 0, 0.06, MY - 0.6, MY - 0.52, 5.1, 5.9, { color: BLACK, solid: false });
  box('Wall bracket', 0, 0.06, MY + 0.52, MY + 0.6, 5.1, 5.9, { color: BLACK, solid: false });
  box('Wall bracket', 0, 0.06, MY - 0.6, MY + 0.6, 5.46, 5.54, { color: BLACK, solid: false });
  banner('Small wall banner', 0.04, 6.6, 1.9, 1.0, 0.7, N_, '#d8a51c');
  banner('Framed poster', 0.04, 12.6, 1.8, 0.7, 1.0, N_, '#1f4fb0');
  banner('Framed poster', 0.04, 13.6, 1.8, 0.7, 1.0, N_, '#b3221f');
  banner('Framed poster', 0.04, 14.6, 1.8, 0.7, 1.0, N_, '#e2772b');
  banner('White board', 0.04, 16.2, 1.5, 1.4, 1.0, N_, '#f6f6f3');
  box('Model garage', 0.1, 0.9, 17.2, 18.4, 0, 0.6, { color: '#f1f1ee' });
  banner('Vertical wall banner', 0.04, 19.3, 1.2, 0.8, 2.6, N_, '#17181b');

  // ---- el suelo: el circuito de drift (islas de moqueta verde con bordillo rojo y blanco, líneas, montículos) -------
  // DUDA: formas y sitios muy aproximados. Todo plano y solo dibujado: la pista de drones va por encima.
  var islands = [
    { name: 'central', x: 14.5, y: 9.6, rx: 4.2, ry: 1.5 },
    { name: 'end A', x: 20.5, y: 11.6, rx: 2.3, ry: 1.9 },
    { name: 'end B', x: 7.6, y: 16.9, rx: 1.5, ry: 1.5 }
  ];
  islands.forEach(function (I) {
    var STR = 7, j;
    for (j = 0; j < STR; j++) {   // una elipse en tiras
      var v = -1 + (2 * j + 1) / STR, half = I.rx * Math.sqrt(1 - v * v);
      box('Drift track island (carpet)', I.x - half, I.x + half, I.y + I.ry * (v - 1 / STR), I.y + I.ry * (v + 1 / STR), 0, 0.012, { color: GREEN, solid: false });
    }
    var NK = Math.max(16, Math.round(2 * (I.rx + I.ry) * 2.2));
    for (j = 0; j < NK; j++) {
      var b0 = 2 * PI * j / NK, b1 = 2 * PI * (j + 1) / NK;
      seg('Drift track kerb', [I.x + (I.rx + 0.06) * Math.cos(b0), I.y + (I.ry + 0.06) * Math.sin(b0), 0.03], [I.x + (I.rx + 0.06) * Math.cos(b1), I.y + (I.ry + 0.06) * Math.sin(b1), 0.03], 0.06, { color: j % 2 ? KERB_W : KERB_R });
    }
  });
  // la calzada: una doble línea blanca alrededor de todo, con las esquinas redondeadas
  [0, 0.35].forEach(function (inset) {
    var x0 = 2.2 + inset, x1 = 25.6 - inset, y0 = 4.0 + inset, y1 = 19.0 - inset, c = 2.2 - inset, ps = [], j, cs = [[x1 - c, y1 - c, 0], [x0 + c, y1 - c, 90], [x0 + c, y0 + c, 180], [x1 - c, y0 + c, 270]];
    cs.forEach(function (o) { for (j = 0; j <= 4; j++) { var a = (o[2] + 22.5 * j) * PI / 180; ps.push([o[0] + c * Math.cos(a), o[1] + c * Math.sin(a), 0.008]); } });
    ps.push(ps[0]);
    for (j = 0; j + 1 < ps.length; j++) seg('Drift track lane line', ps[j], ps[j + 1], 0.04, { color: '#e4e4de' });
  });
  [[4.6, 7.2, 1.1, 0.8, 0.28], [23.6, 16.6, 1.3, 0.9, 0.32], [11.8, 15.6, 0.9, 0.7, 0.22]].forEach(function (m) {
    box('Paper rock mound', m[0] - m[2] / 2, m[0] + m[2] / 2, m[1] - m[3] / 2, m[1] + m[3] / 2, 0, m[4], { color: '#8a6f52' });
  });

  // ---- lo que va al documento --------------------------------------------------------------------------------------
  var field = { width: FW, depth: FD, gridSize: 0.0254, height: FH, exact: true, room: { wall: WHITE, floor: night ? FLOOR_NIGHT : FLOOR, ceiling: ROOF, bare: true } };
  // De día: luz blanca y pareja. De noche: luces apagadas, pero todo se lee (paredes, cerchas, líneas del suelo),
  // como en la imagen de a bordo y no como en la de las cámaras, mucho más oscura. Visto: paredes y cubierta azul
  // violeta en toda la nave, y de rosa rojizo solo la pared de la tarima entre la lona grande y el testero A.
  // DUDA: los números, a ojo.
  var lights = night ? [
    { x: 2.6, y: 10.0, z: 4.0, color: '#4a3ae8', intensity: 1.4, range: 12 },     // testero del mural
    { x: 14.0, y: 10.2, z: 7.6, color: '#4a3ae8', intensity: 1.1, range: 16 },    // la cubierta
    { x: 21.0, y: 1.5, z: 3.0, color: '#ff3a6a', intensity: 1.2, range: 8 },      // la pared de la tarima, hacia el testero A
    { x: 22.5, y: 16.5, z: 5.0, color: '#4a3ae8', intensity: 0.9, range: 13 },    // el testero A y la otra pared
    { x: 9.0, y: 16.5, z: 5.0, color: '#4a3ae8', intensity: 0.85, range: 12 }      // la otra pared, hacia el mural
  ] : [
    { x: 7, y: 6, z: 6.0, color: '#ffffff', intensity: 0.45, range: 16 },
    { x: 7, y: 15, z: 6.0, color: '#ffffff', intensity: 0.45, range: 16 },
    { x: 21, y: 6, z: 6.0, color: '#ffffff', intensity: 0.45, range: 16 },
    { x: 21, y: 15, z: 6.0, color: '#ffffff', intensity: 0.45, range: 16 }
  ];
  return { FW: FW, FD: FD, EAVE: EAVE, RIDGE: RIDGE, FH: FH, TRUSS_X: TRUSS_X, roofZ: roofZ, hang: hang, field: field, ambient: night ? 0.27 : 0.85, lights: lights, islands: islands, platform: { x0: PX0, x1: PX1, depth: PD, height: PH }, boxRoom: { x0: BX0, y1: BY1, height: BH } };
}

// Los aros colgados de la cubierta. Datos llanos: los comparten las pruebas 1 y 2.
//
// De dónde salen: de la vista fija de la nave entera desde el testero A (la misma en los resúmenes de las dos
// pruebas), midiendo sobre la imagen. Lo que da esa vista, en diámetros de aro: todos los aros colgados son del
// mismo tamaño; los pares van separados 2,2 a 2,3 diámetros; el doble azul son dos aros que se tocan, uno a cada
// lado del pendolón de la cercha del medio y DENTRO de la cercha (su borde de abajo, a la altura del cordón); el
// par de debajo del doble cuelga de una barra, con un aro justo debajo del aro del doble del lado de la tarima; el
// par de la cercha siguiente va en las mismas dos calles; la espiral cuelga pegada al cordón de la primera cercha,
// centrada en la nave; el par de la otra pared cuelga entre dos cerchas. El paso a metros sale de la separación de
// las cerchas (4,75 m) y da aros de 0,55 a 0,75 m; aquí 0,7. DUDA: a lo largo, más o menos 1 m; a lo ancho, más o
// menos 1 m (todo junto puede estar corrido); alturas, más o menos 0,5 m, y van referidas al alero.
// Lo más flojo: el par rosa y el aro suelto de su lado (en esa vista se ven de canto y lejos; su sitio sale además
// del orden y los tiempos de la vuelta de la prueba 2) y el cuadro verde (solo se vio en la prueba 1).
// face = hacia dónde mira el hueco (0 = a lo largo de la nave, PI/2 = a lo ancho); cada prueba dice en qué sentido
// lo vuela. z = centro del hueco.
function dmHung(hall) {
  var E = hall.EAVE, T = hall.TRUSS_X, D = 0.7, N_ = Math.PI / 2, r = function (v) { return Math.round(v * 100) / 100; };
  return { ring: D, list: [
    // la espiral: hélice de 4 vueltas con el eje a lo ancho, pegada al cordón de la primera cercha desde el testero A
    { id: 'spiral', group: 'spiral', kind: 'spiral', x: T[4], y: 9.45, y0: 10.5, y1: 8.4, z: r(E - 0.1 - D / 2 - 0.05), face: N_, d: D, turns: 4 },
    // el par de la cercha siguiente: dos aros en las dos calles, colgados cortos del cordón
    { id: 'trussA', group: 'truss pair', kind: 'ring', x: T[3], y: 9.55, z: r(E - 1.2), face: 0, d: D },      // lado de la tarima
    { id: 'trussB', group: 'truss pair', kind: 'ring', x: T[3], y: 11.15, z: r(E - 1.2), face: 0, d: D },     // lado de la otra pared
    // el doble: dos aros que se tocan, dentro de la cercha del medio, uno a cada lado del pendolón
    { id: 'doubleA', group: 'double', kind: 'ring', x: T[2], y: 9.88, z: r(E + 0.05 + D / 2), face: 0, d: D },   // lado de la tarima
    { id: 'doubleB', group: 'double', kind: 'ring', x: T[2], y: 10.62, z: r(E + 0.05 + D / 2), face: 0, d: D },
    // el par de debajo del doble: en una barra que cuelga de un tubo de la misma cercha
    { id: 'underA', group: 'pair under the double', kind: 'ring', x: T[2], y: 9.95, z: r(E - 1.0), face: 0, d: D },   // justo debajo de doubleA
    { id: 'underB', group: 'pair under the double', kind: 'ring', x: T[2], y: 11.5, z: r(E - 1.0), face: 0, d: D },
    // el par de la otra pared: en una barra en T, entre la cercha del medio y la siguiente
    { id: 'farA', group: 'far wall pair', kind: 'ring', x: 17.3, y: 15.05, z: r(E - 1.3), face: 0, d: D },    // lado de la nave
    { id: 'farB', group: 'far wall pair', kind: 'ring', x: 17.3, y: 16.6, z: r(E - 1.3), face: 0, d: D },     // lado de la pared
    // el par rosa: dos aros en una barra a lo largo, de cara a lo ancho, delante de la tarima
    { id: 'pinkA', group: 'pink pair', kind: 'ring', x: 9.0, y: 6.0, z: r(E - 0.9), face: N_, d: D },         // lado del mural
    { id: 'pinkB', group: 'pink pair', kind: 'ring', x: 10.55, y: 6.0, z: r(E - 0.9), face: N_, d: D },
    // un aro suelto junto al par rosa, casi de cara a lo ancho (visto solo de a bordo, en la prueba 2)
    { id: 'single', group: 'single ring', kind: 'ring', x: 11.6, y: 7.0, z: r(E - 1.1), face: 1.4, d: D },
    // el cuadro verde sobre la tarima, junto al mural (visto solo en la prueba 1; puede colgar de la pared)
    { id: 'square', group: 'green square', kind: 'square', x: 2.5, y: 2.0, z: 3.0, face: N_, d: 1.0 }
  ] };
}

// Dibuja los aros colgados de dmHung con sus barras, tubos y cintas. Devuelve { id: pieza } (la espiral da dos:
// spiralIn, el extremo de y0, y spiralOut).
function dmHungDraw(kit, hall, opts) {
  opts = opts || {};
  var PI = Math.PI, hung = dmHung(hall), out = {}, by = {}, DARK = '#2a2c30';
  var colour = opts.colour || {}, yaw = opts.yaw || {}, flown = opts.flown || {}, skip = opts.skip || {};
  var seg = kit.seg, rope = kit.rope, box = kit.box, ap = kit.ap, led = kit.led, ext = kit.ext;
  function ringEl(o, id, name, y, face) {
    var extra = { dotted: true, floating: true, tube: 0.02 };
    if (!flown[id]) extra.decor = true;
    return ap(o.kind === 'square' ? 'gate' : 'hoop', name, o.x, y, yaw[id] === undefined ? face : yaw[id], o.z - o.d / 2, o.d, o.d, led(colour[id] || colour[o.group] || '#ff4a3a', extra));
  }
  hung.list.forEach(function (o) { by[o.id] = o; });
  hung.list.forEach(function (o) {
    if (skip[o.id] || skip[o.group]) return;
    if (o.kind === 'spiral') {
      var c = colour.spiral || '#ff9a1a', ps = [], NS = 12, q, R = o.d / 2 + 0.03;
      out.spiralIn = ringEl(o, 'spiralIn', 'Spiral, way in', o.y0, yaw.spiral === undefined ? (o.y1 < o.y0 ? -PI / 2 : PI / 2) : yaw.spiral);
      out.spiralOut = ringEl(o, 'spiralOut', 'Spiral, way out', o.y1, yaw.spiral === undefined ? (o.y1 < o.y0 ? -PI / 2 : PI / 2) : yaw.spiral);
      for (q = 0; q <= o.turns * NS; q++) { var a = 2 * PI * q / NS, u = q / (o.turns * NS); ps.push([o.x + R * Math.cos(a), o.y0 + (o.y1 - o.y0) * u, o.z + R * Math.sin(a)]); }
      rope('Spiral (helix)', ps, c, 1.4, 0.03);
      box('Spiral (beam)', o.x - 0.02, o.x + 0.02, Math.min(o.y0, o.y1) - 0.2, Math.max(o.y0, o.y1) + 0.2, hall.EAVE - 0.16, hall.EAVE - 0.1, { color: c, emissive: c, glow: 0.8, solid: false });
      return;
    }
    out[o.id] = ringEl(o, o.id, opts.name && opts.name[o.id] ? opts.name[o.id] : 'Hanging ring (' + o.group + ')', o.y, o.face);
  });
  var top = function (o) { return o.z + o.d / 2 + 0.02; }, mid;
  // el par de la cercha: cada aro, de una cinta corta al cordón
  ['trussA', 'trussB'].forEach(function (id) { if (out[id]) seg('Truss pair (strap)', [by[id].x, by[id].y, top(by[id])], [by[id].x, by[id].y, hall.EAVE - 0.1], 0.015, { color: DARK }); });
  // el doble: una cinta al pendolón, por encima
  if (out.doubleA && out.doubleB) seg('Double (strap)', [by.doubleA.x, 10.25, top(by.doubleA)], [by.doubleA.x, 10.25, hall.roofZ(10.25) - 0.15], 0.03, { color: DARK });
  // el par de debajo: barra y tubo a la cercha
  if (out.underA && out.underB) {
    mid = (by.underA.y + by.underB.y) / 2;
    seg('Pair under the double (bar)', [by.underA.x, by.underA.y - 0.1, top(by.underA) + 0.02], [by.underB.x, by.underB.y + 0.1, top(by.underB) + 0.02], 0.03, { color: '#b87333' });
    seg('Pair under the double (pipe)', [by.underA.x, mid, top(by.underA) + 0.02], [by.underA.x, mid, hall.EAVE - 0.1], 0.03, { color: '#b87333' });
  }
  // el par de la otra pared: barra en T hasta la cubierta
  if (out.farA && out.farB) {
    mid = (by.farA.y + by.farB.y) / 2;
    seg('Far wall pair (bar)', [by.farA.x, by.farA.y - 0.1, top(by.farA) + 0.02], [by.farB.x, by.farB.y + 0.1, top(by.farB) + 0.02], 0.03, { color: DARK });
    hall.hang('Far wall pair (hanger)', by.farA.x, mid, top(by.farA) + 0.03);
  }
  // el par rosa: barra a lo largo y una sola cinta
  if (out.pinkA && out.pinkB) {
    seg('Pink pair (bar)', [by.pinkA.x - 0.1, by.pinkA.y, top(by.pinkA) + 0.02], [by.pinkB.x + 0.1, by.pinkB.y, top(by.pinkB) + 0.02], 0.03, { color: DARK });
    hall.hang('Pink pair (strap)', (by.pinkA.x + by.pinkB.x) / 2, by.pinkA.y, top(by.pinkA) + 0.03);
  }
  if (out.single) hall.hang('Single ring (strap)', by.single.x, by.single.y, top(by.single), '#c8322c');
  if (out.square) hall.hang('Green square (strap)', by.square.x, by.square.y, top(by.square));
  return out;
}
