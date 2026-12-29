// Mini Drone Championship 2026, prueba 3: el hangar del aeropuerto de Lleida-Alguaire (3 de octubre de 2026), como
// documento de circuito de whoop de WebFPV. Es la TERCERA VERSIÓN: el orden, el sentido y los giros de la vuelta salen
// de las grabaciones de a bordo de varios pilotos de la prueba (once vueltas de tres pilotos, todas iguales), y esta
// vez la pista se ha repasado para que se pueda volar: ninguna vuelta pasa dos veces por el mismo hueco (la columna
// iluminada es una escalera de tres huecos distintos y el panal, tres celdas), cada estación es algo dibujado, y la línea de referencia se
// reparte como la volaría un piloto, frenando en las horquillas.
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
// es su propio mástil, los postes sueltos (sitio), las alturas de los nudos de la escalera, la x del aro
// naranja, y todo lo que no es pista (media nave del fondo, puertas, aviones).
//
// Cada estación de la vuelta es algo que se ve. Nueve no tienen aro propio y su hueco lo forman piezas que sí están:
// los dos tubos de led de encima de la mesa, las patas de la mesa, los tres huecos de la escalera (entre sus cordones
// y sus diagonales), la lona con la pared A y las tres celdas del panal. La zona que cuenta de cada uno cubre el
// hueco entero, de pieza a pieza: quien pasa por dentro del hueco de verdad, cuenta. Los huecos de la escalera y las
// celdas del panal cuentan por su forma exacta (triángulos y hexágonos, con `outline`), así que una pasada vale
// para un hueco y solo para ese. Cuatro postes cuentan también,
// rodeados por su lado: los dos sueltos entre el pórtico y el aro bajo, el mástil de la banderola y el del tercer
// hexágono.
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
  var TRUSS = 0.9;               // canto de los pilares de celosía, de eje a eje de cordón. Leído 0,85 m
  var RAIL = 2.45;               // la correa más baja de las paredes: marca el nudo de la escalera donde acaba el hueco de arriba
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
  // LOS DETALLES (lo que pidió el piloto que corrió allí: gafas, jueces, mochilas, cacharros, la jaula de fútbol): son
  // muchas cajas pequeñas, solo dibujadas, y van AL FINAL del documento (later), detrás de la cuerda roja del suelo.
  // Así las piezas de la pista conservan su id y la secuencia no cambia al añadir o quitar un adorno.
  var luego = [];
  function later(fn) { luego.push(fn); }
  // Un sistema propio para piezas pequeñas: origen (x, y, z) y giro. Devuelve una función que pone una caja dada por
  // su centro (delante, lado; lado + = a la izquierda de quien mira según el giro), la altura de su base y sus tres
  // medidas (de fondo, de ancho, de alto). Nada de esto choca. Lo más fino que dibuja el simulador son 2 cm.
  function kit(name, x, y, z, yaw) {
    var fx = Math.cos(yaw), fy = Math.sin(yaw);
    return function (part, fwd, side, base, dF, dS, h, col, extra) {
      return add('block', name + (part ? ' (' + part + ')' : ''), x + fx * fwd - fy * side, y + fy * fwd + fx * side, z + base, yaw,
        { width: r(dF), depth: r(dS), height: r(h) }, ext({ color: col, solid: false }, extra));
    };
  }
  // Una persona sentada (solo dibujada), como los pilotos de la final de Manresa (mdc/tools/pilotos_sentados.py, de
  // donde salen las medidas): muslos, piernas, torso, brazos, cabeza y pelo. yaw = hacia dónde mira. Con o.gafas lleva
  // las gafas FPV (banda, antena y un led encendido) y la emisora en las manos: un piloto en su manga. Con o.mesa
  // tiene las manos sobre la mesa de delante, trasteando. Con o.monitor (un color) sostiene con las dos manos un
  // monitor de mano con la pantalla de ese color: un juez. Las tres primeras cajas van en su sitio de siempre y
  // el resto, al final (later).
  var SEAT = 0.425, SKIN = '#c9a184', JEANS = '#3a3f4a', NEGRO = '#121316';
  function person(x, y, yaw, shirt, o) {
    o = o || {};
    shirt = shirt || '#8b8f84';
    var hair = o.pelo || '#3b2a20', K = kit(o.gafas ? 'Seated pilot' : 'Seated person', x, y, SEAT, yaw);
    K('legs', 0.12, 0, 0, 0.40, 0.38, 0.13, JEANS);
    K('body', -0.07, 0, 0.05, 0.22, 0.36, 0.50, shirt);
    K('head', -0.02, 0, 0.60, 0.21, 0.19, 0.22, SKIN);
    later(function () {
      [1, -1].forEach(function (s) {
        K('shin', 0.34, 0.10 * s, -SEAT, 0.12, 0.12, SEAT, JEANS);
        K('shoe', 0.40, 0.10 * s, -SEAT, 0.24, 0.11, 0.08, '#202226');
        K('arm', -0.05, 0.225 * s, 0.25, 0.10, 0.09, 0.28, shirt);
        if (o.mesa) {
          K('forearm', 0.18, 0.19 * s, 0.33, 0.38, 0.08, 0.08, shirt);
          K('hand', 0.41, 0.15 * s, 0.335, 0.09, 0.07, 0.06, SKIN);
        } else if (o.monitor) {
          K('forearm', 0.11, 0.17 * s, 0.25, 0.26, 0.08, 0.08, shirt);
          K('hand', 0.28, 0.125 * s, 0.26, 0.08, 0.07, 0.08, SKIN);
        } else {
          K('forearm', 0.10, 0.17 * s, 0.21, 0.24, 0.08, 0.08, shirt);
          K('hand', 0.25, 0.12 * s, 0.20, 0.08, 0.07, 0.07, SKIN);
        }
      });
      K('neck', -0.04, 0, 0.55, 0.10, 0.10, 0.06, SKIN);
      K('hair', -0.03, 0, 0.79, 0.22, 0.20, 0.05, hair);
      K('hair', -0.12, 0, 0.64, 0.03, 0.20, 0.17, hair);
      if (o.monitor) {
        // el monitor de mano, inclinado hacia la cara de quien lo sostiene: como las cajas no se inclinan, va en
        // tres peldaños de 3 cm. Cuerpo oscuro y delgado, la pantalla (16 cm de ancho, unos 12 a lo largo de la
        // cuesta) encendida y una antena corta
        [0, 1, 2].forEach(function (k) {
          K('handheld monitor', 0.27 + 0.03 * k, 0, 0.235 + 0.03 * k, 0.03, 0.19, 0.04, '#17181b');
          K('handheld screen', 0.25 + 0.03 * k, 0, 0.25 + 0.03 * k, 0.03, 0.16, 0.03, o.monitor, { emissive: o.monitor, glow: 1 });
        });
        K('handheld monitor antenna', 0.34, -0.08, 0.335, 0.02, 0.02, 0.06, NEGRO);
      }
      if (!o.gafas) return;
      K('radio', 0.27, 0, 0.19, 0.11, 0.20, 0.07, '#1b1d22');
      [1, -1].forEach(function (s) { K('radio antenna', 0.30, 0.07 * s, 0.26, 0.02, 0.02, 0.13, NEGRO); });
      K('goggles strap', -0.02, 0, 0.69, 0.22, 0.205, 0.03, NEGRO);
      K('goggles', 0.11, 0, 0.66, 0.09, 0.21, 0.085, NEGRO);
      K('goggles antenna', 0.10, -0.08, 0.745, 0.02, 0.02, 0.07, NEGRO);
      K('goggles led', 0.157, 0.07, 0.72, 0.02, 0.025, 0.02, '#3cff96', { emissive: '#3cff96', glow: 0.8 });
    });
  }
  // Una mochila de pie: cuerpo, bolsillo de delante, asa y las dos correas de la espalda. yaw = hacia dónde da el
  // bolsillo. La primera caja (el cuerpo) va en su sitio; el resto, al final.
  function backpack(x, y, z, yaw, col, trim) {
    var K = kit('Backpack', x, y, z, yaw);
    K('', 0, 0, 0, 0.17, 0.30, 0.42, col);
    later(function () {
      K('pocket', 0.105, 0, 0.04, 0.05, 0.24, 0.2, trim);
      K('top', 0, 0, 0.42, 0.13, 0.24, 0.04, col);
      K('handle', -0.03, 0, 0.46, 0.03, 0.09, 0.03, NEGRO);
      [1, -1].forEach(function (s) { K('strap', -0.095, 0.08 * s, 0.05, 0.02, 0.05, 0.34, NEGRO); });
      K('zip', 0.132, 0, 0.2, 0.02, 0.2, 0.02, '#c9cdce');
    });
  }
  // Cacharros de mesa, todos al final (hay que llamarlos dentro de later): un whoop posado (el dibujo de la final,
  // look 'whoop'), unas gafas, una emisora, pilas de 1S en fila, un cargador con su led, un destornillador y una
  // alfombrilla de trabajo. z = el tablero.
  function tinyWhoop(x, y, z, yaw, col, size) {
    return add('block', 'Tiny whoop', x, y, z, yaw, { width: size || 0.1, depth: size || 0.1, height: r((size || 0.1) * 0.42) }, { look: 'whoop', color: col, solid: false });
  }
  function fpvGoggles(x, y, z, yaw, col) {
    var K = kit('FPV goggles', x, y, z, yaw);
    K('', 0, 0, 0, 0.09, 0.18, 0.08, col);
    K('foam', -0.055, 0, 0.005, 0.02, 0.16, 0.07, '#2a2c31');
    K('strap', -0.13, 0, 0, 0.14, 0.17, 0.02, '#3b3e45');
    K('lens', 0.046, 0, 0.02, 0.02, 0.12, 0.04, NEGRO);
    [1, -1].forEach(function (s) { K('antenna', 0.02, 0.07 * s, 0.08, 0.02, 0.02, 0.06, NEGRO); });
  }
  function fpvRadio(x, y, z, yaw, col) {
    var K = kit('Radio', x, y, z, yaw);
    K('', 0, 0, 0, 0.13, 0.19, 0.05, col || '#1b1d22');
    [1, -1].forEach(function (s) {
      K('gimbal', 0.01, 0.05 * s, 0.05, 0.04, 0.04, 0.02, '#8f9498');
      K('stick', 0.01, 0.05 * s, 0.07, 0.02, 0.02, 0.03, '#c9cdce');
    });
    K('screen', -0.035, 0, 0.05, 0.03, 0.06, 0.02, '#9fd8ff', { emissive: '#9fd8ff', glow: 0.6 });
    K('antenna', 0.07, 0, 0.03, 0.02, 0.02, 0.12, NEGRO);
  }
  function lipos(x, y, z, yaw, k) {
    var K = kit('1S battery', x, y, z, yaw), C = ['#e9e9e4', '#2a2d33', '#d8b030', '#e9e9e4', '#c8402c', '#2a2d33'];
    for (var j = 0; j < k; j++) K('', 0, (j - (k - 1) / 2) * 0.032, 0, 0.065, 0.02, 0.02, C[j % C.length]);
  }
  function charger(x, y, z, yaw) {
    var K = kit('Battery charger', x, y, z, yaw);
    K('', 0, 0, 0, 0.1, 0.13, 0.04, '#1d1f23');
    K('display', 0.02, 0, 0.04, 0.03, 0.07, 0.02, '#3cff96', { emissive: '#3cff96', glow: 0.7 });
    for (var j = 0; j < 3; j++) K('battery on charge', -0.07, (j - 1) * 0.035, 0, 0.06, 0.02, 0.02, '#e9e9e4');
  }
  function screwdriver(x, y, z, yaw, col) {
    var K = kit('Screwdriver', x, y, z, yaw);
    K('handle', -0.04, 0, 0, 0.08, 0.025, 0.025, col);
    K('shaft', 0.035, 0, 0.003, 0.07, 0.02, 0.02, '#c9cdce');
  }
  function workMat(x, y, z, yaw, col) { kit('Work mat', x, y, z, yaw)('', 0, 0, -0.014, 0.34, 0.5, 0.02, col || '#3d5a52'); }
  function led(c, extra) { return ext({ color: c, tube: 0.022 }, extra); }
  // Una pieza con hueco. sill = borde de abajo del hueco sobre el suelo.
  function ap(type, name, x, y, yaw, sill, w, h, extra) {
    return add(type, name, x, y, 0, yaw, { levels: 1, sillH: r(sill), clearW: r(w), clearH: r(h), levelPitch: r(h + 0.04) }, extra);
  }
  // Un hueco que cuenta y no se dibuja: por dónde se pasó donde no había aro (sobre la mesa, bajo ella, tras la lona).
  function window_(name, x, y, yaw, sill, w, h) { return ap('gate', name, x, y, yaw, sill, w, h, { unbuilt: true }); }
  // El hueco que dejan unas barras, por dentro: `eje` son los vértices [a, z] de los ejes de las barras, en orden, en
  // un plano vertical (a = a lo ancho, z = altura), y `medio[i]` es medio grueso de la barra que va del vértice i al
  // siguiente. Cada barra es una fila de cubos sin girar, así que lo que tapa hacia dentro es medio * (|nx| + |nz|).
  // Solo para huecos convexos.
  function hollow(eje, medio) {
    var k = eje.length, lin = [], out = [], q, area = 0;
    for (q = 0; q < k; q++) area += eje[q][0] * eje[(q + 1) % k][1] - eje[(q + 1) % k][0] * eje[q][1];
    for (q = 0; q < k; q++) {
      var a = eje[q], b = eje[(q + 1) % k], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.sqrt(dx * dx + dz * dz), sg = area > 0 ? 1 : -1;
      var nx = -dz / L * sg, nz = dx / L * sg, t = medio[q] * (Math.abs(nx) + Math.abs(nz));   // (nx, nz) mira hacia dentro
      lin.push([a[0] + nx * t, a[1] + nz * t, dx, dz]);
    }
    for (q = 0; q < k; q++) {   // el vértice q es el cruce de la barra anterior con la suya
      var l0 = lin[(q + k - 1) % k], l1 = lin[q], den = l0[2] * l1[3] - l0[3] * l1[2];
      var u = ((l1[0] - l0[0]) * l1[3] - (l1[1] - l0[1]) * l1[2]) / den;
      out.push([l0[0] + l0[2] * u, l0[1] + l0[3] * u]);
    }
    return out;
  }
  // Un hueco que cuenta, no se dibuja y tiene la forma que dejan las piezas que lo rodean (CONTRACT.md, 11): `hueco`
  // son sus vértices [a, z]; (x, y) es por donde pasa el plano y (ax, ay), hacia dónde crece `a` en planta. La pieza
  // se pone en el centro de la caja del hueco y `outline` va respecto a ese centro, a lo ancho de la pieza.
  function shaped(type, name, x, y, ax, ay, yaw, hueco) {
    var a0 = 1e9, a1 = -1e9, z0 = 1e9, z1 = -1e9;
    hueco.forEach(function (p) { a0 = Math.min(a0, p[0]); a1 = Math.max(a1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); });
    var ac = r((a0 + a1) / 2), sill = r(z0), h = r(z1 - z0), s = (-Math.sin(yaw) * ax + Math.cos(yaw) * ay) < 0 ? -1 : 1;
    var outline = hueco.map(function (p) { return [r(s * (p[0] - ac)), r(p[1] - sill - h / 2)]; });
    if (s < 0) outline.reverse();
    return ap(type, name, x + ax * ac, y + ay * ac, yaw, sill, a1 - a0, h, { unbuilt: true, outline: outline });
  }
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
  // Pilares de celosía de las dos paredes laterales: cordones macizos, diagonales dibujadas. El de y = 4,97 de la
  // pared B es la ESCALERA iluminada de la pista y se construye aparte, más abajo, con sus huecos de verdad.
  function leg(xw, y, dir) {   // dir +1: pared x = 0; -1: pared x = FW
    var xi = xw + dir * TRUSS;
    box('Lattice column (outer chord)', Math.min(xw, xw + dir * 0.04), Math.max(xw, xw + dir * 0.04), y - 0.04, y + 0.04, 0, EAVE, { color: STEEL });
    box('Lattice column (inner chord)', xi - 0.04, xi + 0.04, y - 0.04, y + 0.04, 0, EAVE, { color: STEEL });
    for (var z = 0.3, up = true; z < EAVE - 0.5; z += 0.8, up = !up) {
      var a = up ? [xi, y, z] : [xw + dir * 0.06, y, z], b = up ? [xw + dir * 0.06, y, z + 0.8] : [xi, y, z + 0.8];
      seg('Lattice column (lacing)', a, b, 0.04, { color: STEEL });
    }
  }
  for (k = 0; k <= 6; k++) {
    var yk = k === 0 ? 0.14 : k === 6 ? FD - 0.14 : k * BAY;
    if (k !== 1) leg(0, yk, 1);
    leg(FW, yk, -1);
  }
  // Pared B (x = 0): correas horizontales, cruces de arriostramiento en dos vanos y lo que cuelga de ella.
  // La correa más baja pasa justo por encima de la puerta de emergencia: 2,45 m. DEDUCIDO de una puerta de 2,05 m.
  [RAIL, 5.2, 6.75].forEach(function (z) {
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
  box('Emergency exit door', 0, 0.04, 12.2, 13.1, 0, 2.05, { color: '#b9bec1', solid: false });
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
  // Jaula hinchable roja: era la pista de FÚTBOL CON DRONES de la feria (lo dice el piloto). Tubo rojo, suelo verde,
  // una red blanca de cuerda por los cuatro lados y por arriba, dos postes con un aro blanco encima (las
  // porterías), dos drones de fútbol pequeños (un dron dentro de una bola de varillas) y la
  // pancarta. DUDA: sitio y tamaño aproximados; la red, las bolas y la pancarta están puestas a ojo.
  (function () {
    var x0 = 20.5, x1 = 26, y0 = 12.5, y1 = 19.5, H = 3.4, T = 0.35, C = { color: '#c9242c' };
    box('Inflatable cage floor', x0, x1, y0, y1, 0, 0.03, { color: '#2f8a4a', solid: false });
    [[x0, y0], [x1 - T, y0], [x0, y1 - T], [x1 - T, y1 - T]].forEach(function (c) { box('Inflatable cage post', c[0], c[0] + T, c[1], c[1] + T, 0, H, C); });
    [y0, y1 - T].forEach(function (y) { box('Inflatable cage beam', x0, x1, y, y + T, H - T, H, C); });
    [x0, x1 - T].forEach(function (x) { box('Inflatable cage beam', x, x + T, y0, y1, H - T, H, C); });
    later(function () {
      var NET = { color: '#f4f4f1' }, M = 0.45, xa = x0 + T / 2, xb = x1 - T / 2, ya = y0 + T / 2, yb = y1 - T / 2, zt = H - T / 2, v, k;
      var nx = Math.round((xb - xa) / M), ny = Math.round((yb - ya) / M), nz = Math.round(zt / M);
      // la red: una cuadrícula de cuerdas de 2 cm cada 45 cm, por el eje de los tubos. No choca: se puede entrar.
      for (k = 1; k < nx; k++) {
        v = xa + (xb - xa) * k / nx;
        [ya, yb].forEach(function (y) { seg('Drone soccer net', [v, y, 0.03], [v, y, zt], 0.02, NET); });
        seg('Drone soccer net (roof)', [v, ya, zt], [v, yb, zt], 0.02, NET);
      }
      for (k = 1; k < ny; k++) {
        v = ya + (yb - ya) * k / ny;
        [xa, xb].forEach(function (x) { seg('Drone soccer net', [x, v, 0.03], [x, v, zt], 0.02, NET); });
        seg('Drone soccer net (roof)', [xa, v, zt], [xb, v, zt], 0.02, NET);
      }
      for (k = 1; k < nz; k++) {
        v = zt * k / nz;
        [ya, yb].forEach(function (y) { seg('Drone soccer net', [xa, y, v], [xb, y, v], 0.02, NET); });
        [xa, xb].forEach(function (x) { seg('Drone soccer net', [x, ya, v], [x, yb, v], 0.02, NET); });
      }
      // un círculo de `ns` tramos en un plano vertical (por u, la dirección [ux, uy] en planta) o tumbado (u = null)
      function loop(name, cx, cy, cz, rad, u, ns, th, extra, giro) {
        for (var q = 0; q < ns; q++) {
          var a = 2 * PI * (q + (giro || 0)) / ns, b = 2 * PI * (q + 1 + (giro || 0)) / ns;
          var pa = u ? [cx + u[0] * rad * Math.cos(a), cy + u[1] * rad * Math.cos(a), cz + rad * Math.sin(a)] : [cx + rad * Math.cos(a), cy + rad * Math.sin(a), cz];
          var pb = u ? [cx + u[0] * rad * Math.cos(b), cy + u[1] * rad * Math.cos(b), cz + rad * Math.sin(b)] : [cx + rad * Math.cos(b), cy + rad * Math.sin(b), cz];
          seg(name, pa, pb, th, extra);
        }
      }
      // las dos porterías: un poste con un aro blanco encendido arriba, uno hacia cada fondo de la jaula
      var xm = (x0 + x1) / 2;
      [y0 + 1.3, y1 - 1.3].forEach(function (y) {
        box('Drone soccer goal (foot)', xm - 0.25, xm + 0.25, y - 0.25, y + 0.25, 0.03, 0.06, { color: '#2a2d33', solid: false });
        box('Drone soccer goal (pole)', xm - 0.025, xm + 0.025, y - 0.025, y + 0.025, 0.03, 1.75, { color: '#e9e9e4', solid: false });
        loop('Drone soccer goal (ring)', xm, y, 2.15, 0.4, [1, 0], 16, 0.06, { color: '#ffffff', emissive: '#ffffff', glow: 1.1 }, 0.5);
      });
      // los dos drones de fútbol: una bola de varillas de 34 cm con un dron pequeño dentro, una de cada equipo
      [[xm - 0.7, y0 + 2.6, 1.9, '#ff3a30', 0.4], [xm + 0.6, y1 - 2.3, 1.25, '#3f7bff', -0.6]].forEach(function (b) {
        var R = 0.17, L = { color: b[3], emissive: b[3], glow: 1.2 };
        loop('Drone soccer ball (cage)', b[0], b[1], b[2], R, null, 8, 0.02, L, 0.5);
        loop('Drone soccer ball (cage)', b[0], b[1], b[2], R, [1, 0], 8, 0.02, L, 0.5);
        loop('Drone soccer ball (cage)', b[0], b[1], b[2], R, [0, 1], 8, 0.02, L, 0.5);
        add('block', 'Drone soccer ball (drone)', b[0], b[1], b[2] - 0.03, b[4], { width: 0.18, depth: 0.18, height: 0.07 }, { look: 'whoop', color: b[3], solid: false });
      });
      // la pancarta, en lo alto de la red: hacia la pista de carreras y hacia las puertas, por donde entra el público
      banner('Drone soccer banner', x0 - 0.02, (y0 + y1) / 2, H - T - 0.85, 4.4, 0.75, N_, '#16233f', 'DRONE SOCCER', '#ffffff');
      banner('Drone soccer banner', xm, y1 + 0.02, H - T - 0.85, 4.0, 0.7, 0, '#16233f', 'DRONE SOCCER', '#ffffff');
    });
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
  // Mesas de los pilotos, en fila a 2 m de la pared B, con gente detrás arreglando lo suyo: en cada mesa una mochila
  // de pie (antes eran cajas), una alfombrilla con un whoop abierto, gafas, emisora, pilas y alguna herramienta, y
  // otra mochila en el suelo junto a la silla. Qué había en cada mesa no se leyó: está repartido a ojo.
  var PELO = ['#3b2a20', '#1e1a18', '#6b4a2b', '#2a2320', '#8a6a3a'];
  [10.0, 12.0, 14.0, 16.0, 18.0].forEach(function (y, j) {
    var BAG = ['#2b3a55', '#3d3f44', '#6a2f2f', '#30523c', '#4a4038'], TRIM = ['#1d2940', '#25272c', '#4a1f1f', '#1f3a29', '#2f2923'];
    var FRAME = ['#f4c020', '#3f86ff', '#2fbf4a', '#ff8a2a', '#e0222c'], Z = 0.75;
    tbl(1.9, y, N_);
    backpack(1.95, y - 0.66, Z, 0.25 - 0.2 * (j % 3), BAG[j], TRIM[j]);
    person(1.15, y + 0.3, 0, ['#b9b7a8', '#5f7466', '#3a3d42', '#7a6a8a', '#8a5a4a'][j], { mesa: true, pelo: PELO[j] });
    chair(1.15, y + 0.3, 0);
    later(function () {
      backpack(0.95, y - 0.45 - 0.1 * (j % 2), 0, 0.3 * (j % 2 ? 1 : -1), BAG[(j + 2) % 5], TRIM[(j + 2) % 5]);
      workMat(1.74, y + 0.3, Z, 0, j % 2 ? '#3d5a52' : '#2f4f6a');
      tinyWhoop(1.7, y + 0.3, Z + 0.006, 0.4 + 0.5 * j, FRAME[j]);                       // el que tiene entre manos
      tinyWhoop(2.08, y + 0.62 - 0.1 * (j % 2), Z, -0.3 + 0.4 * j, FRAME[(j + 3) % 5]);   // el de repuesto
      if (j % 2 === 0) tinyWhoop(2.1, y + 0.82, Z, 1.1, FRAME[(j + 1) % 5]);
      screwdriver(1.78, y + 0.5, Z + 0.006, 0.5 + 0.3 * j, ['#e0222c', '#f4e02a', '#1f86dc'][j % 3]);
      lipos(2.02, y + 0.22, Z, 0.15 * (j % 3), 4 + j % 3);
      fpvGoggles(2.06, y - 0.06 + 0.05 * (j % 2), Z, 0.2 - 0.25 * (j % 3), j % 2 ? '#e4e5e7' : '#17181b');
      fpvRadio(1.72, y - 0.3, Z, PI - 0.3 + 0.2 * (j % 3), j % 3 === 1 ? '#d9dadc' : '#1b1d22');
      if (j % 2) charger(2.1, y - 0.42, Z, 0.1); else box('Parts box', 1.62, 1.8, y + 0.68, y + 0.8, Z, Z + 0.05, { color: ['#2aa7c4', '#35b59a', '#d8b030'][j % 3], solid: false });
    });
  });
  // Los tres pilotos de la manga, sentados justo detrás de los pads y mirando a la pared A, con las gafas FPV puestas
  // y la emisora en las manos, como en la final.
  var SEATS = [[7.15, '#b9b7a8', '#3b2a20'], [7.95, '#5f7466', '#1e1a18'], [8.75, '#3a3d42', '#6b4a2b']];
  SEATS.forEach(function (c) { chair(c[0], 18.3, S_); person(c[0], 18.3, S_, c[1], { gafas: true, pelo: c[2] }); });
  // Control de carrera, hacia las puertas: mesas con pantallas.
  [6.6, 8.5, 10.4].forEach(function (x, j) {
    tbl(x, 24.0, 0);
    add('block', 'Race control screen', x, 23.95, 0.78, 0, { width: 0.56, depth: 0.03, height: 0.36 }, { look: 'screen', color: '#14161a', solid: false });
    chair(x, 24.7, S_);
    if (j !== 1) person(x, 24.7, S_, j ? '#30523c' : '#6a2f2f', { pelo: PELO[j + 2] });
  });
  // LOS JUECES: tres pilotos sentados en sillas justo detrás de los de la manga (uno detrás de cada uno, a 90 cm,
  // mirando hacia el mismo lado), cada uno con un monitor HDZero de mano, sostenido con las dos manos a la altura
  // del pecho, donde ve lo que ve el piloto que tiene delante. Lo dice el piloto: ni mesa ni televisores. Cada
  // pantalla lleva el color del pad de su piloto, en el mismo orden que los pads (PAD_COLOURS, más abajo): rojo
  // hacia la pared B, azul en medio y amarillo hacia el público. Solo chocan las sillas.
  var PAD_COLOURS = ['#ffd23a', '#3a6bff', '#ff2a3a'];   // de izquierda a derecha de quien despega (el primero, hacia el público)
  later(function () {
    var JY = 19.2;
    SEATS.forEach(function (c, j) {
      chair(c[0], JY, S_);
      person(c[0], JY, S_, ['#7a6a8a', '#8a5a4a', '#b9b7a8'][j], { pelo: PELO[(j + 3) % 5], monitor: PAD_COLOURS[2 - j] });
    });
  });
  // LA MESA DE LAS TANDAS, como la de la final: casillas de cinta blanca (una columna por canal, una fila por tanda),
  // las tarjetas de canal y de tanda y los whoops que esperan su manga. Lo dice el piloto: es la mesa que queda al
  // lado de los pilotos de la manga, en línea con sus sillas, hacia la pared B (quien sale de la fila de hexágonos
  // la ve a su izquierda, delante de ellos). Va con el lado largo a lo largo de x y un tapete oscuro encima, para
  // que la cinta blanca y los whoops se lean. DUDA: su sitio, a un palmo; lo que había encima no se leyó.
  // Las medidas van en el sistema de la mesa: a = a lo ancho (a + = hacia la pared A), b = a lo largo (b + = hacia
  // los pilotos).
  later(function () {
    var TX = 5.75, TY = 18.45, A1 = 0.375, Z = 0.75, TAPE = { color: '#f4f4f1', solid: false };
    var bx = function (name, a0, a1, b0, b1, z0, z1, extra) { return box(name, TX + b0, TX + b1, TY - a1, TY - a0, z0, z1, extra); };
    var GA = function (c) { return A1 - 0.11 - 0.19 * c; }, GB = [0.57, 0.33, 0.13, -0.18, -0.4, -0.62];
    tbl(TX, TY, 0);
    bx('Heat table mat', -0.345, 0.345, -0.86, 0.86, Z - 0.019, Z + 0.001, { color: '#1c1e23', solid: false });
    [1, 2].forEach(function (c) { [[0.06, 0.7], [-0.7, -0.06]].forEach(function (g) { bx('Heat grid tape', GA(c) + 0.085, GA(c) + 0.105, g[0], g[1], Z - 0.016, Z + 0.004, TAPE); }); });
    [0.44, 0.22, -0.29, -0.51].forEach(function (b) { bx('Heat grid tape', A1 - 0.58, A1 - 0.02, b - 0.01, b + 0.01, Z - 0.0155, Z + 0.0045, TAPE); });
    [['R8', '#f4e02a', '#2a2d33'], ['R3', '#1f86dc', '#10294f'], ['R1', '#e0222c', '#4d0b10']].forEach(function (c, q) {
      bx('Channel card', GA(q) - 0.085, GA(q) + 0.085, 0.5, 0.7, Z - 0.013, Z + 0.007, { color: '#fbfbf8', solid: false });
      add('block', 'Channel card ' + c[0], TX + 0.6, TY - GA(q), Z - 0.009, 0, { width: 0.14, depth: 0.12, height: 0.02 }, { look: 'banner', color: c[1], text: c[0], textColor: c[2], solid: false });
    });
    GB.slice(1).forEach(function (b, q) {
      add('block', 'Heat card', TX + b, TY - (A1 - 0.665), Z - 0.012, 0, { width: 0.13, depth: 0.12, height: 0.02 }, { look: 'banner', color: q === 3 ? '#5b3d9a' : '#fbfbf8', text: 'TANDA', textColor: q === 3 ? '#ff9a3a' : '#2f6fd0', solid: false });
    });
    // [canal, fila, color, giro]: como en la final, con el blanco de allí (sobre el tapete oscuro se ve) y uno rojo
    [[0, 1, '#f4c020', 0.5], [0, 2, '#6f7683', -0.3], [1, 2, '#2fbf4a', 0.2], [0, 4, '#f1f1ee', 0.1], [1, 5, '#3f86ff', -0.4], [2, 1, '#e0222c', 0.9]].forEach(function (d) {
      add('block', 'Waiting whoop', TX + GB[d[1]], TY - GA(d[0]), Z, d[3] - PI / 2, { width: 0.13, depth: 0.13, height: 0.055 }, { look: 'whoop', color: d[2], solid: false });
    });
    bx('Battery charger', A1 - 0.5, A1 - 0.3, -0.84, -0.69, Z + 0.001, Z + 0.1, { color: '#2b2e35', solid: false });
  });
  // Fondo blanco de fotos junto a la pared B.
  banner('Photo backdrop', 1.0, 22.5, 0.1, 3.0, 2.3, N_, '#f1f1ee');

  // =====================================================================================
  // LA PISTA
  // =====================================================================================
  // ---- la salida: tres pads sobre trípodes bajos mirando a la pared A, y la alfombra de led delante ----------------
  var PAD = 0.72;                // src/mdc/salida.js, ALTO_SOPORTE: la altura a la que la edición dibuja los soportes
  var PADS_X = 7.95, PADS_Y = 17.2;
  add('startPads', '', PADS_X, PADS_Y, PAD, S_, { pads: 3, spacing: 0.8, padSize: 0.15 }, { color: PAD_COLOURS[0], fade: PAD_COLOURS.slice(1), tube: 0.006 });   // VISTO: rojo, azul y amarillo verdoso (antes el tercero iba en blanco)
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
  // Se pasa POR ENCIMA de través hacia dentro del hangar, entre los dos tubos y más cerca del de la pared A; se
  // pivota a izquierdas casi encima de la mesa, sin alejarse de ella más de un metro, y se vuelve POR DEBAJO de
  // través, de frente, hacia la pared B. VISTO a 0,07 s.
  var TABLE = add('table', 'Folding table (flown over, then under)', 8.8, 9.9, 0, N_, { width: 1.8, depth: 0.75, height: 0.75 }, { color: '#f4f4f0' });
  [[9.3, '#3fe0d0'], [10.5, '#7dffb0']].forEach(function (c) {   // DUDA: que estén en el eje de la mesa
    ledPole('LED pole on the table', 8.8, c[0], 0.75, 1.1, c[1], { decor: true });
    for (var a = 0; a < 3; a++) seg('LED pole on the table (tripod foot)', [8.8, c[0], 0.88], [8.8 + 0.13 * Math.cos(a * 2 * PI / 3 + 0.5), c[0] + 0.13 * Math.sin(a * 2 * PI / 3 + 0.5), 0.76], 0.012, { color: DARK });
  });
  var G_OVER = window_('Over the table, between its two LED poles', 8.8, 9.9, E_, 0.76, 1.14, 1.09);
  var G_UNDER = window_('Under the table, between its legs', 8.8, 9.9, W_, 0, 1.62, 0.7);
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
  // Postes de led sueltos entre el pórtico y el aro bajo. DUDA: sitio (0,6 m). Dos CUENTAN, cada uno una vez por
  // vuelta (round, más abajo): el rosa que pasa a turquesa, por la derecha, y el del pivote, por la izquierda. Sin
  // eso un piloto podía saltárselos.
  // El rosa que pasa a turquesa, sobre pie plano: VISTO, queda delante al salir del hueco azul y pasa por la DERECHA,
  // a unos 0,4 m; ningún otro pasa cerca antes del poste del pivote. VISTO a 0,1 s: en ese tramo no hay nada a menos
  // de 2 m por la izquierda (mesas de pilotos, la fila de hexágonos y el aro bajo, lejos), así que el poste blanco
  // suelto que hubo aquí, puesto a ojo a medio metro de la línea, se ha quitado.
  var LP1 = ledPole('LED pole', 5.3, 9.8, 0, 1.4, '#3fe0d0', { fade: ['#ff5fa8', '#3fe0d0'] });
  (function () { for (var a = 0; a < 3; a++) seg('LED pole (flat foot)', [5.3, 9.8, 0.015], [5.3 + 0.3 * Math.cos(a * 2 * PI / 3 + 0.5), 9.8 + 0.3 * Math.sin(a * 2 * PI / 3 + 0.5), 0.015], 0.02, { color: '#17181b' }); })();
  ledPole('LED pole', 3.12, 8.01, 0, 1.4, '#3f7bff', { decor: true });
  // El poste del pivote: de luz blanca verdosa, sobre trípode, unos 2 m antes del aro bajo. VISTO: al encarar el aro
  // queda justo delante, con el aro asomando por su derecha, y se deja a la izquierda. Sitio DEDUCIDO (0,5 m).
  var PIVOT = [6.3, 11.95];
  var LP2 = ledPole('LED pole before the low ring', PIVOT[0], PIVOT[1], 0, 1.5, '#d8ffe6', { fade: ['#ffffff', '#5fe0a8'] });
  (function () { for (var a = 0; a < 3; a++) seg('LED pole before the low ring (tripod foot)', [PIVOT[0], PIVOT[1], 0.3], [PIVOT[0] + 0.3 * Math.cos(a * 2 * PI / 3 + 0.5), PIVOT[1] + 0.3 * Math.sin(a * 2 * PI / 3 + 0.5), 0.02], 0.02, { color: '#17181b' }); })();
  // Aro azul bajo, sobre un pie corto.
  var BR2 = ap('hoop', 'Low blue ring', 4.36, 12.12, W_, 0.25, 0.75, 0.75, led('#3fc8ff'));
  // LA ESCALERA: el pilar de celosía del hangar en y = 4,97 de la pared B. Dos cordones verticales (el de dentro, en
  // la nave, con una tira de luz blanca de 0,3 a 3,0 m; el de fuera, en la pared) unidos por UN zigzag de diagonales,
  // sin travesaños. Las cuatro diagonales de abajo llevan cada una una tira de píxeles. VISTO en un vídeo en alta
  // definición. Entre cordones y diagonales quedan tres huecos triangulares apilados, de unos 0,7 m de paso, que
  // alternan de lado: el de abajo y el de arriba tienen la base en el cordón iluminado y la punta en la pared; el del
  // medio, al revés. La punta del de arriba es el nudo donde la correa de la pared llega al pilar.
  // Alturas de los nudos: DEDUCIDAS (cuatro tramos iguales del suelo a la correa de 2,45 m), más o menos 0,2 m.
  // Se vuela como una órbita que BAJA: tres pasadas hacia la pared A, cada una por un hueco distinto y más bajo que
  // la anterior (arriba, medio, abajo), con dos vueltas a izquierdas alrededor del cordón iluminado por el lado de la
  // nave. VISTO en cuatro vueltas de dos pilotos: se llega alto, subiendo a lo largo de la pared B desde el aro bajo,
  // y se sale bajo hacia el aro naranja. LADDER_UP = true la construye al revés (subiendo).
  // Cordones y píxeles son macizos (los píxeles de cada diagonal son cubos seguidos: por ahí no cabe un whoop).
  var LADDER_UP = false;
  var LAD_Z = [0, 0.82, 1.63, 2.45, 3.27], LAD_XI = TRUSS, LAD_XW = 0.05;
  // Los dos cordones son tubos igual de gruesos (unos 10 cm): el de la pared se ve tanto como el iluminado.
  box('Lit ladder (wall chord)', 0, 0.1, BAY - 0.05, BAY + 0.05, 0, EAVE, { color: STEEL });
  box('Lit ladder (lit chord)', LAD_XI - 0.05, LAD_XI + 0.05, BAY - 0.05, BAY + 0.05, 0, EAVE, { color: STEEL });
  box('Lit ladder (light strip)', LAD_XI + 0.05, LAD_XI + 0.08, BAY - 0.025, BAY + 0.025, 0.3, 3.0, { color: '#fff1d6', emissive: '#ffe9c0', glow: 1.4, solid: false });
  box('Lit ladder (light strip)', LAD_XI - 0.025, LAD_XI + 0.025, BAY + 0.05, BAY + 0.08, 0.3, 3.0, { color: '#fff1d6', emissive: '#ffe9c0', glow: 1.4, solid: false });
  box('Lit ladder (light strip)', LAD_XI - 0.025, LAD_XI + 0.025, BAY - 0.08, BAY - 0.05, 0.3, 3.0, { color: '#fff1d6', emissive: '#ffe9c0', glow: 1.4, solid: false });
  (function () {
    var COL = ['#3f7bff', '#ffffff', '#ff3a3a', '#3f7bff'], d, j;
    for (d = 0; d < 4; d++) {
      var a = [d % 2 ? LAD_XW : LAD_XI, BAY, LAD_Z[d]], b = [d % 2 ? LAD_XI : LAD_XW, BAY, LAD_Z[d + 1]];
      seg('Lit ladder (diagonal)', a, b, 0.04, { color: STEEL });
      for (j = 0; j < 13; j++) {   // la tira de píxeles: trece cubos macizos encendidos, uno cada 9 cm
        var u = (j + 0.5) / 13, x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u;
        box('Lit ladder (pixel)', x - 0.03, x + 0.03, BAY - 0.03, BAY + 0.03, z - 0.03, z + 0.03, { color: COL[d], emissive: COL[d], glow: 1.5 });
      }
    }
    // por encima de los cuatro tramos encendidos el zigzag sigue, apagado: nadie lo vuela
    for (var z0 = LAD_Z[4], up = false; z0 < EAVE - 0.5; z0 += 0.82, up = !up) {
      seg('Lit ladder (diagonal)', [up ? LAD_XW : LAD_XI, BAY, z0], [up ? LAD_XI : LAD_XW, BAY, Math.min(EAVE, z0 + 0.82)], 0.04, { color: STEEL });
    }
  })();
  // Los tres huecos, de abajo arriba. Cuentan y no llevan aro propio: su marco es la propia escalera. Cada hueco es
  // un triángulo (base en un cordón, punta en el otro) y cuenta por su forma exacta (`outline`): lo que queda libre
  // entre la cara de dentro del cordón de la base y las dos diagonales, por dentro de sus píxeles. Los tres
  // triángulos no se pisan (entre dos vecinos queda el grueso de una diagonal), así que una pasada recta vale para
  // un hueco y solo para ese, y los triángulos de al lado (el del suelo y el de encima) no cuentan.
  function rung(name, d) {   // el hueco entre la diagonal d - 1 y la d
    var base = d % 2 ? LAD_XI : LAD_XW, tip = d % 2 ? LAD_XW : LAD_XI;
    return shaped('gate', name, 0, BAY, 1, 0, S_, hollow([[base, LAD_Z[d - 1]], [base, LAD_Z[d + 1]], [tip, LAD_Z[d]]], [0.05, 0.03, 0.03]));
  }
  var G_LOW = rung('Ladder, low hole', 1);
  var G_MID = rung('Ladder, middle hole', 2);
  var G_TOP = rung('Ladder, top hole', 3);
  // Aro rojo anaranjado sobre trípode, junto a la pared A. DUDA: su x (más o menos 0,5 m). Sale del ritmo: del aro al
  // borde de la lona se tardan 0,4 s.
  var PR = ap('hoop', 'Orange ring on a tripod', 4.6, 1.49, E_, 0.65, 0.65, 0.65, led('#ff5a24'));
  // Lona negra de 3,0 x 1,9 m sobre bastidor, paralela a la pared A y a 1,4 m de ella: se pasa POR DETRÁS.
  box('Banner frame', 6.31, 9.31, 1.38, 1.43, 0.3, 2.2, { color: '#15161a' });
  banner('Banner lettering', 7.81, 1.44, 1.6, 2.6, 0.5, 0, '#15161a', 'MINI', '#ffd23a');
  banner('Banner lettering', 7.81, 1.44, 0.9, 2.6, 0.65, 0, '#15161a', 'DRONE', '#ff3a3a');
  banner('Banner lettering', 7.81, 1.44, 0.55, 2.6, 0.28, 0, '#15161a', 'CHAMPIONSHIP', '#8fd0ff');
  [6.31, 9.31].forEach(function (x) { box('Banner frame foot', x - 0.03, x + 0.03, 1.1, 1.7, 0, 0.3, { color: '#5a5d61' }); });
  var G_BAN = window_('Behind the banner, between it and the wall', 7.8, 0.69, E_, 0, 1.38, 2.2);
  // Aro verde sobre trípode alto, al final de la lona: su borde de arriba queda a la altura del de la lona.
  var GR = ap('hoop', 'Green ring on a tripod', 10.1, 2.34, 2.9, 1.2, 0.65, 0.65, led('#7dffb0'));
  // Arco blanco pequeño en el suelo: primero POR ENCIMA, luego giro cerrado a izquierdas y A TRAVÉS.
  // VISTO: se cruza de frente mirando hacia dentro del hangar (la lona queda justo a la derecha de su pie derecho).
  var WA = ap('hoop', 'Small white arch', 2.52, 4.89, 0.04, 0, 1.2, 1.2, led('#ffffff', { arch: true }));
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
  // VISTO: la tela cuelga del mástil hacia la pared A (mirando hacia dentro del hangar queda a la derecha del mástil),
  // lejos de las celdas del panal, que está pegado al mástil por el lado de las puertas.
  // Lleva las mismas letras que la banderola de la final (lo dice el piloto): «Federació Aèria Catalana», oscuras y
  // subiendo por la tela, y la punta curva por arriba (`feather`). Solo letras. El giro pone el canto recto en el mástil.
  var CLOTH = banner('Feather flag: Federació Aèria Catalana', 6.15, 3.83, 0.6, 0.7, 2.6, N_, '#fbfbf8', 'Federació Aèria Catalana', '#2a3038');
  CLOTH.vertical = true; CLOTH.feather = true;
  // PANAL: tres celdas hexagonales de tubo de led rojo punteado, con nudos verdes, de pie sobre UN poste negro de pie
  // plano y con la punta hacia arriba (un vértice arriba y otro abajo, dos lados verticales). Forman un zigzag
  // vertical: la de ABAJO, con un lado vertical en el poste y el vértice de abajo casi en el suelo; la del MEDIO, una
  // fila más arriba y media celda más lejos del poste, hacia las puertas; la de ARRIBA, otra vez en el poste, justo
  // encima de la de abajo. Un tubo vertical une el vértice de arriba de la de abajo con el de abajo de la de arriba,
  // y es el lado de la celda del medio que da al poste. VISTO en alta definición desde los dos lados y de lejos.
  // El poste es el extremo de la pared A; las celdas van del poste hacia las puertas, en un plano a lo largo de y
  // (miran hacia dentro del hangar y hacia la pared B). La bandera de pluma está pegada al poste, por el lado de la
  // pared A: VISTO; la separación (0,25 m) es DEDUCIDA, y por eso el poste va atado al mástil de la bandera.
  // Tamaños DEDUCIDOS (más o menos un 15 %): lado del tubo 0,42 m, celda de 0,73 de ancho por 0,84 de alto, todo
  // unos 2,2 m. Su sitio vale lo que el de la bandera (más o menos 0,5 m).
  // SE VUELA: tres pasadas por vuelta, cada una por una celda distinta y de arriba abajo. VISTO en cinco vueltas de
  // tres pilotos. Dos lados se ven claros y sin luz (el de la celda de arriba que baja al poste y el de la del medio
  // que sube hacia las puertas): DEDUCIDO de una sola imagen.
  // Los tubos son macizos: cada lado es una fila de cubos encendidos, como los píxeles de la escalera.
  var HC_X = FLAG.position.x, HC_Y = FLAG.position.y + 0.25;   // el poste del panal
  var HC_S = 0.42, HC_HW = 0.365, HC_HH = 0.42;                // lado del tubo, media anchura y media altura de una celda
  var HC_CELL = { low: [HC_Y + HC_HW, 0.08 + HC_HH], mid: [HC_Y + 2 * HC_HW, 0.08 + HC_HH + 1.5 * HC_S], top: [HC_Y + HC_HW, 0.08 + HC_HH + 3 * HC_S] };   // centros (y, z)
  box('Honeycomb pole', HC_X - 0.02, HC_X + 0.02, HC_Y - 0.02, HC_Y + 0.02, 0, 2.3, { color: '#17181b' });
  box('Honeycomb pole (flat foot)', HC_X - 0.2, HC_X + 0.2, HC_Y - 0.2, HC_Y + 0.2, 0, 0.02, { color: '#17181b', solid: false });
  (function () {
    var hecho = {}, nudo = {}, PLAIN = { 'top:3': 1, 'mid:0': 1 }, RED = '#ff2a2a', PALE = '#d9d2bd';
    ['low', 'mid', 'top'].forEach(function (c) {
      var yc = HC_CELL[c][0], zc = HC_CELL[c][1];
      var v = [[yc, zc + HC_HH], [yc + HC_HW, zc + HC_S / 2], [yc + HC_HW, zc - HC_S / 2], [yc, zc - HC_HH], [yc - HC_HW, zc - HC_S / 2], [yc - HC_HW, zc + HC_S / 2]];
      for (var e = 0; e < 6; e++) {
        var a = v[e], b = v[(e + 1) % 6], ka = r(a[0]) + ',' + r(a[1]), kb = r(b[0]) + ',' + r(b[1]), key = ka < kb ? ka + ' ' + kb : kb + ' ' + ka;
        if (!nudo[ka]) { nudo[ka] = 1; box('Honeycomb (joint)', HC_X - 0.035, HC_X + 0.035, a[0] - 0.035, a[0] + 0.035, a[1] - 0.035, a[1] + 0.035, { color: '#2fae5a' }); }
        if (hecho[key]) continue;   // el lado que comparten dos celdas se dibuja una vez
        hecho[key] = 1;
        var plain = PLAIN[c + ':' + e];
        seg('Honeycomb (tube)', [HC_X, a[0], a[1]], [HC_X, b[0], b[1]], 0.02, { color: plain ? PALE : '#5a1414' });
        for (var j = 0; j < 6; j++) {   // seis cubos macizos por lado, uno cada 7 cm: el punteado del tubo
          var u = (j + 0.5) / 6, y = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u;
          box('Honeycomb (pixel)', HC_X - 0.025, HC_X + 0.025, y - 0.025, y + 0.025, z - 0.025, z + 0.025, plain ? { color: PALE } : { color: RED, emissive: RED, glow: 1.4 });
        }
      }
    });
  })();
  // Las tres celdas cuentan, cada una una vez por vuelta. No llevan aro propio: su marco es el panal. La celda es un
  // hexágono de punta arriba y el del simulador es de punta al lado, así que cuenta por su forma exacta (`outline`):
  // el hexágono que queda libre por dentro de los píxeles de sus seis tubos.
  function cell(name, c, yaw) {
    var yc = HC_CELL[c][0], zc = HC_CELL[c][1];
    var v = [[yc, zc + HC_HH], [yc + HC_HW, zc + HC_S / 2], [yc + HC_HW, zc - HC_S / 2], [yc, zc - HC_HH], [yc - HC_HW, zc - HC_S / 2], [yc - HC_HW, zc + HC_S / 2]];
    return shaped('hoop', name, HC_X, 0, 0, 1, yaw, hollow(v, [0.025, 0.025, 0.025, 0.025, 0.025, 0.025]));
  }
  var H_TOP = cell('Honeycomb, top cell', 'top', W_);      // hacia la pared B
  var H_MID = cell('Honeycomb, middle cell', 'mid', E_);   // hacia dentro del hangar
  var H_LOW = cell('Honeycomb, bottom cell', 'low', E_);   // hacia dentro del hangar
  // Hexágono blanco alto sobre mástil: unas tres alturas de mesa.
  var HEX1 = ap('hexGate', 'High white hexagon', 9.35, 8.05, W_, 1.83, 0.85, 0.74, led('#f4f6ff'));
  // Fila de tres hexágonos sobre mástiles, delante de las mesas de los pilotos. Rojos en las carreras de la tarde.
  var HEXA = ap('hexGate', 'Hexagon row, first', 3.76, 10.46, N_, 1.58, 0.85, 0.74, led('#ff3a30'));
  var HEXB = ap('hexGate', 'Hexagon row, second', 3.48, 12.59, N_, 1.58, 0.85, 0.74, led('#ff3a30'));
  var HEXC = ap('hexGate', 'Hexagon row, third', 3.62, 14.61, N_, 1.58, 0.85, 0.74, led('#ff3a30'));
  // Tras el tercer hexágono, una vuelta entera a derechas a un poste: visto en cuatro pilotos.
  // DUDA: que el poste sea el propio mástil iluminado del hexágono (así se ha puesto) y no otro poste aparte.
  var MAST = add('pole', 'Lit mast of the third hexagon', 3.62, 14.61, 0, 0, { height: 1.55, poleRadius: 0.02, clearance: 0.6 }, led('#b07bff', { tube: 0.028 }));
  // Postes de led sobre pie plano junto a la salida: el giro final los deja a la derecha. DUDA: sitio (0,6 m).
  // VISTO: son tres y pasan uno tras otro, muy cerca, por la derecha (el de en medio llena el borde de la imagen).
  [[3.98, 16.12, '#3f7bff'], [5.3, 16.1, '#9fc4ff'], [6.6, 15.5, '#bff4ff']].forEach(function (c) {
    ledPole('LED pole by the start', c[0], c[1], 0, 1.4, c[2], { decor: true });
    for (var a = 0; a < 3; a++) seg('LED pole by the start (flat foot)', [c[0], c[1], 0.015], [c[0] + 0.3 * Math.cos(a * 2 * PI / 3 + 0.5), c[1] + 0.3 * Math.sin(a * 2 * PI / 3 + 0.5), 0.015], 0.02, { color: '#17181b' });
  });

  // =====================================================================================
  // LA LÍNEA
  // =====================================================================================
  // Una vuelta, del arco grande a él mismo: 37 filas, 27 que cuentan. Cada punto lleva, si se leyó, los segundos tras
  // el cruce del arco en la vuelta 1 y en la 2; los demás tiempos los reparten smoothTimes() y paceByLoad(). `tape` se recorre dos veces.
  // Vuelta 1 y vuelta 2 son dos vueltas limpias de entrenamiento del mismo piloto: 33,05 y 33,30 s de arco a arco.
  var LIFT = 2.5, T0 = r(LIFT + 1.15), F1 = r(T0 + 33.05), F2 = r(F1 + 33.3);
  var tape = [], rows = [], nRow = 0;
  function P(x, y, z) { tape.push({ p: [r(x), r(y), r(z)], t: null }); }
  // Un giro como arco de círculo en planta: de a0 a a1 grados alrededor de (cx, cy), con la z repartida de z0 a z1.
  // Así ningún giro de la línea queda más cerrado que su radio (a mano salían codos de 0,3 m).
  function arc(cx, cy, rad, a0, a1, z0, z1, paso) {
    var nn = Math.max(1, Math.round(Math.abs(a1 - a0) / (paso || 30)));
    for (var q = 0; q <= nn; q++) { var a = (a0 + (a1 - a0) * q / nn) * PI / 180; P(cx + rad * Math.cos(a), cy + rad * Math.sin(a), z0 + (z1 - z0) * q / nn); }
  }
  function T(x, y, z, a, b) { tape.push({ p: [r(x), r(y), r(z)], t: (a === undefined ? null : [r(T0 + a), r(F1 + b)]) }); return tape.length - 1; }
  // Pasar por un hueco: entrada en la secuencia y punto de la línea en su centro (o.dz lo sube o lo baja).
  function fly(el, entry, kind, colour, a, b, o) {
    o = o || {};
    seq.push({ id: 'sq-' + (seq.length + 1), elementId: el.id, apertureIndex: 0, entry: entry, passSide: null, clearance: null, overridden: true });
    var z = centreZ(el) + (o.dz || 0), at = T(el.position.x + (o.dx || 0), el.position.y, z, a, b);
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
  P(8.25, 12.4, 0.85); P(7.95, 11.4, 1.05); arc(8.47, 10.52, 0.62, 180, 255, 1.22, 1.3, 25);   // gancho ancho hacia el extremo de la mesa
  fly(G_OVER, 1, 'window', 'none', 1.2, 1.1);                                 // 2  sobre la mesa, de través, entre los tubos
  // No hay lágrima: sale un metro, frena girando sobre sí mismo junto al tubo de la pared A, se deja caer y vuelve.
  // VISTO: 0,5 s después de cruzar ve la mesa de lado desde su esquina, a un metro; 0,15 s antes de entrar está a
  // 0,7 m de ella, a la altura del tablero y con la mesa de frente. La línea es una horquilla de un palmo de ancho.
  P(9.45, 9.8, 1.4); P(9.88, 9.62, 1.22); P(9.8, 9.5, 0.98);
  mark('Dropping to leg height, the table square ahead', 9.5, 9.78, 0.62, 1.85, 1.75);
  fly(G_UNDER, 1, 'window', 'none', 2.2, 2.1);                                // 3  bajo la mesa
  P(8.1, 9.5, 0.42); P(7.55, 8.8, 0.52); P(7.2, 8.15, 0.58);
  fly(FG_E, -1, 'square', 'green', 2.9, 2.8);                                 // 4  pórtico, hueco punteado del este, hacia la pared A
  // VISTO a 0,1 s: el gancho es un golpe de medio segundo. Cruza el hueco en diagonal, a los 0,15 s ya va hacia la
  // pared B pegado a la fila, con el trípode del oeste delante, y a los 0,45 s está encima de la barra, junto a ese
  // trípode. Con tan poco tiempo no cabe una media vuelta: es UN solo arco a derechas de 0,8 m de radio y 140 grados,
  // que no se aleja más de medio metro de la fila y sube un metro (unos 2 g a su ritmo).
  arc(6.24, 7.82, 0.785, -46, -134, 0.78, 1.36, 22);
  mark('Back over the frame gate', 5.5, 7.55, 1.6, 3.4, 3.3);                 // 5  de vuelta por encima de la barra, junto al trípode del oeste
  // el lado de las puertas es una horquilla estrecha y lenta: sube sobre la placa 4C, se para casi arriba, a unos 2 m
  // de la fila, mirando los tres huecos desde lo alto. VISTO a 0,1 s: de ahí se deja caer casi en el sitio hasta la
  // altura de la barra y aún más abajo, sin acercarse (medio segundo viendo los tres huecos igual de anchos, desde
  // 1,6 o 2 m), y entra de un tirón por el hueco del oeste. En otra vuelta entra sin esa espera: es cosa de cada vuelta.
  P(5.3, 8.5, 1.84); P(5.32, 9.2, 1.92);
  mark('Top of the hairpin on the door side, looking down at the row', 5.55, 9.42, 1.9, 3.85, 3.75);
  T(5.8, 9.5, 1.05, 4.25, 4.2); T(5.83, 9.2, 0.8, 4.45, 4.38); T(5.83, 8.5, 0.62, 4.7, 4.6);
  fly(FG_W, -1, 'square', 'white', 4.87, 4.82);                                // 6  hueco punteado del oeste, hacia la pared A
  P(5.82, 7.1, 0.58); arc(5.27, 6.72, 0.55, 0, -180, 0.58, 0.58); P(4.73, 7.05, 0.58);
  fly(FG_B, 1, 'square', 'blue', 5.7, 6.2);                                   // 7  hueco azul, hacia las puertas
  // primero recto hacia las puertas, sin prisa, con el poste que cambia de color a medio metro por la derecha; luego
  // se abre hacia dentro del hangar hasta el poste del pivote: al llegar, el poste queda delante y el aro bajo asoma
  // por su derecha. El tiempo de la vuelta 2 en el poste de color es el de la 1 llevado a su tramo (a ojo).
  P(4.70, 8.20, 0.68); P(4.80, 9.10, 0.78);
  round(LP1, 4.80, 9.80, 0.84, 'right', 'pink', 6.6, 7.07);
  P(5.70, 10.90, 0.88); P(6.70, 11.40, 0.85);
  round(LP2, 7.2, 12.32, 0.8, 'left', 'white', 7.3, 7.75);   // 8  el poste, justo delante
  P(6.5, 12.5, 0.72); P(5.7, 12.4, 0.66); P(5.0, 12.25, 0.63);
  fly(BR2, 1, 'ring', 'blue', 8.25, 8.65);                                    // 9  aro azul bajo, hacia la pared B
  // a lo largo de las mesas de los pilotos hacia la escalera, subiendo deprisa hasta el hueco de arriba
  P(3.65, 11.95, 0.68); P(3.1, 11.4, 0.8); P(3.0, 10.6, 1.0); P(2.9, 9.6, 1.3); P(2.4, 8.4, 1.7); P(1.5, 7.1, 2.1); P(0.8, 6.05, 2.38);
  // LA ESCALERA: tres huecos distintos, bajando, con dos vueltas a izquierdas al cordón iluminado. Cada vuelta es un
  // óvalo largo a lo largo de la pared, para llegar a cada hueco casi de frente.
  var HOLES = LADDER_UP ? [G_LOW, G_MID, G_TOP] : [G_TOP, G_MID, G_LOW];
  var LCX = 1.15, LAE = 0.6, LB = 1.1;   // centro del óvalo en x, semieje hacia la nave y semieje a lo largo de la pared
  function loop(g0, g1, a0, a1) {        // del hueco g0 (180 grados) al g1 (540), en sentido contrario al reloj
    var z0 = centreZ(g0), z1 = centreZ(g1);
    for (var a = a0; a <= a1 + 1e-9; a += 30) {
      var ax = a < 270 ? LCX - g0.position.x : a > 450 ? LCX - g1.position.x : LAE, u = (a - 180) / 360, sm = u * u * (3 - 2 * u);
      tape.push({ p: [r(LCX + ax * Math.cos(a * PI / 180)), r(BAY + LB * Math.sin(a * PI / 180)), r(z0 + (z1 - z0) * sm)], t: null, loop: true });
    }
  }
  function hallSide(g0, g1) { return [LCX + LAE, BAY, r((centreZ(g0) + centreZ(g1)) / 2)]; }
  fly(HOLES[0], 1, 'window', 'none', 9.8, 10.15);                             // 9  escalera, primer hueco
  loop(HOLES[0], HOLES[1], 210, 330);
  mark('Round the lit chord of the ladder, first loop', hallSide(HOLES[0], HOLES[1])[0], BAY, hallSide(HOLES[0], HOLES[1])[2]);   // 10 por el lado de la nave
  loop(HOLES[0], HOLES[1], 390, 510);
  fly(HOLES[1], 1, 'window', 'none', 11.95, 12.1);                            // 11 escalera, segundo hueco
  loop(HOLES[1], HOLES[2], 210, 330);
  mark('Round the lit chord of the ladder, second loop', hallSide(HOLES[1], HOLES[2])[0], BAY, hallSide(HOLES[1], HOLES[2])[2]);  // 12
  loop(HOLES[1], HOLES[2], 390, 510);
  fly(HOLES[2], 1, 'window', 'none', 14.23, 14.1);                            // 13 escalera, tercer hueco
  if (LADDER_UP) { P(0.62, 4.25, 2.38); P(1.0, 3.5, 2.15); P(1.9, 2.6, 1.7); P(3.0, 1.9, 1.28); P(3.9, 1.55, 1.03); }   // sale alto y baja hacia el aro naranja
  else { P(0.8, 4.3, 0.9); P(1.6, 3.5, 0.95); P(2.8, 2.4, 0.97); P(3.9, 1.65, 0.97); }
  fly(PR, 1, 'ring', 'orange', 15.45, 15.15);                                 // 14 aro naranja
  P(5.2, 1.4, 0.97); P(5.8, 1.05, 1.0); P(6.5, 0.76, 1.0);
  fly(G_BAN, 1, 'window', 'none');                                            // 15 por detrás de la lona
  P(9.3, 0.72, 1.0); arc(10.7, 1.53, 0.8, -90, 82, 1.12, 1.52);   // sale ancho por el final de la lona
  fly(GR, 1, 'ring', 'green', 17.6, 17.1);                                    // 16 aro verde, casi de frente
  // VISTO a 0,03 s: del aro verde va derecho al panal y lo cruza por la celda de ARRIBA hacia la pared B, con el poste
  // y la bandera a la izquierda. Tiempo de la vuelta 1 leído; el de la 2, llevado a su tramo (a ojo).
  P(9.0, 2.9, 1.6); P(7.9, 3.9, 1.7); P(7.0, 4.55, 1.76);
  fly(H_TOP, 1, 'hex', 'red', 18.57, 18.09);                                  // 17 panal, celda de arriba, hacia la pared B
  P(5.2, 5.05, 1.74); P(3.8, 5.5, 1.66);
  mark('Over the small white arch', 2.52, 5.8, 1.58);                        // 18 por encima del arco pequeño, sobre su pie del lado de las puertas
  // VISTO: pasa por encima y sigue hasta casi la escalera; allí media vuelta a izquierdas, cayendo en picado, y sale
  // de frente por el arco
  arc(1.8, 5.34, 0.55, 90, 270, 1.42, 0.62);
  fly(WA, 1, 'arch', 'white', 19.85, 19.4);                                   // 19 y a través, hacia dentro del hangar
  // VISTO a 0,03 s: al salir del arco el panal queda de frente; sale despacio de la horquilla, sube un poco y lo cruza
  // por la celda del MEDIO 1 s después del arco, con el tubo vertical, el poste y la bandera a la derecha; de ahí
  // acelera hasta pasar sobre el arco de píxeles. En la vuelta 2 ese tiempo no se leyó (a ojo).
  P(4.3, 4.95, 0.8); P(5.3, 5.1, 1.0);
  fly(H_MID, 1, 'hex', 'red', 20.87, 20.24);                                  // 20 panal, celda del medio, hacia dentro del hangar
  P(8.5, 5.0, 1.4); P(10.3, 4.55, 1.65); P(11.2, 4.2, 1.8);
  mark('Over the pixel arch', 12.0, 4.0, 1.9, 21.55, 20.9);                  // 21 por encima del arco de píxeles
  // gira sobre sí mismo encima del arco, frena a unos 2 m de él ya mirando a la pared B, y baja: media vuelta corta
  // y lenta a derechas. En la vuelta 2 estos tiempos no se leyeron: son los de la 1 encogidos a su tramo (a ojo).
  P(13.1, 4.22, 1.78); T(13.85, 4.2, 1.5, 21.95, 21.24); P(13.98, 3.92, 1.22); T(13.75, 3.68, 0.98, 22.25, 21.5); P(12.9, 3.6, 0.76);
  fly(GA, 1, 'arch', 'blue', 22.7, 21.9);                                     // 22 arco de píxeles, hacia la lona
  P(10.8, 3.2, 0.82); P(9.6, 2.95, 0.9); P(8.5, 2.9, 0.9); P(6.9, 2.82, 0.9); P(5.9, 3.1, 0.9);   // por delante de la lona
  // VISTO a 0,1 s en dos vueltas: rápido por la recta, y la bandera no se rodea ceñida. El mástil pasa de través a la
  // derecha, a menos de un metro, 0,95 s después del arco; él sigue de largo frenando hacia la pared B, se queda a
  // unos 2 m del mástil mirándolo de frente (la bandera en el centro de la imagen, la lona detrás a su derecha) y
  // vuelve hacia dentro del hangar con ella delante, bajando: cruza el panal por la celda de ABAJO, la que tiene un
  // lado en el poste, con el mástil OTRA vez a la derecha, pegado, 1,25 s después de la primera. Es una horquilla que
  // se pasa de largo, de un palmo de ancho, alrededor de la bandera y del poste del panal a la vez.
  // Distancias DEDUCIDAS del tamaño de la bandera en la imagen. Los tiempos de la vuelta 2 son los de la 1 llevados
  // a su tramo (a ojo).
  round(FLAG, 5.3, 3.95, 0.9, 'right', 'white', 23.65, 22.93);                 // 23 la bandera, hacia las puertas
  P(4.6, 4.42, 0.9);
  mark('Overshoot past the feather flag, turning back to face it', 3.95, 4.7, 0.9, 24.05, 23.33);
  T(4.9, 4.8, 0.7, 24.5, 23.79);
  fly(H_LOW, 1, 'hex', 'red', 24.90, 24.19);                                  // 24 panal, celda de abajo, hacia dentro del hangar
  P(8.5, 5.62, 1.05);
  fly(BR1, 1, 'ring', 'blue', 25.6, 24.9);                                    // 25 aro azul y blanco
  arc(11.4, 7.27, 0.82, -90, 90, 1.5, 2.2); P(10.3, 8.07, 2.2);   // media vuelta ancha a izquierdas, subiendo
  fly(HEX1, 1, 'hex', 'white', 27.17, 26.12);                                  // 26 hexágono alto, hacia la pared B
  P(8.0, 8.15, 2.15); P(6.6, 8.4, 2.08); P(5.3, 8.7, 2.0); P(4.35, 9.1, 1.97); P(3.85, 9.7, 1.95);
  fly(HEXA, 1, 'hex', 'red', 28.85, 27.55, { dx: -0.07 });                                   // 27
  fly(HEXB, 1, 'hex', 'red', 29.25, 27.95, { dx: 0.08 });                                   // 28
  fly(HEXC, 1, 'hex', 'red', 29.7, 28.45);                                    // 29
  // La vuelta entera al mástil del tercer hexágono, a derechas y cayendo: un círculo de unos 0,9 m de radio que baja por el
  // lado de la nave, cruza hacia la pared B entre los mástiles del segundo y del tercero y vuelve hacia las puertas
  // con el mástil a la derecha. No pasa otra vez por el hexágono: va por debajo. El simulador cuenta un poste que va
  // justo detrás de un hueco en su mismo sitio por el lado al que se vuelve, así que la pasada que cuenta es la del
  // lado de la nave, hacia la pared A; el paso de después, ya hacia las puertas, es una fila que no cuenta.
  arc(4.25, 14.98, 0.63, 180, 0, 1.88, 1.4);
  round(MAST, 4.88, 14.3, 1.2, 'right', 'purple');                             // 30 vuelta entera al mástil del tercer hexágono
  arc(3.94, 13.95, 0.94, 0, -180, 1.1, 0.9);
  mark('Under the third hexagon, its mast on the right', 3.0, 14.61, 0.9, 31.2, 30.9);   // 31 otra vez hacia las puertas
  P(3.1, 15.3, 0.95); P(3.4, 16.2, 1.0); P(4.1, 16.7, 1.0);
  mark('Final turn in front of the pilots', 5.3, 16.75, 1.0);                 // 32 media vuelta a derechas ante los pilotos, los tres postes a la derecha
  P(6.5, 16.5, 1.0); P(7.3, 15.9, 0.95); P(7.9, 15.0, 0.85); P(8.3, 14.2, 0.75);

  // ---- la cuerda roja de led del suelo -----------------------------------------------------------------------------
  // En la pista había una cuerda roja que seguía la línea por el suelo. No se trazó: aquí sigue la línea del modelo
  // (menos las vueltas a la escalera), así que es un adorno que además enseña por dónde se va.
  (function () {
    var ps = [];
    tape.forEach(function (c, j) {
      if (!c.loop) ps.push([c.p[0], c.p[1], 0.015]);
    });
    rope('Red LED rope on the floor', ps, '#ff2a2a', 0.9, 0.02);
  })();
  // Los detalles, al final del documento: detrás de todo lo que es pista.
  for (var lq = 0; lq < luego.length; lq++) luego[lq]();   // la lista crece mientras se recorre: una persona deja lo suyo para luego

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
  var loads = paceByLoad(route2, leido);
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

  // smoothTimes() reparte el tiempo entre dos lecturas a velocidad casi constante, y en una horquilla eso pide 4 g o
  // más. Un whoop frena en las horquillas y corre en las rectas. Aquí, entre cada dos tiempos LEÍDOS (que no se
  // tocan), el tiempo se reparte como lo haría un piloto: la velocidad en cada punto de la curva tiene un tope según
  // lo cerrada que sea (aceleración lateral A), y acelerar y frenar de un punto al siguiente tienen el suyo (0,7 A).
  // A es propia de cada tramo entre lecturas y es la MENOR que hace cuadrar su tiempo leído: así cada tramo se vuela
  // con la carga más baja que permite el ritmo de verdad. La curva es la misma que dibuja el simulador (Catmull-Rom
  // centrípeta por los puntos). Devuelve la carga de cada tramo, en g.
  function paceByLoad(route, fixed) {
    var N = route.length, SUBS = 12, i, k, q;
    var v3 = function (a, b) { return [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; }, ln = function (v) { return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); };
    var ad = function (a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }, ml = function (a, f) { return [a[0] * f, a[1] * f, a[2] * f]; };
    function cat(p0, p1, p2, p3, u) {
      var kn = function (a, b) { return Math.max(1e-4, Math.sqrt(ln(v3(a, b)))); };
      var t0 = 0, t1 = t0 + kn(p0, p1), t2 = t1 + kn(p1, p2), t3 = t2 + kn(p2, p3), t = t1 + (t2 - t1) * u;
      var mix = function (a, b, ta, tb) { return ad(ml(a, (tb - t) / (tb - ta)), ml(b, (t - ta) / (tb - ta))); };
      var a1 = mix(p0, p1, t0, t1), a2 = mix(p1, p2, t1, t2), a3 = mix(p2, p3, t2, t3);
      return mix(mix(a1, a2, t0, t2), mix(a2, a3, t1, t3), t1, t2);
    }
    var pts = [], knot = [];
    for (i = 0; i < N - 1; i++) {
      var p0 = i > 0 ? route[i - 1] : ad(route[0], v3(route[1], route[0])), p3 = i + 2 < N ? route[i + 2] : ad(route[N - 1], v3(route[N - 2], route[N - 1]));
      knot.push(pts.length);
      for (k = 0; k < SUBS; k++) pts.push(cat(p0, route[i], route[i + 1], p3, k / SUBS));
    }
    knot.push(pts.length); pts.push(route[N - 1].slice(0, 3));
    var M = pts.length, ds = [0], cur = [], sec = [], nSec = 0;
    for (i = 1; i < M; i++) ds[i] = Math.max(1e-4, ln(v3(pts[i - 1], pts[i])));
    cur[0] = cur[M - 1] = 0;
    for (i = 1; i < M - 1; i++) {   // curvatura: el círculo por tres puntos, con los vecinos a 2 pasos
      var a = pts[Math.max(0, i - 2)], b = pts[i], c = pts[Math.min(M - 1, i + 2)], u = v3(a, b), w = v3(b, c), e = v3(a, c);
      var cr = ln([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]), den = ln(u) * ln(w) * ln(e);
      cur[i] = den < 1e-9 ? 0 : 2 * cr / den;
    }
    for (i = 0, q = 0; i < N - 1; i++) { for (k = knot[i]; k < knot[i + 1]; k++) sec[k] = q; if (fixed[i + 1]) q++; }
    sec[M - 1] = q - 1; nSec = q;
    var want = [], first = [], A = [], prevFix = 0;
    for (i = 1; i < N; i++) if (fixed[i]) { want.push(route[i][3] - route[prevFix][3]); first.push(knot[prevFix]); prevFix = i; }
    first.push(M - 1);
    for (q = 0; q < nSec; q++) A[q] = 15;
    var VMAX = 9, v = [], T = [];
    function profile() {
      for (i = 0; i < M; i++) { var s = sec[Math.min(i, M - 1)]; v[i] = Math.min(VMAX, cur[i] > 1e-6 ? Math.sqrt(A[s] / cur[i]) : VMAX); }
      v[0] = Math.min(v[0], 0.4);
      for (i = 1; i < M; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] * v[i - 1] + 2 * 0.7 * A[sec[i]] * ds[i]));
      for (i = M - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] * v[i + 1] + 2 * 0.7 * A[sec[i]] * ds[i + 1]));
      T[0] = 0;
      for (i = 1; i < M; i++) T[i] = T[i - 1] + 2 * ds[i] / (v[i] + v[i - 1]);
    }
    for (var sweep = 0; sweep < 400; sweep++) {
      profile();
      var worst = 0;
      for (q = 0; q < nSec; q++) {
        var got = T[first[q + 1]] - T[first[q]], f = got / want[q];
        worst = Math.max(worst, Math.abs(f - 1));
        A[q] = Math.max(1.5, Math.min(80, A[q] * Math.pow(f, 1.2)));
      }
      if (worst < 0.002) break;
    }
    // los tiempos de los puntos libres, encajados en su tramo
    for (q = 0, prevFix = 0, i = 1; i < N; i++) {
      if (!fixed[i]) continue;
      var ta = T[knot[prevFix]], tb = T[knot[i]], ra = route[prevFix][3], rb = route[i][3];
      for (k = prevFix + 1; k < i; k++) route[k][3] = Math.round((ra + (rb - ra) * (T[knot[k]] - ta) / (tb - ta)) * 1000) / 1000;
      prevFix = i;
    }
    for (i = 1; i < N; i++) if (!(route[i][3] > route[i - 1][3])) throw new Error('route time not increasing at point ' + i);
    return A.map(function (x) { return Math.round(x / 9.81 * 100) / 100; });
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
      { x: 1.4, y: 5.0, z: 2.0, color: '#3f6bff', intensity: 1.2, range: 2.6 }    // la escalera iluminada
    ],
    credit: { designer: 'Mini Drone Championship (original course)', series: 'Mini Drone Championship 2026, Round 3', sponsor: '', source: 'Reconstructed from pilots\' own onboard recordings, photos and visitor videos of the race day', broughtOverBy: '', note: 'Approximate fan reconstruction of the hangar and the lap. Third draft: order and directions are as flown, no opening is flown twice; see the generator for what is guessed.' },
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
  return { doc: doc, route: route, passes: passes, hover: hover, looks: [], route2: route2, looks2: [], laps: laps, ref: ref, timing: { t0: T0, f1: F1, f2: F2, liftoff: LIFT }, loads: loads };
}
