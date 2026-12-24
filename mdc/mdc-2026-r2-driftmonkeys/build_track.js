// Mini Drone Championship 2026, prueba 2: Drift Monkeys BCN de noche (4 de julio de 2026), como documento de
// circuito de whoop de WebFPV. Es una PRIMERA VERSIÓN: nave reconocible, piezas en su orden y más o menos en su
// sitio, y una línea que se puede volar y que dura lo que duraron las vueltas rápidas de verdad.
//
// De dónde sale cada cosa (las lecturas no están en el repositorio; las guarda quien hizo el circuito):
//   - La nave: mdc/driftmonkeys/hall.js, que comparte con la prueba 1. Aquí va de noche: luces apagadas, baño
//     violeta y todo lo que brilla es led.
//   - Las piezas y su orden: un vídeo de a bordo público de 57 s (dos trozos del mismo piloto: una vuelta lanzada
//     con la nave encendida y una salida de carrera a oscuras; las mismas piezas en el mismo orden en los dos) y una
//     vista fija de la nave entera en el resumen de la prueba. 20 pasos por aro o marco en cada vuelta, más el giro
//     a la bandera, en dos pisos: aros sobre pie (centro a 1 m) y aros colgados de las cerchas (3 a 4,5 m).
//   - Los sitios son estimaciones: a lo ancho (y) más o menos 1,5 m, a lo largo (x) más o menos 2 m y peor en los
//     aros colgados, alturas más o menos 0,7 m, tamaños a ojo. Varios aros colgados se han movido dentro de ese
//     margen para que la línea se pueda volar a un ritmo creíble (se dice en cada uno).
//   - La línea ENTRE piezas está puesta a mano. Sus tiempos NO son leídos: los pone un modelo de ritmo (frena en
//     las curvas según su radio, acelera en las rectas) y luego cada vuelta se estira para que dure lo que duró la
//     de verdad: 20,792 s la primera, desde parado, y 18,206 s la lanzada, que son dos vueltas del piloto del vídeo
//     en FPVScores. VIDEO compara el paso por cada pieza con el segundo en que se ve en el vídeo.
//
// Lo dudoso está marcado con DUDA en el sitio. Lo más flojo: qué aro colgado es cada uno de los que se pasan entre
// el doble azul y la espiral y entre la espiral y el panal (los pasos se ven; cuál es cada aro y dónde cuelga, no);
// el sentido de la espiral; si el aro verde se cruza una segunda vez; el alto de la nave.
//
// Marco del documento: el de mdc/driftmonkeys/hall.js. Origen en la esquina del testero del mural (B, x = 0) con la
// pared de la tarima (y = 0); x hacia el testero de la persiana (A, 28,5); y hacia la otra pared larga (20,5).
// Giro 0 mira a +x, PI/2 a +y. Una pieza se vuela a favor de su giro cuando entry es +1.
//
// JS llano y sin imports, como mdc/build_track.js. Necesita cargado antes mdc/driftmonkeys/hall.js (dmKit, dmHall).
// buildMdcR2() devuelve { doc, route, passes, hover, looks, route2, looks2, laps, ref, timing, video }, lo mismo que
// buildMdc(), para que mdc/tools/check_route.js (la línea y el contador de puertas) y mdc/tools/make_ghost.js (el
// fantasma) sirvan tal cual.
//   route2 = [[x, y, z, t], ...]: del pad al final de la segunda vuelta; t = segundos desde la señal de salida.
//   route  = lo mismo hasta el final de la primera vuelta.
// La carrera era a 3 vueltas: la tercera se vuela sobre la forma de la segunda (la lanzada).
//
// Se regenera con: node mdc/mdc-2026-r2-driftmonkeys/tools/regenerar.cjs
//
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
function buildMdcR2() {
  var PI = Math.PI, N_ = PI / 2, S_ = -PI / 2, W_ = PI, E_ = 0;
  var K = dmKit(), H = dmHall(K, { night: true });
  var els = K.els, seq = K.seq, add = K.add, box = K.box, seg = K.seg, rope = K.rope, ring = K.ring, banner = K.banner, chair = K.chair, person = K.person;
  var led = K.led, ap = K.ap, ledPole = K.ledPole, centreZ = K.centreZ, r = K.r, ext = K.ext;
  var dir = function (dx, dy) { return Math.atan2(dy, dx); };

  // =====================================================================================
  // LA PISTA
  // =====================================================================================
  // Todo es led RGB y cambia de color sin parar: el color no identifica una pieza. Aquí lleva cada una el que más
  // se le ve. Los aros colgados son de puntos; los de pie, de tubo.
  var PINK = '#ff4fb0', RED = '#ff4a3a', BLUE = '#3f6bff', ORANGE = '#ff9a1a', WHITEL = '#e8eeff', GREEN = '#35e06a', VIOLET = '#8a5cff';
  // Un aro colgado: centro en (x, y, z), con su cinta hasta la cubierta.
  function hung(name, x, y, z, yaw, d, colour, extra) {
    var el = ap('hoop', name, x, y, yaw, z - d / 2, d, d, led(colour, ext({ dotted: true, floating: true, tube: 0.02 }, extra)));
    if (!(extra && extra.noStrap)) H.hang(name + ' (strap)', x, y, z + d / 2 + 0.02);
    delete el.noStrap;
    return el;
  }
  // Un aro sobre pie: centro a z.
  function stood(type, name, x, y, z, yaw, w, h, colour, extra) { return ap(type, name, x, y, yaw, z - h / 2, w, h, led(colour, extra)); }

  // ---- la salida: tres pads delante de los pilotos, mirando a la otra pared -----------------------------------------
  // DUDA: en la nave eran paneles rosas bajos, casi en el suelo; aquí son los soportes con panel de la edición, a
  // su altura (src/mdc/salida.js). Cuántos y dónde exactamente no se vio: tres por manga, a 3,2 m del cronometraje.
  var PAD = 0.72, PADX = 20.8, PADY = 5.2;
  add('startPads', '', PADX, PADY, PAD, N_, { pads: 3, spacing: 0.8, padSize: 0.15 }, { color: PINK, fade: ['#ff4fb0', '#ff2a8a'], tube: 0.006 });
  // Los pilotos, sentados en fila detrás, de cara a la pista (hacia el testero B).
  [[22.7, 3.9, '#5f7466'], [22.9, 5.2, '#3a3d42'], [22.7, 6.5, '#8a5a4a']].forEach(function (c) { chair(c[0], c[1], W_); person(c[0], c[1], W_, c[2]); });
  // Público en la tarima.
  [[4.55, '#7a6a8a'], [8.45, '#b9b7a8'], [10.55, '#30523c'], [14.45, '#6a2f2f'], [16.55, '#5f7466']].forEach(function (c) { person(c[0], 1.15, N_, c[1], H.platform.height); });

  // ---- las piezas, en el orden de la vuelta ------------------------------------------------------------------------
  // 1. Cronometraje: marco cuadrado de tira led de 1,1 m en el suelo, con un poste led a cada lado.
  var GT = stood('gate', 'Timing gate', 20.6, 8.4, 0.65, N_, 1.1, 1.1, VIOLET);
  ledPole('LED pole by the timing gate', 19.75, 8.4, 0, 1.2, '#ffffff', { decor: true });
  ledPole('LED pole by the timing gate', 21.45, 8.4, 0, 1.2, '#3fe0d0', { decor: true });
  // 2 a 4. Tres aros sobre pie en fila hacia el mural.
  var HB = stood('hoop', 'Hoop B on a stand', 16.8, 12.7, 1.1, dir(-1, -0.28), 0.85, 0.85, '#bcd0ff');
  ring('LED ring on the floor at hoop B', 17.6, 12.8, 0.45, BLUE, 12);
  var HC1 = stood('hoop', 'White hoop on a stand', 13.6, 11.6, 1.1, dir(-3.25, -1.25), 0.85, 0.85, WHITEL);
  var HC2 = stood('hoop', 'Green hoop on a stand', 10.3, 10.2, 1.0, dir(-1, -0.35), 0.7, 0.7, GREEN);
  ring('LED ring on the floor under the green hoop', 10.3, 10.2, 0.4, GREEN, 12);
  // 5 y 6. Dos marcos en la esquina del testero B: el grande, de puntos, y el pequeño justo detrás.
  // DUDA: orden seguro, sitio flojo (x e y).
  var GF1 = stood('gate', 'Big corner frame', 6.2, 13.4, 0.9, N_, 1.7, 1.7, '#ffd6f2', { dotted: true });
  var GF2 = stood('gate', 'Small corner frame', 6.0, 15.2, 0.7, N_, 1.2, 1.2, '#5a6bff');
  // 7. Bandera de pluma blanca de 3 m sobre la isla redonda: se rodea a derechas. El mástil hace de poste.
  var FLAG = add('pole', 'Feather flag mast', 8.0, 16.6, 0, 0, { height: 3.0, poleRadius: 0.02, clearance: 1.0 }, led('#e6e8ea', { tube: 0.016 }));
  banner('Feather flag', 8.0, 16.25, 0.5, 0.65, 2.4, N_, '#f4f4f1');
  // 8. La línea vuelve hacia la tarima subiendo, por encima o al lado del aro verde. DUDA: puede que se cruce.
  // 9. Par rosa: dos aros de puntos en una barra colgada, de cara a lo ancho. Se pasa UNO, hacia la tarima.
  // DUDA: cuál de los dos (aquí, el del lado del testero A). Puesto 1 m más lejos de la tarima que la lectura
  // (y 6 en vez de 5): la recta desde la bandera salía demasiado larga para el tiempo que tarda.
  var RP = hung('Pink pair, ring flown', 7.9, 6.0, 3.2, S_, 0.9, PINK, { noStrap: true });
  hung('Pink pair, other ring', 5.7, 6.0, 3.2, S_, 0.9, PINK, { noStrap: true, decor: true });
  seg('Pink pair bar', [5.1, 6.0, 3.72], [8.5, 6.0, 3.72], 0.04, { color: '#2a2c30' });
  H.hang('Pink pair bar (strap)', 5.4, 6.0, 3.74); H.hang('Pink pair bar (strap)', 8.2, 6.0, 3.74);
  // 10. Aro grande colgado, de 1,1 m. DUDA: qué aro es y dónde está es de lo más flojo. Va girado en diagonal:
  // con la cara mirando a lo largo, como en la lectura, no hay línea que llegue recta al doble azul.
  var RB1 = hung('Big hanging ring', 10.6, 5.15, 3.4, 56 * PI / 180, 1.1, '#ff4a6a');
  // 11 y 12. Doble azul: dos aros lado a lado en un palo colgado de la cercha del medio. Se pasa uno hacia el
  // testero A y, tras media vuelta cerrada a izquierdas, el otro de vuelta. Puesto bajo la cercha (x 14,25).
  var BDX = H.TRUSS_X[2];
  var RD1 = hung('Blue double, drivers side ring', BDX, 9.2, 4.4, E_, 0.85, BLUE, { noStrap: true });
  var RD2 = hung('Blue double, other ring', BDX, 10.15, 4.4, W_, 0.85, BLUE, { noStrap: true });
  seg('Blue double pole', [BDX, 9.675, 3.95], [BDX, 9.675, H.EAVE - 0.1], 0.04, { color: '#2a2c30' });
  // 13. Par rojo, aro del lado de la otra pared: hacia el testero A, tras media vuelta a derechas.
  // DUDA: los dos aros del par rojo están 1,5 m más hacia el testero A que en la lectura (x 11 en vez de 9,5): es
  // lo que piden los tiempos entre pasos; siguen más cerca del mural que el doble azul y que el panal.
  var RQA = hung('Red pair, far side ring', 11.0, 11.5, 3.6, dir(1, -0.08), 0.95, RED);
  // 14. Aro rojo pequeño. DUDA: el paso más flojo de la vuelta.
  var RS1 = hung('Small red ring', 15.8, 10.6, 3.6, dir(1, -0.12), 0.7, '#ff3a5a');
  // 15 y 16. Espiral naranja: una hélice de cuatro vueltas de 0,9 m colgada bajo la primera cercha desde el
  // testero A, con el eje a lo ancho. Se pasa por dentro, hacia la tarima. Cuentan su primera y su última espira.
  // DUDA: el sentido (hacia la tarima es la mejor lectura; el contrario no está descartado).
  var SPX = H.TRUSS_X[4], SPY0 = 9.0, SPY1 = 6.4, SPZ = 4.0, SPD = 0.9;
  var RSA = hung('Orange spiral, first turn', SPX, SPY0, SPZ, S_, SPD, ORANGE);
  var RSB = hung('Orange spiral, last turn', SPX, SPY1, SPZ, S_, SPD, ORANGE);
  (function () {
    var TURNS = 4, NS = 12, ps = [], q;
    for (q = 0; q <= TURNS * NS; q++) {
      var a = 2 * PI * q / NS, u = q / (TURNS * NS);
      ps.push([SPX + (SPD / 2 + 0.03) * Math.cos(a), SPY0 + (SPY1 - SPY0) * u, SPZ + (SPD / 2 + 0.03) * Math.sin(a)]);
    }
    rope('Orange spiral (helix)', ps, ORANGE, 1.4, 0.03);
    H.hang('Orange spiral (strap)', SPX, (SPY0 + SPY1) / 2, SPZ + SPD / 2 + 0.05);
  })();
  // 17. Aro rojo tras la espiral. DUDA: sitio sacado del tiempo que tarda en llegar.
  var RS2 = hung('Red ring after the spiral', 17.2, 6.5, 3.6, dir(-1, 0.4), 0.95, '#ff3a5a');
  // 18. Par rojo, aro del lado de la tarima: hacia el mural, por debajo y más allá del doble azul; luego media
  // vuelta a izquierdas cayendo hasta el panal.
  var RQB = hung('Red pair, drivers side ring', 11.0, 9.0, 3.6, dir(-1, 0.36), 0.95, RED);
  // 19 a 21. Panal: tres celdas hexagonales blancas en fila sobre trípodes; se trenzan ida, vuelta e ida.
  var HXW = 0.8, HXH = 0.69;
  var HX1 = stood('hexGate', 'Honeycomb, far side cell', 12.0, 8.1, 1.3, E_, HXW, HXH, '#ffffff');
  var HX2 = stood('hexGate', 'Honeycomb, middle cell', 12.0, 7.3, 1.3, W_, HXW, HXH, '#ff9fd0', { fade: ['#ffffff', '#ff5fa8'] });
  var HX3 = stood('hexGate', 'Honeycomb, drivers side cell', 12.0, 6.5, 1.3, E_, HXW, HXH, '#ffffff');
  banner('Red barrier by the honeycomb', 12.0, 5.4, 0.05, 2.0, 0.8, 0, '#c8322c');
  // 22. Aro A sobre pie, con su aro azul en el suelo y un poste led a cada lado; de ahí, a izquierdas al cronometraje.
  var HA = stood('hoop', 'Hoop A on a stand', 18.0, 6.4, 1.1, E_, 0.85, 0.85, WHITEL);
  ring('Blue LED ring on the floor under hoop A', 18.0, 6.4, 0.45, BLUE, 12);
  ledPole('LED pole by hoop A', 18.0, 5.6, 0, 1.2, '#3fe0d0', { decor: true });
  ledPole('LED pole by hoop A', 18.0, 7.2, 0, 1.2, '#ffffff', { decor: true });
  // Lo que se ve y no se ha podido atar a la vuelta: otro par de aros rojos colgados hacia la otra pared.
  // DUDA: puede que uno de los pasos 10, 13, 14 o 17 sea en realidad por uno de estos.
  hung('Red pair by the far wall (not in the lap as read)', 15.0, 15.0, 3.8, E_, 0.95, RED, { decor: true });
  hung('Red pair by the far wall (not in the lap as read)', 15.0, 16.2, 3.8, E_, 0.95, RED, { decor: true });
  // Postes led cortos en arco alrededor de la isla del testero A.
  var IA = H.islands[1];
  [-64, -42, -20, 2, 24, 46, 68, 90].forEach(function (a, j) {
    ledPole('LED pole round the island', IA.x + (IA.rx + 0.35) * Math.cos(a * PI / 180), IA.y + (IA.ry + 0.35) * Math.sin(a * PI / 180), 0, 1.2, ['#ffffff', '#3fe0d0', '#35e06a'][j % 3], { decor: true });
  });
  (function () {   // y la cuerda led que la rodea
    var ps = [], q;
    for (q = 0; q <= 28; q++) ps.push([IA.x + (IA.rx + 0.18) * Math.cos(2 * PI * q / 28), IA.y + (IA.ry + 0.18) * Math.sin(2 * PI * q / 28), 0.02]);
    rope('LED rope round the island', ps, '#ff7a3a', 1.0, 0.025);
  })();

  // =====================================================================================
  // LA LÍNEA
  // =====================================================================================
  // Una vuelta, del cronometraje a él mismo. `tape` se recorre dos veces. `vid` es el segundo en que la pieza se
  // pasa en la vuelta lanzada del vídeo de a bordo, contado desde el cronometraje (allí 3,5 y 21,8): solo se compara.
  var tape = [], rows = [], nRow = 0;
  function P(x, y, z) { tape.push({ p: [r(x), r(y), r(z)] }); return tape.length - 1; }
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

  fly(GT, 1, 'square', 'violet', 0);                                           // 1  cronometraje, hacia la otra pared
  P(20.9, 9.6, 0.8); P(21.3, 11.0, 1.0); P(21.0, 12.4, 1.1); P(20.0, 13.15, 1.1); P(18.5, 13.1, 1.1);   // a izquierdas, por dentro del arco de postes
  fly(HB, 1, 'ring', 'white', 1.5);                                            // 2
  fly(HC1, 1, 'ring', 'white', 1.95);                                          // 3
  fly(HC2, 1, 'ring', 'green', 2.45);                                          // 4  con el mural detrás
  P(8.7, 9.75, 0.95); P(7.4, 10.0, 0.9); P(6.55, 10.9, 0.9); P(6.22, 12.2, 0.9);   // a derechas
  fly(GF1, 1, 'square', 'white', 3.3);                                         // 5
  P(6.1, 14.3, 0.8);
  fly(GF2, 1, 'square', 'blue', 3.4);                                          // 6
  P(6.05, 16.3, 0.85); P(6.45, 17.25, 1.0); P(7.2, 17.85, 1.15);
  round(FLAG, 8.0, 18.0, 1.3, 'right', 'white', 3.8);                          // 7  media vuelta a la bandera
  P(8.85, 17.75, 1.45); P(9.35, 17.0, 1.65); P(9.5, 15.9, 1.9);
  P(9.4, 13.6, 2.3); P(9.1, 11.2, 2.65); P(8.5, 8.6, 3.0); P(8.0, 7.0, 3.15);  // 8  subiendo, junto al aro verde
  fly(RP, 1, 'ring', 'pink', 5.3);                                             // 9  par rosa, hacia la tarima
  P(7.95, 5.1, 3.25); P(8.35, 4.3, 3.3); P(9.15, 3.95, 3.35); P(9.95, 4.3, 3.38);   // a izquierdas
  fly(RB1, 1, 'ring', 'red', 6.35);                                            // 10
  P(11.5, 6.6, 3.75); P(12.3, 7.8, 4.05); P(13.15, 8.75, 4.3);
  fly(RD1, 1, 'ring', 'blue', 7.45);                                           // 11 doble azul, ida
  P(14.9, 9.27, 4.4); P(15.3, 9.68, 4.4); P(14.9, 10.08, 4.4);                 // media vuelta cerrada
  fly(RD2, 1, 'ring', 'blue', 8.1);                                            // 12 doble azul, vuelta
  P(13.0, 10.2, 4.3); P(11.6, 10.3, 4.05); P(10.3, 10.45, 3.8); P(9.65, 10.95, 3.65); P(10.0, 11.45, 3.6);   // media vuelta a derechas
  fly(RQA, 1, 'ring', 'red', 9.35);                                            // 13
  P(13.0, 11.2, 3.6); P(14.5, 10.9, 3.6);
  fly(RS1, 1, 'ring', 'red', 10.0);                                            // 14
  P(18.0, 10.5, 3.75); P(20.2, 10.75, 3.9); P(21.9, 10.8, 4.0); P(23.0, 10.4, 4.0); P(23.6, 9.75, 4.0);   // a derechas en el testero A
  fly(RSA, 1, 'ring', 'orange', 11.5);                                         // 15 espiral, entra
  P(SPX, 7.7, SPZ);
  fly(RSB, 1, 'ring', 'orange', 12.0);                                         // 16 espiral, sale
  P(23.6, 5.5, 3.97); P(23.0, 4.85, 3.93); P(22.0, 4.75, 3.88); P(20.0, 5.4, 3.75);   // a derechas, por encima de los pilotos
  fly(RS2, 1, 'ring', 'red', 13.2);                                            // 17
  P(14.0, 7.8, 3.6);
  fly(RQB, 1, 'ring', 'red', 14.1);                                            // 18
  P(10.1, 9.25, 3.3); P(9.35, 9.15, 2.7); P(9.0, 8.65, 2.1); P(9.4, 8.2, 1.65); P(10.4, 8.1, 1.4); P(11.3, 8.1, 1.32);   // media vuelta cayendo
  fly(HX1, 1, 'hex', 'white', 15.45);                                          // 19 panal, ida
  P(12.7, 8.07, 1.3); P(13.12, 7.7, 1.3); P(12.7, 7.33, 1.3);
  fly(HX2, 1, 'hex', 'pink', 16.1);                                            // 20 panal, vuelta
  P(11.3, 7.27, 1.3); P(10.88, 6.9, 1.3); P(11.3, 6.53, 1.3);
  fly(HX3, 1, 'hex', 'white', 16.95);                                          // 21 panal, ida
  P(13.8, 6.45, 1.25); P(16.0, 6.4, 1.15);
  fly(HA, 1, 'ring', 'white', 17.8);                                           // 22 aro A
  P(19.2, 6.55, 1.0); P(20.1, 7.2, 0.82);                                      // a izquierdas, al cronometraje

  // ---- la cuerda led del suelo -------------------------------------------------------------------------------------
  // En la nave una cuerda naranja y rosa marcaba la línea por el suelo. No se trazó: aquí sigue la parte baja de la
  // línea del modelo (del aro A a la bandera), así que es un adorno que además enseña por dónde se va.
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
  put(20.76, 6.3, 0.92); put(20.66, 7.4, 0.76);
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
  // FPVScores, el piloto del vídeo: «E Round 3», salida 1,805 s y primera vuelta 20,792 s (la del trozo a oscuras);
  // «B Qualifier», manga 2, última vuelta 18,206 s (la del trozo con luz). El reloj de la línea es el de la carrera:
  // 0 en la señal de salida.
  var LIFT = 0.8, T0 = 1.805, F1 = r(T0 + 20.792), F2 = r(F1 + 18.206);
  // Velocidad en cada punto de la curva: la que deja la curva (ALAT / curvatura), con tope VMAX, acelerando y
  // frenando con un tope. Los cuatro números son los que mejor casan los pasos con los del vídeo (media de 0,2 s)
  // entre los que dan la vuelta lanzada sola en unos 18,2 s, sin estirar.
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
    { x: 20.7, y: 6.9, z: 1.0, color: PINK, intensity: 1.4, range: 3.6 },        // pads y cronometraje
    { x: 12.0, y: 7.3, z: 1.1, color: '#ffd6f2', intensity: 1.2, range: 3.2 },   // panal
    { x: 6.1, y: 14.3, z: 1.0, color: '#c8a8ff', intensity: 1.2, range: 3.6 },   // marcos de la esquina
    { x: 13.6, y: 11.4, z: 0.9, color: '#dfe8ff', intensity: 0.9, range: 4.2 },  // la fila de aros
    { x: SPX, y: 7.7, z: 3.5, color: ORANGE, intensity: 1.4, range: 3.2 },       // espiral
    { x: BDX, y: 9.7, z: 3.9, color: BLUE, intensity: 1.4, range: 3.4 },         // doble azul
    { x: 10.6, y: 9.6, z: 3.2, color: RED, intensity: 1.0, range: 3.4 }          // par rojo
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
    credit: { designer: 'Mini Drone Championship (original course)', series: 'Mini Drone Championship 2026, Round 2', sponsor: '', source: 'Reconstructed from a public onboard video and a highlight reel of the race night', broughtOverBy: '', note: 'Approximate fan reconstruction of the hall and the lap. First draft: see the generator for what is guessed.' },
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
  // línea y en la del vídeo (18,3 s allí, 18,206 en FPVScores).
  var video = passes2.map(function (w) { return { n: w.n, name: w.name, line: r(w.t - F1), video: w.vid === undefined ? null : r(w.vid * 18.206 / 18.3) }; });
  return { doc: doc, route: route, passes: passes, hover: hover, looks: [], route2: route2, looks2: [], laps: laps, ref: ref, timing: { t0: T0, f1: F1, f2: F2, liftoff: LIFT }, pace: PACE, video: video };
}
