# Versiones de la edición MDC

Numeración como en la web de la MDC: **1.x** = contenido (circuitos, piel, idiomas, novedades) · **1.x.y** = mejoras,
arreglos y traer cambios de WebFPV sin novedades visibles.

- La versión se fija al pasar de `staging` a `production`: `src/mdc/version.js` (`MDC_VERSION`, `MDC_RELEASED = true`),
  una entrada aquí y la etiqueta `vX.Y` en `production`, con la base de WebFPV en el mensaje.
- Nuestros commits empiezan por su versión (`1.0.1: …`); los de Mathew quedan como él los escribió.
- **Base de WebFPV**: Mathew no versiona, así que cada fusión de `upstream/main` lleva la etiqueta
  `webfpv-AAAA-MM-DD` en su commit y se anota en `WEBFPV_BASE` de `version.js`.
  - Qué tiene Mathew que aún no tenemos: `git log webfpv-AAAA-MM-DD..upstream/main`
  - Todo lo nuestro sobre su base: `git diff webfpv-AAAA-MM-DD staging`
- «Acerca de», en el simulador, enseña la versión y la base: «MDC 1.0 · WebFPV 3ea9293 (2026-12-21)».

## Próxima versión, en preparación: temporada 2026

Todavía sin número: `src/mdc/version.js` sigue en la 1.3.1 publicada y la versión la abre la MDC al aceptarlo
(`mdc/PROCEDIMIENTOS.md`, 2, paso 9). Por el contenido le toca una 1.x.

- **Elegir la prueba:** fila «Prueba» en el título, detrás de «Volar» (o de «Primer vuelo», que es la misma fila para
  quien aún no ha volado), para volar otra prueba del campeonato: se
  rehace la sala con su circuito, su carrera, sus fantasmas y sus rondas, sin recargar, y la elección se recuerda. La
  lista (`mdc/events.json`) lleva las cuatro pruebas de 2026; la final de Manresa sigue siendo la de quien no elige
  nada, y una prueba nueva se da de alta ahí, sin código (`mdc/GUIA.md`, «Pruebas»). `mdc/load.html?event=<id>` abre
  una directamente. Los tiempos siguen guardándose por circuito.
- **Temporada 2026, las otras tres pruebas (primer borrador):** además de la final, se pueden volar
  - **Prueba 1, Drift Monkeys BCN** (25 de abril, de día): 25 puertas, carrera a 2 vueltas, 30 carreras oficiales de
    13 pilotos. **El orden de las puertas no está confirmado:** ningún vídeo enseña una vuelta entera;
  - **Prueba 2, Drift Monkeys BCN de noche** (4 de julio): la misma nave con otro circuito, 21 puertas, carrera a 3
    vueltas, 20 carreras oficiales de 15 pilotos;
  - **Prueba 3, hangar del aeropuerto de Lleida-Alguaire** (3 de octubre): 27 puertas, carrera a 2 vueltas, 28
    carreras oficiales de 12 pilotos.

  Las salas y los circuitos están hechos de los vídeos públicos que hay (ninguno es un directo completo) y tienen
  partes puestas a ojo; la fila «Prueba» lo dice de cada una. Solo las clases oficiales: entrenos y clasificación, fuera.
- **Las tres pruebas, segunda versión:** repasadas contra los vídeos. La prueba 1 deja de contar el aro cian, suma un
  hexágono de suelo y su línea de referencia va a ritmo de media tabla (39 s por vuelta); la prueba 2 recoloca los aros
  colgados, el panal escalonado y las plataformas de salida, y la nave de noche queda más oscura y azulada; la prueba 3
  se vuela de arco grande a arco grande, con el pórtico de tres huecos, el panal y la vuelta al mástil.
  Las rondas se han rehecho sobre las líneas nuevas. Lo que sigue a ojo lo dice la nota de cada prueba.
- **Prueba 1, tercera versión del circuito:** usa los mismos aros colgados que la prueba 2, en los mismos sitios
  (`dmHung`: se supone que no se movieron de una prueba a otra), a 0,7 m y bajo el alero de 5,7 m. Las piezas de pie
  bajan a su tamaño (aros de 0,9 m, celdas de 0,85, cubo de 2 m) y el cubo y la torre quedan bajo el par morado.
  Ningún hueco se pasa dos veces por vuelta: los pares, un aro a la ida y el otro a la vuelta, y la torre de
  hexágonos se sube en órbita por sus tres celdas. La línea de referencia está hecha de rectas y arcos, no pasa de
  2 g de lado y va al ritmo de una carrera del grupo de cabeza (32,8 y 32,0 s). 27 puertas (antes 25); las rondas
  se han rehecho. El orden sigue sin confirmar: la espiral, un aro del par morado y la torre están diseñados.
- **Prueba 2, tercera versión del circuito:** los aros colgados salen de una tabla común de la nave
  (`mdc/driftmonkeys/hall.js`, `dmHung`), medidos sobre una vista fija de toda la pista: todos del mismo tamaño
  (0,7 m), el doble azul dentro de la cercha central, un par debajo, otro par en la cercha siguiente y la espiral
  junto al testero. Ningún hueco se pasa dos veces por vuelta, las piezas de suelo van en fila hacia el mural y la
  línea de referencia es más suave (vuelta lanzada de 20,8 s, la mediana del grupo de cabeza; nada por encima de
  2,3 g de lado). El alero de la nave de noche baja a 5,7 m. 21 puertas, como antes; las rondas se han rehecho.
- **Prueba 3, tercera versión del circuito:** la columna de celosía iluminada es ahora una escalera de verdad, con
  sus diagonales macizas, y se sube en órbita por tres huecos distintos, de abajo arriba, antes de pasar por detrás
  de la pancarta; antes era un mismo hueco sin dibujar pasado tres veces. Ningún hueco se pasa dos veces por vuelta.
  La vuelta al pórtico de tres huecos, la horquilla de la mesa, el giro del arco pequeño y el círculo al mástil del
  último hexágono se abren, el aro naranja y el verde se recolocan y la línea de referencia reparte la carga por
  tramos (queda algún pico de 2,6 a 2,8 g de lado). 22 puertas (antes 24); las rondas se han rehecho. Las grabaciones
  leídas parecían enseñar la escalera de arriba abajo; se ha hecho subiendo, como la recuerda quien la voló, y
  cambiarlo es una constante del generador (`LADDER_UP`).
- **Prueba 3, cuarta versión del circuito:** repasada puesto a puesto, grabación de a bordo a un lado y simulador al
  otro. El orden de las puertas, el hueco y el sentido coinciden en las 22, de arco grande a arco grande, y la
  escalera se sube por sus tres huecos en el orden de la grabación. Se rehacen la bajada tras pasar sobre la mesa, la
  vuelta por encima del pórtico hasta su hueco del oeste, el giro al poste iluminado antes del aro bajo y la
  horquilla de la banderola, que ahora deja el mástil a la derecha en las dos pasadas. 22 puertas, como antes;
  vueltas de referencia de 33,05 y 33,30 s; las rondas se han rehecho. Las dos cosas que quedaron vistas y sin
  corregir ya están hechas: el poste de luz que cambia de color, tras el hueco azul, se ha acercado 1,65 m a la
  pared B, y la línea sale de ese hueco recta hacia las puertas y más despacio, con el poste a medio metro por la
  derecha, antes de abrirse hacia el poste del giro; el hexágono alto se cruza 0,12 s más tarde. Los tiempos de la
  segunda vuelta siguen a ojo.
- **Prueba 3, el panal se vuela:** era un adorno de cuatro celdas a dos metros de la banderola. Visto en una
  grabación de a bordo en alta definición y en las de otros dos pilotos, son tres celdas de tubo rojo punteado en
  zigzag vertical sobre un poste, pegado a la banderola por el lado de las puertas, y se cruza tres veces por vuelta,
  cada vez por una celda distinta y de arriba abajo: la de arriba hacia la pared B tras el aro verde, la del medio
  hacia dentro del hangar tras el arco pequeño, y la de abajo, también hacia dentro, tras rodear la banderola. Las
  tres cuentan y sus tubos son macizos. 25 puertas (antes 22); las vueltas de referencia siguen en 33,05 y 33,30 s
  y las rondas se han rehecho. Tamaños y sitio del panal, deducidos (un 15 % y medio metro); sus tiempos en la
  segunda vuelta, a ojo. La escalera sigue de arriba abajo.
- **Prueba 3, los dos postes cuentan y las zonas cubren el hueco entero:** volada a mano por primera vez. Los dos
  postes de led sueltos entre el hueco azul del pórtico y el aro bajo eran adorno y se podían saltar: ahora son
  estaciones, en orden y una vez por vuelta cada uno (el rosa que pasa a turquesa se deja a la derecha; el blanco de
  antes del aro bajo, a la izquierda), y el poste que toca se enciende en verde. Son 27 estaciones. Además, la zona
  verde que cuenta era más pequeña que el hueco de verdad en las nueve estaciones sin aro propio, y quien pasaba por
  dentro del hueco pero fuera de la zona no contaba. Ahora cubre el hueco entero: en la escalera, de cordón a cordón
  y toda la altura de cada triángulo (0,75 x 1,63 m; antes 0,6 x 0,7); en el panal, la celda entera como elipse de
  0,73 x 0,84 m (antes un rectángulo de 0,55 x 0,6); sobre la mesa, de tubo a tubo; bajo la mesa, de pata a pata y
  del suelo al tablero; tras la lona, de la pared al marco y del suelo al borde de arriba. Las rondas de la prueba
  se han rehecho sobre la línea nueva. (Las zonas de la escalera y del panal de este paso se quedaron cortas o
  largas: ver el punto siguiente.)
- **Prueba 3, los huecos de la escalera y las celdas del panal cuentan por su forma exacta:** los rectángulos de la
  escalera se pisaban en altura y, en contra de lo que se dijo, las diagonales no cerraban lo que sobraba: una sola
  pasada recta contaba para dos huecos (la escalera se podía hacer en dos pasadas en vez de tres), contaban también
  los triángulos de al lado, que no son huecos de la vuelta, y el verde se pintaba sobre ellos. Ahora la zona que
  cuenta y lo que se enciende en verde son el triángulo de cada hueco, tal como lo dejan libre el cordón y las dos
  diagonales: las tres zonas no se tocan, una pasada vale para un hueco y solo para ese, y hay que volar los tres. Las
  celdas del panal pasan de elipse a su hexágono (la elipse dejaba fuera hasta 5 cm junto a los nudos de los lados).
  Para eso el documento de un circuito admite un campo nuevo y opcional, `outline`, con las esquinas de un hueco que
  no se dibuja (`mdc/notes/CONTRACT.md`, 11); un circuito que no lo lleva, como el de la final, cuenta y se ve igual
  que antes. Las rondas de la prueba se han rehecho.
- **Las tres pruebas:** ninguna de estas terceras versiones la ha volado nadie a mano todavía; lo comprobado es la
  línea de referencia (limpia de obstáculos, todas las puertas en orden en el contador del simulador) y los tiempos
  de las rondas.
- **Rondas de esas tres pruebas, de solo tiempos de vuelta:** de ellas no hay directo, así que cada fantasma está en
  la puerta de cronometraje en los tiempos de salida y de vuelta de FPVScores y entre paso y paso sigue la línea de
  referencia del circuito a un ritmo por vuelta. No hay caídas, paradas ni la línea de cada piloto, y la pantalla de
  Rondas lo dice. En las pruebas 2 y 3 se puede volar en el lugar de nukel en sus mangas (4 y 7), como en la final.
  La fila Fantasma de esos circuitos dice que su fantasma es una línea dibujada, no el vuelo de nadie, y se llama
  «Reference line» en las tres. La de la prueba 3 lleva los tiempos de paso de un piloto en una manga, leídos de su
  vídeo de a bordo, y lo dice su nota; la línea es dibujada igual.
  - Se hacen con `mdc/tools/make_rounds.sh --heats <mangas.json>` (las mangas limpias no van al repositorio) y se
    miden con `node mdc/tools/check_rounds.mjs --set mdc26r1,mdc26r2,mdc26r3` (`mdc/tools/ROUNDS.md`, «Lap-time-only
    sets»). El conjunto de la final no cambia: se hace y se comprueba como antes.
- **Las salas, sin dibujos:** los carteles y lonas van en letras lisas. En Drift Monkeys el mural de la pared es solo
  el nombre en letras: la cara pintada no se reproduce ni se sustituye por otra forma.
- **Resultados, sin el board:** al acabar una carrera ya no sale la frase de WebFPV que invita a publicar el circuito
  o el tiempo en su board, que esta edición no tiene (en todas las pruebas, también en la final).
- **Tests:** `funcional.mjs` lleva los perfiles de sus navegadores a una carpeta temporal propia y la borra al acabar
  (cada pasada dejaba más de 1 GB en la carpeta temporal del sistema, hasta llenar el disco), y espera a que
  `load.html` abra el simulador lo que tarde, sin dar por roto lo que solo va lento. `mdc/tools/fly_round.js` vuela
  también las mangas de las otras pruebas (`route:`, la línea de su circuito).
- **Rondas, cuatro en la salida:** con tres pilotos y «volar con todos», el fantasma del asiento central espera en
  el suelo un paso más allá en la fila de plataformas, vaya la fila en la dirección que vaya. Antes solo acertaba en
  una sala con la fila orientada como la de Manresa; en las otras quedaba encima de otro fantasma. En Manresa queda
  donde estaba.
- **Rondas de solo tiempos de vuelta:** un conjunto de rondas sin lecturas del directo (las pruebas de las que no hay
  directo completo) se vuela con los tiempos de salida y de vuelta de FPVScores, y lo dice: la pantalla de Rondas
  explica que son fantasmas de tiempos de vuelta sobre una línea de referencia, sin caídas ni paradas.
- **Rondas, quien no salió:** un piloto que no tomó la salida (`dns`) ya no ocupa su plataforma, que queda libre para el
  fantasma del asiento central.
- **«Ver retransmisión», solo donde la hay:** la retransmisión de una manga (1.3) pide las lecturas del directo, el mapa
  y las cámaras de la biblioteca de Manresa, así que la fila no sale en las rondas de solo tiempos de vuelta
  (`src/mdc/mdc.js`, con `rondaSoloVueltas` de `src/mdc/rondas.js`). En la final no cambia nada.
- **Prueba 3, los detalles del día:** lo que pidió un piloto que corrió allí. Los tres pilotos de la manga llevan las
  gafas FPV y la emisora en las manos, como en la final; justo detrás de cada uno, en una silla, su juez, con un
  monitor de mano en las dos manos cuya pantalla lleva el color del pad de su piloto (rojo, azul y amarillo, en el
  mismo orden; el tercer pad pasa de blanco a amarillo): ni mesa ni televisores, lo dice el piloto. La jaula
  roja es la pista de fútbol con drones: red blanca, dos postes con su aro, dos drones dentro de su bola y la
  pancarta «DRONE SOCCER». En las mesas de los pilotos las cajas son mochilas y hay whoops, gafas, emisoras, pilas y
  herramientas, con la gente arreglando lo suyo. La banderola junto al panal dice «Federació Aèria Catalana», y la
  mesa de las tandas, con los whoops que esperan sobre un tapete oscuro, es la que queda al lado de los pilotos de la
  manga, en línea con sus sillas (lo dice el piloto). Todo es adorno: la pista, las estaciones y la línea de
  referencia no cambian.

## 1.3.1 — 2026-12-24

Novedades: no (un detalle de una fila).

- Rondas: una tele amarilla al lado de «Ver retransmisión».
- Tests: el navegador ya no abre `/LICENSE`, que se descargaba en cada pasada.

## 1.3 — 2026-12-24

- **Ver retransmisión**, debajo de «Volar con todos» en cada manga de las rondas: la carrera vista desde diez cámaras fijas, que
  cambian solas o se eligen, con un mapa, la clasificación con las diferencias y el nombre, la foto y el rastro de cada piloto. Se para,
  va a ¼ o a ½ y salta adelante y atrás. Empieza presentando a los pilotos: su foto de la web, la temporada antes de esa
  carrera y su mejor vuelta del día hasta entonces, para no contar el final. Suena la música de vuelo. También se puede ir detrás
  de cada dron, y al tocar a un piloto en la clasificación la cámara lo sigue a él. «Ocultar» deja solo la carrera hasta que se
  toca la pantalla. En el ordenador y en el móvil (de pie, el mapa va pequeño y crece al tocarlo); en las gafas, no. En
  `src/mdc/tele.js`; los datos de los pilotos se rehacen con `mdc/tools/pilotos_tv.py`, y el mapa, esquemático y en oscuro como
  la maqueta de la web, con el circuito (`mdc/tools/planta.cjs`).
- **Los pilotos de las rondas, en whoop** con los aros de su color, y no en el quad de 5 pulgadas (`src/mdc/fantasma-whoop.js`).
- **Las estanterías del piso de arriba, iguales** y separadas de las ventanas, con el pasillo por detrás. Miden 2,10 m de largo,
  lo más que dejan los vuelos registrados; tres se quedan en 1,60 m porque los drones pasan a su lado.
- **La tira de led roja** entre la esquina de la galería y la pared del fondo, después de la bandera de la Federació: hay que
  subir por encima. Es sólida, pero no cuenta como puerta.

## 1.2 — sin publicar aparte, dentro de la 1.3

Novedades: no (la lista nueva se ve sola).

- **«Novedades»** en el título, encima de «Acerca de»: lo que ha cambiado, contado a quien vuela, en catalán, castellano e
  inglés. Los textos, en `mdc/novedades.json`; la web de la MDC lee el mismo fichero. No sale dentro de las gafas.
- **Fuera el fantasma del circuito** («Miquel, carrera»), que salía elegido de serie en la fila Fantasma: era un modo aparte
  para un solo piloto. De serie se vuela contra tu mejor vuelta. En las rondas no cambia nada: nukel sigue siendo uno más, y
  la trazada de referencia es la misma. Para volver a ofrecerlo, `inTrack` en `mdc/ghosts/index.json` y `regenerar.cjs`.
- Fuera dos opciones de WebFPV que aquí no hacían nada: «Board top 3» en la fila Fantasma (el board está cerrado; quien la
  tuviera guardada pasa a su mejor vuelta) y «Mensajes de apoyo» en Avanzado (los avisos de donativos no salen).
- «Novedades», sin el recuadro con «Atrás»: la lista va primero, se sale con el «Atrás» de la barra de abajo (más grande para
  el dedo) o con Escape, y las flechas mueven la página.
- **Rondas, la señal de salida:** tres pitidos con la cuenta y uno largo en el GO (`src/mdc/pitidos.js`), con el reloj de los
  fantasmas. Obedece a «Sonido», «Volumen» y «Efectos». En solo no suena: el reloj arranca al cruzar la puerta.
- Publicar pide decidir qué se cuenta al público: `mdc/PROCEDIMIENTOS.md`, «Novedades para el público», y lo comprueba
  `publicar.mjs antes`.

## 1.1 — 2026-12-24

- **Carrera a 2 vueltas** en el circuito de Manresa, como la final: «Antes de volar» enseña Vueltas 2 (o Práctica) y el
  HUD dice «Vuelta 1/2». Lo fija el circuito (`race.laps` en el documento); los demás circuitos siguen igual.
- **Fantasma del circuito:** el vuelo real de Miquel (nukel) en la carrera, sus dos vueltas (55.55 y 54.57 s),
  reconstruido de su vídeo a bordo. Va dentro del documento del circuito y sale elegido en la fila Fantasma. Vuela con el
  reloj de la carrera: sale contigo de la línea y sigue hacia la segunda vuelta.
- **Rondas:** las 18 carreras a 2 vueltas de la final (Round 1, Round 2 y Final Round) se pueden volver a volar con todos
  sus pilotos como fantasmas, o en el lugar de uno de ellos. Fila «Rondas» en el título, en «Antes de volar» y en la pausa.
  Los tiempos de salida y de vuelta son los de FPVScores; la línea de cada fantasma es la del piloto de referencia, no
  la suya (solo nukel vuela la suya). Clasificación y entrenos, fuera.
- **Rondas, la salida:** con los soportes de salida en alto, el fantasma del asiento central ya no espera en el aire
  cuando vuelas con los tres pilotos: espera en el suelo junto a los soportes (el del medio es el tuyo).
- **Rondas, puerta a puerta:** cada piloto pasa ahora por cada puerta a la hora a la que pasó de verdad, leída del
  directo, y hace lo que hizo: se cae y se queda en el suelo hasta que despega, vuelve atrás a por la puerta que
  falló, repite el panal, se queda en el suelo si no acabó. En «B Final» accifpv sale antes de la señal, como en el
  directo, y Tuckie vuela sus dos vueltas (el cronometraje no se las contó): el orden es Bladebreaker, Tuckie, accifpv.
  - Todo va en el reloj de carrera de FPVScores. Donde el cronometraje falló (ocho pasos por la puerta de
    cronometraje en las 18 carreras: los que señaló el piloto) manda el directo y la fila del piloto lo dice; la
    lista y la regla, en `mdc/tools/ROUNDS.md`. La salida es siempre la de FPVScores salvo en esos pilotos: la de
    Tuckie en «B Round 2» vuelve a ser la del cronometraje (2,34 s y vuelta de 1:02.80).
  - La imagen de cada piloto en el directo va por delante del cronometraje lo suyo, de 0,31 a 0,74 s, no «unos
    0,35 s»: cada asiento lleva ahora ese número (`ld` en `index.json`) y la tabla está en `ROUNDS.md`.
  - El fantasma ya no multiplica la velocidad del piloto de referencia: va de puerta a puerta sin tirones (punta
    13,7 m/s; antes hasta 18,5). Medido en las 50 reconstrucciones: 3248 pasos por puerta, el peor a 5 ms de su hora
    (`node mdc/tools/check_rounds.mjs`).
  - La fila de cada piloto cuenta lo que tiene su lectura (caídas, toques, salidas de la línea, puertas repetidas,
    pérdidas de vídeo) y de quién es la línea. Lo que NO es suyo sigue siendo la línea: el sitio exacto de una caída
    es por su ritmo, y por dónde volvió a una puerta no está leído.
  - Datos nuevos: `mdc/rounds/mdc26/gates.json` (81 kB, solo números y letras de un carácter). Se rehace con `mdc/tools/make_rounds.sh --data
    <dir> --gates <dir>`; las lecturas del directo no están en el repositorio.
  - **Estela de los fantasmas** («Ghost trail», apagada de fábrica): una fila nueva detrás de «Ghost» y «Rondas» en la
    tarjeta de salida y en la pausa, y en la pantalla de rondas. Encendida, cada fantasma (los de una ronda, el del
    circuito y los de la sesión) deja unos cinco segundos de su camino, de su color, y lleva una etiqueta con su nombre
    que no encoge con la distancia; las dos se ven a través del edificio, y un fantasma caído conserva la etiqueta. Se
    recuerda en `localStorage` (`webfpv.mdc.ghosttrail.v1`). Código en `src/mdc/estela.js`.
  - Datos en `mdc/rounds/mdc26/` y `mdc/ghosts/`; cómo se rehacen, en `mdc/tools/ROUNDS.md` y `mdc/tools/GHOSTS.md`;
    el formato, en `mdc/notes/CONTRACT.md` (9 y 10); los textos, en `src/mdc/rondas.js` (inglés, castellano y catalán).
  - `node mdc/tools/regenerar.cjs` comprueba ahora también las dos vueltas y mete el fantasma en el JSON. Las piezas del
    circuito no cambian: el JSON solo gana `race`, `rounds` y `ghosts` (unos 90 kB).
- **Rondas, los nombres:** «A Roun 1» y las otras cinco se leen «Round 1» en pantalla; los datos quedan como en origen.

## 1.0.7 — 2026-12-24

- El botón «VR», y entrar en VR desde la web, valen solo para esa vez: al salir vuelve el modo de las opciones de VR, que es
  el que dice qué pasa al volar. Antes se quedaba guardado y «Volar» abría la VR sin haberlo elegido.
- Teléfonos y tabletas Android (Cardboard): al cargar se empieza siempre en la pantalla. Un modo VR elegido en las opciones
  vale hasta que se vuelve a cargar.

## 1.0.6 — 2026-12-23

- Modo fácil con los mandos de las gafas: sube y baja un poco más rápido (2,1 y 1,9 m/s; antes 1,6 y 1,3).
- Circuito, con el DVR de la final y una foto de otros años: pasado el mostrador, cuatro parejas de mesas negras con su
  mampara de cristal, seis librerías pegadas a la pared y las puertas «a», «#» (Arxiu) y «A» (Direcció). El monitor, pegado
  a la punta del mostrador, y en la mesa de al lado, la cuadrícula de las tandas con cinco whoops esperando.
- Más luz en todos los LED del circuito: tubos y barras casi el doble de gruesos, cuerdas del suelo y del slalom más vivas,
  lucecitas del puente mayores y los dos aros azules con el centro blanco y el borde azul.
- Sala de los aros, con el DVR: ocho estanterías seguidas con testero de cristal y número (había cuatro y quedaban huecos),
  la tela BETAFPV colgada entre las dos primeras y dos mesas más junto a la celosía.
- Las barandillas del piso de arriba son de cristal translúcido y chocan enteras: antes se podía pasar por debajo del
  pasamanos.
- Los dos puentes, como en el DVR: el panel blanco del lado baja hasta abajo (se veía una franja verdosa) y el suelo son tres
  cristales entre vigas blancas.
- Las tres pantallas pasan la emisión del directo de la final: logo, dos carreras, el cuadro y la clasificación general.
- Luces vivas: las del árbol cambian de color y varias puertas y los palos del slalom van pasando de un tono a otro. Los cinco palos, iguales: tubo liso.
- La pared del slalom, como en el DVR: librerías y puertas con su rótulo, mesas negras con mamparas y «Treball en grup».
- Detrás del mostrador, la puerta «Treball intern» entre dos armarios de madera; y en Serveis, su puerta, el tótem, el tablón
  y el contenedor amarillo.
- Arriba, de las escaleras a la pared de la entrada: el espacio de silencio con sus mesas, cabinas, ascensor y ventanal; y el
  ala de enfrente, con el mostrador de información, estanterías y la butaca giratoria.
- La salida, como en la biblioteca: tres trípodes con su panel led encendido, amarillo, azul y rojo, y el dron sale de encima
  del azul. Las bolas de la web bajan cada una al panel de su color.
- Gafas VR: en la sala se está de pie a la altura de una persona (1,6 m); los ojos quedaban a medio metro del suelo.
- Circuito: fuera el poste del cuadrado alto de antes del puente de las luces, que no lo tocaba, y el palo y la barra
  inclinados del marco azul de después.
- Circuito: tira de led amarilla en la escalera del árbol y flechas en el suelo, para que se vea que hay que subir.
- Las plantas ya no llevan una línea ni un recuadro negros en calidad Alta: las hojas son geometría, no una lámina.

## 1.0.5 — 2026-12-23

- Gafas VR: un solo botón «VR», pequeño, en la barra de abajo junto a «Volar» (en el título y en la pausa). El aviso y el
  botón grande salían también en los teléfonos y tapaban el logo. Los modos siguen en Configuración, «Opciones VR».
- Modo fácil con los mandos de las gafas, encendido de serie, para quien no ha volado nunca: una palanca sube y baja, la otra
  mueve, y al soltarlas el dron frena y se queda a esa altura. Siempre en Angle, con la cámara a 10° y sin tocar los ajustes
  del piloto. Se apaga en «Opciones VR»; con una emisora no actúa.
- Dentro de las gafas, cambiar de modo ya no pasa por «Web», que las cerraba. Y al salir de Configuración con otros gráficos
  se pregunta si aplicarlos y reiniciar, o dejarlos como estaban: antes no entraban hasta quitarse las gafas.
- Se puede cargar dentro de la web de la MDC y usar las gafas que ella ha abierto: se entra y se sale sin que se cierren, con
  los mismos ajustes y tiempos que aquí (`mdc/puente.html`) y con su música y su sonido.
- Carga más ligera: el circuito se analiza una vez y no en cada menú. Dentro de la web, además, la sala se construye a
  trozos y se cuenta por dónde va, para que la maqueta se encienda con ella.

## 1.0.4 — 2026-12-23

- Tests: `node mdc/tests/compat.mjs` dice si lo último de Mathew es compatible con la edición, y
  `node mdc/tests/funcional.mjs` comprueba que la edición funciona (`mdc/GUIA.md`, «Tests»).
- `mdc/PROCEDIMIENTOS.md`: cómo traer versiones de Mathew, publicar a producción y filtrar pull requests de fuera, con
  `publicar.mjs`, `pr.mjs` y una plantilla de pull request.
- Los tests funcionales corren en GitHub en cada push a `staging` y en los pull requests (`.github/workflows/tests.yml`).
- En la web de pruebas, el título dice qué commit se está usando y cuándo se publicó. En producción no sale.
- Gafas VR (Quest y otras, desde su navegador). En el título y en la pausa sale «¡Modos VR detectados!», que lleva
  a **Opciones VR**: modo de visión (Web o FPV), formato de la pantalla (16:9, 4:3 o 16:9 grande) y volar o no con los
  mandos VR. En FPV, «Volar» entra directamente en las gafas; los botones de agarre cambian el tamaño de la pantalla.
  «Seguimiento de la cabeza» (apagado de serie) gira la cámara con la cabeza; el gatillo la vuelve a centrar.
  **FPV 3D**: la misma pantalla con profundidad, una imagen para cada ojo. **VR**: dentro del quad, con el circuito
  alrededor y siguiendo la cabeza, con su propia resolución (normal, alta o máxima). Con «Mostrar FPS», las gafas enseñan los fotogramas por segundo.
  **Entrar en VR** desde el título, con un botón grande: de pie detrás de los pads, donde deja la maqueta de la web. El
  menú flota delante, con la piel de la MDC, y se maneja apuntando con el mando y pulsando (las palancas siguen valiendo).
  - Quien viene de la maqueta de la web trae la luz de la bola que ha cogido (`?llum=`): tapa la carga, deja solo «Entrar en
    VR» y, dentro, se apaga y aparece la sala con las tres bolas, que bajan a los pads. Luego se enciende el menú.
  - Al entrar desde el título, rehacer el menú volvía a analizar el circuito entero y paraba la página justo mientras se
    abrían las gafas. El resumen del circuito se recuerda (`src/mdc/asiento.js`) y el menú se prepara antes.
  - Probado en una Quest 3 el 2026-12-22 y el 23. Entre la web y el simulador se ve un momento el navegador y hay que volver a
    entrar en VR: el Quest no deja seguir en las gafas al pasar de una web a otra. Corregido lo que salió: el menú de pausa iba a tirones, cambiar los gráficos lo
    colgaba (ahora se aplican al quitárselas) y la pantalla copiaba la forma de la ventana, muy ancha y baja.
- Con el simulador en inglés en un navegador en castellano o catalán, la salida a la web también sale en inglés.

## 1.0.3 — 2026-12-22

Incluye lo preparado como 1.0.2, que no se publicó sola.

- El simulador en catalán: las 5224 frases de WebFPV (`src/i18n/lang/ca.js`) y los textos propios de la edición
  (logo, «WebFPV, la versió completa», la salida a la web). `load.html` abre en catalán un navegador en catalán, y en
  castellano uno en euskera o gallego. Para repasar las traducciones: `node mdc/traduccio/llistat.mjs` saca un CSV
  con inglés, castellano y catalán.
- «Directo a la parrilla de salida (circuito)» en lugar de «… of circuito», que salía en inglés en todos los idiomas.

### Preparado como 1.0.2

- Despliegue con GitHub Actions: un push a `staging_deploy` publica sim-staging y uno a `production_deploy` publica
  sim, sin cuenta de Cloudflare (`mdc/GUIA.md`, «Despliegue» y «Flujo de trabajo»).
- Circuito: las dos galerías acaban a 1,9 m de la pared de la pantalla, con el final recto y barandilla, y queda el
  hueco por donde sube la vuelta (antes llegaban a la pared). El cartel de GEMFAN va en la barandilla de ese final,
  de cara a la pared.
- `node mdc/tools/regenerar.cjs` regenera el circuito en cualquier sistema (antes solo había los scripts de macOS).

## 1.0.1 — 2026-12-22

- Nave de Manresa en calidad Alta: sin las cuatro lámparas generales del motor colgadas bajo la cubierta, que con el
  resplandor la quemaban («techo radiactivo»); la luz general pasa a la ambiente (`scene.js`, naves `bare`).

## 1.0 — 2026-12-22

Base: WebFPV `3ea9293` (2026-12-21), etiqueta `webfpv-2026-12-21`.

- Circuito de la final MDC 2026 en la Biblioteca UPC de Manresa y formato de pista v3 (miquelferrarons).
- Edición MDC: sin online (salas, board, informes de fallos), menús recortados al circuito de la MDC, sin Patreon,
  socios, fotos de personas, logo de Betaflight ni música grabada.
- Volver a la web de la MDC (`?back=`) y título en la salida (`?title=start`).
- «Acerca de» con la edición MDC, la versión y la base de WebFPV.
- Piel MDC, como la web: logo de la MDC, recuadros en hoja con el LED del «FPV sim» (#00ffb3), Barlow Condensed,
  títulos sin rotulado de cómic; también la pantalla de carga y los resultados (`?piel=off` para comparar).
- Fila fija «WebFPV, la versión completa» en el título y la pausa.
- Fuera también: «Cómo volar» (carrera de WebFPV), Escape del título a las cartas de modos, «Sensación de vuelo» y
  el cuestionario «¿Cómo vuela?», publicar tiempos y circuitos.
- «Atrás» desde Quad, Configuración o Acerca de y «Salir al título» vuelven al título MDC, no a las cartas
  de modos de WebFPV; sin la ventana de donativos «Keep it flying!».
- Barlow Condensed servida desde el propio sim (`src/mdc/fonts`, licencia OFL): ya no se pide nada a Google.
- Final de Manresa: los tres pilotos sentados pasan de 3 cajas a 23, con gafas FPV y emisora
  (`mdc/tools/pilotos_sentados.py`).
- Circuito: las ventanas exteriores de las salas laterales de arriba, como se ven desde fuera: una por tramo, desde el suelo, arco rebajado muy ancho que arranca a dos tercios de la altura, tres luces y marco claro (medido en la foto de la fachada lateral de la ficha del Ayuntamiento de Manresa), con pared blanca en arco por encima (antes, dos por tramo, bajas y en cuadrícula). Las ventanas aceptan `rise` (cuánto sube el arco) y `frame` (color del marco).
- Circuito: las pantallas del mostrador miran a quien se sienta, y la pantalla de cronometraje y la tele del puente muestran la emisión de OBS de la final con los tres pilotos en carrera (chat difuminado). Las pantallas aceptan ahora `image`, una imagen del propio sitio en el panel.
- Circuito: las dos pancartas de las barandillas que se leían como Team BlackSheep son de iFlight (rojas, letras blancas y bandas de cuadros), y la VCI de la barandilla oeste es roja, como en los vídeos de día de la R4.
- Circuito: en la ventana de la cabeza de la escalera este, la tela de BETAFPV (blanca con cuadros azules) en lugar de las banderas de RushFPV, que en la carrera quedaban detrás mirando a la calle.
- Circuito: la bandera de la Federació Aèria Catalana es una banderola de publicidad, con la punta curva por arriba y legible por los dos lados (campo nuevo `feather` de las pancartas).
- Circuito: el cartel negro de detrás del árbol lleva el logo entero de la MDC en las dos caras (las pancartas aceptan también `image`).
- Circuito: tiras LED en las dos paredes de celosía. Se probó una luz de última hora de la tarde y se queda la blanca de mediodía, la de las fotos; la de tarde sigue en `build_track.js` (`TARDE = true`).
- Circuito: los cuatro tubos del techo bajo la galería este son paneles claros sin luz propia; encendidos se veían blanco puro y quemaban.
- Circuito: el mostrador de la planta baja es una mesa de trabajo más baja con frontal naranja, dos sillas detrás y en cada puesto la pantalla mirando a la silla con teclado y ratón.
- Menú: la cámara de fondo es siempre la del dron en la parrilla de salida (lo que antes solo daba `?title=start`); la vuelta alrededor del circuito salía de la nave.
- Circuito: las dos ventanas altas de los extremos, con la ventana antigua de arenisca rojiza (montantes gruesos y cabeza lobulada en cada luz, aspecto de bloque nuevo «tracery») y la carpintería moderna oscura por dentro.
- Circuito: las mesas de los pasillos de arriba, pegadas a la pared de celosía y perpendiculares a ella, con sillas a los dos lados; el paso queda junto a la barandilla (antes estaban junto a la barandilla).
- Circuito: las ventanas de arriba de la nave, tres luces altas con dos montantes (antes, cuadrícula). Las ventanas aceptan `panes` [columnas, filas] para fijar sus cristales.
- Circuito: la pared del piso de arriba, como en las fotos de la biblioteca: lisa, con tres columnas de celosía por tramo (una a cada lado de la puerta, que empiezan por encima de las mesas, y otra encima de la puerta) y remate escalonado. Las columnas son redondas (aspecto de bloque nuevo, «column»), con basa, dos anillos y un capitel bajo el tirante de la cercha.
- Circuito: techo de la nave como en la foto de la biblioteca: faldones lisos (antes, a escalones) y cerchas en triángulo hueco: tirante y dos pares, sin pendolón ni jabalcones.
- Circuito: los pilotos sentados vuelven a sus sillas (buscaban la silla por número de pieza y, al añadir piezas, uno acababa encima de una mesa).
- Circuito: las dos ventanas altas de los extremos, como en la foto de la biblioteca: una sola ventana con un arco rebajado, tres luces rectas con montantes y travesaño (antes, tres ventanas sueltas con su arco). En la pared del fondo sustituye al rectángulo blanco de la «pantalla» (era una cortina en el DVR) y a la ventanita que tenía encima.
- Música (CC BY 4.0): «Invisible» (Camilla North x Jens East) «The Real 80s, Full Tank, No Plan», «Da Da Da», «Body in Motion» y «Techno Festival Vol. 3» (Sascha Ende) para volar, igualadas a −12 LUFS, y «Chill House Vol. 3» (Sascha Ende, −15 LUFS) para los menús, con créditos en Acerca de y en NOTICE. Las pistas de WebFPV siguen fuera (licencia sin registrar).
- Los menús suenan desde el primer clic o tecla (en WebFPV, callados hasta pedir la música en el dock).
- En castellano con el navegador en catalán, euskera o gallego (antes salía en inglés), salvo que se elija otro idioma; desde la web, el de la web (`&lang=`).
- Sin temblor con el ratón al final de las páginas largas (Quad, Configuración): la nota de la fila solo crece mientras se está en la pantalla, así la página no se encoge bajo el ratón (bug de WebFPV).
- Solo whoop: en Quad, la fila Aeronave es una lectura («Whoop») y no se puede elegir el 5''.
- Salida a la web siempre: sin `?back=` (enlace directo) lleva a minidronechampionship.com con la vuelta espacial, en el idioma del navegador.
- La fila de vuelta a la web (`?back=`) va la última en el título y la pausa, separada y en el color del LED.
