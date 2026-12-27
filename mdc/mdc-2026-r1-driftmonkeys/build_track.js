// Mini Drone Championship 2026, prueba 1: Drift Monkeys BCN de día (25 de abril de 2026), como documento de
// circuito de whoop de WebFPV. Es una TERCERA VERSIÓN: la pista rehecha entera (qué piezas, dónde, de qué tamaño,
// en qué orden y sentido) y una línea que un whoop de 65 mm puede volar de verdad. La nave no se ha tocado más que
// en su altura (el alero medido, 5,7 m).
//
// EL ORDEN DE LAS PUERTAS NO ESTÁ CONFIRMADO. De esta prueba no hay ningún vídeo de una vuelta entera: solo un
// resumen público hecho de planos de medio segundo a dos segundos y medio. El orden está compuesto de trozos, y
// donde no hay trozo está DISEÑADO: el orden más natural por las piezas que sí se ven.
//   - VISTO en un plano de a bordo o de la retransmisión sin cortes: arco, los dos postes de la chicane, rampa de
//     palés con el cuadro azul (1 a 4); cuadro verde y par rosa (5 a 7); del par rosa DIRECTO al par verde, pasando
//     al lado del par de debajo del doble, que NO se pasa; par verde ida y vuelta y doble azul (8 a 11); el aro de
//     la pared del par morado hacia el testero A, media vuelta a derechas y el cubo delante y abajo (15 y 16); desde
//     dentro del cubo, la torre justo delante; hexágono del testero B y su poste (20 y 21); aro verde y arco.
//   - VISTO suelto, con su sitio en la vuelta sacado del reloj de la retransmisión y de los tiempos de FPVScores:
//     pareja de hexágonos (22) y hexágono del medio (23).
//   - DISEÑADO, sin ningún paso en vídeo que lo ate a la vuelta: la espiral y su sentido (12 y 13: queda delante al
//     salir del doble azul y deja mirando al par morado); el aro del lado de la nave del par morado (14: todos los
//     pares que se ven volar se pasan ida y vuelta); la torre como una subida en órbita por sus TRES celdas, una
//     distinta en cada pasada (17 a 19: el reloj deja 5 o 6 s entre el cubo y el hexágono del testero B, que están
//     a 9 m, y la torre es lo único que hay ahí). Los tres aros de pie del testero A (24 a 26) salen de la cuerda
//     led del suelo.
//   - NINGÚN HUECO SE PASA DOS VECES en una vuelta: de cada par, un aro a la ida y el otro a la vuelta; de la
//     torre, sus tres celdas; el cubo cuenta una vez (se entra por una cara y se sale por la otra).
//   - Colgados y sin pasar (adorno): el par de debajo del doble azul y un aro suelto junto al par rosa.
// DUDA marca cada cosa floja en su sitio.
//
// De dónde sale lo demás (las lecturas no están en el repositorio; las guarda quien hizo el circuito):
//   - La nave: mdc/driftmonkeys/hall.js, que comparte con la prueba 2. Aquí va de día, con sus tubos encendidos.
//   - Lo colgado: los aros de la nave, dmHung (hall.js), en los MISMOS sitios que en la prueba 2. Se supone que no
//     se movieron de una prueba a otra (cuelgan de la cubierta y cuesta moverlos); cambian los colores y la vuelta.
//     Las dos vistas fijas de la nave entera, una de cada prueba, enseñan los mismos grupos en el mismo orden.
//   - Los tamaños: los aros colgados, 0,7 m (medidos en la prueba 2 contra tubos led de 1 m). Con esa escala, en
//     la vista fija de esta prueba los aros de pie salen de 0,8 a 0,9 m, las celdas hexagonales de 0,7 a 0,85 y el
//     cubo de unos 2 m (dos tubos de 1 m por arista). Todo bastante menor de lo que se había puesto a ojo.
//   - Los sitios de lo del suelo: a ojo sobre esa vista y otras dos, más o menos 2 m. Dentro de ese margen se han
//     puesto donde la línea sale natural; lo que se ve (qué queda al lado de qué) se ha respetado.
//   - La línea ENTRE piezas está hecha de rectas y arcos de círculo, con las medias vueltas de los pares del radio
//     que da la separación de sus aros. Sus tiempos NO son leídos: los pone un modelo de ritmo y luego cada vuelta
//     se ajusta para que dure lo que duró una de verdad del grupo de cabeza (FPVScores). CLOCK compara con las
//     pocas marcas de reloj que da el resumen.
//
// Marco del documento: el de mdc/driftmonkeys/hall.js. Origen en la esquina del testero del mural (B, x = 0) con la
// pared de la tarima (y = 0); x hacia el testero de la persiana (A, 28,5); y hacia la otra pared larga (20,5).
// Giro 0 mira a +x, PI/2 a +y. Una pieza se vuela a favor de su giro cuando entry es +1.
//
// JS llano y sin imports, como mdc/build_track.js. Necesita cargado antes mdc/driftmonkeys/hall.js (dmKit, dmHall,
// dmHung, dmHungDraw). buildMdcR1() devuelve { doc, route, passes, hover, looks, route2, looks2, laps, ref, timing,
// pace, clock }, lo mismo que buildMdc(), para que mdc/tools/check_route.js (la línea y el contador de puertas) y
// mdc/tools/make_ghost.js (el fantasma) sirvan tal cual.
//   route2 = [[x, y, z, t], ...]: del pad al final de la segunda vuelta; t = segundos desde la señal de salida.
//   route  = lo mismo hasta el final de la primera vuelta.
//
// Se regenera con: node mdc/mdc-2026-r1-driftmonkeys/tools/regenerar.cjs
//
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
function buildMdcR1() {
  var PI = Math.PI, N_ = PI / 2, S_ = -PI / 2, W_ = PI, E_ = 0, DEG = PI / 180;
  var K = dmKit(), H = dmHall(K, { night: false, eave: 5.7 });   // el alero medido (hall.js)
  // Lo que la nave compartida trae y aquel día se veía de otra manera se quita aquí por su nombre y se pone lo de
  // esta prueba más abajo (la nave es de las dos pruebas y no se toca desde esta).
  (function () {
    var fuera = { 'Tall black wall panel': 1 }, q;
    for (q = K.els.length - 1; q >= 0; q--) if (fuera[K.els[q].name]) K.els.splice(q, 1);
  })();
  var els = K.els, seq = K.seq, add = K.add, box = K.box, seg = K.seg, rope = K.rope, ring = K.ring, banner = K.banner, tbl = K.tbl, chair = K.chair, person = K.person;
  var led = K.led, ap = K.ap, ledPole = K.ledPole, centreZ = K.centreZ, r = K.r, ext = K.ext;

  // =====================================================================================
  // LA PISTA
  // =====================================================================================
  // Todo es led RGB y cambia de color sin parar. Aquí lleva cada pieza el color que más se le ve; los pares
  // colgados sí mantuvieron el suyo todo el día. Lo colgado es de puntos; los aros de pie y el arco, de tubo.
  var PINK = '#ff4fb0', BLUE = '#3f6bff', CYAN = '#2fd8e0', GREEN = '#35e06a', ORANGE = '#ff9a1a', YELLOW = '#ffd83a', PURPLE = '#a85cff', REDL = '#ff4a5a', WHITEL = '#e8eeff';
  var DARK = '#2a2c30';
  // Algo sobre pie: centro del hueco a z.
  function stood(type, name, x, y, z, yaw, w, h, colour, extra) { return ap(type, name, x, y, yaw, z - h / 2, w, h, led(colour, extra)); }
  // Algo que no llega al suelo (lo sujeta otra cosa dibujada): centro del hueco a z.
  function held(type, name, x, y, z, yaw, w, h, colour, extra) { return stood(type, name, x, y, z, yaw, w, h, colour, ext({ dotted: true, floating: true, tube: 0.02 }, extra)); }
  // Tamaños de serie (ver arriba): aro de pie, celda hexagonal (ancho entre vértices y alto entre caras).
  var HOOP = 0.9, HXW = 0.85, HXH = 0.74;

  // ---- la salida: tres pads delante de los pilotos, mirando al testero B --------------------------------------------
  // En la nave eran tres paneles led inclinados sobre trípodes de unos 0,7 m; aquí son los soportes con panel de la
  // edición, a esa altura. Se sale recto hacia el arco azul; el aro verde de al lado no se pasa en la salida.
  var PAD = 0.72, PADX = 21.5, PADY = 5.0;
  add('startPads', '', PADX, PADY, PAD, W_, { pads: 3, spacing: 0.8, padSize: 0.15 }, { color: REDL, fade: ['#ff4a5a', '#ffd83a'], tube: 0.006 });
  // Los pilotos, sentados en fila detrás, de cara a la pista.
  [[22.9, 3.7, '#5f7466'], [23.0, 5.0, '#3a3d42'], [22.9, 6.3, '#8a5a4a']].forEach(function (c) { chair(c[0], c[1], W_); person(c[0], c[1], W_, c[2]); });
  // Público y pilotos que esperan, en la tarima.
  [[4.55, '#7a6a8a'], [7.55, '#b9b7a8'], [10.55, '#30523c'], [13.55, '#6a2f2f'], [14.45, '#48556e'], [16.55, '#5f7466']].forEach(function (c) { person(c[0], 1.15, N_, c[1], H.platform.height); });

  // ---- las piezas del suelo del principio de la vuelta ---------------------------------------------------------------
  // 1. Arco azul: tubo led doblado en arco alto, los dos pies en el suelo. Es la primera pieza tras la salida y la
  // última de la vuelta. DUDA: que sea la de cronometraje es la mejor lectura (a 7,5 m de los pads, que casa con
  // salidas de 1,3 a 1,8 s); no se ve ningún sensor. La otra candidata es el aro verde (27).
  var TX = 14.0, TY = 4.7;
  var T = ap('hoop', 'Blue arch (timing gate)', TX, TY, W_, 0, 2.2, 2.3, led('#5f8cff', { arch: true, tube: 0.025 }));
  // 2 y 3. Chicane de dos postes led: el primero se deja a la derecha y se gira a derechas, rodeándolo; el segundo
  // (un bidón rojo y blanco con varios tubos) se rodea a izquierdas.
  var PO1X = 10.3, PO1Y = 4.7, PO2X = 8.3, PO2Y = 6.6;
  var PO1 = ledPole('Chicane pole 1', PO1X, PO1Y, 0, 2.2, '#bfffd6');
  var PO2 = ledPole('Chicane pole 2 (drum with poles)', PO2X, PO2Y, 0, 2.5, GREEN);
  box('Red and white drum', PO2X - 0.22, PO2X + 0.22, PO2Y - 0.22, PO2Y + 0.22, 0, 0.5, { color: '#c8322c', solid: false });
  box('Red and white drum (band)', PO2X - 0.23, PO2X + 0.23, PO2Y - 0.23, PO2Y + 0.23, 0.2, 0.32, { color: '#ecece6', solid: false });
  ledPole('Drum pole', PO2X - 0.14, PO2Y + 0.14, 0, 2.3, PINK, { decor: true });
  ledPole('Drum pole', PO2X + 0.14, PO2Y - 0.12, 0, 2.4, WHITEL, { decor: true });
  // 4. Cuadro azul de puntos sobre una pila de palés que hace de rampa, delante de la tarima.
  // DUDA: los palés van a escuadra con la nave (en las fotos están algo girados); el cuadro sí va girado.
  var PZ = [0.3, 0.6, 0.9];
  [[6.6, 7.4], [5.8, 6.6], [5.0, 5.8]].forEach(function (s, j) {
    box('Pallet stack', s[0], s[1], 4.4, 5.6, 0, PZ[j], { color: '#b08a58' });
    for (var q = 1; q * 0.15 < PZ[j]; q++) box('Pallet stack (gap)', s[0] - 0.005, s[1] + 0.005, 4.395, 5.605, q * 0.15 - 0.02, q * 0.15 + 0.02, { color: '#6b5131', solid: false });
  });
  banner('Cloth banner on the pallet stack', 6.2, 4.37, 0.05, 2.2, 0.8, 0, '#f1f1ee');
  var BSYAW = 205 * DEG;
  var BS = add('gate', 'Blue dotted square on the pallet ramp', 5.4, 5.0, 0.9, BSYAW, { levels: 1, sillH: 0.15, clearW: 1.0, clearH: 1.0, levelPitch: 1.04 }, led(BLUE, { dotted: true, tube: 0.02 }));
  ledPole('LED pole on the pallet stack', 5.78, 4.42, 0.9, 1.5, WHITEL, { decor: true });

  // ---- lo colgado: los aros de la nave (dmHung, hall.js), con los colores de aquel día ------------------------------
  // De los 14 huecos colgados la vuelta pasa 11 (la espiral cuenta por sus dos extremos): el cuadro verde, los dos
  // aros del par rosa, los dos del par de la cercha (aquel día verde), los dos del doble azul, la espiral y los dos
  // del par de la otra pared (aquel día morado). El par de debajo del doble (aquel día cian) se ve en todas las
  // vistas y en ningún plano se pasa: en el único plano sin cortes que va del par rosa al par verde el piloto pasa
  // a su lado, y del par verde al doble azul, por encima. El aro suelto junto al par rosa solo se vio en la prueba
  // 2: está porque se supone que lo colgado no se movió. Esos tres quedan de adorno.
  var HG = dmHungDraw(K, H, {
    colour: { square: GREEN, 'pink pair': PINK, single: '#c9cdd6', 'truss pair': GREEN, 'double': BLUE, 'pair under the double': CYAN, 'far wall pair': PURPLE, spiral: ORANGE },
    // hacia dónde se vuela cada uno
    yaw: { square: S_, pinkA: N_, pinkB: S_, trussA: E_, trussB: W_, doubleB: W_, doubleA: E_, spiral: N_, farA: W_, farB: E_ },
    flown: { square: 1, pinkA: 1, pinkB: 1, trussA: 1, trussB: 1, doubleA: 1, doubleB: 1, spiralIn: 1, spiralOut: 1, farA: 1, farB: 1 },
    name: { square: 'Green dotted square over the platform', pinkA: 'Pink pair, End B side ring', pinkB: 'Pink pair, End A side ring', single: 'Single hanging ring (not in the lap)',
      trussA: 'Green pair, drivers side ring', trussB: 'Green pair, far side ring', doubleA: 'Blue double, drivers side ring', doubleB: 'Blue double, far side ring',
      underA: 'Cyan pair, drivers side ring (not in the lap)', underB: 'Cyan pair, far side ring (not in the lap)', farA: 'Purple pair, hall side ring', farB: 'Purple pair, wall side ring' }
  });
  // La espiral se vuela aquí hacia la otra pared: entra por el extremo del lado de la tarima.
  HG.spiralOut.name = 'Orange spiral, drivers side end';
  HG.spiralIn.name = 'Orange spiral, far side end';
  var GS = HG.square, PA = HG.pinkA, PB = HG.pinkB, G1 = HG.trussA, G2 = HG.trussB, BF = HG.doubleB, BD = HG.doubleA, SPA = HG.spiralOut, SPB = HG.spiralIn, PH = HG.farA, PW = HG.farB;

  // ---- el cubo y la torre, bajo el par morado -------------------------------------------------------------------------
  // 16. Cubo amarillo: armazón de barras de puntos de unos 2 m (dos tubos de 1 m por arista) subido en cuatro pies
  // negros de foco, debajo del par morado y algo hacia la tarima (visto en dos vistas generales). Se atraviesa hacia
  // el mural (visto dos veces): se entra por la cara del testero A viniendo de arriba. Cuenta la cara de entrada.
  // DUDA: su altura (aquí de 1 a 3 m: en la vista fija su borde de arriba queda metro y medio bajo los aros) y su
  // sitio (más o menos 2 m).
  var QX = 17.0, QY = 14.3, QZ = 2.0, QS = 2.0, QH = QS / 2;
  var QA = held('gate', 'Yellow cube (entry face)', QX + QH, QY, QZ, W_, QS, QS, YELLOW);
  held('gate', 'Yellow cube (exit face)', QX - QH, QY, QZ, W_, QS, QS, YELLOW, { decor: true });
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (c) {
    var by = QY + c[0] * QH, bz = QZ + c[1] * QH;
    box('Yellow cube (bar)', QX - QH, QX + QH, by - 0.02, by + 0.02, bz - 0.02, bz + 0.02, { color: YELLOW, emissive: YELLOW, glow: 1.2 });
    // los pies: uno en cada esquina, por fuera del armazón, hasta su travesaño de arriba
    var sx = QX + c[1] * (QH + 0.06), sy = QY + c[0] * (QH + 0.06);
    box('Yellow cube (light stand)', sx - 0.025, sx + 0.025, sy - 0.025, sy + 0.025, 0, QZ + QH + 0.1, { color: '#17181b' });
    seg('Yellow cube (light stand foot)', [sx - 0.35, sy, 0.02], [sx + 0.35, sy, 0.02], 0.03, { color: '#17181b' });
    if (c[1] > 0) seg('Yellow cube (stand top bar)', [QX - QH - 0.06, sy, QZ + QH + 0.09], [QX + QH + 0.06, sy, QZ + QH + 0.09], 0.04, { color: '#17181b' });
  });
  // 17 a 19. Torre de hexágonos: tres celdas de puntos, una encima de otra, sujetas a un mástil sobre un trípode,
  // junto a un montículo de papel marrón; al salir del cubo queda justo delante (visto). DISEÑADO: se sube en
  // órbita, una celda distinta en cada pasada, de abajo arriba, siempre hacia el mural y dando la vuelta por el
  // lado de la otra pared. No hay ningún paso en vídeo: lo pide el reloj (5 o 6 s entre el cubo y el hexágono del
  // testero B). DUDA: en una vista las tres celdas se ven más bien dos abajo y una arriba; aquí van en escalera.
  var TWX = 13.0, TWY = QY, TWZ = 1.5, TWP = 0.72, TWM = TWY - HXW / 2 - 0.12;
  box('Brown mat island', TWX - 1.2, TWX + 1.2, TWY - 1.5, TWY + 0.9, 0, 0.012, { color: '#7a5a3c', solid: false });
  box('Hexagon tower mast', TWX - 0.025, TWX + 0.025, TWM - 0.025, TWM + 0.025, 0, TWZ + 2 * TWP + HXH / 2, { color: DARK });
  [0, 120, 240].forEach(function (a) { seg('Hexagon tower (tripod leg)', [TWX, TWM, 0.5], [TWX + 0.45 * Math.cos(a * DEG), TWM + 0.45 * Math.sin(a * DEG) * 0.6 - 0.1, 0.01], 0.02, { color: DARK }); });
  var TW = [['lowest', REDL], ['middle', '#6f9cff'], ['top', '#ff7a3a']].map(function (c, j) {
    seg('Hexagon tower (arm)', [TWX, TWM, TWZ + j * TWP], [TWX, TWY - HXW / 2, TWZ + j * TWP], 0.02, { color: DARK });
    return held('hexGate', 'Hexagon tower, ' + c[0] + ' cell', TWX, TWY, TWZ + j * TWP, W_, HXW, HXH, c[1]);
  });

  // ---- las piezas del suelo del final de la vuelta --------------------------------------------------------------------
  // 20. Hexágono del testero B: suelto sobre una base, del lado de la otra pared. La cuerda del suelo lo atraviesa
  // y sigue hasta el poste. Se pasa hacia el mural (visto). DUDA: sitio, más o menos 1,5 m.
  var SH = stood('hexGate', 'End B hexagon on the floor', 7.6, 15.0, 0.8, W_, HXW, HXH, ORANGE);
  box('End B hexagon base plate', 7.3, 7.9, 14.7, 15.3, 0, 0.02, { color: DARK, solid: false });
  // 21. Poste del testero B, con un rizo de cuerda al pie: se llega enseguida tras el hexágono y se da media vuelta
  // a izquierdas por delante de él (visto), con el poste por fuera.
  var EPX = 4.0, EPY = 13.5;
  var EP = ledPole('End B pole', EPX, EPY, 0, 2.2, '#ffd9a8');
  ring('LED rope curl at the End B pole', EPX, EPY, 0.3, REDL, 10);
  // 22. Pareja de hexágonos sobre la isla verde del medio, con un tambor de cable gris con un poste led alto a cada
  // lado: se pasa hacia el testero A (visto). DUDA: cuál de los dos; aquí, el del lado de la tarima.
  var HDX = 9.5, HDY = 12.0;
  var HD = stood('hexGate', 'Hexagon pair, drivers side hexagon', HDX, HDY, 0.8, E_, HXW, HXH, WHITEL);
  stood('hexGate', 'Hexagon pair, far side hexagon (not in the lap as read)', HDX, HDY + HXW + 0.05, 0.8, E_, HXW, HXH, PURPLE, { decor: true });
  [[-0.85, GREEN], [1.75, PINK]].forEach(function (c) {
    box('Cable drum', HDX - 0.22, HDX + 0.22, HDY + c[0] - 0.22, HDY + c[0] + 0.22, 0, 0.45, { color: '#8d9196', solid: false });
    ledPole('Drum pole by the hexagon pair', HDX, HDY + c[0], 0, 2.8, c[1], { decor: true });
  });
  // La isla redonda de moqueta verde con bordillo rojo y blanco sobre la que está la pareja (solo dibujada).
  (function () {
    var cx = HDX, cy = HDY + 0.45, R = 1.9, STR = 7, NK = 18, j;
    for (j = 0; j < STR; j++) {
      var v = -1 + (2 * j + 1) / STR, half = R * Math.sqrt(1 - v * v);
      box('Hexagon pair island (carpet)', cx - half, cx + half, cy + R * (v - 1 / STR), cy + R * (v + 1 / STR), 0, 0.012, { color: '#2f8a45', solid: false });
    }
    for (j = 0; j < NK; j++) {
      var b0 = 2 * PI * j / NK, b1 = 2 * PI * (j + 1) / NK;
      seg('Hexagon pair island (kerb)', [cx + (R + 0.06) * Math.cos(b0), cy + (R + 0.06) * Math.sin(b0), 0.03], [cx + (R + 0.06) * Math.cos(b1), cy + (R + 0.06) * Math.sin(b1), 0.03], 0.06, { color: j % 2 ? '#ecece6' : '#c8322c' });
    }
  })();
  // 23. Hexágono del medio: otro hexágono suelto, sobre un pie corto con base, entre la pareja y el aro cian de
  // pie. La cuerda del suelo lo atraviesa (visto en tres planos) y al salir de la pareja queda justo delante.
  var MHX = 13.6;
  var MH = stood('hexGate', 'Mid floor hexagon', MHX, HDY, 0.8, E_, HXW, HXH, GREEN);
  box('Mid floor hexagon base plate', MHX - 0.3, MHX + 0.3, HDY - 0.3, HDY + 0.3, 0, 0.02, { color: DARK, solid: false });
  // 24 a 26. Tres aros de pie en el testero A, y 27, el aro verde junto a los pads. Los pone la línea (más abajo),
  // que aquí es una sola curva a derechas siguiendo la cuerda led del suelo: no hay ningún plano de a bordo de los
  // tres primeros. Sitios a ojo, más o menos 2 m.
  var CR, P1, P2, GH;

  // ---- lo que había alrededor aquel día ------------------------------------------------------------------------
  // Lonas de pie a lo largo del frente de la tarima, del testero A hacia el mural. Solo letras lisas.
  banner('Standing banner', 17.0, H.platform.depth + 0.14, 0.05, 1.9, 0.85, 0, '#16224f', 'KONEX', '#ffffff');
  banner('Standing banner', 14.8, H.platform.depth + 0.14, 0.05, 1.9, 0.85, 0, '#f1f1ee', 'BETAFPV', '#1f4fb0');
  banner('Standing banner', 12.6, H.platform.depth + 0.14, 0.05, 1.9, 0.85, 0, '#b3221f', 'IFLIGHT', '#ffffff');
  banner('Standing banner', 10.4, H.platform.depth + 0.14, 0.05, 1.9, 0.85, 0, '#f1f1ee', 'GEMFAN', '#17181b');
  banner('Wall banner', 22.4, H.FD - 0.04, 2.6, 2.2, 1.0, 0, '#16224f', 'KONEX', '#ffffff');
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
  // Control de carrera: mesas en L con lonas por delante, a unos 3 m del testero A, detrás de las sillas de los
  // pilotos, y una pantalla de proyector en medio del testero. DUDA: sitio a ojo.
  [8.0, 10.2, 12.4, 14.6].forEach(function (y, j) {
    tbl(25.9, y, N_, 1.8);
    banner('Race control table cloth', 25.5, y, 0.05, 1.8, 0.68, N_, j % 2 ? '#f1f1ee' : '#17181b');
    add('block', 'Race control screen', 25.75, y, 0.78, N_, { width: 0.6, depth: 0.03, height: 0.38 }, { look: 'screen', color: '#14161a', emissive: '#6fa8ff', glow: 0.8, solid: false });
    chair(26.65, y, W_);
    if (j !== 1) person(26.65, y, W_, ['#3a3d42', '', '#6a2f2f', '#30523c'][j]);
  });
  tbl(26.9, 6.7, 0, 1.8);                                                    // el brazo corto de la L
  box('Projector screen', 28.3, 28.33, 9.0, 11.4, 1.3, 2.8, { color: '#eef1f6', emissive: '#cdd8ee', glow: 0.5, solid: false });
  // La otra pared, como se veía aquel día: el panel negro alto está en el MEDIO de la pared y de ahí al testero A
  // la pared es blanca, con una lona y una escalera apoyada. DUDA: de x 12 a 20, a ojo.
  box('Tall black wall panel', 12.0, 20.0, H.FD - 0.03, H.FD, 0, 4.0, { color: '#17181b', solid: false });
  banner('Banner on the black panel', 16.0, H.FD - 0.05, 2.3, 2.4, 1.0, 0, '#f1f1ee');
  seg('Telescopic ladder', [24.6, H.FD - 0.9, 0.02], [24.6, H.FD - 0.08, 3.4], 0.05, { color: '#b9bec1' });
  seg('Telescopic ladder', [25.0, H.FD - 0.9, 0.02], [25.0, H.FD - 0.08, 3.4], 0.05, { color: '#b9bec1' });
  box('TV stand', 19.95, 20.05, 3.35, 3.45, 0, 1.1, { color: DARK, solid: false });
  add('block', 'TV on a stand', 20.0, 3.4, 1.1, 0, { width: 1.0, depth: 0.05, height: 0.6 }, { look: 'screen', color: '#14161a', emissive: '#6fa8ff', glow: 0.7, solid: false });
  // Carrocerías de coche en el suelo, junto a las maquetas de la otra pared.
  [[19.6, '#c8322c'], [21.3, '#1f4fb0'], [22.6, '#e9c61f']].forEach(function (c) { box('Car body shell', c[0], c[0] + 0.45, 19.35, 19.55, 0, 0.12, { color: c[1], solid: false }); });

  // =====================================================================================
  // LA LÍNEA
  // =====================================================================================
  // Una vuelta, del arco a él mismo. `tape` se recorre dos veces. `basis` dice en qué se apoya el sitio de la pieza
  // en la vuelta: 'seen' (visto), 'rope' (de la cuerda del suelo) o 'design' (diseñado, sin vídeo).
  //
  // La línea se dibuja con una pluma que lleva sitio y rumbo: avanza recto (fwd), gira un arco de círculo (turn) o
  // enlaza con otro sitio y rumbo por arco, recta y arco (link, el más corto de los cuatro posibles). Así cada pieza
  // se cruza recta y por su centro, y entre pieza y pieza no hay más curva que la que se ve escrita. Las alturas se
  // dan en las piezas y en las marcas (zmark), y entre unas y otras se reparten por la distancia recorrida.
  var tape = [], rows = [], nRow = 0, marks = [], pen = { x: 0, y: 0, h: 0 };
  function push(x, y, keep) {
    var L = tape.length, q = L ? tape[L - 1] : null;
    if (q && Math.sqrt(Math.pow(x - q.p[0], 2) + Math.pow(y - q.p[1], 2)) < 0.12) { if (!q.keep) { q.p[0] = r(x); q.p[1] = r(y); q.keep = !!keep; } return L - 1; }
    tape.push({ p: [r(x), r(y), 0], keep: !!keep });
    return tape.length - 1;
  }
  function at(x, y, hDeg) { pen.x = x; pen.y = y; pen.h = hDeg * DEG; return push(x, y); }
  function zmark(z) { marks.push({ i: tape.length - 1, z: z }); }
  function fwd(d) { pen.x += d * Math.cos(pen.h); pen.y += d * Math.sin(pen.h); return push(pen.x, pen.y); }
  function straight(d) { var n = Math.max(1, Math.round(d / 1.2)), q; for (q = 0; q < n; q++) fwd(d / n); }
  // s = +1 a izquierdas, -1 a derechas
  function turn(s, R, deg) {
    if (deg < 1) return;
    var cx = pen.x - s * R * Math.sin(pen.h), cy = pen.y + s * R * Math.cos(pen.h), n = Math.ceil(deg / 18), q;
    for (q = 1; q <= n; q++) {
      pen.h += s * (deg / n) * DEG;
      pen.x = cx + s * R * Math.sin(pen.h); pen.y = cy - s * R * Math.cos(pen.h);
      push(pen.x, pen.y);
    }
  }
  function link(x1, y1, h1Deg, R0, R1, type) {
    var h1 = h1Deg * DEG, best = null, TWO = 2 * PI, mod = function (a) { a = a % TWO; if (a < 0) a += TWO; return a > TWO - 0.02 ? 0 : a; };
    [[1, 1, 'LL'], [1, -1, 'LR'], [-1, 1, 'RL'], [-1, -1, 'RR']].forEach(function (c) {
      if (type && type !== c[2]) return;
      var s0 = c[0], s1 = c[1];
      var c0x = pen.x - s0 * R0 * Math.sin(pen.h), c0y = pen.y + s0 * R0 * Math.cos(pen.h), c1x = x1 - s1 * R1 * Math.sin(h1), c1y = y1 + s1 * R1 * Math.cos(h1);
      var D = Math.sqrt(Math.pow(c1x - c0x, 2) + Math.pow(c1y - c0y, 2)), q = (s1 * R1 - s0 * R0) / D;
      if (!(Math.abs(q) < 1)) return;
      var th = Math.atan2(c1y - c0y, c1x - c0x) - Math.asin(q), a0 = mod(s0 * (th - pen.h)), a1 = mod(s1 * (h1 - th));
      var L = (c1x + s1 * R1 * Math.sin(th) - c0x - s0 * R0 * Math.sin(th)) * Math.cos(th) + (c1y - s1 * R1 * Math.cos(th) - c0y + s0 * R0 * Math.cos(th)) * Math.sin(th);
      var len = R0 * a0 + L + R1 * a1;
      if (L > -1e-6 && (!best || len < best.len)) best = { s0: s0, s1: s1, a0: a0, a1: a1, L: L, len: len };
    });
    if (!best) throw new Error('link: no way from ' + [r(pen.x), r(pen.y)] + ' to ' + [x1, y1]);
    turn(best.s0, R0, best.a0 / DEG);
    straight(best.L);
    turn(best.s1, R1, best.a1 / DEG);
    pen.x = x1; pen.y = y1; pen.h = h1;
    return push(x1, y1);
  }
  // Pasar por un hueco: la pluma tiene que estar ya en su centro y mirando por su eje.
  function fly(el, kind, colour, basis) {
    var dh = Math.abs(((pen.h - el.yaw) % (2 * PI) + 3 * PI) % (2 * PI) - PI);
    if (Math.abs(pen.x - el.position.x) > 0.03 || Math.abs(pen.y - el.position.y) > 0.03 || dh > 0.02) throw new Error('fly: the pen is not at ' + el.name + ': ' + [r(pen.x), r(pen.y), r(pen.h / DEG)]);
    seq.push({ id: 'sq-' + (seq.length + 1), elementId: el.id, apertureIndex: 0, entry: 1, passSide: null, clearance: null, overridden: true });
    var z = centreZ(el), i = push(el.position.x, el.position.y, true);
    tape[i].keep = true;
    marks.push({ i: i, z: z });
    rows.push({ n: ++nRow, at: i, kind: kind, colour: colour, counted: 'gate', x: el.position.x, y: el.position.y, z: r(z), seq: seq.length - 1, name: el.name, basis: basis });
  }
  // Rodear un poste: la línea pasa por donde está la pluma, a la altura z, con el poste a `side` del dron. Cómo
  // cuenta el simulador un poste está explicado en mdc/build_track.js (round): el cuadro cuelga del poste hacia
  // donde mira su giro.
  function round(el, z, side, colour, basis) {
    var x = pen.x, y = pen.y, dx = x - el.position.x, dy = y - el.position.y, d = Math.sqrt(dx * dx + dy * dy), clr = r(Math.max(0.6, d));
    el.yaw = r(Math.atan2(dy, dx));
    el.dims.clearance = clr;
    seq.push({ id: 'sq-' + (seq.length + 1), elementId: el.id, apertureIndex: null, entry: null, passSide: side === 'right' ? 'left' : 'right', clearance: clr, overridden: true });
    var i = push(x, y, true);
    tape[i].keep = true;
    marks.push({ i: i, z: z });
    rows.push({ n: ++nRow, at: i, kind: 'pole', colour: colour, counted: 'pole', x: r(x), y: r(y), z: r(z), seq: seq.length - 1, side: side, name: el.name, basis: basis });
  }
  // Ir a una pieza colgada o de pie ya puesta: enlaza con un punto `stub` metros antes de ella, sobre su eje.
  function to(el, stub, R0, R1, type) {
    var c = Math.cos(el.yaw), s = Math.sin(el.yaw);
    link(el.position.x - stub * c, el.position.y - stub * s, el.yaw / DEG, R0, R1, type);
    fwd(stub);
    pen.x = el.position.x; pen.y = el.position.y;
  }
  // La media vuelta de un par: recto, medio círculo del radio que da la separación de los aros, y recto.
  function pair(a, b, s, out, kind, colour, basisA, basisB) {
    var sep = Math.sqrt(Math.pow(a.position.x - b.position.x, 2) + Math.pow(a.position.y - b.position.y, 2));
    fly(a, kind, colour, basisA); fwd(out); turn(s, sep / 2, 180); fwd(out);
    pen.x = b.position.x; pen.y = b.position.y;
    fly(b, kind, colour, basisB);
  }
  var ZF = 0.7;   // la altura de vuelo por el suelo: el centro de los aros de pie

  at(TX, TY, 180);
  fly(T, 'arch', 'blue', 'seen');                                               // 1  arco, hacia el mural
  // 2  el primer poste queda a la derecha: una ese suave hacia la tarima y se le rodea a derechas
  fwd(0.9); link(PO1X, PO1Y - 0.7, 180, 2, 2, 'LR'); zmark(1.0);
  round(PO1, 1.0, 'right', 'white', 'seen');
  // 3  el bidón, a izquierdas: se pasa por su lado de la otra pared
  link(PO2X, PO2Y + 0.9, 180, 0.7, 0.9, 'RL');
  round(PO2, 1.0, 'left', 'green', 'seen');
  to(BS, 0.9, 0.9, 2.0, 'LR');                                                  // a los palés, subiendo la rampa
  fly(BS, 'square', 'blue', 'seen');                                            // 4  cuadro azul
  fwd(0.5); to(GS, 0.8, 1.4, 1.4);                                              // subiendo y a izquierdas, hacia la pared
  fly(GS, 'square', 'green', 'seen');                                           // 5  cuadro verde, hacia la pared de la tarima
  fwd(0.3); turn(1, 0.9, 90);                                                   // fuerte a izquierdas, y por encima de la tarima
  to(PA, 1.7, 3, 3);                                                            // un arco abierto a izquierdas, subiendo
  pair(PA, PB, -1, 0.5, 'ring', 'pink', 'seen', 'seen');                        // 6 y 7  par rosa: ida, media vuelta a derechas y vuelta
  // Del par rosa directo al par verde, en diagonal y por el lado de la tarima del par cian, que no se pasa (visto).
  fwd(1.6); to(G1, 1.7, 1.3, 2.5, 'LR');
  pair(G1, G2, 1, 1.2, 'ring', 'green', 'seen', 'seen');                        // 8 y 9  par verde: ida, giro en redondo a izquierdas y vuelta
  fwd(0.8); link(BF.position.x + 0.9, BF.position.y, 180, 3, 3); zmark(centreZ(BF) - 0.05);   // subiendo por encima del par cian
  fwd(0.9);
  fly(BF, 'ring', 'blue', 'seen');                                              // 10 doble azul, ida (dentro de la cercha)
  // Los dos aros se tocan: la media vuelta es una lágrima, que se abre metro y medio más allá y vuelve.
  fwd(1.5); link(10.5, 10.25, 270, 1.0, 0.6, 'RL'); link(BD.position.x - 1.5, BD.position.y, 0, 0.6, 1.0, 'LR'); fwd(1.5);
  fly(BD, 'ring', 'blue', 'seen');                                              // 11 doble azul, vuelta
  // Bajando hacia el testero A por el lado de la tarima del par verde (que ya está pasado) y por debajo de su
  // cercha, hasta girar a izquierdas a la boca de la espiral.
  fwd(1.2); zmark(centreZ(BD) - 0.1);
  link(18.8, 7.7, -22, 2.2, 2.2, 'RL'); zmark(centreZ(SPA) + 0.05);
  link(SPA.position.x, SPA.position.y - 0.8, 90, 3, 1.3); fwd(0.8);
  fly(SPA, 'ring', 'orange', 'design');                                         // 12 espiral, entra (diseñado)
  fwd(SPB.position.y - SPA.position.y);
  fly(SPB, 'ring', 'orange', 'design');                                         // 13 espiral, sale
  fwd(0.5); to(PH, 1.5, 3.9, 3.9);                                              // un arco abierto a izquierdas, bajando
  // 14 y 15  par morado: el aro de la nave (diseñado), media vuelta a derechas y el de la pared (visto)
  pair(PH, PW, -1, 1.2, 'ring', 'purple', 'design', 'seen');
  // Media vuelta a derechas, picando: al acabarla queda el cubo delante y abajo (visto).
  fwd(2.1); turn(-1, (PW.position.y - QY) / 2, 180); fwd(pen.x - QA.position.x);
  pen.y = QY;
  fly(QA, 'square', 'yellow', 'seen');                                          // 16 cubo, hacia el mural
  fwd(QS); zmark(QZ - 0.25);
  // 17 a 19  torre: tres pasadas hacia el mural, cada una por una celda más alta, dando la vuelta a derechas por el
  // lado de la otra pared (diseñado)
  var ORB = 1.2, ORS = 0.6;
  TW.forEach(function (cell, j) {
    if (j) { fwd(0.6); turn(-1, ORB, 180); fwd(ORS); turn(-1, ORB, 180); }
    fwd(pen.x - cell.position.x);
    fly(cell, 'hex', ['red', 'blue', 'orange'][j], 'design');
  });
  fwd(0.8); to(SH, 0.8, 3, 3);                                                  // picando hacia el mural
  fly(SH, 'hex', 'orange', 'seen');                                             // 20 hexágono del testero B
  // 21 media vuelta a izquierdas por delante del poste del testero B, que queda por fuera
  var UR = 1.5;
  fwd(0.6); link(EPX + 0.5, EPY, 270, UR, UR, 'LL'); zmark(ZF + 0.1);
  round(EP, ZF + 0.1, 'right', 'white', 'seen');
  turn(1, UR, 90);
  to(HD, 0.8, 4, 4);
  fly(HD, 'hex', 'white', 'seen');                                              // 22 pareja de hexágonos
  fwd(MH.position.x - pen.x);
  fly(MH, 'hex', 'green', 'seen');                                              // 23 hexágono del medio
  // La recta sigue por el lado de la tarima del cubo, y de ahí una sola curva larga a derechas por el testero A,
  // siguiendo la cuerda del suelo: aro cian, aro rosa de la esquina, aro rosa de control de carrera y aro verde.
  straight(17.2 - pen.x); link(21.3 - 1.0 * Math.cos(20 * DEG), 17.0 - 1.0 * Math.sin(20 * DEG), 20, 1.8, 1.8, 'LR'); fwd(1.0);
  CR = stood('hoop', 'Cyan floor ring', pen.x, pen.y, ZF, pen.h, HOOP, HOOP, CYAN);
  fly(CR, 'ring', 'cyan', 'rope');                                              // 24 aro cian de pie
  ledPole('LED pole by the cyan floor ring', pen.x + 0.2, pen.y - 1.3, 0, 2.3, WHITEL, { decor: true });
  ring('LED rope ring at the pole', pen.x + 0.2, pen.y - 1.3, 0.3, REDL, 10);
  fwd(1.6);
  P1 = stood('hoop', 'Pink floor ring 1 (End A corner)', pen.x, pen.y, ZF, pen.h, HOOP, HOOP, PINK);
  fly(P1, 'ring', 'pink', 'rope');                                              // 25 aro rosa de la esquina
  fwd(0.5); link(24.3, 12.8, 245, 1.3, 3, 'RR');                          // a derechas, por delante de control de carrera
  P2 = stood('hoop', 'Pink floor ring 2 (by race control)', pen.x, pen.y, ZF, pen.h, HOOP, HOOP, PINK);
  fly(P2, 'ring', 'pink', 'rope');                                              // 26 aro rosa de control de carrera
  fwd(0.8); link(20.8, 8.8, 220, 3, 3);
  GH = stood('hoop', 'Green hoop by the pads', pen.x, pen.y, ZF, pen.h, HOOP, HOOP, GREEN);
  fly(GH, 'ring', 'green', 'seen');                                             // 27 aro verde
  fwd(0.8); link(TX + 1.0, TY, 180, 3, 2.5); zmark(1.1);                          // al arco

  // Las alturas: entre marca y marca, repartidas por la distancia recorrida en planta (la vuelta se cierra).
  (function () {
    var n = tape.length, cum = [0], j, k;
    for (j = 1; j <= n; j++) { var a = tape[j - 1].p, b = tape[j % n].p; cum.push(cum[j - 1] + Math.sqrt(Math.pow(b[0] - a[0], 2) + Math.pow(b[1] - a[1], 2))); }
    marks.sort(function (p, q) { return p.i - q.i; });
    for (k = 0; k < marks.length; k++) {
      var m0 = marks[k], m1 = marks[(k + 1) % marks.length], i1 = k + 1 < marks.length ? m1.i : n + m1.i, span = cum[i1] - cum[m0.i];
      for (j = m0.i; j < i1; j++) tape[j % n].p[2] = r(m0.z + (m1.z - m0.z) * (span > 0 ? (cum[j] - cum[m0.i]) / span : 0));
    }
  })();

  // ---- la cuerda led del suelo -------------------------------------------------------------------------------------
  // En la nave una cuerda rosa y roja marcaba la parte de la vuelta que va por el suelo. Aquí sigue la línea del
  // modelo en esos mismos tramos, así que es un adorno que además enseña por dónde se va.
  (function () {
    var ix = function (el) { return rows.filter(function (w) { return w.name === el.name; })[0].at; };
    var run = function (a, b) { var ps = [], j; for (j = a; j <= b; j++) ps.push([tape[j].p[0], tape[j].p[1], 0.015]); return ps; };
    // del aro cian, por el testero A, el aro verde, el arco y la chicane, hasta el pie de la rampa
    rope('LED rope on the floor', run(ix(CR), tape.length - 1).concat(run(0, ix(BS) - 2)), '#ff4a6a', 0.9, 0.02);
    // del pie de la torre, por el hexágono del testero B y su poste, a la pareja de hexágonos, al hexágono del
    // medio y al aro cian de pie
    rope('LED rope on the floor', [[TWX, TWM, 0.015]].concat(run(ix(SH) - 1, ix(CR))), '#ff4a6a', 0.9, 0.02);
  })();

  // ---- del pad a las dos vueltas -----------------------------------------------------------------------------------
  var route2 = [], passes = [], passes2 = [];
  function put(x, y, z) { route2.push([r(x), r(y), r(z), null]); return route2.length - 1; }
  put(PADX, PADY, PAD + 0.06);
  put(20.2, 4.95, 0.95); put(17.8, 4.82, 1.08); put(15.6, 4.72, 1.14);
  var from = [], lap, j;
  for (lap = 0; lap < 2; lap++) {
    from.push(route2.length);
    for (j = 0; j < tape.length; j++) {
      var ati = put(tape[j].p[0], tape[j].p[1], tape[j].p[2]);
      rows.forEach(function (w) { if (w.at === j) (lap ? passes2 : passes).push({ n: w.n, i: ati, kind: w.kind, colour: w.colour, counted: w.counted, x: w.x, y: w.y, z: w.z, seq: w.seq, side: w.side, name: w.name, read: false, basis: w.basis }); });
    }
  }
  var iFin2 = put(tape[0].p[0], tape[0].p[1], tape[0].p[2]);   // tercer cruce del arco
  put(tape[1].p[0], tape[1].p[1], tape[1].p[2]);

  // ---- los tiempos: un modelo de ritmo, y cada vuelta estirada a lo que duró una de verdad ----------------------
  // FPVScores, «E Round 5», el ganador: salida 1,678 s, primera vuelta 32,770 s, segunda 31,952 s. Es una carrera
  // del grupo de cabeza (las vueltas buenas del día van de 27,5 a 30 s; una de cada cuatro baja de 34; la mediana
  // de las 141 vueltas de carrera es 39,3 s). No va al ritmo de la más rápida: esa pide más de 2 g de lado en las
  // medias vueltas de los pares. El reloj de la línea es el de la carrera: 0 en la señal de salida.
  var LIFT = 0.1, T0 = 1.678, F1 = r(T0 + 32.77), F2 = r(F1 + 31.952);
  // Velocidad en cada punto de la curva: la que deja la curva (ALAT / curvatura), con tope VMAX, acelerando y
  // frenando con un tope. Con estos números la vuelta lanzada sale sola cerca de esos 32 s y el ajuste final es
  // pequeño: PACE.raw lo dice en cada regeneración.
  var PACE = { vmax: 7.5, alat: 16.5, acc: 6, brk: 5 };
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
  var mid = function (a, b) { return (a.position.y + b.position.y) / 2; };
  var lights = H.lights.concat([
    { x: TX, y: TY, z: 1.3, color: '#5f8cff', intensity: 0.9, range: 3.6 },                                   // arco
    { x: (PA.position.x + PB.position.x) / 2, y: PA.position.y, z: centreZ(PA) - 0.4, color: PINK, intensity: 0.9, range: 3.2 },   // par rosa
    { x: G1.position.x, y: mid(G1, G2), z: centreZ(G1) - 0.4, color: GREEN, intensity: 0.9, range: 3.6 },     // par verde
    { x: BD.position.x, y: mid(BD, BF), z: centreZ(BD) - 0.5, color: BLUE, intensity: 0.9, range: 3.4 },      // doble azul
    { x: SPA.position.x, y: mid(SPA, SPB), z: centreZ(SPA) - 0.4, color: ORANGE, intensity: 1.0, range: 3.4 },   // espiral
    { x: QX, y: QY, z: QZ, color: YELLOW, intensity: 1.0, range: 3.6 },                                       // cubo
    { x: PH.position.x, y: mid(PH, PW), z: centreZ(PH) - 0.3, color: PURPLE, intensity: 0.8, range: 3.2 },    // par morado
    { x: GS.position.x + 0.2, y: GS.position.y + 0.4, z: centreZ(GS) - 0.1, color: GREEN, intensity: 0.8, range: 3.0 }   // cuadro verde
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
    credit: { designer: 'Mini Drone Championship (original course)', series: 'Mini Drone Championship 2026, Round 1', sponsor: '', source: 'Reconstructed from a public highlight reel of the race day; no video shows a whole lap', broughtOverBy: '', note: 'Approximate fan reconstruction. Third draft: the hung rings are the hall\'s own, in the same places as in Round 2, and no opening is flown twice in a lap. The gate order is NOT confirmed: the spiral, one ring of the purple pair and the three passes of the hexagon tower are designed, not seen. See the generator.' },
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
  // Para comparar con lo poco que se sabe del ritmo: en unos pocos planos de la retransmisión se ve a un piloto en una
  // pieza con el reloj de carrera en pantalla; con sus tiempos de FPVScores eso da a qué fracción de su vuelta
  // estaba allí. `seen` es esa fracción; `line`, la de la vuelta lanzada de esta línea. Solo se compara.
  var SEEN = [
    [GS.name, 0.085, 'lap 2 of a mid pilot, 3.3 s after the arch'],
    [PA.name, 0.118, 'lap 1 of a fast pilot, 3.5 s after the arch; a mid pilot 4.7 s'],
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
