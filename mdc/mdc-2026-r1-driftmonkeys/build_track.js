// Mini Drone Championship 2026, prueba 1: Drift Monkeys BCN de día (25 de abril de 2026), como documento de
// circuito de whoop de WebFPV. Es una PRIMERA VERSIÓN: nave reconocible, piezas más o menos en su sitio y una línea
// que se puede volar y que dura lo que duraron las vueltas rápidas de verdad.
//
// EL ORDEN DE LAS PUERTAS NO ESTÁ CONFIRMADO. De esta prueba no hay ningún vídeo de una vuelta entera: solo un
// resumen público hecho de planos de medio segundo a dos segundos y medio. El orden está compuesto de trozos:
//   - VISTO en un plano de a bordo sin cortes: arco, los dos postes de la chicane, rampa de palés con el cuadro
//     azul y el cuadro verde de la esquina (1 a 5); par verde ida y vuelta y doble azul ida y vuelta (9 a 12).
//   - VISTO suelto, con su sitio en la vuelta sacado del reloj de la retransmisión y de los tiempos de FPVScores:
//     par rosa (6 y 7), cubo amarillo (15), hexágono suelto y poste del testero B (19 y 20), pareja de hexágonos
//     (21), aro verde y arco (25 y 1).
//   - SUPUESTO, sin ningún paso en vídeo: el aro cian (8), la espiral y su sentido (13 y 14), la torre de hexágonos
//     y cuál de sus celdas (16), el orden entre torre y par morado y la vuelta por el morado (17 y 18). Los tres
//     aros de pie del testero A (22 a 24) salen de la cuerda led del suelo.
//   - El aro cian del lado de la otra pared se ve y no se ha podido atar a la vuelta: está puesto y no cuenta.
// DUDA marca cada cosa floja en su sitio.
//
// De dónde sale lo demás (las lecturas no están en el repositorio; las guarda quien hizo el circuito):
//   - La nave: mdc/driftmonkeys/hall.js, que comparte con la prueba 2. Aquí va de día, con sus tubos encendidos.
//   - Los sitios son estimaciones a ojo sobre vistas generales: más o menos 2 m a lo largo y a lo ancho. Las alturas
//     de lo colgado son lo más flojo: dependen del alto del alero, que es una suposición (6,5 m). Lo que se ha
//     movido dentro de ese margen para que la línea se pueda volar se dice en cada pieza.
//   - La línea ENTRE piezas está puesta a mano. Sus tiempos NO son leídos: los pone un modelo de ritmo (frena en
//     las curvas según su radio, acelera en las rectas) y luego cada vuelta se estira para que dure lo que duró una
//     de verdad: la carrera más rápida de la prueba en FPVScores («E Round 1», el ganador: salida 1,685 s, primera
//     vuelta 28,757 s y segunda 27,823 s). CLOCK compara con las pocas marcas de reloj que da el resumen.
//
// Marco del documento: el de mdc/driftmonkeys/hall.js. Origen en la esquina del testero del mural (B, x = 0) con la
// pared de la tarima (y = 0); x hacia el testero de la persiana (A, 28,5); y hacia la otra pared larga (20,5).
// Giro 0 mira a +x, PI/2 a +y. Una pieza se vuela a favor de su giro cuando entry es +1.
//
// JS llano y sin imports, como mdc/build_track.js. Necesita cargado antes mdc/driftmonkeys/hall.js (dmKit, dmHall).
// buildMdcR1() devuelve { doc, route, passes, hover, looks, route2, looks2, laps, ref, timing, pace, clock }, lo
// mismo que buildMdc(), para que mdc/tools/check_route.js (la línea y el contador de puertas) y
// mdc/tools/make_ghost.js (el fantasma) sirvan tal cual.
//   route2 = [[x, y, z, t], ...]: del pad al final de la segunda vuelta; t = segundos desde la señal de salida.
//   route  = lo mismo hasta el final de la primera vuelta.
//
// Se regenera con: node mdc/mdc-2026-r1-driftmonkeys/tools/regenerar.cjs
//
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
function buildMdcR1() {
  var PI = Math.PI, N_ = PI / 2, S_ = -PI / 2, W_ = PI, E_ = 0;
  var K = dmKit(), H = dmHall(K, { night: false });
  var els = K.els, seq = K.seq, add = K.add, box = K.box, seg = K.seg, rope = K.rope, ring = K.ring, banner = K.banner, tbl = K.tbl, chair = K.chair, person = K.person;
  var led = K.led, ap = K.ap, ledPole = K.ledPole, centreZ = K.centreZ, r = K.r, ext = K.ext;
  var dir = function (dx, dy) { return Math.atan2(dy, dx); };

  // =====================================================================================
  // LA PISTA
  // =====================================================================================
  // Todo es led RGB y cambia de color sin parar. Aquí lleva cada pieza el color que más se le ve; los pares
  // colgados sí mantuvieron el suyo todo el día. Lo colgado es de puntos; los aros de pie y el arco, de tubo.
  var PINK = '#ff4fb0', BLUE = '#3f6bff', CYAN = '#2fd8e0', GREEN = '#35e06a', ORANGE = '#ff9a1a', YELLOW = '#ffd83a', PURPLE = '#a85cff', REDL = '#ff4a5a', WHITEL = '#e8eeff';
  var DARK = '#2a2c30';
  // Algo colgado: centro del hueco en (x, y, z), con su cinta hasta la cubierta.
  function hung(type, name, x, y, z, yaw, w, h, colour, extra) {
    var e = ext({ dotted: true, floating: true, tube: 0.02 }, extra), strap = !e.noStrap;
    delete e.noStrap;
    var el = ap(type, name, x, y, yaw, z - h / 2, w, h, led(colour, e));
    if (strap) H.hang(name + ' (strap)', x, y, z + h / 2 + 0.02);
    return el;
  }
  // Algo sobre pie: centro del hueco a z.
  function stood(type, name, x, y, z, yaw, w, h, colour, extra) { return ap(type, name, x, y, yaw, z - h / 2, w, h, led(colour, extra)); }

  // ---- la salida: tres pads delante de los pilotos, mirando al testero B --------------------------------------------
  // En la nave eran tres paneles led inclinados sobre trípodes de unos 0,7 m; aquí son los soportes con panel de la
  // edición, a esa altura. Se sale recto hacia el arco azul; el aro verde de al lado no se pasa en la salida.
  var PAD = 0.72, PADX = 21.5, PADY = 5.5;
  add('startPads', '', PADX, PADY, PAD, W_, { pads: 3, spacing: 0.8, padSize: 0.15 }, { color: REDL, fade: ['#ff4a5a', '#ffd83a'], tube: 0.006 });
  // Los pilotos, sentados en fila detrás, de cara a la pista.
  [[22.9, 4.2, '#5f7466'], [23.0, 5.5, '#3a3d42'], [22.9, 6.8, '#8a5a4a']].forEach(function (c) { chair(c[0], c[1], W_); person(c[0], c[1], W_, c[2]); });
  // Público y pilotos que esperan, en la tarima.
  [[4.55, '#7a6a8a'], [7.55, '#b9b7a8'], [10.55, '#30523c'], [13.55, '#6a2f2f'], [14.45, '#48556e'], [16.55, '#5f7466']].forEach(function (c) { person(c[0], 1.15, N_, c[1], H.platform.height); });

  // ---- las piezas, en el orden PROPUESTO de la vuelta --------------------------------------------------------------
  // 1. Arco azul: tubo led doblado en arco alto, los dos pies en el suelo. Es la primera pieza tras la salida y la
  // última de la vuelta. DUDA: que sea la de cronometraje es la mejor lectura (a 8 m de los pads, que casa con
  // salidas de 1,3 a 1,8 s); no se ve ningún sensor. La otra candidata es el aro verde (25).
  var T = ap('hoop', 'Blue arch (timing gate)', 13.5, 5.0, W_, 0, 2.2, 2.3, led('#5f8cff', { arch: true, tube: 0.025 }));
  // 2 y 3. Chicane de dos postes led: el primero se deja a la derecha y se gira a derechas; el segundo (un bidón
  // rojo y blanco con varios tubos) se rodea a izquierdas.
  var PO1 = ledPole('Chicane pole 1', 10.5, 4.4, 0, 2.2, '#bfffd6');
  // DUDA: el bidón está 0,7 m más cerca de la tarima que en la lectura: las marcas de reloj del principio de la
  // vuelta piden un tramo más corto que el dibujado (CLOCK).
  var PO2 = ledPole('Chicane pole 2 (drum with poles)', 8.5, 6.5, 0, 2.5, GREEN);
  box('Red and white drum', 8.28, 8.72, 6.28, 6.72, 0, 0.5, { color: '#c8322c', solid: false });
  box('Red and white drum (band)', 8.27, 8.73, 6.27, 6.73, 0.2, 0.32, { color: '#ecece6', solid: false });
  ledPole('Drum pole', 8.36, 6.64, 0, 2.3, PINK, { decor: true });
  ledPole('Drum pole', 8.64, 6.38, 0, 2.4, WHITEL, { decor: true });
  // 4. Cuadro azul de puntos sobre una pila de palés que hace de rampa, delante de la tarima.
  // DUDA: los palés van a escuadra con la nave (en las fotos están algo girados); el cuadro sí va girado.
  var PZ = [0.3, 0.6, 0.9];
  [[6.6, 7.4], [5.8, 6.6], [5.0, 5.8]].forEach(function (s, j) {
    box('Pallet stack', s[0], s[1], 4.4, 5.6, 0, PZ[j], { color: '#b08a58' });
    for (var q = 1; q * 0.15 < PZ[j]; q++) box('Pallet stack (gap)', s[0] - 0.005, s[1] + 0.005, 4.395, 5.605, q * 0.15 - 0.02, q * 0.15 + 0.02, { color: '#6b5131', solid: false });
  });
  banner('Cloth banner on the pallet stack', 6.2, 4.37, 0.05, 2.2, 0.8, 0, '#f1f1ee');
  var BS = add('gate', 'Blue dotted square on the pallet ramp', 5.4, 5.0, 0.9, dir(-1, -0.42), { levels: 1, sillH: 0.15, clearW: 1.0, clearH: 1.0, levelPitch: 1.04 }, led(BLUE, { dotted: true, tube: 0.02 }));
  ledPole('LED pole on the pallet stack', 5.78, 4.48, 0.9, 1.5, WHITEL, { decor: true });
  // 5. Cuadro verde de puntos colgado en la esquina del testero B con la pared de la tarima: se pasa hacia la
  // esquina y se gira fuerte a izquierdas, subiendo por encima de la tarima.
  var GS = hung('gate', 'Green dotted square in the corner', 2.6, 3.4, 2.8, dir(-1, -1), 1.2, 1.2, GREEN);
  // 6 y 7. Par rosa: dos aros de puntos en una barra corta que cuelga de un palo rojo de la segunda cercha. Se pasa
  // uno alejándose de la tarima y, tras media vuelta a derechas, el otro de vuelta.
  // DUDA: cuál de los dos va primero es la lectura de un solo plano.
  var PA = hung('hoop', 'Pink pair, End B side ring', 8.8, 4.5, 4.5, N_, 1.2, 1.2, PINK, { noStrap: true });
  var PB = hung('hoop', 'Pink pair, End A side ring', 10.3, 4.5, 4.5, S_, 1.2, 1.2, PINK, { noStrap: true });
  seg('Pink pair bar', [8.1, 4.5, 5.14], [11.0, 4.5, 5.14], 0.04, { color: DARK });
  seg('Pink pair pole', [H.TRUSS_X[1], 4.5, 5.14], [H.TRUSS_X[1], 4.5, H.EAVE - 0.1], 0.05, { color: '#b3221f' });
  // 8. Par cian: dos aros en los extremos de un tubo de cobre colgado bajo la cercha del medio. SUPUESTO: el del
  // lado de la tarima se pasa hacia el testero A, de camino del par rosa al par verde. No hay ningún paso en vídeo.
  var MX = H.TRUSS_X[2];
  var CD = hung('hoop', 'Cyan pair, drivers side ring', MX, 8.75, 4.7, E_, 1.3, 1.3, CYAN, { noStrap: true });
  // El otro aro del par: se ve en todas las vistas y no se ha podido atar a la vuelta. DUDA: casi seguro se pasaba.
  hung('hoop', 'Cyan pair, far side ring (not in the lap as read)', MX, 11.75, 4.7, E_, 1.3, 1.3, CYAN, { noStrap: true, decor: true });
  seg('Cyan pair pipe', [MX, 8.0, 5.4], [MX, 12.5, 5.4], 0.04, { color: '#b87333' });
  H.hang('Cyan pair pipe (strap)', MX, 8.3, 5.42); H.hang('Cyan pair pipe (strap)', MX, 12.2, 5.42);
  // 9 y 10. Par verde: dos aros en una barra justo bajo la cuarta cercha. El del lado de la tarima hacia el testero
  // A, giro en redondo a izquierdas y el otro de vuelta.
  var GX = H.TRUSS_X[3];
  var G1 = hung('hoop', 'Green pair, drivers side ring', GX, 8.4, 5.65, E_, 1.3, 1.3, GREEN, { noStrap: true });
  var G2 = hung('hoop', 'Green pair, far side ring', GX, 11.0, 5.65, W_, 1.3, 1.3, GREEN, { noStrap: true });
  seg('Green pair bar', [GX, 7.6, 6.34], [GX, 11.8, 6.34], 0.03, { color: DARK });
  // 11 y 12. Doble azul: dos aros que se tocan DENTRO de la cercha del medio, uno a cada lado del montante central.
  // Se llega subiendo desde el par verde por encima del par cian; el del lado de la otra pared hacia el mural, media
  // vuelta cerrada a izquierdas y el otro de vuelta.
  // DUDA: de 1,2 m y a 7,15 m (la lectura da 1,4 y 7,3): es lo que cabe entre el cordón, el montante y la diagonal
  // de la cercha dibujada. Podría estar una cercha más hacia el mural.
  var BF = hung('hoop', 'Blue double, far side ring', MX, 10.9, 7.15, W_, 1.2, 1.2, BLUE, { noStrap: true });
  var BD = hung('hoop', 'Blue double, drivers side ring', MX, 9.6, 7.15, E_, 1.2, 1.2, BLUE, { noStrap: true });
  // 13 y 14. Espiral naranja: una hélice de cuatro vueltas de 1 m colgada bajo la primera cercha desde el testero
  // A, con el eje a lo ancho. Cuentan su primera y su última espira.
  // SUPUESTO: que se pase aquí y en este sentido (hacia la otra pared). En la prueba 2 se leyó al revés.
  // DUDA: a 5,8 m; en la prueba 2 la misma espiral se leyó a 4 m.
  var SPX = H.TRUSS_X[4], SPY0 = 7.2, SPY1 = 10.8, SPZ = 5.8, SPD = 1.0;
  var SPA = hung('hoop', 'Orange spiral, first turn', SPX, SPY0, SPZ, N_, SPD, SPD, ORANGE, { noStrap: true });
  var SPB = hung('hoop', 'Orange spiral, last turn', SPX, SPY1, SPZ, N_, SPD, SPD, ORANGE, { noStrap: true });
  (function () {
    var TURNS = 4, NS = 12, ps = [], q;
    for (q = 0; q <= TURNS * NS; q++) {
      var a = 2 * PI * q / NS, u = q / (TURNS * NS);
      ps.push([SPX + (SPD / 2 + 0.03) * Math.cos(a), SPY0 + (SPY1 - SPY0) * u, SPZ + (SPD / 2 + 0.03) * Math.sin(a)]);
    }
    rope('Orange spiral (helix)', ps, ORANGE, 1.4, 0.03);
    H.hang('Orange spiral (strap)', SPX, (SPY0 + SPY1) / 2, SPZ + SPD / 2 + 0.05);
  })();
  // 15. Cubo amarillo: armazón de barras de puntos de 2,2 m colgado junto al panel negro de la otra pared. Se
  // atraviesa picando hacia el mural: se entra alto por la cara del testero A y se sale bajo. Cuenta la cara de
  // entrada. Su sitio a media vuelta sale de dos marcas de reloj.
  var QX = 17.8, QY = 18.4, QZ = 2.9, QS = 2.2, QH = QS / 2;
  var QA = hung('gate', 'Yellow cube (entry face)', QX + QH, QY, QZ, W_, QS, QS, YELLOW, { noStrap: true });
  hung('gate', 'Yellow cube (exit face)', QX - QH, QY, QZ, W_, QS, QS, YELLOW, { noStrap: true, decor: true });
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (c) {
    var by = QY + c[0] * QH, bz = QZ + c[1] * QH;
    box('Yellow cube (bar)', QX - QH, QX + QH, by - 0.02, by + 0.02, bz - 0.02, bz + 0.02, { color: YELLOW, emissive: YELLOW, glow: 1.2 });
    if (c[1] > 0) { H.hang('Yellow cube (strap)', QX - QH, by, bz + 0.03); H.hang('Yellow cube (strap)', QX + QH, by, bz + 0.03); }
  });
  // 16. Torre de hexágonos: tres celdas de puntos en un mástil de 3,2 m, sobre una isla de estera marrón.
  // SUPUESTO: que se pase la celda de abajo, hacia el mural, justo tras el cubo. No se ve qué celda ni en qué
  // sentido. DUDA: está 1,3 m más hacia el mural que en la lectura, para que quepa la bajada desde el cubo.
  var TWX = 14.3, TWY = 18.35, TWYAW = dir(-1, -0.3), HXW = 1.3, HXH = 1.126;
  var TWU = [-Math.sin(TWYAW), Math.cos(TWYAW)];
  box('Brown mat island', TWX - 1.3, TWX + 1.3, TWY - 1.5, TWY + 1.2, 0, 0.012, { color: '#7a5a3c', solid: false });
  box('Hexagon tower mast', TWX - 0.03, TWX + 0.03, TWY - 0.03, TWY + 0.03, 0, 3.2, { color: DARK });
  box('Hexagon tower base', TWX - 0.3, TWX + 0.3, TWY - 0.3, TWY + 0.3, 0, 0.05, { color: DARK, solid: false });
  var TW = hung('hexGate', 'Hexagon tower, lowest cell', TWX + 0.8 * TWU[0], TWY + 0.8 * TWU[1], 1.15, TWYAW, HXW, HXH, REDL, { noStrap: true });
  hung('hexGate', 'Hexagon tower, upper cell', TWX + 0.8 * TWU[0], TWY + 0.8 * TWU[1], 2.4, TWYAW, HXW, HXH, PINK, { noStrap: true, decor: true });
  hung('hexGate', 'Hexagon tower, side cell', TWX - 0.8 * TWU[0], TWY - 0.8 * TWU[1], 1.8, TWYAW, HXW, HXH, REDL, { noStrap: true, decor: true });
  // 17 y 18. Par morado: dos aros en una barra que sale de la otra pared, por encima del cubo y de la torre. El de
  // la pared hacia el testero A (visto una vez, a un piloto lento), media vuelta a derechas y, SUPUESTO, el otro de
  // vuelta. DUDA: el orden entre torre y par morado; igual de posible es cubo, morado ida y vuelta, torre.
  var PW = hung('hoop', 'Purple pair, wall side ring', 17.0, 19.6, 4.8, E_, 1.2, 1.2, PURPLE, { noStrap: true });
  var PH = hung('hoop', 'Purple pair, hall side ring', 17.0, 17.3, 4.8, W_, 1.2, 1.2, PURPLE, { noStrap: true });
  seg('Purple pair bar', [17.0, H.FD - 0.02, 5.44], [17.0, 16.6, 5.44], 0.04, { color: DARK });
  H.hang('Purple pair bar (strap)', 17.0, 16.7, 5.46);
  // 19. Hexágono suelto sobre su base. DUDA: 1,6 m más hacia el mural que en la lectura: es lo que pide la bajada
  // desde el par morado (casi 4 m de desnivel).
  var SH = stood('hexGate', 'Single hexagon on the floor', 10.9, 14.75, 0.95, dir(-0.95, -0.33), 1.2, 1.04, ORANGE);
  // 20. Poste del testero B: media vuelta ancha a izquierdas por delante de él (el poste queda por fuera).
  // DUDA: su sitio y por qué lado se deja son flojos; está 1 m más cerca de la pareja de hexágonos que en la lectura.
  var EP = ledPole('End B pole', 4.25, 13.4, 0, 2.2, '#ffd9a8');
  ring('LED rope curl at the End B pole', 4.25, 13.4, 0.3, REDL, 10);
  // 21. Pareja de hexágonos sobre la isla verde del medio, con un bidón con postes led a cada lado: se pasa el del
  // lado de la tarima, hacia la otra pared y el testero A. El otro no se ha visto pasar.
  var HDYAW = dir(0.85, 0.5), HDU = [-Math.sin(HDYAW), Math.cos(HDYAW)];
  var HD = stood('hexGate', 'Hexagon pair, drivers side hexagon', 9.5, 11.9, 0.95, HDYAW, 1.1, 0.95, WHITEL);
  stood('hexGate', 'Hexagon pair, far side hexagon (not in the lap as read)', 9.5 + 1.2 * HDU[0], 11.9 + 1.2 * HDU[1], 0.95, HDYAW, 1.1, 0.95, PURPLE, { decor: true });
  [[-0.95, GREEN], [1.98, PINK]].forEach(function (c) {
    var x = 9.5 + c[0] * HDU[0], y = 11.9 + c[0] * HDU[1];
    box('Red and white drum', x - 0.2, x + 0.2, y - 0.2, y + 0.2, 0, 0.5, { color: '#c8322c', solid: false });
    ledPole('Drum pole by the hexagon pair', x, y, 0, 2.4, c[1], { decor: true });
  });
  // 22 a 24. Tres aros grandes de pie en el testero A. De la cuerda led del suelo: no hay ningún plano de a bordo.
  var CR = stood('hoop', 'Cyan floor ring', 20.3, 17.1, 0.95, dir(1, 0.2), 1.6, 1.6, CYAN);
  ledPole('LED pole by the cyan floor ring', 20.5, 15.8, 0, 2.3, WHITEL, { decor: true });
  ring('LED rope ring at the pole', 20.5, 15.8, 0.3, REDL, 10);
  var P1 = stood('hoop', 'Pink floor ring 1 (End A corner)', 23.3, 17.75, 0.95, E_, 1.6, 1.6, PINK);
  var P2 = stood('hoop', 'Pink floor ring 2 (by race control)', 24.0, 12.5, 0.9, dir(-0.5, -0.87), 1.5, 1.5, PINK);
  // 25. Aro verde junto a los pads: la última pieza antes del arco.
  var GH = stood('hoop', 'Green hoop by the pads', 20.3, 8.3, 0.9, dir(-0.75, -0.65), 1.4, 1.4, GREEN);

  // ---- lo que había alrededor aquel día ------------------------------------------------------------------------
  // Lonas de pie a lo largo del frente de la tarima, del testero A hacia el mural. Solo letras lisas.
  banner('Standing banner', 17.0, H.platform.depth + 0.14, 0.05, 1.9, 0.85, 0, '#16224f', 'KONEX', '#ffffff');
  banner('Standing banner', 14.8, H.platform.depth + 0.14, 0.05, 1.9, 0.85, 0, '#f1f1ee', 'BETAFPV', '#1f4fb0');
  banner('Standing banner', 12.6, H.platform.depth + 0.14, 0.05, 1.9, 0.85, 0, '#b3221f', 'IFLIGHT', '#ffffff');
  banner('Standing banner', 10.4, H.platform.depth + 0.14, 0.05, 1.9, 0.85, 0, '#f1f1ee', 'GEMFAN', '#17181b');
  banner('Wall banner', 25.6, H.FD - 0.04, 2.6, 2.2, 1.0, 0, '#16224f', 'KONEX', '#ffffff');
  banner('Poster', 27.3, H.FD - 0.04, 2.2, 0.8, 1.1, 0, '#e9c61f');
  banner('Yellow banner by the box room', H.boxRoom.x0 - 0.03, 1.5, 1.0, 1.6, 0.9, N_, '#e9c61f');
  banner('Small sign', 1.4, 0.04, 2.2, 1.0, 0.35, 0, '#17181b', 'DRIFTED', '#ffffff');
  // Bandera de pluma blanca a la derecha del mural (letras rojas que no se leen: va lisa).
  box('Feather flag mast', 0.55, 0.59, 12.0, 12.04, 0, 3.6, { color: '#c9cdd0', solid: false });
  banner('Feather flag', 0.57, 12.37, 0.5, 0.7, 3.0, N_, '#f4f4f1');
  // Bandera blanca con disco rojo en el testero A.
  (function () {
    var FY = 9.6, FZ = 4.3, RR = 0.36, STR = 7, j;
    banner('White flag with a red disc', H.FW - 0.06, FY, FZ - 0.6, 1.8, 1.2, N_, '#f6f6f3');
    for (j = 0; j < STR; j++) {
      var v = -1 + (2 * j + 1) / STR, half = RR * Math.sqrt(1 - v * v);
      box('White flag with a red disc (disc)', H.FW - 0.09, H.FW - 0.075, FY - half, FY + half, FZ + RR * (v - 1 / STR), FZ + RR * (v + 1 / STR), { color: '#c8322c', solid: false });
    }
  })();
  // Control de carrera: mesas con pantallas a lo ancho del testero A, delante de la persiana, y una pantalla de
  // proyector. DUDA: sitio a ojo (x 26 a 27,5; y 7 a 15).
  [8.0, 10.2, 12.4, 14.6].forEach(function (y, j) {
    tbl(26.9, y, N_, 1.8);
    add('block', 'Race control screen', 26.75, y, 0.78, N_, { width: 0.6, depth: 0.03, height: 0.38 }, { look: 'screen', color: '#14161a', emissive: '#6fa8ff', glow: 0.8, solid: false });
    chair(27.65, y, W_);
    if (j !== 1) person(27.65, y, W_, ['#3a3d42', '', '#6a2f2f', '#30523c'][j]);
  });
  box('Projector screen', 28.3, 28.33, 6.2, 8.6, 1.3, 2.8, { color: '#eef1f6', emissive: '#cdd8ee', glow: 0.5, solid: false });
  box('TV stand', 19.95, 20.05, 3.35, 3.45, 0, 1.1, { color: DARK, solid: false });
  add('block', 'TV on a stand', 20.0, 3.4, 1.1, 0, { width: 1.0, depth: 0.05, height: 0.6 }, { look: 'screen', color: '#14161a', emissive: '#6fa8ff', glow: 0.7, solid: false });
  // Carrocerías de coche en el suelo, junto a las maquetas de la otra pared.
  [[19.6, '#c8322c'], [21.3, '#1f4fb0'], [22.6, '#e9c61f']].forEach(function (c) { box('Car body shell', c[0], c[0] + 0.45, 19.35, 19.55, 0, 0.12, { color: c[1], solid: false }); });

  // =====================================================================================
  // LA LÍNEA
  // =====================================================================================
  // Una vuelta, del arco a él mismo. `tape` se recorre dos veces. `basis` dice en qué se apoya el sitio de la pieza
  // en la vuelta: 'seen' (visto), 'rope' (de la cuerda del suelo) o 'guess' (supuesto).
  var tape = [], rows = [], nRow = 0;
  function P(x, y, z) { tape.push({ p: [r(x), r(y), r(z)] }); return tape.length - 1; }
  // Pasar por un hueco: entrada en la secuencia y punto de la línea en su centro.
  function fly(el, entry, kind, colour, basis) {
    seq.push({ id: 'sq-' + (seq.length + 1), elementId: el.id, apertureIndex: 0, entry: entry, passSide: null, clearance: null, overridden: true });
    var z = centreZ(el), at = P(el.position.x, el.position.y, z);
    rows.push({ n: ++nRow, at: at, kind: kind, colour: colour, counted: 'gate', x: el.position.x, y: el.position.y, z: r(z), seq: seq.length - 1, name: el.name, basis: basis });
  }
  // Rodear un poste: la línea pasa por (x, y, z) con el poste a `side` del dron. Cómo cuenta el simulador un poste
  // está explicado en mdc/build_track.js (round): el cuadro cuelga del poste hacia donde mira su giro.
  function round(el, x, y, z, side, colour, basis) {
    var dx = x - el.position.x, dy = y - el.position.y, d = Math.sqrt(dx * dx + dy * dy), clr = r(Math.max(0.6, d));
    el.yaw = r(Math.atan2(dy, dx));
    el.dims.clearance = clr;
    seq.push({ id: 'sq-' + (seq.length + 1), elementId: el.id, apertureIndex: null, entry: null, passSide: side === 'right' ? 'left' : 'right', clearance: clr, overridden: true });
    var at = P(x, y, z);
    rows.push({ n: ++nRow, at: at, kind: 'pole', colour: colour, counted: 'pole', x: r(x), y: r(y), z: r(z), seq: seq.length - 1, side: side, name: el.name, basis: basis });
  }

  fly(T, 1, 'arch', 'blue', 'seen');                                            // 1  arco, hacia el mural
  P(12.0, 4.3, 1.05);
  round(PO1, 10.6, 3.65, 1.0, 'right', 'white', 'seen');                        // 2  poste a la derecha, entre él y la tarima
  P(9.7, 3.9, 1.0); P(9.3, 4.9, 1.0); P(9.25, 6.0, 1.0); P(9.05, 7.0, 1.0);     // a derechas
  round(PO2, 8.45, 7.5, 1.0, 'left', 'green', 'seen');                          // 3  el bidón, a izquierdas
  P(7.75, 7.2, 0.97); P(7.35, 6.4, 1.02); P(6.95, 5.75, 1.15); P(6.5, 5.3, 1.35);   // a los palés, subiendo la rampa
  fly(BS, 1, 'square', 'blue', 'seen');                                         // 4  cuadro azul
  P(4.0, 4.35, 2.3);
  fly(GS, 1, 'square', 'green', 'seen');                                        // 5  cuadro verde de la esquina
  P(1.95, 2.6, 3.0); P(1.9, 1.75, 3.2); P(2.7, 1.3, 3.45); P(4.4, 1.5, 3.8);    // fuerte a izquierdas, subiendo sobre la tarima
  P(6.4, 2.3, 4.2); P(7.8, 3.1, 4.42); P(8.55, 3.8, 4.48);
  fly(PA, 1, 'ring', 'pink', 'seen');                                           // 6  par rosa, ida
  P(9.02, 5.25, 4.5); P(9.55, 5.62, 4.5); P(10.08, 5.25, 4.5);                  // media vuelta a derechas
  fly(PB, 1, 'ring', 'pink', 'seen');                                           // 7  par rosa, vuelta
  P(10.5, 3.75, 4.5); P(11.2, 3.4, 4.52); P(11.9, 3.9, 4.56); P(12.5, 5.2, 4.6); P(12.9, 6.7, 4.65); P(13.45, 8.05, 4.68);
  fly(CD, 1, 'ring', 'cyan', 'guess');                                          // 8  aro cian (supuesto)
  P(16.6, 8.65, 5.2);
  fly(G1, 1, 'ring', 'green', 'seen');                                          // 9  par verde, ida
  P(20.35, 8.6, 5.65); P(20.95, 9.7, 5.62); P(20.35, 10.8, 5.65);               // giro en redondo a izquierdas
  fly(G2, 1, 'ring', 'green', 'seen');                                          // 10 par verde, vuelta
  P(16.6, 10.95, 6.45);                                                         // subiendo por encima del par cian
  fly(BF, 1, 'ring', 'blue', 'seen');                                           // 11 doble azul, ida
  P(13.3, 10.85, 7.15); P(12.87, 10.25, 7.15); P(13.3, 9.65, 7.15);             // media vuelta cerrada a izquierdas
  fly(BD, 1, 'ring', 'blue', 'seen');                                           // 12 doble azul, vuelta
  P(16.4, 8.6, 6.7); P(19.0, 7.0, 6.0); P(21.5, 6.05, 5.8); P(23.0, 6.2, 5.8);  // bajo la cuarta cercha, por encima de los pilotos
  fly(SPA, 1, 'ring', 'orange', 'guess');                                       // 13 espiral, entra (supuesto)
  P(SPX, 9.0, SPZ);
  fly(SPB, 1, 'ring', 'orange', 'guess');                                       // 14 espiral, sale
  P(23.85, 13.0, 5.65); P(23.55, 15.6, 5.25); P(22.6, 17.6, 4.55); P(21.0, 18.45, 3.7);   // a izquierdas en el testero A, bajando
  fly(QA, 1, 'square', 'yellow', 'seen');                                       // 15 cubo, picando
  P(17.8, 18.38, 2.48); P(16.7, 18.2, 2.25); P(15.5, 17.85, 1.68);
  fly(TW, 1, 'hex', 'red', 'guess');                                            // 16 torre, celda de abajo (supuesto)
  P(13.2, 17.2, 0.95); P(12.3, 17.25, 1.2); P(11.65, 17.8, 1.9); P(11.5, 18.6, 2.8);   // media vuelta a derechas subiendo
  P(12.1, 19.3, 3.7); P(13.6, 19.62, 4.4); P(15.4, 19.62, 4.72);
  fly(PW, 1, 'ring', 'purple', 'seen');                                         // 17 par morado, ida junto a la pared
  P(18.1, 19.55, 4.85); P(18.9, 19.15, 4.88); P(19.2, 18.45, 4.9); P(18.9, 17.75, 4.88); P(18.1, 17.35, 4.85);   // media vuelta a derechas
  fly(PH, 1, 'ring', 'purple', 'guess');                                        // 18 par morado, vuelta (supuesto)
  P(15.6, 16.85, 3.95); P(14.2, 16.2, 2.9); P(12.9, 15.6, 1.85); P(11.8, 15.1, 1.2);   // bajada fuerte
  fly(SH, 1, 'hex', 'orange', 'seen');                                          // 19 hexágono suelto
  P(8.6, 14.25, 0.9); P(6.6, 13.95, 0.9); P(5.5, 13.55, 0.9);
  round(EP, 4.95, 12.95, 0.9, 'right', 'white', 'seen');                        // 20 poste del testero B, por fuera
  P(4.7, 12.1, 0.9); P(5.0, 11.2, 0.9); P(5.9, 10.75, 0.92); P(7.6, 10.95, 0.95);   // media vuelta ancha a izquierdas
  fly(HD, 1, 'hex', 'white', 'seen');                                           // 21 pareja de hexágonos
  P(12.5, 13.35, 1.0); P(16.5, 15.25, 1.0); P(18.8, 16.45, 1.0);                // la recta larga hacia el testero A
  fly(CR, 1, 'ring', 'cyan', 'rope');                                           // 22 aro cian de pie
  fly(P1, 1, 'ring', 'pink', 'rope');                                           // 23 aro rosa de la esquina
  P(24.75, 17.4, 0.95); P(25.35, 16.2, 0.95); P(25.2, 14.7, 0.93); P(24.6, 13.5, 0.9);   // a derechas, a lo largo del testero A
  fly(P2, 1, 'ring', 'pink', 'rope');                                           // 24 aro rosa de control de carrera
  P(22.8, 10.5, 0.9); P(21.5, 9.3, 0.9);
  fly(GH, 1, 'ring', 'green', 'seen');                                          // 25 aro verde
  P(18.2, 6.5, 1.0); P(16.2, 5.45, 1.1); P(14.8, 5.08, 1.14);                   // al arco

  // ---- la cuerda led del suelo -------------------------------------------------------------------------------------
  // En la nave una cuerda rosa y roja marcaba la parte de la vuelta que va por el suelo, en tres tramos. Aquí sigue
  // la línea del modelo en esos mismos tramos, así que es un adorno que además enseña por dónde se va.
  (function () {
    var at = function (el) { return rows.filter(function (w) { return w.name === el.name; })[0].at; };
    var run = function (a, b) { var ps = [], j; for (j = a; j <= b; j++) ps.push([tape[j].p[0], tape[j].p[1], 0.015]); return ps; };
    // del aro rosa de la esquina, por el testero A, el aro verde, el arco y la chicane, hasta el pie de la rampa
    rope('LED rope on the floor', run(at(P1), tape.length - 1).concat(run(0, at(BS) - 2)), '#ff4a6a', 0.9, 0.02);
    // del pie de la torre, por el hexágono suelto y el poste, a la pareja de hexágonos y al aro cian de pie
    rope('LED rope on the floor', [[TWX, TWY - 0.4, 0.015]].concat(run(at(SH) - 1, at(CR))), '#ff4a6a', 0.9, 0.02);
  })();

  // ---- del pad a las dos vueltas -----------------------------------------------------------------------------------
  var route2 = [], passes = [], passes2 = [];
  function put(x, y, z) { route2.push([r(x), r(y), r(z), null]); return route2.length - 1; }
  put(PADX, PADY, PAD + 0.06);
  put(20.2, 5.4, 0.95); put(17.5, 5.2, 1.08); put(15.3, 5.08, 1.13);
  var from = [], lap, j;
  for (lap = 0; lap < 2; lap++) {
    from.push(route2.length);
    for (j = 0; j < tape.length; j++) {
      var at = put(tape[j].p[0], tape[j].p[1], tape[j].p[2]);
      rows.forEach(function (w) { if (w.at === j) (lap ? passes2 : passes).push({ n: w.n, i: at, kind: w.kind, colour: w.colour, counted: w.counted, x: w.x, y: w.y, z: w.z, seq: w.seq, side: w.side, name: w.name, read: false, basis: w.basis }); });
    }
  }
  var iFin2 = put(tape[0].p[0], tape[0].p[1], tape[0].p[2]);   // tercer cruce del arco
  put(tape[1].p[0], tape[1].p[1], tape[1].p[2]);

  // ---- los tiempos: un modelo de ritmo, y cada vuelta estirada a lo que duró una de verdad ----------------------
  // FPVScores, «E Round 1», el ganador: salida 1,685 s, primera vuelta 28,757 s, segunda 27,823 s (la carrera de
  // dos vueltas más rápida de la prueba). El reloj de la línea es el de la carrera: 0 en la señal de salida.
  var LIFT = 0.1, T0 = 1.685, F1 = r(T0 + 28.757), F2 = r(F1 + 27.823);
  // Velocidad en cada punto de la curva: la que deja la curva (ALAT / curvatura), con tope VMAX, acelerando y
  // frenando con un tope. Son los números de la prueba 2 (allí ajustados contra un vídeo de a bordo en la misma
  // nave). Con ellos la vuelta lanzada sale sola en unos 24,5 s; el estirado la lleva a los 27,8 de verdad (un 13 %
  // más despacio en todas partes por igual): PACE.raw lo dice en cada regeneración.
  var PACE = { vmax: 8, alat: 26, acc: 7, brk: 5 };
  (function paceTimes() {
    var sub = function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }, addv = function (a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; };
    var mul = function (a, q) { return [a[0] * q, a[1] * q, a[2] * q]; }, len = function (a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); };
    // la misma curva que dibuja el simulador y mide mdc/tools/check_route.js (Catmull-Rom centrípeta)
    function catmull(p0, p1, p2, p3, u) {
      var knot = function (a, b) { return Math.max(1e-4, Math.sqrt(len(sub(b, a)))); };
      var t0 = 0, t1 = t0 + knot(p0, p1), t2 = t1 + knot(p1, p2), t3 = t2 + knot(p2, p3), t = t1 + (t2 - t1) * u;
      var mix = function (a, b, ta, tb) { return addv(mul(a, (tb - t) / (tb - ta)), mul(b, (t - ta) / (tb - ta))); };
      var a1 = mix(p0, p1, t0, t1), a2 = mix(p1, p2, t1, t2), a3 = mix(p2, p3, t2, t3);
      return mix(mix(a1, a2, t0, t2), mix(a2, a3, t1, t3), t1, t2);
    }
    var Pn = route2.map(function (q) { return [q[0], q[1], q[2]]; }), N = Pn.length, SUB = 12, pts = [], i, k;
    for (i = 0; i < N - 1; i++) {
      var p0 = i > 0 ? Pn[i - 1] : addv(Pn[0], sub(Pn[0], Pn[1])), p3 = i + 2 < N ? Pn[i + 2] : addv(Pn[N - 1], sub(Pn[N - 1], Pn[N - 2]));
      for (k = 0; k < SUB; k++) pts.push(catmull(p0, Pn[i], Pn[i + 1], p3, k / SUB));
    }
    pts.push(Pn[N - 1]);
    var M = pts.length, ds = [0], v = [], W = 3;
    for (i = 1; i < M; i++) ds.push(len(sub(pts[i], pts[i - 1])));
    for (i = 0; i < M; i++) {   // radio del círculo por tres puntos de la curva
      var a = pts[Math.max(0, i - W)], b = pts[i], c = pts[Math.min(M - 1, i + W)], ab = sub(b, a), bc = sub(c, b), ac = sub(c, a);
      var cr = [ab[1] * bc[2] - ab[2] * bc[1], ab[2] * bc[0] - ab[0] * bc[2], ab[0] * bc[1] - ab[1] * bc[0]], area2 = len(cr), prod = len(ab) * len(bc) * len(ac);
      var kappa = prod > 1e-9 ? 2 * area2 / prod : 0;
      v.push(Math.min(PACE.vmax, kappa > 1e-6 ? Math.sqrt(PACE.alat / kappa) : PACE.vmax));
    }
    v[0] = 0.6;                                                  // despegando del pad
    for (i = 1; i < M; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] * v[i - 1] + 2 * PACE.acc * ds[i]));
    for (i = M - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] * v[i + 1] + 2 * PACE.brk * ds[i + 1]));
    var raw = [0];
    for (i = 1; i < M; i++) raw.push(raw[i - 1] + ds[i] / ((v[i] + v[i - 1]) / 2));
    var kt = function (q) { return raw[q * SUB]; };              // el tiempo del modelo en el punto q de la línea
    // tres tramos, cada uno estirado a lo suyo: pad a arco, vuelta 1, vuelta 2 (y lo que sigue, como la 2)
    var a0 = kt(from[0]), a1 = kt(from[1]), a2 = kt(iFin2), s0 = (T0 - LIFT) / a0, s1 = (F1 - T0) / (a1 - a0), s2 = (F2 - F1) / (a2 - a1);
    for (i = 0; i < N; i++) {
      var m = kt(i);
      route2[i][3] = Math.round((m <= a0 ? LIFT + m * s0 : m <= a1 ? T0 + (m - a0) * s1 : F1 + (m - a1) * s2) * 1000) / 1000;
    }
    PACE.raw = { padToGate: r(a0), lap1: r(a1 - a0), lap2: r(a2 - a1), stretch: [r(s0), r(s1), r(s2)] };
  })();
  passes.concat(passes2).forEach(function (w) { w.t = route2[w.i][3]; });
  // La primera vuelta sola (como mdc/tools/route.json): los mismos puntos, hasta poco después de cerrarla.
  var route = route2.slice(0, from[1] + 3).map(function (p) { return p.slice(); });

  // =====================================================================================
  // EL DOCUMENTO
  // =====================================================================================
  var now = '2026-12-24T05:00:00Z';
  // La nave trae cuatro luces blancas; el circuito añade el resplandor de sus piezas (12 luces en total como mucho).
  var lights = H.lights.concat([
    { x: 13.5, y: 5.0, z: 1.3, color: '#5f8cff', intensity: 0.9, range: 3.6 },        // arco
    { x: 9.55, y: 4.6, z: 4.2, color: PINK, intensity: 0.9, range: 3.2 },             // par rosa
    { x: GX, y: 9.7, z: 5.3, color: GREEN, intensity: 0.9, range: 3.6 },              // par verde
    { x: MX, y: 10.25, z: 6.6, color: BLUE, intensity: 0.9, range: 3.4 },             // doble azul
    { x: SPX, y: 9.0, z: 5.3, color: ORANGE, intensity: 1.0, range: 3.4 },            // espiral
    { x: QX, y: QY, z: QZ, color: YELLOW, intensity: 1.0, range: 3.6 },               // cubo
    { x: 17.0, y: 18.45, z: 4.6, color: PURPLE, intensity: 0.8, range: 3.2 },         // par morado
    { x: 2.9, y: 3.6, z: 2.6, color: GREEN, intensity: 0.8, range: 3.0 }              // cuadro de la esquina
  ]);
  var doc = {
    schemaVersion: 3, id: 'trk-mdc26r1a', name: 'MDC 2026 Round 1 - Drift Monkeys BCN', createdUtc: now, modifiedUtc: now, trackClass: 'micro',
    field: H.field,
    settings: { tangentScale: 1.1, minCurveRadius: 0.45, samplesPerSegment: 48 },
    branding: { logos: [] },
    race: { laps: 2 },
    rounds: 'mdc26r1',             // las mangas de la prueba, mdc/rounds/mdc26r1/ (mdc/notes/CONTRACT.md, 10): solo tiempos de vuelta
    ambient: H.ambient,
    lights: lights,
    credit: { designer: 'Mini Drone Championship (original course)', series: 'Mini Drone Championship 2026, Round 1', sponsor: '', source: 'Reconstructed from a public highlight reel of the race day; no video shows a whole lap', broughtOverBy: '', note: 'Approximate fan reconstruction. The gate order is NOT confirmed: parts of it are guesses. See the generator.' },
    elements: els, sequence: seq
  };
  var hover = [[LIFT, LIFT + 0.3, 0.3, 'on the pad, lifting off']];
  var laps = [
    { lap: 1, start: T0, finish: F1, from: 0, passes: passes, hover: hover },
    { lap: 2, start: F1, finish: F2, from: from[1] - 3, passes: passes2, hover: [], lapOnly: true }
  ];
  // La línea de referencia como fantasma del circuito: no es el vuelo de nadie, es la línea dibujada al ritmo de dos
  // vueltas reales («line» en mdc/tools/GHOSTS.md).
  var ref = { pilot: 'Reference line', note: 'drawn line, gate order unconfirmed', track: doc.id, line: 'mdc-2026-r1-driftmonkeys/tools/route2.json', laps: laps.map(function (L) {
    var o = { start: L.start, finish: L.finish, passes: {} };
    L.passes.forEach(function (w) { o.passes[w.n] = w.t; });
    return o;
  }) };
  // Para comparar con lo poco que se sabe del ritmo: en cinco planos de la retransmisión se ve a un piloto en una
  // pieza con el reloj de carrera en pantalla; con sus tiempos de FPVScores eso da a qué fracción de su vuelta
  // estaba allí. `seen` es esa fracción; `line`, la de la vuelta lanzada de esta línea. Solo se compara.
  var SEEN = [
    [PA.name, 0.118, 'lap 1 of a fast pilot, 3.7 s after the arch'],
    [G1.name, 0.205, 'lap 2 of a mid pilot, 8.7 s after the arch'],
    [QA.name, 0.529, 'lap 2 of a mid pilot; another onboard gives 0.49 at most'],
    [SH.name, 0.700, 'a clean lap 2'],
    [HD.name, 0.770, 'a clean lap 2'],
    [GH.name, 0.967, 'lap 1, 1.35 s before the arch']
  ];
  var clock = SEEN.map(function (s) {
    var w = passes2.filter(function (q) { return q.name === s[0]; })[0];
    return { n: w.n, name: w.name, line: r((w.t - F1) / (F2 - F1)), seen: s[1], note: s[2] };
  });
  return { doc: doc, route: route, passes: passes, hover: hover, looks: [], route2: route2, looks2: [], laps: laps, ref: ref, timing: { t0: T0, f1: F1, f2: F2, liftoff: LIFT }, pace: PACE, clock: clock };
}
