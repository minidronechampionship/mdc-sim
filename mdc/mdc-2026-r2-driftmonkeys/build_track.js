// Mini Drone Championship 2026, prueba 2: Drift Monkeys BCN de noche (4 de julio de 2026), como documento de
// circuito de whoop de WebFPV. Es una SEGUNDA VERSIÓN, repasada pieza a pieza contra los vídeos públicos: nave
// reconocible, piezas en su orden y más o menos en su sitio, y una línea que se puede volar y que dura lo que
// duraron las vueltas rápidas de verdad. No hay ninguna medida: los sitios salen del orden, de los tiempos entre
// pasos, de qué tapa a qué y de una vista fija de la nave.
//
// De dónde sale cada cosa (las lecturas no están en el repositorio; las guarda quien hizo el circuito):
//   - La nave: mdc/driftmonkeys/hall.js, que comparte con la prueba 1. Aquí va de noche: luces apagadas, baño
//     violeta y todo lo que brilla es led.
//   - Las piezas y su orden: un vídeo de a bordo público de 57 s (dos trozos del mismo piloto: una vuelta lanzada
//     con la nave encendida y una salida de carrera a oscuras; las mismas piezas en el mismo orden en los dos) y una
//     vista fija de la nave entera en el resumen de la prueba. 20 pasos por aro o marco en cada vuelta, más el giro
//     a la bandera, en dos pisos: aros sobre pie (centro a 1 m) y aros colgados de las cerchas (3 a 4,5 m).
//     El orden, el sentido de cada paso y las 21 estaciones están vistos en tres pasadas del vídeo.
//   - Los sitios son estimaciones: a lo ancho (y) más o menos 1,5 m, a lo largo (x) más o menos 2 m, alturas más
//     o menos 0,7 m, tamaños a ojo. De los aros colgados se sabe cuál está al lado, debajo o delante de cuál; los
//     metros, no.
//   - La línea ENTRE piezas está puesta a mano. Sus tiempos NO son leídos: los pone un modelo de ritmo (frena en
//     las curvas según su radio, acelera en las rectas) y luego cada vuelta se estira para que dure lo que duró
//     una de verdad en FPVScores: 18,739 s la primera (la primera vuelta limpia más rápida de las carreras) y
//     18,206 s la lanzada (la del piloto del vídeo). VIDEO compara el paso por cada pieza con el segundo en que se
//     ve en el vídeo.
//
// En cada pieza se dice qué está visto y qué estimado. Lo más flojo: dónde cuelga el doble azul a lo largo (los
// cuatro aros de su alrededor van puestos respecto a él), el sitio del par rosa y del aro en diagonal, cuánto
// rodea la línea el extremo de la espiral antes de entrar, los tamaños de todo y el alto de la nave.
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
  var PINK = '#ff4fb0', RED = '#ff4a3a', BLUE = '#3f6bff', ORANGE = '#ff9a1a', WHITEL = '#e8eeff', GREEN = '#35e06a', VIOLET = '#8a5cff', DARK = '#2a2c30';
  // Un aro colgado: centro en (x, y, z), con su cinta hasta la cubierta.
  function hung(name, x, y, z, yaw, d, colour, extra) {
    var el = ap('hoop', name, x, y, yaw, z - d / 2, d, d, led(colour, ext({ dotted: true, floating: true, tube: 0.02 }, extra)));
    if (!(extra && extra.noStrap)) H.hang(name + ' (strap)', x, y, z + d / 2 + 0.02);
    delete el.noStrap;
    return el;
  }
  // Un aro sobre pie: centro a z.
  function stood(type, name, x, y, z, yaw, w, h, colour, extra) { return ap(type, name, x, y, yaw, z - h / 2, w, h, led(colour, extra)); }
  // Los tubos led de pie: de unos 2 m (sobresalen bien por encima del cronometraje, de 1,25).
  var TUBE = 2.0;

  // ---- la salida: tres pads junto al final de la tarima, mirando al cronometraje ---------------------------------
  // Visto: tres paneles led pequeños, cada uno en su trípode a la altura de la cintura, a la izquierda del aro A
  // (mirando hacia el testero A) y con los pilotos sentados detrás, hacia el cuarto blanco. Estimado: el sitio (más
  // o menos 1 m) y los 4,75 m hasta el cronometraje. En la nave cada panel era de un color; aquí, los tres iguales.
  var PAD = 0.9, PADX = 19.4, PADY = 3.8, PADYAW = dir(0.25, 1);
  add('startPads', '', PADX, PADY, PAD, PADYAW, { pads: 3, spacing: 0.8, padSize: 0.15 }, { color: PINK, fade: ['#ff4fb0', '#ff2a8a'], tube: 0.006 });
  // Los pilotos, sentados detrás, de cara a la pista.
  [[22.0, 3.0, '#5f7466'], [22.25, 3.95, '#3a3d42'], [22.45, 4.9, '#8a5a4a']].forEach(function (c) { chair(c[0], c[1], dir(-1, 0.3)); person(c[0], c[1], dir(-1, 0.3), c[2]); });
  // Público en la tarima.
  [[4.55, '#7a6a8a'], [8.45, '#b9b7a8'], [10.55, '#30523c'], [14.45, '#6a2f2f'], [16.55, '#5f7466']].forEach(function (c) { person(c[0], 1.15, N_, c[1], H.platform.height); });

  // ---- las piezas, en el orden de la vuelta ------------------------------------------------------------------------
  // 1. Cronometraje: marco cuadrado de 1,25 m hecho con tubos led (dos de pie, uno arriba y una tira en el suelo),
  // con un tubo alto a cada lado.
  var GT = stood('gate', 'Timing gate', 20.6, 8.4, 0.7, N_, 1.25, 1.25, VIOLET);
  ledPole('LED tube by the timing gate', 19.55, 8.3, 0, TUBE, '#ffffff', { decor: true });
  ledPole('LED tube by the timing gate', 21.65, 8.3, 0, TUBE, '#3fe0d0', { decor: true });
  // 2 a 4. Tres aros sobre pie en fila, en diagonal hacia el mural. Tamaños a ojo (ningún objeto de medida conocida
  // los toca): mayores de 1 m los dos primeros, algo menor el verde.
  var HB = stood('hoop', 'Hoop B on a stand', 16.8, 12.7, 0.95, dir(-1, -0.28), 1.1, 1.1, '#bcd0ff');
  ring('LED ring on the floor at hoop B', 17.7, 12.85, 0.45, BLUE, 12);
  var HC1 = stood('hoop', 'White hoop on a stand', 13.6, 11.6, 0.95, dir(-3.25, -1.25), 1.1, 1.1, WHITEL);
  // El verde se abre un poco hacia la esquina de los marcos: se pasa ya girando a derechas.
  var HC2 = stood('hoop', 'Green hoop on a stand', 10.3, 10.2, 0.9, dir(-1, -0.05), 0.9, 0.9, GREEN);
  ring('LED ring on the floor under the green hoop', 10.3, 10.2, 0.45, GREEN, 12);
  // 5 y 6. Dos marcos en la esquina del testero B: el grande, de puntos, y el pequeño 1,8 m detrás.
  var GF1 = stood('gate', 'Big corner frame', 6.2, 13.4, 0.9, N_, 1.7, 1.7, '#ffd6f2', { dotted: true });
  var GF2 = stood('gate', 'Small corner frame', 6.0, 15.2, 0.7, N_, 1.2, 1.2, '#ff5a4a');
  // 7. Bandera de pluma blanca de 3 m sobre la isla redonda: se rodea a derechas. El mástil hace de poste.
  // La de verdad lleva unas letras rojas en vertical; aquí va lisa.
  var FLAG = add('pole', 'Feather flag mast', 7.7, 16.5, 0, 0, { height: 3.0, poleRadius: 0.02, clearance: 1.0 }, led('#e6e8ea', { tube: 0.016 }));
  banner('Feather flag', 7.7, 16.15, 0.5, 0.65, 2.4, N_, '#f4f4f1');
  // 8. La línea vuelve hacia la tarima subiendo, con el aro verde por debajo a la izquierda. No se cruza otra vez
  // (visto en las tres pasadas del vídeo).
  // 9. Par rosa: dos aros de puntos en una barra colgada de una sola cinta, de cara a lo ancho. Se pasa el del lado
  // del mural (visto en las tres pasadas), hacia la tarima; el otro queda arriba a la izquierda al seguir.
  // Estimado: a lo largo, más o menos 2 m; a lo ancho va a 6,5 m de la pared de la tarima porque más cerca la
  // recta desde la bandera sale más larga de lo que se tarda en hacerla.
  var RPX = 7.0, RPY = 6.5, RPZ = 3.2, RPGAP = 2.2;
  var RP = hung('Pink pair, ring flown', RPX, RPY, RPZ, S_, 0.9, PINK, { noStrap: true });
  hung('Pink pair, other ring', RPX + RPGAP, RPY, RPZ, S_, 0.9, PINK, { noStrap: true, decor: true });
  seg('Pink pair bar', [RPX - 0.5, RPY, RPZ + 0.52], [RPX + RPGAP + 0.5, RPY, RPZ + 0.52], 0.04, { color: DARK });
  H.hang('Pink pair bar (strap)', RPX + RPGAP / 2, RPY, RPZ + 0.54);
  // 10. Aro colgado en diagonal, del tamaño de los rojos. Estimado: el sitio es de lo más flojo de la vuelta. Lo
  // visto: se pasa girando hacia la otra pared, con el doble azul detrás en línea y el panal abajo a la derecha.
  var RB1 = hung('Diagonal hanging ring', 10.6, 6.2, 3.4, 52 * PI / 180, 0.95, '#ff4a6a');
  // 11 y 12. Doble azul: dos aros lado a lado en un palo colgado de la cercha del medio. Se pasa uno hacia el
  // testero A y, tras media vuelta cerrada a izquierdas, el otro de vuelta. Puesto bajo la cercha (x 14,25): de
  // dónde cuelga a lo largo no se sabe, y los cuatro aros que siguen están puestos respecto a él.
  var BDX = H.TRUSS_X[2], BDZ = 4.4;
  var RD1 = hung('Blue double, drivers side ring', BDX, 9.2, BDZ, E_, 0.85, BLUE, { noStrap: true });
  var RD2 = hung('Blue double, other ring', BDX, 10.15, BDZ, W_, 0.85, BLUE, { noStrap: true });
  seg('Blue double pole', [BDX, 9.675, BDZ - 0.45], [BDX, 9.675, H.EAVE - 0.1], 0.04, { color: DARK });
  // 13. Aro rojo al lado del doble azul, hacia la otra pared y algo hacia el testero A: se pasa un cuarto de
  // segundo después de dejar el doble por encima, hacia el testero A.
  var RQA = hung('Red ring beside the blue double', 16.0, 10.9, 3.4, dir(1, -0.5), 0.95, RED);
  // 14 y 17. Dos aros rojos pequeños lado a lado, colgados de la cercha siguiente, delante de la espiral: el del
  // lado de la otra pared (en línea con el extremo de la espiral por donde se entra) se pasa de ida y el otro de
  // vuelta, al salir de ella.
  var SMX = H.TRUSS_X[3];
  var RS1 = hung('Small red ring, far side', SMX, 9.0, 3.5, dir(1, -0.3), 0.7, '#ff7a8a');
  var RS2 = hung('Small red ring, drivers side', SMX, 7.2, 3.5, dir(-1, 0.45), 0.7, '#ff3a5a');
  // 15 y 16. Espiral naranja: una hélice de cuatro vueltas de 0,9 m colgada bajo la primera cercha desde el
  // testero A, con el eje a lo ancho. Se pasa por dentro hacia la tarima (visto: con el cuarto blanco a la
  // izquierda), entrando por el extremo de la otra pared tras rodearlo. Cuentan su primera y su última espira.
  var SPX = H.TRUSS_X[4], SPY0 = 8.6, SPY1 = 6.0, SPZ = 4.0, SPD = 0.9;
  var RSA = hung('Orange spiral, first turn', SPX, SPY0, SPZ, S_, SPD, ORANGE, { noStrap: true });
  var RSB = hung('Orange spiral, last turn', SPX, SPY1, SPZ, S_, SPD, ORANGE, { noStrap: true });
  (function () {
    var TURNS = 4, NS = 12, ps = [], q;
    for (q = 0; q <= TURNS * NS; q++) {
      var a = 2 * PI * q / NS, u = q / (TURNS * NS);
      ps.push([SPX + (SPD / 2 + 0.03) * Math.cos(a), SPY0 + (SPY1 - SPY0) * u, SPZ + (SPD / 2 + 0.03) * Math.sin(a)]);
    }
    rope('Orange spiral (helix)', ps, ORANGE, 1.4, 0.03);
    box('Orange spiral (strap)', SPX - 0.01, SPX + 0.01, (SPY0 + SPY1) / 2 - 0.04, (SPY0 + SPY1) / 2 + 0.04, SPZ + SPD / 2 + 0.05, H.EAVE - 0.1, { color: '#e8c81e', solid: false });   // una cinta ancha amarilla
  })();
  // 18. Aro rojo colgado justo debajo del doble azul (de su aro del lado de la tarima): hacia el mural; luego
  // media vuelta a izquierdas cayendo hasta el panal.
  var RQB = hung('Red ring under the blue double', BDX, 9.2, 3.2, dir(-1, 0.2), 0.95, RED, { noStrap: true });
  seg('Red ring under the blue double (strap)', [BDX, 9.2, 3.2 + 0.495], [BDX, 9.2, BDZ - 0.445], 0.015, { color: DARK });
  // 19 a 21. Panal: tres celdas hexagonales, cada una en su trípode, tocándose como un panal de verdad y en
  // escalera: la del lado de la tarima es la más baja y la de la otra pared la más alta. Se trenzan ida, vuelta e
  // ida, bajando. La del medio lleva un segundo hexágono más pequeño dentro. Alturas a ojo (más o menos 0,3 m).
  var HXW = 0.85, HXH = 0.74, HXX = 12.0, HXY = 7.3, HXZ = 1.72, HXDY = 0.75, HXDZ = 0.37;
  function cell(name, k, yaw, colour, extra) {
    var el = stood('hexGate', name, HXX, HXY + k * HXDY, HXZ + k * HXDZ, yaw, HXW, HXH, colour, ext({ floating: true }, extra));
    seg(name + ' (tripod mast)', [HXX, HXY + k * HXDY, 0], [HXX, HXY + k * HXDY, HXZ + k * HXDZ - HXH / 2], 0.03, { color: DARK });
    [0, 120, 240].forEach(function (a) {
      seg(name + ' (tripod leg)', [HXX, HXY + k * HXDY, 0.45], [HXX + 0.4 * Math.cos(a * PI / 180), HXY + k * HXDY + 0.4 * Math.sin(a * PI / 180), 0.01], 0.02, { color: DARK });
    });
    return el;
  }
  var HX1 = cell('Honeycomb, far side cell', 1, E_, '#ffffff');
  var HX2 = cell('Honeycomb, middle cell', 0, W_, '#6f8cff');
  var HX3 = cell('Honeycomb, drivers side cell', -1, E_, '#ffffff');
  stood('hexGate', 'Honeycomb, middle cell (inner hexagon)', HXX, HXY, HXZ, W_, 0.6, 0.52, ORANGE, { floating: true, decor: true, tube: 0.014 });
  // La barrera de paneles rojos y blancos, del panal hacia el aro A por el lado de la tarima. Lisa.
  [0, 1, 2, 3, 4].forEach(function (j) { banner('Barrier by the honeycomb', 12.0 + j, 5.3, 0.03, 0.98, 0.8, 0, j % 2 ? '#ecece6' : '#c8322c'); });
  // 22. Aro A sobre pie: el mayor, con el borde de abajo a un palmo del suelo, su aro azul en el suelo delante y
  // un tubo led a cada lado; de ahí, a izquierdas al cronometraje.
  var HA = stood('hoop', 'Hoop A on a stand', 18.0, 6.4, 0.85, E_, 1.2, 1.2, WHITEL);
  ring('Blue LED ring on the floor before hoop A', 17.1, 6.4, 0.45, BLUE, 12);
  ledPole('LED tube by hoop A', 18.0, 5.5, 0, TUBE, '#3fe0d0', { decor: true });
  ledPole('LED tube by hoop A', 18.0, 7.3, 0, TUBE, '#ffffff', { decor: true });
  // Lo que cuelga y no es de la vuelta (adorno). Visto en la vista fija de la nave y en ninguna pasada del vídeo:
  // un par en una barra junto a la otra pared, a la altura del doble azul.
  (function () {
    var x = BDX, ya = 16.2, yb = 18.4, z = 3.8;
    hung('Red pair by the far wall (decoration)', x, ya, z, E_, 0.95, RED, { decor: true, noStrap: true });
    hung('Red pair by the far wall (decoration)', x, yb, z, E_, 0.95, RED, { decor: true, noStrap: true });
    seg('Red pair by the far wall (bar)', [x, ya - 0.5, z + 0.55], [x, yb + 0.5, z + 0.55], 0.04, { color: DARK });
    H.hang('Red pair by the far wall (strap)', x, (ya + yb) / 2, z + 0.57);
  })();
  // Y aros rojos altos cerca del testero A, por el lado de la tarima. Visto que los hay; cuántos y dónde, supuesto.
  hung('Red ring near end A (decoration, placed by guess)', 25.6, 4.2, 4.6, E_, 0.95, RED, { decor: true });
  hung('Red ring near end A (decoration, placed by guess)', 25.6, 6.4, 4.6, E_, 0.95, RED, { decor: true });
  // Tubos led de pie en arco alrededor de la isla del testero A.
  var IA = H.islands[1];
  [-64, -42, -20, 2, 24, 46, 68, 90].forEach(function (a, j) {
    ledPole('LED tube round the island', IA.x + (IA.rx + 0.35) * Math.cos(a * PI / 180), IA.y + (IA.ry + 0.35) * Math.sin(a * PI / 180), 0, TUBE, ['#ffffff', '#3fe0d0', '#35e06a'][j % 3], { decor: true });
  });
  (function () {   // y la cuerda led que la rodea
    var ps = [], q;
    for (q = 0; q <= 28; q++) ps.push([IA.x + (IA.rx + 0.18) * Math.cos(2 * PI * q / 28), IA.y + (IA.ry + 0.18) * Math.sin(2 * PI * q / 28), 0.02]);
    rope('LED rope round the island', ps, '#ff4a3a', 1.0, 0.025);
  })();

  // =====================================================================================
  // LA LÍNEA
  // =====================================================================================
  // Una vuelta, del cronometraje a él mismo. `tape` se recorre dos veces. `vid` es el segundo en que la pieza se
  // pasa en la vuelta lanzada del vídeo de a bordo, contado desde el cronometraje (18,3 s la vuelta): solo se compara.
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
  P(20.9, 9.6, 0.82); P(21.3, 11.0, 0.95); P(21.0, 12.4, 0.98); P(20.0, 13.15, 0.97); P(18.5, 13.1, 0.96);   // a izquierdas, por dentro del arco de tubos
  fly(HB, 1, 'ring', 'white', 1.25);                                           // 2
  fly(HC1, 1, 'ring', 'white', 1.7);                                           // 3
  P(11.9, 10.85, 0.92);
  fly(HC2, 1, 'ring', 'green', 2.2);                                           // 4  con el mural detrás, ya girando
  P(8.8, 10.0, 0.9); P(7.5, 10.35, 0.9); P(6.6, 11.2, 0.9); P(6.25, 12.3, 0.9);   // a derechas
  fly(GF1, 1, 'square', 'white', 3.05);                                        // 5
  P(6.1, 14.3, 0.8);
  fly(GF2, 1, 'square', 'red', 3.2);                                           // 6
  P(6.05, 16.2, 0.85); P(6.3, 17.0, 1.0); P(6.95, 17.5, 1.15);
  round(FLAG, 7.7, 17.65, 1.3, 'right', 'white', 3.65);                        // 7  media vuelta a la bandera
  P(8.45, 17.45, 1.45); P(8.9, 16.75, 1.65); P(9.0, 15.7, 1.9);
  P(8.75, 13.4, 2.3); P(8.25, 11.0, 2.7); P(7.6, 8.9, 3.05); P(7.15, 7.5, 3.17);  // 8  subiendo, con el aro verde abajo
  fly(RP, 1, 'ring', 'pink', 5.05);                                            // 9  par rosa, hacia la tarima
  P(7.05, 5.5, 3.22); P(7.5, 4.6, 3.25); P(8.4, 4.2, 3.28); P(9.3, 4.4, 3.32); P(10.0, 5.2, 3.36);   // a izquierdas, a lo largo de la tarima
  fly(RB1, 1, 'ring', 'red', 6.05);                                            // 10
  P(11.2, 7.3, 3.62); P(11.9, 8.4, 3.9); P(12.7, 9.0, 4.15); P(13.5, 9.2, 4.33);   // por el lado de la otra pared del panal
  fly(RD1, 1, 'ring', 'blue', 7.2);                                            // 11 doble azul, ida
  P(14.9, 9.27, 4.4); P(15.3, 9.68, 4.4); P(14.9, 10.08, 4.4);                 // media vuelta cerrada
  fly(RD2, 1, 'ring', 'blue', 7.75);                                           // 12 doble azul, vuelta
  P(13.3, 10.2, 4.2); P(12.6, 10.5, 3.95); P(12.5, 11.1, 3.75); P(13.1, 11.55, 3.6); P(14.5, 11.45, 3.48);   // media vuelta corta a derechas, bajando
  fly(RQA, 1, 'ring', 'red', 9.1);                                             // 13
  P(17.5, 10.0, 3.44);
  fly(RS1, 1, 'ring', 'red', 9.8);                                             // 14
  P(20.6, 8.75, 3.62); P(22.2, 9.2, 3.82); P(23.3, 9.75, 3.97); P(24.0, 9.95, 4.03); P(24.32, 9.55, 4.03); P(24.08, 9.05, 4.01);   // rodea el extremo de la espiral, a derechas
  fly(RSA, 1, 'ring', 'orange', 11.25);                                        // 15 espiral, entra
  P(SPX, 7.3, SPZ);
  fly(RSB, 1, 'ring', 'orange', 11.85);                                        // 16 espiral, sale
  P(23.6, 5.1, 3.97); P(23.0, 4.5, 3.9); P(22.0, 4.5, 3.82); P(20.5, 5.75, 3.66);   // a derechas, por encima de los pilotos
  fly(RS2, 1, 'ring', 'red', 13.0);                                            // 17
  P(16.6, 8.3, 3.33);
  fly(RQB, 1, 'ring', 'red', 13.85);                                           // 18
  P(12.6, 9.45, 2.95); P(11.2, 9.55, 2.6); P(10.1, 9.45, 2.3); P(9.5, 8.95, 2.15); P(9.75, 8.3, 2.1); P(10.6, 8.05, 2.09); P(11.4, 8.05, 2.09);   // media vuelta cayendo
  fly(HX1, 1, 'hex', 'white', 15.2);                                           // 19 panal, ida
  P(12.7, 8.02, 2.03); P(13.12, 7.67, 1.9); P(12.7, 7.32, 1.77);
  fly(HX2, 1, 'hex', 'blue', 15.85);                                           // 20 panal, vuelta
  P(11.3, 7.28, 1.66); P(10.88, 6.92, 1.53); P(11.3, 6.57, 1.4);
  fly(HX3, 1, 'hex', 'white', 16.65);                                          // 21 panal, ida
  P(13.8, 6.5, 1.2); P(16.0, 6.42, 0.98);
  fly(HA, 1, 'ring', 'white', 17.55);                                          // 22 aro A
  P(19.2, 6.55, 0.84); P(20.1, 7.2, 0.76);                                     // a izquierdas, al cronometraje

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
  put(19.72, 5.0, 1.02); put(20.1, 6.3, 0.9); put(20.42, 7.4, 0.76);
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
  // FPVScores: la salida (1,805 s) y la vuelta lanzada (18,206 s, la del trozo con luz del vídeo) son del piloto
  // del vídeo. Su primera vuelta de carrera (20,792 s, la del trozo a oscuras) NO se usa: perdió 2,5 s en los aros
  // de pie y la esquina, y los pilotos de cabeza hicieron primeras vueltas más rápidas. La primera vuelta de la
  // línea dura lo que la primera vuelta limpia más rápida de las carreras de la prueba, 18,739 s. El reloj de la
  // línea es el de la carrera: 0 en la señal de salida.
  var LIFT = 0.8, T0 = 1.805, F1 = r(T0 + 18.739), F2 = r(F1 + 18.206);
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
    { x: PADX, y: PADY, z: PAD + 0.3, color: PINK, intensity: 0.4, range: 1.5 },   // pads: paneles pequeños, no pintan el suelo
    { x: 12.0, y: 7.3, z: 1.6, color: '#e8ecff', intensity: 0.8, range: 2.6 },   // panal
    { x: 6.1, y: 14.3, z: 1.0, color: '#ffd0e8', intensity: 0.8, range: 2.8 },   // marcos de la esquina
    { x: 13.6, y: 11.4, z: 0.9, color: '#dfe8ff', intensity: 0.6, range: 3.2 },  // la fila de aros
    { x: SPX, y: 7.3, z: 3.5, color: ORANGE, intensity: 1.2, range: 3.0 },       // espiral
    { x: BDX, y: 9.7, z: 3.9, color: BLUE, intensity: 1.2, range: 3.2 },         // doble azul
    { x: 20.6, y: 9.6, z: 1.2, color: '#dfe8ff', intensity: 0.6, range: 3.0 }    // cronometraje y tubos de la isla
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
    credit: { designer: 'Mini Drone Championship (original course)', series: 'Mini Drone Championship 2026, Round 2', sponsor: '', source: 'Reconstructed from a public onboard video and a highlight reel of the race night', broughtOverBy: '', note: 'Approximate fan reconstruction of the hall and the lap. Second draft, checked piece by piece against the public videos; nothing is measured: see the generator for what is seen and what is estimated.' },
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
  // cuadro, de 0,05 a 0,15 s.
  var video = passes2.map(function (w) { return { n: w.n, name: w.name, line: r(w.t - F1), video: w.vid === undefined ? null : r(w.vid * 18.206 / 18.3) }; });
  return { doc: doc, route: route, passes: passes, hover: hover, looks: [], route2: route2, looks2: [], laps: laps, ref: ref, timing: { t0: T0, f1: F1, f2: F2, liftoff: LIFT }, pace: PACE, video: video };
}
