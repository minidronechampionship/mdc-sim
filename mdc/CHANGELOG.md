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

## 1.0.7 — en preparación (staging)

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
