/*
 * rondas.js: los textos de las rondas, de los fantasmas del circuito y de la
 * carrera a dos vueltas, en inglés, castellano y catalán, en un solo sitio.
 *
 * Son textos propios de la edición, como los de mdc.js: no pasan por el
 * catálogo de WebFPV (scripts/i18n/source.json y src/i18n/lang/), que pide
 * cada frase en sus diez idiomas. Aquí se elige el idioma con
 * currentLanguage(); en cualquier otro idioma salen en inglés.
 *
 * Cómo se usa: rondaTexto('clave', parte0, parte1...) devuelve la frase con
 * {0}, {1}... rellenos. Lo llaman src/main.js, src/ui/ui.js y
 * src/game/rounds.js en las líneas marcadas «MDC fork». Los nombres de los
 * pilotos, de las mangas y de las clases son datos (FPVScores) y no se
 * traducen. Los avisos de un asiento (flags de index.json) y la fecha de la
 * prueba llegan en inglés con los datos y se traducen aquí: rondaAviso y
 * rondaPrueba, al final.
 *
 * Un conjunto de rondas sin lecturas del directo (solo los tiempos de salida
 * y de vuelta de FPVScores) lo dice con sus propias frases: son las claves
 * acabadas en «:laps», que rondaTexto prefiere mientras rondaModo('laps')
 * esté puesto. main.js lo pone al cargar cada conjunto.
 *
 * Vocabulario, el del catálogo: puerta / porta, vuelta / volta, plataformas
 * / plataformes (los pads), liebre / llebre (el fantasma que marca el
 * ritmo), manga / mànega (heat).
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */

import { currentLanguage } from '../i18n/i18n.js';

const TEXTOS = {
  /* La estela de los fantasmas (estela.js). */
  trail: { en: 'Ghost trail', es: 'Estela de los fantasmas', ca: 'Estela dels fantasmes' },
  trailOn: { en: 'On', es: 'Encendida', ca: 'Encesa' },
  trailOff: { en: 'Off', es: 'Apagada', ca: 'Apagada' },
  trailNote: {
    en: 'Each ghost draws the last five seconds of its path behind it, in its own colour, and carries a small name tag that stays readable at any distance. Both show through the building, so you can tell where every pilot is. A ghost that is down on the floor keeps its tag.',
    es: 'Cada fantasma dibuja detrás los últimos cinco segundos de su camino, de su color, y lleva una etiqueta pequeña con su nombre que se lee a cualquier distancia. Las dos se ven a través del edificio, para saber dónde está cada piloto. Un fantasma caído en el suelo conserva la etiqueta.',
    ca: "Cada fantasma dibuixa darrere els últims cinc segons del seu camí, del seu color, i porta una etiqueta petita amb el seu nom que es llegeix a qualsevol distància. Totes dues es veuen a través de l'edifici, per saber on és cada pilot. Un fantasma caigut a terra conserva l'etiqueta.",
  },
  /* La pantalla y su fila. */
  rounds: { en: 'Rounds', es: 'Rondas', ca: 'Rondes' },
  roundsOff: { en: 'Off', es: 'Apagado', ca: 'Apagat' },
  roundsRowOn: {
    en: 'You are flying {0} of {1}: its pilots leave the pads on the start signal and pass every gate when they did on the day. Open to pick another heat or to leave the round.',
    es: 'Estás volando {0} de {1}: sus pilotos salen de las plataformas con la señal de salida y pasan cada puerta cuando la pasaron aquel día. Abre para elegir otra manga o para dejar la ronda.',
    ca: 'Estàs volant {0} de {1}: els seus pilots surten de les plataformes amb el senyal de sortida i passen cada porta quan la van passar aquell dia. Obre per triar una altra mànega o per deixar la ronda.',
  },
  roundsRowOff: {
    en: 'Fly a heat of {0} again, with every pilot in it as a ghost, or in the place of one of them.',
    es: 'Vuelve a volar una manga de {0}, con todos sus pilotos como fantasmas, o en el lugar de uno de ellos.',
    ca: "Torna a volar una mànega de {0}, amb tots els seus pilots com a fantasmes, o al lloc d'un d'ells.",
  },
  roundsRowSoon: {
    en: 'Fly a heat of the real race again, with every pilot in it as a ghost, or in the place of one of them.',
    es: 'Vuelve a volar una manga de la carrera real, con todos sus pilotos como fantasmas, o en el lugar de uno de ellos.',
    ca: "Torna a volar una mànega de la cursa real, amb tots els seus pilots com a fantasmes, o al lloc d'un d'ells.",
  },
  lede: {
    en: "{0}. Pick a heat, then fly with all its pilots or in the place of one. Each ghost passes every gate at the moment read from the live stream, on the race timer's clock (FPVScores), with its crashes, stops and gates flown again. The line it follows is the reference pilot's, not that pilot's own.",
    es: '{0}. Elige una manga y vuela con todos sus pilotos o en el lugar de uno. Cada fantasma pasa cada puerta en el instante leído del directo, en el reloj del cronometraje (FPVScores), con sus caídas, sus paradas y sus puertas repetidas. La línea que sigue es la del piloto de referencia, no la de ese piloto.',
    ca: "{0}. Tria una mànega i vola amb tots els seus pilots o al lloc d'un. Cada fantasma passa cada porta a l'instant llegit del directe, al rellotge del cronometratge (FPVScores), amb les seves caigudes, les seves aturades i les seves portes repetides. La línia que segueix és la del pilot de referència, no la d'aquell pilot.",
  },
  honest: {
    en: "Gate times: read from the live stream. Line: the reference pilot's, not each pilot's own.",
    es: 'Tiempos de puerta: leídos del directo. Línea: la del piloto de referencia, no la de cada piloto.',
    ca: 'Temps de porta: llegits del directe. Línia: la del pilot de referència, no la de cada pilot.',
  },
  everyone: { en: 'Fly with everyone ({0})', es: 'Volar con todos ({0})', ca: 'Volar amb tothom ({0})' },
  goRace: {
    en: 'GO comes three seconds after the pad shot and each pilot leaves the pad when they did on the day; your time runs from GO.',
    es: 'El YA llega tres segundos después del plano de las plataformas y cada piloto sale cuando salió aquel día; tu tiempo corre desde el YA.',
    ca: 'El JA arriba tres segons després del pla de les plataformes i cada pilot surt quan va sortir aquell dia; el teu temps corre des del JA.',
  },
  goTimed: {
    en: 'Everyone leaves the pads on GO; fly as long as you like.',
    es: 'Todos salen de las plataformas al YA; vuela todo lo que quieras.',
    ca: 'Tothom surt de les plataformes al JA; vola tant com vulguis.',
  },
  inPlaceOf: { en: 'Or fly in the place of', es: 'O vuela en el lugar de', ca: 'O vola al lloc de' },
  as: { en: 'As {0}', es: 'Como {0}', ca: 'Com a {0}' },
  leave: { en: 'Leave the round', es: 'Dejar la ronda', ca: 'Deixar la ronda' },
  leaveNote: {
    en: "Back to this track's own ghosts, as the Ghost row has them.",
    es: 'Vuelve a los fantasmas del circuito, como los tiene la fila Fantasma.',
    ca: 'Torna als fantasmes del circuit, com els té la fila Fantasma.',
  },
  timed: { en: '{0} (timed)', es: '{0} (cronometrada)', ca: '{0} (cronometrada)' },

  /* Lo que main.js cuenta de cada manga y de cada asiento. */
  roundN: { en: 'round {0}', es: 'ronda {0}', ca: 'ronda {0}' },
  heatRace: {
    en: 'A {0} lap race, in the order it finished: {1}.',
    es: 'Una carrera a {0} vueltas, en el orden en que acabó: {1}.',
    ca: "Una cursa a {0} voltes, en l'ordre en què va acabar: {1}.",
  },
  heatTimed: {
    en: 'A timed session, every recorded lap flown: {0}.',
    es: 'Una sesión cronometrada, con todas las vueltas registradas: {0}.',
    ca: 'Una sessió cronometrada, amb totes les voltes registrades: {0}.',
  },
  inStream: { en: 'In the live stream at {0}.', es: 'En el directo, en {0}.', ca: 'Al directe, a {0}.' },
  beforeStream: {
    en: 'Flown before the live stream began.',
    es: 'Se voló antes de que empezara el directo.',
    ca: 'Es va volar abans que comencés el directe.',
  },
  takePlace: {
    en: "Take {0}'s place: {0} is left out and the other {1} fly.",
    es: 'Ocupa el lugar de {0}: {0} se queda fuera y vuelan los otros {1}.',
    ca: 'Ocupa el lloc de {0}: {0} es queda fora i volen els altres {1}.',
  },
  takePlace1: {
    en: "Take {0}'s place: {0} is left out and the other pilot flies.",
    es: 'Ocupa el lugar de {0}: {0} se queda fuera y vuela el otro piloto.',
    ca: "Ocupa el lloc de {0}: {0} es queda fora i vola l'altre pilot.",
  },
  takePlace0: {
    en: "Take {0}'s place: {0} is left out and nobody else flies.",
    es: 'Ocupa el lugar de {0}: {0} se queda fuera y no vuela nadie más.',
    ca: 'Ocupa el lloc de {0}: {0} es queda fora i no vola ningú més.',
  },
  holeshot: { en: 'Holeshot {0} s.', es: 'Salida (holeshot) {0} s.', ca: 'Sortida (holeshot) {0} s.' },
  holeshotGuess: {
    en: 'No start time on record: {0} s assumed.',
    es: 'No consta tiempo de salida: se suponen {0} s.',
    ca: 'No consta temps de sortida: se suposen {0} s.',
  },
  ownLine: {
    en: "In this heat this pilot flies the line rebuilt from their own onboard video, gate by gate, in the timer's lap times.",
    es: 'En esta manga este piloto vuela la línea reconstruida de su propio vídeo a bordo, puerta a puerta, en los tiempos de vuelta del cronometraje.',
    ca: 'En aquesta mànega aquest pilot vola la línia reconstruïda del seu propi vídeo a bord, porta a porta, en els temps de volta del cronometratge.',
  },
  gatesOwn: {
    en: "Gate times read from the live stream of this heat; the line is this pilot's own, rebuilt from their onboard video of another heat.",
    es: 'Tiempos de puerta leídos del directo de esta manga; la línea es la de este piloto, reconstruida de su vídeo a bordo de otra manga.',
    ca: "Temps de porta llegits del directe d'aquesta mànega; la línia és la d'aquest pilot, reconstruïda del seu vídeo a bord d'una altra mànega.",
  },
  evList: { en: 'In the stream: {0}.', es: 'En el directo: {0}.', ca: 'Al directe: {0}.' },
  evNone: {
    en: 'In the stream: no crash and no stop.',
    es: 'En el directo: ni caídas ni paradas.',
    ca: 'Al directe: ni caigudes ni aturades.',
  },
  evDown1: { en: '{0} time down on the floor', es: '{0} vez en el suelo', ca: '{0} vegada a terra' },
  evDown: { en: '{0} times down on the floor', es: '{0} veces en el suelo', ca: '{0} vegades a terra' },
  evBump1: { en: '{0} hit without landing', es: '{0} golpe sin llegar al suelo', ca: '{0} cop sense arribar a terra' },
  evBump: { en: '{0} hits without landing', es: '{0} golpes sin llegar al suelo', ca: '{0} cops sense arribar a terra' },
  evOff1: { en: '{0} time off the line', es: '{0} vez fuera de la línea', ca: '{0} vegada fora de la línia' },
  evOff: { en: '{0} times off the line', es: '{0} veces fuera de la línea', ca: '{0} vegades fora de la línia' },
  evAgain1: { en: '{0} gate flown again', es: '{0} puerta repetida', ca: '{0} porta repetida' },
  evAgain: { en: '{0} gates flown again', es: '{0} puertas repetidas', ca: '{0} portes repetides' },
  evLoss1: { en: '{0} stretch without video', es: '{0} tramo sin vídeo', ca: '{0} tram sense vídeo' },
  evLoss: { en: '{0} stretches without video', es: '{0} tramos sin vídeo', ca: '{0} trams sense vídeo' },
  gateLoose1: {
    en: '{0} of the {1} gate times is loose (half a second either way).',
    es: '{0} de los {1} tiempos de puerta es poco preciso (medio segundo arriba o abajo).',
    ca: '{0} dels {1} temps de porta és poc precís (mig segon amunt o avall).',
  },
  gateLoose: {
    en: '{0} of the {1} gate times are loose (half a second either way).',
    es: '{0} de los {1} tiempos de puerta son poco precisos (medio segundo arriba o abajo).',
    ca: '{0} dels {1} temps de porta són poc precisos (mig segon amunt o avall).',
  },
  gateGuess1: {
    en: '{0} was not read: it is placed between its neighbours.',
    es: '{0} no está leído: está puesto entre sus vecinos.',
    ca: '{0} no està llegit: està posat entre els seus veïns.',
  },
  gateGuess: {
    en: '{0} were not read: they are placed between their neighbours.',
    es: '{0} no están leídos: están puestos entre sus vecinos.',
    ca: '{0} no estan llegits: estan posats entre els seus veïns.',
  },
  pickAs: { en: '{0}, as {1}', es: '{0}, como {1}', ca: '{0}, com a {1}' },
  seatDns: { en: 'did not start', es: 'no salió', ca: 'no va sortir' },
  seatNoLapRace: { en: 'no lap (DNF)', es: 'sin vuelta (DNF)', ca: 'sense volta (DNF)' },
  seatNoLap: { en: 'no full lap', es: 'sin vuelta completa', ca: 'sense volta completa' },
  seatThenDnf: { en: '{0}, then DNF', es: '{0}, y después DNF', ca: '{0}, i després DNF' },

  /* La fila Fantasma. */
  ghostRound: { en: 'Round: {0}', es: 'Ronda: {0}', ca: 'Ronda: {0}' },
  ghostRoundNote: {
    en: 'The pilots of {0} fly with you (Rounds). Change this row to leave the round and fly {1} instead.',
    es: 'Los pilotos de {0} vuelan contigo (Rondas). Cambia esta fila para dejar la ronda y volar con {1}.',
    ca: 'Els pilots de {0} volen amb tu (Rondes). Canvia aquesta fila per deixar la ronda i volar amb {1}.',
  },
  allTrack: { en: 'All {0} track ghosts', es: 'Los {0} fantasmas del circuito', ca: 'Els {0} fantasmes del circuit' },
  noSuchGhost: {
    en: 'This track ships with no such ghost.',
    es: 'Este circuito no trae ese fantasma.',
    ca: 'Aquest circuit no porta aquest fantasma.',
  },
  clockRace: {
    en: 'They leave the line with you and keep going into the next lap, and the OSD reads your gap in the race at every gate.',
    es: 'Salen de la línea contigo y siguen hacia la vuelta siguiente, y el OSD muestra tu diferencia en la carrera en cada puerta.',
    ca: "Surten de la línia amb tu i continuen cap a la volta següent, i l'OSD mostra la teva diferència a la cursa a cada porta.",
  },
  clockLap: {
    en: 'The OSD reads your gap at every gate.',
    es: 'El OSD muestra tu diferencia en cada puerta.',
    ca: "L'OSD mostra la teva diferència a cada porta.",
  },
  packNote: {
    en: 'Every pilot who ships with this track flies beside you as a translucent pacer, each under their own name: {0}. {1} The gap is read against {2}.',
    es: 'Todos los pilotos que trae este circuito vuelan a tu lado como liebres translúcidas, cada uno con su nombre: {0}. {1} La diferencia se mide contra {2}.',
    ca: 'Tots els pilots que porta aquest circuit volen al teu costat com a llebres translúcides, cadascun amb el seu nom: {0}. {1} La diferència es mesura contra {2}.',
  },
  oneNote1: {
    en: "{0}'s own lap{1}, {2}, rebuilt from the video of the real flight and shipped with this track, flown beside you as a translucent pacer. {3}",
    es: 'La vuelta de {0}{1}, {2}, reconstruida del vídeo del vuelo real e incluida en este circuito, vuela a tu lado como una liebre translúcida. {3}',
    ca: 'La volta de {0}{1}, {2}, reconstruïda del vídeo del vol real i inclosa en aquest circuit, vola al teu costat com una llebre translúcida. {3}',
  },
  oneNoteN: {
    en: "{0}'s own {4} laps{1}, {2}, rebuilt from the video of the real flight and shipped with this track, flown beside you as a translucent pacer. {3}",
    es: 'Las {4} vueltas de {0}{1}, {2}, reconstruidas del vídeo del vuelo real e incluidas en este circuito, vuelan a tu lado como una liebre translúcida. {3}',
    ca: 'Les {4} voltes de {0}{1}, {2}, reconstruïdes del vídeo del vol real i incloses en aquest circuit, volen al teu costat com una llebre translúcida. {3}',
  },
  /* La nota de un fantasma del circuito (ghosts/<id>.passes.json, "note"). */
  'note:race': { en: 'race', es: 'carrera', ca: 'cursa' },
  'note:drawn line, gate order unconfirmed': {
    en: 'drawn line, gate order unconfirmed',
    es: 'línea dibujada, orden de las puertas sin confirmar',
    ca: 'línia dibuixada, ordre de les portes sense confirmar',
  },
  'note:drawn line at the pace of real laps': {
    en: 'drawn line at the pace of real laps',
    es: 'línea dibujada al ritmo de vueltas reales',
    ca: 'línia dibuixada al ritme de voltes reals',
  },
  /* La de la prueba 3: los tiempos de paso por cada puerta son los de un
   * piloto en una manga (leídos de su vídeo de a bordo); la línea, no. */
  'note:drawn line, pace of Drwhoop in A Ronda 5': {
    en: 'drawn line, pace of Drwhoop in A Ronda 5',
    es: 'línea dibujada, al ritmo de Drwhoop en A Ronda 5',
    ca: "línia dibuixada, al ritme d'en Drwhoop a la A Ronda 5",
  },

  /* La fila Vueltas de «Antes de volar», en un circuito con su carrera. */
  lapsNote1: {
    en: "This track's race is 1 lap: the track sets it, and the result screen comes after the last one. Practice has no end. Latched when you launch, so changing it mid-run does nothing until the next one.",
    es: 'La carrera de este circuito es a 1 vuelta: lo fija el circuito, y la pantalla de resultados sale tras la última. La práctica no tiene final. Se fija al despegar, así que cambiarlo a mitad de vuelo no hace nada hasta el siguiente.',
    ca: "La cursa d'aquest circuit és a 1 volta: ho fixa el circuit, i la pantalla de resultats surt després de l'última. La pràctica no té final. Es fixa en enlairar-se, de manera que canviar-ho a mig vol no fa res fins al següent.",
  },
  lapsNoteN: {
    en: "This track's race is {0} laps: the track sets it, and the result screen comes after the last one. Practice has no end. Latched when you launch, so changing it mid-run does nothing until the next one.",
    es: 'La carrera de este circuito es a {0} vueltas: lo fija el circuito, y la pantalla de resultados sale tras la última. La práctica no tiene final. Se fija al despegar, así que cambiarlo a mitad de vuelo no hace nada hasta el siguiente.',
    ca: "La cursa d'aquest circuit és a {0} voltes: ho fixa el circuit, i la pantalla de resultats surt després de l'última. La pràctica no té final. Es fixa en enlairar-se, de manera que canviar-ho a mig vol no fa res fins al següent.",
  },

  /* El resultado de una ronda y el rótulo de la salida. */
  you: { en: 'YOU', es: 'TÚ', ca: 'TU' },
  finished: {
    en: '{0}: you finished P{1} of {2}',
    es: '{0}: has acabado P{1} de {2}',
    ca: '{0}: has acabat P{1} de {2}',
  },
  dnfList: { en: 'Did not finish: {0}', es: 'No acabaron: {0}', ca: 'No van acabar: {0}' },
  inPlace: { en: "In {0}'s place ({0}: {1})", es: 'En el lugar de {0} ({0}: {1})', ca: 'Al lloc de {0} ({0}: {1})' },
  jumpStart: {
    en: 'Through the start gate before GO: not a race time',
    es: 'Por la puerta de salida antes del YA: no es un tiempo de carrera',
    ca: 'Per la porta de sortida abans del JA: no és un temps de cursa',
  },
  fromSignal: {
    en: 'Timed from the start signal',
    es: 'Cronometrado desde la señal de salida',
    ca: 'Cronometrat des del senyal de sortida',
  },
  onPads: { en: 'On the pads with {0}', es: 'En las plataformas con {0}', ca: 'A les plataformes amb {0}' },
  nobody: { en: 'nobody', es: 'nadie', ca: 'ningú' },

  /* Lo que se lee antes de despegar en una ronda: hay dos relojes. */
  hintRound: {
    en: 'Your race time runs from GO. The green gate starts each lap',
    es: 'Tu tiempo de carrera corre desde el YA. La puerta verde empieza cada vuelta',
    ca: 'El teu temps de cursa corre des del JA. La porta verda comença cada volta',
  },

  /* Las mismas frases para un conjunto sin lecturas del directo: de cada
   * piloto solo se sabe cuándo pasó por la puerta de cronometraje. */
  'lede:laps': {
    en: "{0}. Pick a heat, then fly with all its pilots or in the place of one. No full stream of this event exists, so these are lap time ghosts: each one is in the timing gate at the start and lap times of the race timer (FPVScores), and between those moments it follows a reference line at one pace for the whole lap. Crashes, stops and each pilot's own line are not shown.",
    es: '{0}. Elige una manga y vuela con todos sus pilotos o en el lugar de uno. De esta prueba no hay directo completo, así que son fantasmas de tiempos de vuelta: cada uno está en la puerta de cronometraje en los tiempos de salida y de vuelta del cronometraje (FPVScores), y entre esos instantes sigue una línea de referencia a un solo ritmo en toda la vuelta. No se ven las caídas, las paradas ni la línea de cada piloto.',
    ca: "{0}. Tria una mànega i vola amb tots els seus pilots o al lloc d'un. D'aquesta prova no hi ha directe complet, de manera que són fantasmes de temps de volta: cadascun és a la porta de cronometratge en els temps de sortida i de volta del cronometratge (FPVScores), i entre aquests instants segueix una línia de referència a un sol ritme en tota la volta. No es veuen les caigudes, les aturades ni la línia de cada pilot.",
  },
  'honest:laps': {
    en: 'Timing gate: the times of the race timer (FPVScores). Between crossings: a reference line at one pace a lap, not what each pilot flew.',
    es: 'Puerta de cronometraje: los tiempos del cronometraje (FPVScores). Entre paso y paso: una línea de referencia a un ritmo por vuelta, no lo que voló cada piloto.',
    ca: 'Porta de cronometratge: els temps del cronometratge (FPVScores). Entre pas i pas: una línia de referència a un ritme per volta, no el que va volar cada pilot.',
  },
  'roundsRowOn:laps': {
    en: 'You are flying {0} of {1}: its pilots leave the pads on the start signal and cross the timing gate when the race timer says they did. Between crossings they follow a reference line. Open to pick another heat or to leave the round.',
    es: 'Estás volando {0} de {1}: sus pilotos salen de las plataformas con la señal de salida y cruzan la puerta de cronometraje cuando dice el cronometraje. Entre paso y paso siguen una línea de referencia. Abre para elegir otra manga o para dejar la ronda.',
    ca: 'Estàs volant {0} de {1}: els seus pilots surten de les plataformes amb el senyal de sortida i creuen la porta de cronometratge quan diu el cronometratge. Entre pas i pas segueixen una línia de referència. Obre per triar una altra mànega o per deixar la ronda.',
  },
  'goRace:laps': {
    en: 'GO comes three seconds after the pad shot and each pilot is in the timing gate in the start time the race timer has; your time runs from GO.',
    es: 'El YA llega tres segundos después del plano de las plataformas y cada piloto está en la puerta de cronometraje en el tiempo de salida que tiene el cronometraje; tu tiempo corre desde el YA.',
    ca: 'El JA arriba tres segons després del pla de les plataformes i cada pilot és a la porta de cronometratge en el temps de sortida que té el cronometratge; el teu temps corre des del JA.',
  },
  /* Sin directo no hay nada que decir de dónde cae cada manga en él. */
  'beforeStream:laps': { en: '', es: '', ca: '' },
  /* El fantasma de un circuito así es su línea de referencia: una línea
   * dibujada por las puertas, no el vuelo de nadie reconstruido de un vídeo.
   * Es una sola, así que la frase del reloj ({3}, escrita para varias
   * vueltas o varios pilotos: «Salen de la línea contigo») va aquí en
   * singular y no se usa. */
  'oneNote1:laps': {
    en: "{0}{1}, {2}: this track's reference line, shipped with the track and flown beside you as a translucent pacer. It is a line drawn through the gates at the pace of a real lap, not a recording of anyone's flight. {3}",
    es: '{0}{1}, {2}: la línea de referencia de este circuito, incluida en él, vuela a tu lado como una liebre translúcida. Es una línea dibujada por las puertas al ritmo de una vuelta real, no la grabación del vuelo de nadie. {3}',
    ca: "{0}{1}, {2}: la línia de referència d'aquest circuit, inclosa en ell, vola al teu costat com una llebre translúcida. És una línia dibuixada per les portes al ritme d'una volta real, no la gravació del vol de ningú. {3}",
  },
  'oneNoteN:laps': {
    en: "{0}{1}, {2}: this track's reference line over {4} laps, shipped with the track and flown beside you as a translucent pacer. It is a line drawn through the gates at the pace of real laps, not a recording of anyone's flight. It leaves the line with you and keeps going into the next lap, and the OSD reads your gap in the race at every gate.",
    es: '{0}{1}, {2}: la línea de referencia de este circuito, {4} vueltas, incluida en él, vuela a tu lado como una liebre translúcida. Es una línea dibujada por las puertas al ritmo de vueltas reales, no la grabación del vuelo de nadie. Sale de la línea contigo y sigue hacia la vuelta siguiente, y el OSD muestra tu diferencia en la carrera en cada puerta.',
    ca: "{0}{1}, {2}: la línia de referència d'aquest circuit, {4} voltes, inclosa en ell, vola al teu costat com una llebre translúcida. És una línia dibuixada per les portes al ritme de voltes reals, no la gravació del vol de ningú. Surt de la línia amb tu i continua cap a la volta següent, i l'OSD mostra la teva diferència a la cursa a cada porta.",
  },

  /* La fila «Prueba» del título (eventos-menu.js). Los nombres de las pruebas
   * y sus notas son datos (mdc/events.json) y llegan ya en los tres idiomas. */
  event: { en: 'Event', es: 'Prueba', ca: 'Prova' },
  eventLaps1: { en: 'Its race is 1 lap.', es: 'Su carrera es a 1 vuelta.', ca: 'La seva cursa és a 1 volta.' },
  eventLapsN: { en: 'Its race is {0} laps.', es: 'Su carrera es a {0} vueltas.', ca: 'La seva cursa és a {0} voltes.' },
  eventPick: {
    en: 'Open to fly another event of the championship: its hall, its track, its race and its Rounds load in place of these. Your times are kept for each track.',
    es: 'Abre para volar otra prueba del campeonato: se cargan su sala, su circuito, su carrera y sus Rondas en lugar de estos. Tus tiempos se guardan por circuito.',
    ca: "Obre per volar una altra prova del campionat: es carreguen la seva sala, el seu circuit, la seva cursa i les seves Rondes en lloc d'aquests. Els teus temps es guarden per circuit.",
  },
  eventOnly: {
    en: 'It is the only event in this edition so far.',
    es: 'Por ahora es la única prueba de esta edición.',
    ca: "De moment és l'única prova d'aquesta edició.",
  },
  eventLoading: { en: 'Loading {0}…', es: 'Cargando {0}…', ca: 'Carregant {0}…' },
  eventFailed: {
    en: '{0} could not be loaded: nothing has changed.',
    es: 'No se ha podido cargar {0}: no ha cambiado nada.',
    ca: "No s'ha pogut carregar {0}: no ha canviat res.",
  },
};

/* Los avisos de un asiento. mdc/tools/make_rounds.py los escribe en inglés
 * en index.json (flags); aquí se reconoce cada frase y se dice en el idioma
 * del simulador, con sus números. Si make_rounds.py gana un aviso nuevo, va
 * también aquí; mientras no esté, sale en inglés. Los avisos de las pruebas
 * sin directo vienen de las mangas ya limpias (make_rounds.py --heats) y son
 * estas mismas frases. */
const AVISOS = [
  [/^no start entry on FPVScores: holeshot estimated$/, {
    es: 'FPVScores no tiene entrada de salida: el tiempo de salida es estimado',
    ca: 'FPVScores no té entrada de sortida: el temps de sortida és estimat',
  }],
  [/^start entry of 0 s on FPVScores \(typed in\): holeshot estimated$/, {
    es: 'entrada de salida de 0 s en FPVScores (escrita a mano): el tiempo de salida es estimado',
    ca: 'entrada de sortida de 0 s a FPVScores (escrita a mà): el temps de sortida és estimat',
  }],
  [/^FPVScores shows a placeholder of ([\d.]+) s, not a time: left out$/, {
    es: 'FPVScores muestra un valor de relleno de {0} s, no un tiempo: no se cuenta',
    ca: 'FPVScores mostra un valor de farciment de {0} s, no un temps: no es compta',
  }],
  [/^1 crossing under (\d+) s apart on FPVScores: not a lap of this track, waited out at the gate$/, {
    es: '1 paso con menos de {0} s de diferencia en FPVScores: no es una vuelta de este circuito, se espera en la puerta',
    ca: "1 pas amb menys de {0} s de diferència a FPVScores: no és una volta d'aquest circuit, s'espera a la porta",
  }],
  [/^(\d+) crossings under (\d+) s apart on FPVScores: not laps of this track, waited out at the gate$/, {
    es: '{0} pasos con menos de {1} s de diferencia en FPVScores: no son vueltas de este circuito, se esperan en la puerta',
    ca: "{0} passos amb menys de {1} s de diferència a FPVScores: no són voltes d'aquest circuit, s'esperen a la porta",
  }],
  [/^a lap of a whole number of seconds: probably typed in by hand$/, {
    es: 'una vuelta de un número entero de segundos: probablemente escrita a mano',
    ca: "una volta d'un nombre enter de segons: probablement escrita a mà",
  }],
  [/^more than (\d+) laps recorded$/, {
    es: 'más de {0} vueltas registradas',
    ca: 'més de {0} voltes registrades',
  }],
  [/^FPVScores lists this pilot P(\d+): it counts gate crossings that are not laps$/, {
    es: 'FPVScores pone a este piloto P{0}: cuenta pasos por la puerta que no son vueltas',
    ca: 'FPVScores posa aquest pilot P{0}: compta passos per la porta que no són voltes',
  }],
  [/^the screen on the day showed this pilot P(\d+) with (\d+) lap; FPVScores and the gate readings from the stream have (\d+) laps and P(\d+)$/, {
    es: 'la pantalla de aquel día mostraba a este piloto P{0} con {1} vuelta; FPVScores y las lecturas de puertas del directo tienen {2} vueltas y P{3}',
    ca: "la pantalla d'aquell dia mostrava aquest pilot P{0} amb {1} volta; FPVScores i les lectures de portes del directe tenen {2} voltes i P{3}",
  }],
  [/^1 crossing under (\d+) s apart on FPVScores: not a lap of this track \(the stream shows one pass of the gate\)$/, {
    es: '1 paso con menos de {0} s de diferencia en FPVScores: no es una vuelta de este circuito (el directo muestra un solo paso por la puerta)',
    ca: "1 pas amb menys de {0} s de diferència a FPVScores: no és una volta d'aquest circuit (el directe mostra un sol pas per la porta)",
  }],
  [/^(\d+) crossings under (\d+) s apart on FPVScores: not laps of this track \(the stream shows one pass of the gate\)$/, {
    es: '{0} pasos con menos de {1} s de diferencia en FPVScores: no son vueltas de este circuito (el directo muestra un solo paso por la puerta)',
    ca: "{0} passos amb menys de {1} s de diferència a FPVScores: no són voltes d'aquest circuit (el directe mostra un sol pas per la porta)",
  }],
  [/^FPVScores lists this pilot P(\d+); the order here follows the gate readings from the stream$/, {
    es: 'FPVScores pone a este piloto P{0}; el orden de aquí sigue las lecturas de puertas del directo',
    ca: "FPVScores posa aquest pilot P{0}; l'ordre d'aquí segueix les lectures de portes del directe",
  }],
  [/^through the start gate ([\d.]+) s before the start signal \(read from the stream\); the race timer has a holeshot of ([\d.?]+) s$/, {
    es: 'por la puerta de salida {0} s antes de la señal de salida (leído del directo); el cronometraje tiene una salida de {1} s',
    ca: 'per la porta de sortida {0} s abans del senyal de sortida (llegit del directe); el cronometratge té una sortida de {1} s',
  }],
  [/^holeshot of ([\d.]+) s read from the stream; the race timer has ([\d.]+) s, so lap 1 is ([\d.]+) s here and ([\d.]+) s there$/, {
    es: 'salida de {0} s leída del directo; el cronometraje tiene {1} s, así que la vuelta 1 dura {2} s aquí y {3} s allí',
    ca: 'sortida de {0} s llegida del directe; el cronometratge té {1} s, de manera que la volta 1 dura {2} s aquí i {3} s allà',
  }],
  [/^holeshot of ([\d.]+) s read from the stream; the race timer has ([\d.]+) s$/, {
    es: 'salida de {0} s leída del directo; el cronometraje tiene {1} s',
    ca: 'sortida de {0} s llegida del directe; el cronometratge té {1} s',
  }],
  [/^lap (\d+) is ([\d.]+) s by the gate in the stream; the race timer has ([\d.]+) s$/, {
    es: 'la vuelta {0} es de {1} s por la puerta en el directo; el cronometraje tiene {2} s',
    ca: 'la volta {0} és de {1} s per la porta al directe; el cronometratge té {2} s',
  }],
  [/^lap (\d+) of ([\d.]+) s is read from the stream; the race timer has no such lap$/, {
    es: 'la vuelta {0}, de {1} s, está leída del directo; el cronometraje no tiene esa vuelta',
    ca: 'la volta {0}, de {1} s, està llegida del directe; el cronometratge no té aquesta volta',
  }],
  [/^lap (\d+): passed beside gate (\d+) and did not fly it again \(read from the stream\)$/, {
    es: 'vuelta {0}: pasó al lado de la puerta {1} y no la repitió (leído del directo)',
    ca: 'volta {0}: va passar al costat de la porta {1} i no la va repetir (llegit del directe)',
  }],
  [/^did not finish: down in lap (\d+) after (\d+) of (\d+) gates$/, {
    es: 'no acabó: en el suelo en la vuelta {0}, después de {1} de {2} puertas',
    ca: 'no va acabar: a terra a la volta {0}, després de {1} de {2} portes',
  }],
  [/^doubtful entry on FPVScores: lap (\d+) is faster than the fastest lap of the day; flown as published$/, {
    es: 'entrada dudosa en FPVScores: la vuelta {0} es más rápida que la vuelta rápida del día; se vuela tal como está publicada',
    ca: 'entrada dubtosa a FPVScores: la volta {0} és més ràpida que la volta ràpida del dia; es vola tal com està publicada',
  }],
  [/^doubtful entry on FPVScores: the start time equals another pilot's lap in this heat and the lap is faster than the fastest lap of the day; flown as published$/, {
    es: 'entrada dudosa en FPVScores: el tiempo de salida es igual a la vuelta de otro piloto en esta manga, y la vuelta es más rápida que la vuelta rápida del día; se vuela tal como está publicada',
    ca: "entrada dubtosa a FPVScores: el temps de sortida és igual a la volta d'un altre pilot en aquesta mànega, i la volta és més ràpida que la volta ràpida del dia; es vola tal com està publicada",
  }],
];

const MESES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/* En catalán, «de» ante vocal o hache se apostrofa: «el lloc d'accifpv». */
function conDe(de, parte, idioma) {
  if (!de) {
    return parte;
  }
  if (idioma === 'ca' && /^[aeiouàèéíòóúh]/i.test(parte)) {
    return `${de[0]}'${parte}`;
  }
  return `${de}${parte}`;
}

function rellena(frase, partes, idioma) {
  return frase.replace(/(\b[Dd]e )?\{(\d)\}/g, (m, de, i) => conDe(de, partes[i] == null ? '' : String(partes[i]), idioma));
}

/* De qué están hechos los fantasmas del conjunto de rondas cargado: 'laps'
 * si solo hay tiempos de salida y de vuelta, '' si hay lecturas del directo. */
let modo = '';
export function rondaModo(cual) {
  modo = cual === 'laps' ? 'laps' : '';
}
/* true: las rondas cargadas son de solo tiempos de vuelta. mdc.js quita ahí
 * «Ver retransmisión» (tele.js), que pide las lecturas del directo y las
 * cámaras de la biblioteca de Manresa. */
export const rondaSoloVueltas = () => modo === 'laps';

/* La frase de la clave en el idioma del simulador, con sus huecos rellenos.
 * Una clave que no existe se devuelve tal cual: se ve y se arregla. */
export function rondaTexto(clave, ...partes) {
  const fila = (modo && TEXTOS[`${clave}:${modo}`]) || TEXTOS[clave];
  if (!fila) {
    return clave;
  }
  const idioma = currentLanguage();
  return rellena(fila[idioma] ?? fila.en, partes, idioma);
}

/* El aviso de un asiento en el idioma del simulador. Uno que no se reconoce
 * sale como llega, en inglés. */
export function rondaAviso(aviso) {
  const idioma = currentLanguage();
  for (const [forma, fila] of AVISOS) {
    const partes = forma.exec(aviso);
    if (partes) {
      return fila[idioma] ? rellena(fila[idioma], partes.slice(1), idioma) : aviso;
    }
  }
  return aviso;
}

/* El nombre de la prueba, con la fecha del final («12 Dec 2026») escrita
 * como se escribe en el idioma del simulador. */
export function rondaPrueba(prueba) {
  const idioma = currentLanguage();
  return String(prueba || '').replace(/(\d{1,2}) ([A-Z][a-z]{2}) (\d{4})$/, (m, dia, mes, anyo) => {
    const n = MESES.indexOf(mes);
    if (n < 0 || !['es', 'ca'].includes(idioma)) {
      return m;
    }
    try {
      return new Date(Date.UTC(Number(anyo), n, Number(dia), 12)).toLocaleDateString(idioma, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    } catch (e) {
      return m;
    }
  });
}

/* La nota de un fantasma del circuito, traducida si es de las conocidas. */
export function rondaNota(nota) {
  return TEXTOS[`note:${nota}`] ? rondaTexto(`note:${nota}`) : nota;
}
