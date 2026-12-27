// Mini Drone Championship 2026, prueba 2: Drift Monkeys BCN de noche (4 de julio de 2026), como documento de
// circuito de whoop de WebFPV. Es una TERCERA VERSIÓN: la pista rehecha entera (qué piezas, dónde, de qué tamaño,
// en qué orden y sentido) y una línea que un whoop de 65 mm puede volar de verdad. La nave no se ha tocado más que
// en su altura. No hay ninguna medida tomada en la nave: los sitios salen de medir sobre las imágenes.
//
// De dónde sale cada cosa (las lecturas no están en el repositorio; las guarda quien hizo el circuito):
//   - La nave: mdc/driftmonkeys/hall.js, que comparte con la prueba 1. Aquí va de noche.
//   - El orden y el sentido de la vuelta: un vídeo de a bordo público de 57 s (dos trozos sin cortes del mismo
//     piloto, unas dos vueltas y media, las mismas piezas en el mismo orden) y trozos sueltos de otros pilotos en el
//     resumen de la prueba. 19 huecos distintos más el giro a la bandera; NINGÚN hueco se pasa dos veces: del doble
//     azul se pasa un aro a la ida y el otro a la vuelta, del panal sus tres celdas, del par rosa uno solo.
//   - Los sitios: de la vista fija de la nave entera desde el testero A (en el mismo resumen), midiendo sobre la
//     imagen con una cámara ajustada a ojo (dónde toca el suelo cada pie, y el tamaño aparente de cada aro). Los
//     aros colgados son de la nave y los comparte la prueba 1: están en dmHung (hall.js). Margen: más o menos 1,5 m
//     en el suelo lejos de la cámara, 1 m en lo colgado; todo junto puede estar corrido 1 m a lo ancho.
//   - Los tamaños: los tubos led de pie miden 1 m (son de serie) y de ellos sale el resto. Los aros colgados salen
//     de 0,55 a 0,75 m (aquí 0,7): bastante menores de lo que se había puesto. Aros de pie, 0,75 a 0,9 m.
//   - La línea ENTRE piezas está puesta a mano, por arcos. Donde la de verdad daba media vuelta pegada a un aro (el
//     doble azul, el panal), esta sale recta metro y medio largo antes de girar: es más lenta ahí que la de los
//     pilotos de cabeza, y a cambio no pide más de unos 2 g de lado en ningún sitio a su ritmo. Sus tiempos NO son
//     leídos: los pone un modelo de ritmo. VIDEO compara cada paso con el segundo en que se ve en el vídeo.
//
// Lo más flojo: el sitio del par rosa y del aro suelto que le sigue (de canto y lejos en la vista fija), los dos
// marcos de la esquina (se ven como barras), la altura de todo lo colgado (va referida al alero, que es estimado)
// y por qué extremo y en qué sentido se pasa la espiral (visto en un solo vídeo, con seguridad alta, no total).
//
// Marco del documento: el de mdc/driftmonkeys/hall.js. Origen en la esquina del testero del mural (B, x = 0) con la
// pared de la tarima (y = 0); x hacia el testero de la persiana (A, 28,5); y hacia la otra pared larga (20,5).
// Giro 0 mira a +x, PI/2 a +y. Una pieza se vuela a favor de su giro cuando entry es +1.
//
// JS llano y sin imports, como mdc/build_track.js. Necesita cargado antes mdc/driftmonkeys/hall.js (dmKit, dmHall,
// dmHung, dmHungDraw). buildMdcR2() devuelve { doc, route, passes, hover, looks, route2, looks2, laps, ref, timing,
// video }, lo mismo que buildMdc(), para que mdc/tools/check_route.js (la línea y el contador de puertas) y
// mdc/tools/make_ghost.js (el fantasma) sirvan tal cual.
//   route2 = [[x, y, z, t], ...]: del pad al final de la segunda vuelta; t = segundos desde la señal de salida.
//   route  = lo mismo hasta el final de la primera vuelta.
// La carrera era a 3 vueltas: la tercera se vuela sobre la forma de la segunda (la lanzada).
//
// Se regenera con: node mdc/mdc-2026-r2-driftmonkeys/tools/regenerar.cjs
//
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
function buildMdcR2() {
  var PI = Math.PI, N_ = PI / 2, S_ = -PI / 2, W_ = PI, E_ = 0, DEG = PI / 180;
  var K = dmKit(), H = dmHall(K, { night: true, eave: 5.7 });   // el alero medido (hall.js)
  var els = K.els, seq = K.seq, add = K.add, box = K.box, seg = K.seg, rope = K.rope, ring = K.ring, banner = K.banner, chair = K.chair, person = K.person;
  var led = K.led, ap = K.ap, ledPole = K.ledPole, centreZ = K.centreZ, r = K.r, ext = K.ext;
  var dir = function (dx, dy) { return Math.atan2(dy, dx); };

  // =====================================================================================
  // LA PISTA
  // =====================================================================================
  // Todo es led RGB y cambia de color sin parar: el color no identifica una pieza. Aquí lleva cada una el que más
  // se le ve. Los aros colgados son de puntos; los de pie, de tubo.
  var PINK = '#ff4fb0', RED = '#ff4a3a', BLUE = '#3f6bff', ORANGE = '#ff9a1a', WHITEL = '#e8eeff', GREEN = '#35e06a', VIOLET = '#8a5cff', DARK = '#2a2c30';
  // Un aro sobre pie: centro a z, con su pie dibujado.
  function stood(type, name, x, y, z, yaw, w, h, colour, extra) { return ap(type, name, x, y, yaw, z - h / 2, w, h, led(colour, extra)); }
  // Los tubos led de pie: 1 m de tubo sobre una base (vistos: son los que dan la escala de todo lo demás).
  var TUBE = 1.2;

  // ---- la salida: tres pads en trípode, a 4,5 m del cronometraje y mirándolo ---------------------------------------
  // Visto: tres paneles led pequeños, cada uno en su trípode a la altura de la cintura, entre los pilotos (sentados
  // detrás, hacia el testero A) y el cronometraje, con el aro A a su izquierda. Estimado: el sitio, más o menos 1 m.
  var GTX = 21.9, GTY = 11.4, GTYAW = 125 * DEG;
  var PAD = 0.9, PADX = 23.5, PADY = 7.2, PADYAW = dir(GTX - PADX + 0.5, GTY - PADY);
  add('startPads', '', PADX, PADY, PAD, PADYAW, { pads: 3, spacing: 0.8, padSize: 0.15 }, { color: PINK, fade: ['#ff4fb0', '#ff2a8a'], tube: 0.006 });
  // Los pilotos, sentados detrás, de cara a la pista.
  [[25.3, 6.0, '#5f7466'], [25.6, 7.0, '#3a3d42'], [25.7, 8.0, '#8a5a4a']].forEach(function (c) { chair(c[0], c[1], dir(-1, 0.5)); person(c[0], c[1], dir(-1, 0.5), c[2]); });
  // Público en la tarima.
  [[4.55, '#7a6a8a'], [8.45, '#b9b7a8'], [10.55, '#30523c'], [14.45, '#6a2f2f'], [16.55, '#5f7466']].forEach(function (c) { person(c[0], 1.15, N_, c[1], H.platform.height); });

  // ---- las piezas del suelo, en el orden de la vuelta --------------------------------------------------------------
  // 1. Cronometraje: marco cuadrado hecho con tubos led de 1 m, con un tubo de pie a cada lado. Se cruza en
  // diagonal, hacia la otra pared y el mural (visto: desde el testero A se ve a tres cuartos, no de frente ni de canto).
  var GT = stood('gate', 'Timing gate', GTX, GTY, 0.6, GTYAW, 1.1, 1.1, VIOLET);
  [-1, 1].forEach(function (k) { ledPole('LED tube by the timing gate', GTX + k * 0.95 * Math.cos(GTYAW + N_), GTY + k * 0.95 * Math.sin(GTYAW + N_), 0, TUBE, k < 0 ? '#3fe0d0' : '#ffffff', { decor: true }); });
  // 2 a 4. Tres aros sobre pie en una diagonal recta, del lado de la otra pared hacia la tarima y el mural (vistos
  // en fila en la vista fija). El verde es el menor.
  var HB = stood('hoop', 'Blue hoop on a stand', 15.68, 13.37, 0.9, 203 * DEG, 0.9, 0.9, '#6f9cff');
  ring('LED ring on the floor at the blue hoop', 16.45, 13.75, 0.4, BLUE, 12);
  var HC1 = stood('hoop', 'Red hoop on a stand', 12.4, 11.65, 0.9, 210 * DEG, 0.85, 0.85, '#ff5a4a');
  var HC2 = stood('hoop', 'Green hoop on a stand', 8.5, 9.6, 0.85, 205 * DEG, 0.75, 0.75, GREEN);
  ring('LED ring on the floor under the green hoop', 8.5, 9.6, 0.4, GREEN, 12);
  // 5 y 6. Dos marcos hacia el testero B, uno detrás de otro y de cara a lo ancho: el grande, de puntos, y el
  // pequeño 1,6 m detrás (vistos de canto en la vista fija, 1,6 m uno de otro).
  var GF1 = stood('gate', 'Big dotted frame', 6.2, 11.6, 0.8, N_, 1.5, 1.5, '#ffd6f2', { dotted: true });
  var GF2 = stood('gate', 'Small frame', 6.2, 13.2, 0.65, N_, 1.1, 1.1, '#ff5a4a');
  // 7. Bandera de pluma blanca de más de 3 m: se rodea a derechas. El mástil hace de poste.
  // La de verdad lleva unas letras rojas en vertical; aquí va lisa.
  var FLX = 8.0, FLY = 15.0;
  var FLAG = add('pole', 'Feather flag mast', FLX, FLY, 0, 0, { height: 3.4, poleRadius: 0.02, clearance: 1.0 }, led('#e6e8ea', { tube: 0.016 }));
  banner('Feather flag', FLX, FLY - 0.35, 0.6, 0.65, 2.7, N_, '#f4f4f1');

  // ---- lo colgado: los aros de la nave (dmHung, hall.js), con los colores de esta noche -----------------------------
  // De los 13 huecos colgados la vuelta pasa 9 (10 con los dos extremos de la espiral): un aro del par rosa, el
  // aro suelto, los dos del doble azul, los dos de debajo, los dos de la cercha siguiente y la espiral. El otro aro
  // del par rosa y el par de la otra pared quedan de adorno (vistos colgados y nunca pasados). El cuadro verde de
  // la prueba 1 no se ha visto esta noche: no se dibuja.
  var HG = dmHungDraw(K, H, {
    colour: { 'pink pair': PINK, single: '#ff4a6a', 'double': BLUE, 'pair under the double': RED, trussA: '#ff3a5a', trussB: '#ff7a8a', 'far wall pair': RED, spiral: ORANGE },
    // hacia dónde se vuela cada uno
    yaw: { pinkA: S_, pinkB: S_, single: 80 * DEG, doubleA: E_, doubleB: W_, underB: E_, trussB: E_, spiral: S_, trussA: 175 * DEG, underA: 175 * DEG },
    flown: { pinkA: 1, single: 1, doubleA: 1, doubleB: 1, underA: 1, underB: 1, trussA: 1, trussB: 1, spiralIn: 1, spiralOut: 1 },
    skip: { square: 1 },
    name: { pinkA: 'Pink pair, mural side ring', pinkB: 'Pink pair, other ring', single: 'Single hanging ring', doubleA: 'Blue double, drivers side ring', doubleB: 'Blue double, far side ring',
      underA: 'Red ring under the blue double', underB: 'Red ring beside the blue double', trussA: 'Truss ring, drivers side', trussB: 'Truss ring, far side', farA: 'Far wall pair (not in the lap)', farB: 'Far wall pair (not in the lap)' }
  });
  var RP = HG.pinkA, RB1 = HG.single, RD1 = HG.doubleA, RD2 = HG.doubleB, RQA = HG.underB, RQB = HG.underA, RS1 = HG.trussB, RS2 = HG.trussA, RSA = HG.spiralIn, RSB = HG.spiralOut;

  // ---- el final de la vuelta: panal y aro A --------------------------------------------------------------------------
  // 17 a 19. Panal: tres celdas hexagonales, cada una en su trípode, tocándose y en escalera: la del lado de la
  // tarima es la más baja y la de la otra pared la más alta. Se trenzan ida, vuelta e ida, bajando. La del medio
  // lleva un segundo hexágono más pequeño dentro. Queda casi debajo del doble azul, algo hacia el mural (visto).
  var HXW = 0.85, HXH = 0.74, HXX = 13.5, HXY = 8.55, HXZ = 1.9, HXDY = 0.75, HXDZ = 0.37;
  function cell(name, k, yaw, colour, extra) {
    var el = stood('hexGate', name, HXX, HXY + k * HXDY, HXZ + k * HXDZ, yaw, HXW, HXH, colour, ext({ floating: true }, extra));
    seg(name + ' (tripod mast)', [HXX, HXY + k * HXDY, 0], [HXX, HXY + k * HXDY, HXZ + k * HXDZ - HXH / 2], 0.03, { color: DARK });
    [0, 120, 240].forEach(function (a) {
      seg(name + ' (tripod leg)', [HXX, HXY + k * HXDY, 0.45], [HXX + 0.4 * Math.cos(a * DEG), HXY + k * HXDY + 0.4 * Math.sin(a * DEG), 0.01], 0.02, { color: DARK });
    });
    return el;
  }
  var HX1 = cell('Honeycomb, far side cell', 1, E_, '#ffffff');
  var HX2 = cell('Honeycomb, middle cell', 0, W_, '#6f8cff');
  var HX3 = cell('Honeycomb, drivers side cell', -1, E_, '#ffffff');
  stood('hexGate', 'Honeycomb, middle cell (inner hexagon)', HXX, HXY, HXZ, W_, 0.6, 0.52, ORANGE, { floating: true, decor: true, tube: 0.014 });
  // 20. Aro A sobre pie: bajo, con el borde de abajo a un palmo del suelo, su aro azul en el suelo delante y un tubo
  // led a cada lado (vistos, a 1,5 m uno de otro); de ahí, a izquierdas al cronometraje.
  var HAX = 19.6, HAY = 8.6;
  var HA = stood('hoop', 'Hoop A on a stand', HAX, HAY, 0.6, E_, 0.9, 0.9, WHITEL);
  ring('Blue LED ring on the floor before hoop A', HAX - 0.8, HAY, 0.4, BLUE, 12);
  ledPole('LED tube by hoop A', HAX, HAY - 0.75, 0, TUBE, '#3fe0d0', { decor: true });
  ledPole('LED tube by hoop A', HAX, HAY + 0.75, 0, TUBE, '#ffffff', { decor: true });
  // Tubos led de pie en arco por fuera del cronometraje, del lado del testero A y de la otra pared (vistos; cuántos
  // y dónde exactamente, a ojo). Fuera de la línea.
  [[22.9, 13.0], [22.6, 14.3], [21.9, 15.4], [20.8, 16.2], [19.5, 16.6], [18.1, 16.5]].forEach(function (q, j) {
    ledPole('LED tube round the island', q[0], q[1], 0, TUBE, ['#35e06a', '#3fe0d0', '#ffffff'][j % 3], { decor: true });
  });

  // =====================================================================================
  // LA LÍNEA
  // =====================================================================================
  // Una vuelta, del cronometraje a él mismo. `tape` se recorre dos veces. `vid` es el segundo en que la pieza se
  // pasa en la vuelta lanzada del vídeo de a bordo, contado desde el cronometraje (18,3 s la vuelta): solo se compara.
  var tape = [], rows = [], nRow = 0;
  function P(x, y, z) { tape.push({ p: [r(x), r(y), r(z)] }); return tape.length - 1; }
  // Un arco de círculo en planta: centro, radio, ángulo de salida y de llegada (grados, del centro al punto), alturas
  // de salida y de llegada, y cuántos tramos. Con `open` no pone el primer punto (ya está en la línea).
  function arc(cx, cy, R, a0, a1, z0, z1, n, open) {
    for (var q = open ? 1 : 0; q <= n; q++) { var u = q / n, a = (a0 + (a1 - a0) * u) * DEG; P(cx + R * Math.cos(a), cy + R * Math.sin(a), z0 + (z1 - z0) * u); }
  }
  // Pasar por un hueco: entrada en la secuencia y punto de la línea en su centro.
  function fly(el, entry, kind, colour, vid) {
    seq.push({ id: 'sq-' + (seq.length + 1), elementId: el.id, apertureIndex: 0, entry: entry, passSide: null, clearance: null, overridden: true });
    var z = centreZ(el), at = P(el.position.x, el.position.y, z);
    rows.push({ n: ++nRow, at: at, kind: kind, colour: colour, counted: 'gate', x: el.position.x, y: el.position.y, z: r(z), seq: seq.length - 1, name: el.name, vid: vid });
  }
  // Rodear un poste: la línea pasa por (x, y, z) con el poste a `side` del dron. Cómo cuenta el simulador un poste
  // está explicado en mdc/build_track.js (round): el cuadro cuelga del poste hacia donde mira su giro.
  function round(el, x, y, z, side, colour, vid) {
    var dx = x - el.position.x, dy = y - el.position.y, d = Math.sqrt(dx * dx + dy * dy), clr = r(Math.max(0.6, d));
    el.yaw = r(Math.atan2(dy, dx));
    el.dims.clearance = clr;
    seq.push({ id: 'sq-' + (seq.length + 1), elementId: el.id, apertureIndex: null, entry: null, passSide: side === 'right' ? 'left' : 'right', clearance: clr, overridden: true });
    var at = P(x, y, z);
    rows.push({ n: ++nRow, at: at, kind: 'pole', colour: colour, counted: 'pole', x: r(x), y: r(y), z: r(z), seq: seq.length - 1, side: side, name: el.name, vid: vid });
  }
  var ZD = centreZ(RD1), ZQ = centreZ(RQA), ZS = centreZ(RS1), ZSP = centreZ(RSA), ZP = centreZ(RP), ZB1 = centreZ(RB1);

  fly(GT, 1, 'square', 'violet', 0);                                           // 1  cronometraje, en diagonal
  arc(17.5, 8.32, 5.37, 35, 109.8, 0.6, 0.9, 5, true); tape.pop();             // a izquierdas, un solo arco abierto hasta el aro azul
  fly(HB, 1, 'ring', 'blue', 1.25);                                            // 2
  P(14.0, 12.6, 0.9);
  fly(HC1, 1, 'ring', 'red', 1.7);                                             // 3
  P(10.45, 10.62, 0.88);
  fly(HC2, 1, 'ring', 'green', 2.2);                                           // 4  la diagonal acaba aquí
  P(7.95, 9.31, 0.85);
  arc(7.39, 10.37, 1.2, 297.7, 180, 0.85, 0.8, 4, true);                       // a derechas, hasta mirar a la otra pared
  fly(GF1, 1, 'square', 'white', 3.05);                                        // 5
  P(6.2, 12.4, 0.7);
  fly(GF2, 1, 'square', 'red', 3.2);                                           // 6
  P(6.22, 14.2, 0.75);
  arc(FLX, FLY, 1.7, 180, 120, 0.8, 1.0, 2, true);
  round(FLAG, FLX, FLY + 1.7, 1.15, 'right', 'white', 3.65);                   // 7  media vuelta a la bandera
  arc(FLX, FLY, 1.7, 60, 0, 1.3, 1.6, 2);
  P(9.6, 13.0, 2.25); P(9.4, 11.0, 2.95); P(9.2, 9.0, 3.7); P(9.05, 7.3, 4.4);  // cruza la nave subiendo, con el aro verde abajo a la izquierda
  fly(RP, 1, 'ring', 'pink', 5.05);                                            // 8  par rosa, hacia la tarima
  arc(10.3, 5.2, 1.3, 180, 360, ZP, ZB1, 6);                                   // media vuelta a izquierdas por debajo del otro aro rosa
  P(11.62, 6.1, ZB1);
  fly(RB1, 1, 'ring', 'red', 6.05);                                            // 9  aro suelto, hacia la otra pared
  arc(14.35, 7.1, 2.75, 165, 105, ZB1 + 0.25, ZD - 0.1, 3);                    // a derechas subiendo, por encima del panal
  fly(RD1, 1, 'ring', 'blue', 7.2);                                            // 10 doble azul, ida (dentro de la cercha)
  P(15.3, 9.72, ZD);
  arc(16.45, 10.1, 0.56, -90, 90, ZD, ZD, 4);                                  // media vuelta a izquierdas, metro y medio más allá
  P(15.3, 10.64, ZD);
  fly(RD2, 1, 'ring', 'blue', 7.75);                                           // 11 doble azul, vuelta
  P(13.2, 10.55, ZD - 0.25);
  arc(12.25, 10.95, 0.6, 270, 90, ZD - 0.6, ZQ + 0.25, 4);                     // media vuelta a derechas bajando
  P(13.2, 11.53, ZQ + 0.05);
  fly(RQA, 1, 'ring', 'red', 9.1);                                             // 12
  P(16.6, 11.33, (ZQ + ZS) / 2);
  fly(RS1, 1, 'ring', 'red', 9.8);                                             // 13
  P(20.3, 11.33, ZS + 0.05); P(21.25, 11.85, ZS + 0.15);
  arc(22.55, 11.4, 1.2, 125, 0, ZS + 0.3, ZSP, 4);                             // a derechas, rodeando el extremo de la espiral
  fly(RSA, 1, 'ring', 'orange', 11.25);                                        // 14 espiral, entra
  P(H.TRUSS_X[4], 9.45, ZSP);
  fly(RSB, 1, 'ring', 'orange', 11.85);                                        // 15 espiral, sale
  arc(22.75, 7.9, 1.0, 0, -160, ZSP, ZS + 0.3, 5);                             // a derechas, por encima de los pilotos, hasta mirar a la otra pared
  arc(20.4, 8.39, 1.04, 20, 85, ZS + 0.1, ZS, 3);                              // y a izquierdas, a la calle del aro
  fly(RS2, 1, 'ring', 'red', 13.0);                                            // 16
  P(16.6, 9.75, (ZS + ZQ) / 2);
  fly(RQB, 1, 'ring', 'red', 13.85);                                           // 17 debajo del doble azul
  P(12.7, 10.08, 4.1);
  arc(11.3, 9.8, 0.5, 90, 270, 3.4, 2.5, 4);                                 // media vuelta a izquierdas cayendo, más allá del panal
  P(12.3, 9.3, 2.36);
  fly(HX1, 1, 'hex', 'white', 15.2);                                           // 18 panal, ida
  P(14.6, 9.38, 2.2);
  arc(15.55, 9.1, 0.55, 90, -90, 2.12, 1.95, 4);                               // media vuelta a derechas
  P(14.6, 8.55, 1.92);
  fly(HX2, 1, 'hex', 'blue', 15.85);                                           // 19 panal, vuelta
  P(12.4, 8.63, 1.84);
  arc(11.45, 8.35, 0.55, 90, 270, 1.78, 1.6, 4);                               // media vuelta a izquierdas
  P(12.4, 7.8, 1.57);
  fly(HX3, 1, 'hex', 'white', 16.65);                                          // 20 panal, ida
  P(15.4, 8.05, 1.2); P(17.6, 8.34, 0.8);
  fly(HA, 1, 'ring', 'white', 17.55);                                          // 21 aro A
  arc(20.8, 10.2, 1.6, -60, 35, 0.6, 0.6, 4);                                  // a izquierdas, al cronometraje

  // ---- la cuerda led del suelo -------------------------------------------------------------------------------------
  // En la nave una cuerda roja marcaba la línea por el suelo, de la isla del testero A a un lazo junto a la bandera.
  // No se trazó: aquí sigue la parte baja de la línea del modelo (del aro A a la bandera), así que es un adorno que
  // además enseña por dónde se va.
  (function () {
    var ps = [], j, a = rows.filter(function (w) { return w.name === HA.name; })[0].at, b = rows.filter(function (w) { return w.name === FLAG.name; })[0].at;
    for (j = a; j < tape.length; j++) ps.push([tape[j].p[0], tape[j].p[1], 0.015]);
    for (j = 0; j <= b; j++) ps.push([tape[j].p[0], tape[j].p[1], 0.015]);
    rope('LED rope on the floor', ps, '#ff5a6a', 0.9, 0.02);
  })();

  // ---- del pad a las dos vueltas -----------------------------------------------------------------------------------
  var route2 = [], passes = [], passes2 = [];
  function put(x, y, z) { route2.push([r(x), r(y), r(z), null]); return route2.length - 1; }
  put(PADX, PADY, PAD + 0.06);
  put(23.15, 8.4, 0.95); put(22.7, 9.6, 0.8); put(22.3, 10.6, 0.66);
  var from = [], lap, j;
  for (lap = 0; lap < 2; lap++) {
    from.push(route2.length);
    for (j = 0; j < tape.length; j++) {
      var at = put(tape[j].p[0], tape[j].p[1], tape[j].p[2]);
      rows.forEach(function (w) { if (w.at === j) (lap ? passes2 : passes).push({ n: w.n, i: at, kind: w.kind, colour: w.colour, counted: w.counted, x: w.x, y: w.y, z: w.z, seq: w.seq, side: w.side, name: w.name, read: false, vid: w.vid }); });
    }
  }
  var iFin2 = put(tape[0].p[0], tape[0].p[1], tape[0].p[2]);   // tercer cruce del cronometraje
  put(tape[1].p[0], tape[1].p[1], tape[1].p[2]);

  // ---- los tiempos: un modelo de ritmo, y cada vuelta estirada a lo que duró -------------------------------------
  // La línea no va al ritmo de la vuelta más rápida de la noche (18,206 s lanzada, la del piloto del vídeo): esa
  // pide medias vueltas pegadas a los aros, de 3 g y más. Va al de una vuelta de carrera del grupo de cabeza: 20,8 s
  // la lanzada (la mediana de ese grupo en FPVScores) y medio segundo más la primera, que es lo que perdió en ella
  // el más rápido. La salida (1,805 s del pad al cronometraje) es la del piloto del vídeo. El reloj de la línea es
  // el de la carrera: 0 en la señal de salida.
  var LIFT = 0.8, T0 = 1.805, F1 = r(T0 + 21.3), F2 = r(F1 + 20.8);
  // Velocidad en cada punto de la curva: la que deja la curva (ALAT / curvatura), con tope VMAX, acelerando y
  // frenando con un tope. Con estos números la vuelta lanzada sale sola en unos 21,5 s y la carga de lado no pasa
  // de unos 2 g (la mide el guion de vuelo de quien hizo el circuito, no este fichero).
  var PACE = { vmax: 8, alat: 18, acc: 7, brk: 6 };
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
    // tres tramos, cada uno estirado a lo suyo: pad a cronometraje, vuelta 1, vuelta 2 (y lo que sigue, como la 2)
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
  var now = '2026-12-24T04:00:00Z';
  // La nave trae cinco focos de color; el circuito añade el resplandor de sus piezas (12 luces en total como mucho).
  var lights = H.lights.concat([
    { x: PADX, y: PADY, z: PAD + 0.3, color: PINK, intensity: 0.4, range: 1.5 },   // pads: paneles pequeños, no pintan el suelo
    { x: HXX, y: HXY, z: 1.6, color: '#e8ecff', intensity: 0.8, range: 2.6 },    // panal
    { x: 6.2, y: 12.4, z: 1.0, color: '#ffd0e8', intensity: 0.8, range: 2.8 },   // los dos marcos
    { x: 12.4, y: 11.6, z: 0.9, color: '#dfe8ff', intensity: 0.6, range: 3.6 },  // la fila de aros
    { x: H.TRUSS_X[4], y: 9.45, z: ZSP - 0.5, color: ORANGE, intensity: 1.2, range: 3.0 },   // espiral
    { x: H.TRUSS_X[2], y: 10.3, z: ZD - 0.6, color: BLUE, intensity: 1.2, range: 3.2 },      // doble azul
    { x: GTX, y: GTY, z: 1.2, color: '#dfe8ff', intensity: 0.6, range: 3.0 }     // cronometraje
  ]);
  var doc = {
    schemaVersion: 3, id: 'trk-mdc26r2a', name: 'MDC 2026 Round 2 - Drift Monkeys BCN (night)', createdUtc: now, modifiedUtc: now, trackClass: 'micro',
    field: H.field,
    settings: { tangentScale: 1.1, minCurveRadius: 0.45, samplesPerSegment: 48 },
    branding: { logos: [] },
    race: { laps: 3 },
    rounds: 'mdc26r2',             // las mangas de la prueba, mdc/rounds/mdc26r2/ (mdc/notes/CONTRACT.md, 10): solo tiempos de vuelta
    ambient: H.ambient,
    lights: lights,
    credit: { designer: 'Mini Drone Championship (original course)', series: 'Mini Drone Championship 2026, Round 2', sponsor: '', source: 'Reconstructed from a public onboard video and a highlight reel of the race night', broughtOverBy: '', note: 'Approximate fan reconstruction of the hall and the lap. Third draft: the hung rings are placed from a fixed overview of the hall and the lap is laid out so that no opening is flown twice; sizes and places are estimates from video, not tape measurements: see the generator for what is seen and what is estimated.' },
    elements: els, sequence: seq
  };
  var hover = [[LIFT, LIFT + 0.3, 0.3, 'on the pad, lifting off']];
  var laps = [
    { lap: 1, start: T0, finish: F1, from: 0, passes: passes, hover: hover },
    { lap: 2, start: F1, finish: F2, from: from[1] - 3, passes: passes2, hover: [], lapOnly: true }
  ];
  // La línea de referencia como fantasma del circuito: no es el vuelo de nadie, es la línea dibujada al ritmo de dos
  // vueltas reales («line» en mdc/tools/GHOSTS.md).
  var ref = { pilot: 'Reference line', note: 'drawn line at the pace of real laps', track: doc.id, line: 'mdc-2026-r2-driftmonkeys/tools/route2.json', laps: laps.map(function (L) {
    var o = { start: L.start, finish: L.finish, passes: {} };
    L.passes.forEach(function (w) { o.passes[w.n] = w.t; });
    return o;
  }) };
  // Para comparar con el vídeo: cada pieza, a cuántos segundos del cronometraje se pasa en la vuelta lanzada de la
  // línea y en la del vídeo (18,3 s allí, 18,206 en FPVScores). Los segundos del vídeo son de una lectura cuadro a
  // cuadro, de 0,05 a 0,15 s, y se escalan a lo que dura la vuelta lanzada de la línea: se compara el reparto del
  // tiempo por la vuelta, no el ritmo (el del vídeo es el de la vuelta más rápida de la noche).
  var video = passes2.map(function (w) { return { n: w.n, name: w.name, line: r(w.t - F1), video: w.vid === undefined ? null : r(w.vid * (F2 - F1) / 18.3) }; });
  return { doc: doc, route: route, passes: passes, hover: hover, looks: [], route2: route2, looks2: [], laps: laps, ref: ref, timing: { t0: T0, f1: F1, f2: F2, liftoff: LIFT }, pace: PACE, video: video };
}
