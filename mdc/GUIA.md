# Guía de la edición MDC (mdc-sim): léela antes de tocar nada

Para personas y para agentes de IA. Es el estado actual (2026-12-22). `mdc/README.md` y `mdc/HANDOVER.md` son
del zip de la primera entrega y quedan como histórico.

Los pasos para traer cambios de Mathew, publicar a producción, recibir pull requests y trabajar con datos de una carrera están en
**`mdc/PROCEDIMIENTOS.md`**.

**La relación con la web de la MDC** (cómo se pasa de una a otra, qué comparten y qué se rompe si cambia) está en `mdc/WEB.md`.

## Qué es

- **mdc-sim** es la edición de la Mini Drone Championship de **WebFPV**, de Mathew Harvey (GPLv3). Es un fork
  público: github.com/minidronechampionship/mdc-sim.
- Contenido: el circuito de la final MDC 2026, en la Biblioteca UPC de Manresa (lo hizo Miquel, miquelferrarons).
  Lleva también, en primer borrador, las otras tres pruebas de 2026 (ver «Pruebas»).
  Tiene menús recortados, piel MDC, sin online y solo whoop.
- La web de la MDC (repo privado `minidronechampionship-web`) solo enlaza al simulador y da los créditos. Su sección
  «FPV sim» hace una transición en 3D hasta la salida y abre el simulador en la misma pestaña.

## Reglas

- **El `CLAUDE.md` de la raíz es el de Mathew**, para su proyecto. Vale para el núcleo:
  - no tocar `vendor/`, `dist/`, `patches/`, `src/fc`, `src/native` ni la física;
  - licencia GPLv3.
  
  **No valen** sus reglas de despliegue, bug board, push a `main`, Render ni Steam: son de webfpv.org.
- **Lo nuestro, lo mínimo dentro de los ficheros de Mathew.** Él hace unos 8 commits al día, y `src/ui/ui.js`
  (25.000 líneas) cambia sin parar. Nuestro código vive en `src/mdc/` y entra por ganchos de una línea.
- Idioma de commits, comentarios y documentos: castellano. Los commits empiezan por la versión: `1.0: …`.
- Fin de línea: CRLF (autocrlf). Al editar, respeta el del fichero.

## Ramas y versiones

| Rama | Para qué |
|---|---|
| `staging` | Por defecto. Aquí se trabaja y se prueba. |
| `production` | La versión cerrada. Se pasa desde staging al sacar versión. |
| `main` | Espejo de Mathew (`upstream/main`). No se trabaja aquí. |
| `staging_deploy`, `production_deploy` | Lo publicado en sim-staging y en sim. Un push aquí despliega (ver «Despliegue»). |

- **Traer cambios de Mathew:** `mdc/PROCEDIMIENTOS.md`, 1. Empieza por `node mdc/tests/compat.mjs`.
  Para ver qué falta: `git log webfpv-AAAA-MM-DD..upstream/main`.
- **Versión:** `src/mdc/version.js` (`MDC_VERSION`, `MDC_RELEASED`) y `mdc/CHANGELOG.md`. Las 1.x son de contenido y
  las 1.x.y, arreglos. La 1.0 se publicó el 2026-12-22.

## Flujo de trabajo

Quién: la MDC (tsenre) decide qué se publica en producción. Miquel (miquelferrarons) y quien colabore trabajan en
`staging` y pueden publicar en sim-staging. Nadie necesita la cuenta de Cloudflare.

1. **Trabajar:** en `staging` (o en una rama tuya que sale de `staging`). Commit y push cuando quieras: no publica
   nada, solo comparte. Una novedad grande va en su rama y con pull request: `mdc/PROCEDIMIENTOS.md`, 4.
2. **Probar en local** (ver «Probar en local») y pasar `node mdc/tests/funcional.mjs`. Si cambia el
   circuito, se edita `mdc/build_track.js` (nunca el JSON
   a mano) y se regenera con `node mdc/tools/regenerar.cjs`: genera el JSON, pone los pilotos sentados (Python 3) y
   comprueba la vuelta (y las dos vueltas de la carrera, con el fantasma del circuito), y rehace el mapa de la retransmisión (`mdc/tools/planta.cjs`); si no sale `bad: 0`, no
   escribe nada. Luego, mirarlo volando en local.
3. **Enseñarlo en sim-staging:** `git push origin staging:staging_deploy`. En un par de minutos está en
   https://sim-staging.minidronechampionship.com; el resultado se ve en la pestaña Actions de GitHub. Bajo el logo sale qué
   versión es («En pruebas: c8d8467 · 22/12 19:05»); si no es la última, recargar la página. Si el push se
   rechaza porque `staging_deploy` va por delante, alguien publicó otra cosa: trae `staging` al día y vuelve a
   empujar, nunca con `--force`.
4. **Sacar versión** (solo con el visto bueno de la MDC): `mdc/PROCEDIMIENTOS.md`, 2.
5. **Si cambió el circuito**, la maqueta de la web (repo privado `minidronechampionship-web`,
   `public/menu/sim/manresa-2026.json`) se actualiza con el mismo JSON. La web la publica la MDC.

Commits en castellano y empezando por la versión que está en preparación (`1.0.2: …`).

## Dónde está cada cosa

- **`mdc/VISUALIZACION.md`:** pantalla o VR: qué se ofrece según el aparato, en qué momentos y qué se recuerda. Léelo antes de
  tocar la VR. **`mdc/WEB.md`:** cómo se relacionan la web y el simulador.
- **`mdc/tests/`:** los tests (ver «Tests»).
- **`src/mdc/`:**
  - `mdc.js`: ganchos de menús. `mdcItems` reordena y recorta filas; `mdcAction`, `mdcCredits` y `mdcCraftItem`
    (fuerza el whoop65); `mdcHostBack` es la salida por defecto a la web.
  - `mdc-content.js`: lo que lleva la edición.
  - `luz.js`, `luz.css` y `bolas.js`: la luz con la que se llega de la maqueta de la web (`?llum=0|1|2`) y las tres bolas de
    los pads. El dibujo de la bola está repetido en la web (`.trip-fade.llum`): si se cambia uno, cambiar el otro.
  - `dentro.js`: el simulador cargado dentro de la web de la MDC, dibujando en las gafas que abrió ella (`window.mdcPas`, en
    `public/vr.js` de la web). Lleva un reloj propio: con unas gafas abiertas el navegador no da imágenes a las páginas.
  - `mdc/puente.html`: pasa a la web los ajustes y tiempos del piloto, y guarda aquí lo que cambie mientras vuela dentro de
    ella. Solo contesta a la web de la MDC. Si se cambia el nombre de una clave o se añade una que no empiece por `webfpv`,
    mirar su filtro.
  - `asiento.js`: recuerda el circuito montado ya analizado (`readAutosave`), su huella y su resumen, que se pedían enteros
    cada vez que se pinta un menú. Lo comparten todos: nadie debe modificarlo.
  - `facil.js`: el modo fácil con los mandos de las gafas (`vrFacil` en los ajustes, encendido de serie). Va entre los mandos y
    la entrada: el piloto pide altura y velocidad, y él pone acelerador e inclinación. Los topes están en `FACIL`. En
    `main.js` lo enciende `syncFacil`, que también cambia la cámara, el modo de vuelo y el volver a empezar tras un choque.
  - `gafas-menu.js`: el menú que flota dentro de las gafas VR. Lee las filas de la página; `src/xr/goggles.js` lo cuelga
    en la habitación y le dice dónde apunta el mando. Las filas que no salen dentro, en `FUERA_DE_GAFAS` (`mdc.js`).
  - `mdc.css` y `mdc-boot.css`: la piel (`html.mdc-piel`; `?piel=off` la quita).
  - `rondas.js`: los textos de las rondas, de los fantasmas del circuito y de la carrera a 2 vueltas (inglés,
    castellano y catalán).
  - `estela.js`: la estela de los fantasmas, el ajuste «Ghost trail» (apagado de fábrica). Pone su fila en los
    menús desde `mdcItems` y dibuja la estela y la etiqueta de cada fantasma; para las pruebas, `window.__ghostTrail()`.
  - `tele.js`: la retransmisión de una manga (pantalla, reloj, cámaras y presentación). `main.js` le da la carrera en `teleVe` y
    pone a los pilotos en `teleFrame`. Los sitios de las cámaras son de la biblioteca de Manresa: otro circuito pide los suyos.
    Las teclas: espacio, flechas, 1 a 9 y 0. Para las pruebas, `window.__tele()`.
  - `fantasma-whoop.js`: el whoop de los pilotos de las rondas.
  - `eventos.js` y `eventos-menu.js`: las pruebas del campeonato que lleva la edición y la fila «Prueba» del título
    (ver «Pruebas»). `eventos.js` no importa nada, porque `mdc/load.html` también lo carga.
  - `version.js` y `fonts/` (Barlow).
- **`src/steam/edition.js`:** el mecanismo de ediciones de Mathew; la nuestra es `mdc`. Corta red, socios, caras,
  board, Patreon y música sin licencia.
- **Ganchos en `src/ui/ui.js`:** líneas que llaman a `mdc*`. Al fusionar con Mathew, conservarlas.
- **Circuito:**
  - `mdc/mdc-2026-final-manresa.json`, generado por `mdc/build_track.js` con `node mdc/tools/regenerar.cjs`
    (`tools/make_json.sh` y `tools/check_route.sh` son los de la primera entrega y piden macOS);
  - el formato está en `mdc/notes/CONTRACT.md`; el porqué de cada pieza, en `mdc/notes/BUILD.md`;
  - entrada: **`mdc/load.html`**, que carga el circuito de la prueba que toca (ver «Pruebas») y abre el simulador;
  - si cambia el mapa, hay que copiar el JSON a la web (`public/menu/sim/`, la maqueta de la transición).
- **Carrera a 2 vueltas, fantasmas del circuito y rondas** (1.0.7, de Miquel):
  - El documento del circuito lleva tres campos opcionales: `race: { laps: 2 }`, `ghosts` (vuelos de pilotos; hoy no
    lleva ninguno) y `rounds: "mdc26"` (un puntero a `mdc/rounds/mdc26/`). Un circuito sin ellos se comporta como
    antes. El formato y lo que hace el simulador: `mdc/notes/CONTRACT.md`, secciones 9 y 10.
  - **Rondas:** `mdc/rounds/mdc26/` tiene las 18 carreras de la final (Round 1, Round 2 y Final Round) con los tiempos
    de FPVScores de cada piloto y, en `gates.json`, a qué hora pasó cada uno por cada puerta, leído del directo, con
    sus caídas, paradas y puertas repetidas. El simulador los lee al abrir el circuito (mismo origen: la red cerrada
    los deja pasar) y los vuela en `src/game/rounds.js`. Se rehacen con `mdc/tools/make_rounds.sh --data <dir> --gates
    <dir>` y se miden sin navegador con `node mdc/tools/check_rounds.mjs` (`mdc/tools/ROUNDS.md`); las páginas de
    FPVScores y las lecturas del directo de las que salen no están en el repositorio (las guarda Miquel).
  - **Lo que es medido y lo que no:** la salida y cada vuelta son las del cronometraje (las pocas que el
    cronometraje dio mal, las del directo: lista en `ROUNDS.md`). La hora de cada puerta, cada caída y cada despegue
    están leídos del directo (0,1 a 0,5 s). La LÍNEA no: cada fantasma sigue la del piloto de referencia, no la suya,
    y el sitio exacto de una caída es por su ritmo; el menú lo dice en cada fila. Solo nukel vuela su propia línea
    (en «B Round 2», la de su vídeo; en sus otras dos mangas, la de referencia, que es la suya).
  - **Del directo** solo va en el repositorio lo que se leyó de él: las horas de paso (`gates.json`), el segundo en
    que empieza cada manga (`stream.startS` en `mdc/rounds/mdc26/index.json`) y lo que la imagen de cada piloto se
    adelanta al cronometraje, de 0,31 a 0,74 s (`ld` de cada asiento; tabla en `ROUNDS.md`). Son la procedencia de
    los tiempos: el simulador no lee `startS`, `ld` ni `c`, no enseña el vídeo y no pide nada a YouTube. No se
    descarga, graba ni captura nada del vídeo.
  - **Fantasmas del circuito:** `mdc/ghosts/` (`<id>.passes.json` son los tiempos de paso leídos del vídeo; lo demás
    lo genera `regenerar.cjs`). Desde la 1.2 el circuito no los ofrece (`inTrack: false` en `index.json`): solo son la trazada
    de referencia de las rondas. Cómo añadir el de otro piloto: `mdc/tools/GHOSTS.md`.
  - **Ganchos:** en `src/main.js` y `src/ui/ui.js` van marcados `MDC fork` (son más de una línea: el reloj de la
    carrera y los fantasmas viven dentro de `boot()`); también `src/trackbuilder/model.js`, `src/game/trackdoc.js`,
    `src/maps/custom.js` y `src/render/ghostcraft.js`. Al fusionar con Mathew, conservarlos. La estela entra por tres:
    `estelaAdopta` en `ghostcraft.js`, y `estelaFrame` y `estelaLimpia` en `main.js`.
  - Lo que elige el piloto se guarda por circuito en `localStorage`: `webfpv.mdc.trackghost.v1` (fantasma) y
    `webfpv.mdc.round.v1` (ronda). La estela de los fantasmas, en `webfpv.mdc.ghosttrail.v1` (vale para todos los
    circuitos). `mdc/load.html?rounds=1` abre directamente la pantalla de rondas.
  - Los nombres son los apodos de FPVScores, que son públicos allí. Las clases y mangas salen como están escritas
    en FPVScores («A Roun 1»).
- **Parámetros de URL:**

  | Parámetro | Qué hace |
  |---|---|
  | `?back=<url>&backLabel=<texto>` | Fila lila «Salir y volver a la web» en el título y la pausa. Sin él, va a minidronechampionship.com. |
  | `?title=start` | El título enseña la vista FPV desde los pads. |
  | `?piel=off` | Quita la piel MDC. |
  | `?rounds=1` | Abre la pantalla «Rondas» al cargar. |
- **Idiomas:** ver «Idiomas: el catalán».
- **Música** (`src/render/tracks.js`):
  - 5 pistas para volar (Camilla North x Jens East y Sascha Ende/ende.app) y «Chill House Vol. 3» (Sascha Ende) en los menús.
    Todas CC BY 4.0, con créditos en `NOTICE` y en «Acerca de».
  - Los masters, en `assets/music-src/`, están fuera de git: FLAC igualados a −12 LUFS, con las descargas
    originales en `originales/`.
  - `node scripts/music.js --only=<id>` codifica a `assets/music/<id>.webm` y `.mp3`.
  - La música de Mathew no está: su licencia no consta. Nada de Suno (plan gratuito, no comercial).
- **Créditos y licencias:** `NOTICE`, `LICENSE` y «Acerca de» (Mathew/WebFPV, Betaflight solo con el nombre, sin
  logo, y la música).

## Pruebas: elegir qué prueba del campeonato se vuela

La edición puede llevar varias pruebas (la final de Manresa y las que se vayan construyendo). La lista es un fichero de
datos, **`mdc/events.json`**; el código está en `src/mdc/eventos.js` (qué es una prueba, cuál toca, sentarla) y
`src/mdc/eventos-menu.js` (la fila del menú).

- **En el simulador:** fila «Prueba» («Prova», «Event») en el título, detrás de «Volar». Se abre una lista y se elige;
  la sala se rehace con el circuito de esa prueba sin recargar la página. La elección se guarda
  (`localStorage`, `webfpv.mdc.event.v1`, que `mdc/puente.html` comparte con la web como las demás claves `webfpv`) y la
  próxima visita empieza en ella. Dentro de las gafas VR la fila no sale: rehacer la sala con unas gafas abiertas no
  vuelve.
- **Por dirección:** `mdc/load.html?event=<id>` abre esa prueba y la deja elegida. Un id que no está en la lista se
  ignora (manda la última elegida, y si no la de por defecto). El parámetro no pasa al simulador.
- **Cómo funciona:** elegir una prueba es sentar su documento de circuito en el asiento del whoop
  (`sientaEvento`), igual que hace `load.html` al entrar. `main.js` ve que el mundo construido ya no es el del asiento
  y lo rehace (`syncWorld`, el camino por el que WebFPV cambia de circuito). **El documento manda:** sus vueltas
  (`race.laps`), sus fantasmas (`ghosts`) y su conjunto de rondas (`rounds`) vienen con él (`mdc/notes/CONTRACT.md`, 9
  y 10). Los tiempos se guardan por circuito, como siempre.
- **Nada deja la edición sin circuito:** si `events.json` no llega o no se lee, se vuela la final; una entrada mal
  escrita se salta; una prueba cuyo circuito no está no sale en la fila, y pedida por dirección deja paso a la de por
  defecto; unas rondas que no están son un circuito sin fila «Rondas».

### Dar de alta una prueba

Sin tocar código:

1. **El circuito:** su documento en `mdc/` (por ejemplo `mdc/mdc-2026-r3-alguaire.json`), con un `id` propio (dos
   pruebas en la misma sala son dos documentos con dos `id`: por el `id` se separan los tiempos, la ronda elegida y el
   fantasma elegido), `trackClass: "micro"` y, si tiene carrera, `race: { "laps": N }`.
2. **Sus rondas, si las tiene:** una carpeta `mdc/rounds/<conjunto>/` y `rounds: "<conjunto>"` en el documento.
3. **La entrada en `mdc/events.json`**, en el orden en que debe salir en la lista:

   ```json
   {
    "id": "r3",
    "title": { "en": "Round 3 · Alguaire", "es": "Prueba 3 · Alguaire", "ca": "Prova 3 · Alguaire" },
    "date": "2026-10-03",
    "venue": { "en": "Lleida-Alguaire airport", "es": "Aeropuerto de Lleida-Alguaire", "ca": "Aeroport de Lleida-Alguaire" },
    "laps": 2,
    "track": "mdc-2026-r3-alguaire.json",
    "rounds": "mdc26r3",
    "note": { "en": "…", "es": "…", "ca": "…" }
   }
   ```

   - `id`: `a-z`, `0-9` y `-`, hasta 24. `title`: lo que se lee en la fila, corto (cabe bien hasta unas 28 letras); en
     castellano y catalán mejor «Prueba 3» / «Prova 3» que «Ronda 3», porque «Rondas» ya son las mangas.
   - `track`: el documento, como ruta dentro de `mdc/`. Es lo único obligatorio junto a `id` y `title`.
   - `date` (`AAAA-MM-DD`) y `venue` salen en la nota de la fila. `title`, `venue` y `note` admiten un texto solo en
     vez de los tres idiomas.
   - `laps` y `rounds` dicen lo mismo que el documento. Solo se usan si el documento los calla (entonces se le ponen
     al sentarlo); si los dos hablan y no coinciden, manda el documento y el test lo marca.
   - `note`, opcional: una frase que la fila añade a su nota, en los tres idiomas. Es el sitio para decir lo que
     tenga de particular la prueba (por ejemplo, que el orden de las puertas no está confirmado).
   - `default`, arriba del fichero: la prueba de quien no ha elegido ninguna. Es la final y así debe seguir mientras
     la web enlace a `load.html` sin `event`.
4. `node mdc/tests/funcional.mjs --solo=pruebas` (medio segundo, sin navegador): comprueba de cada entrada que su
   circuito está, se lee y tiene `id` propio, que vueltas y rondas coinciden con la lista, y que sus rondas son de ese
   circuito y se montan todas. Luego mirarla en local: `mdc/load.html?event=<id>`.
5. Si se añade un fichero `.js`, `node scripts/gen-preload.js`; con solo datos no hace falta. Ese guion solo ve
   los ficheros que git conoce: a uno nuevo, antes, `git add -N <fichero>` (o añadirlo ya para el commit).

### Rondas de solo tiempos de vuelta

De la final hay directo y sus rondas llevan las lecturas puerta a puerta (`gates.json`). De una prueba sin directo solo
se sabe cuándo pasó cada piloto por la puerta de cronometraje (FPVScores), y su conjunto es el formato anterior, que
`src/game/rounds.js` sigue volando (`WarpedLap`): del pad a la puerta en el tiempo de salida, y cada vuelta sobre la
línea de referencia al ritmo que la hace durar lo que dijo el cronometraje. El simulador lo dice con sus propias
frases (las claves `…:laps` de `src/mdc/rondas.js`, que `main.js` activa al cargar un conjunto sin `gates`).

Lo que tiene que haber en `mdc/rounds/<conjunto>/` (formato completo: `mdc/notes/CONTRACT.md`, 10):

- **`index.json`**: `track` igual al `id` del documento; `set`; `event` (el nombre de la prueba y, al final, la fecha
  como `3 Oct 2026`, que el simulador traduce); `raceLaps` (2 o 3: las vueltas de la carrera); `seatColors` (tres
  colores `#rrggbb`); `pilots: [{ id, name }]` (nombres de hasta 24 letras, cifras, espacio, punto, guion y guion
  bajo); `heats`, hasta 96, cada una con `id` (`a-z0-9`, hasta 16), `class`, `kind: "race"`, `name`, `round`, `rounds`
  y `seats`. Un asiento: `pilot`, `seat` (0, 1 o 2), `rank`, `holeshotMs` (o `null`: se suponen 1,9 s), `laps: [{ ms
  }]` (con `skip: true` en un paso que no es una vuelta), `end` (`finished`, `dnf`, `dns` o `nolap`) y `flags`.
  **Sin** el campo `gates` y sin `x`, `xs`, `ev`, `q` ni `stream`: con ellos el simulador esperaría lecturas.
- **`shapes.json`**: `track` igual al `id` del documento; `l1` y `l2`, la vuelta de referencia desde parado y la
  lanzada, en el formato de fantasma del simulador (base64, las mismas del primer fantasma del documento), las dos de
  puerta de cronometraje a puerta de cronometraje y con un parcial por estación del circuito (de ellos sale la
  diferencia que el OSD da en cada puerta); y `pads`, las tres plataformas en metros de escena. Sin las tres no hay
  rondas.
- Nada más: ni `gates.json` ni `own/`.

Se hacen y se miden con las herramientas de las rondas (`mdc/tools/ROUNDS.md`, «Lap-time-only sets»):

- `mdc/tools/make_rounds.sh --heats <mangas.json>` escribe `index.json` y `shapes.json` del conjunto que nombran las
  mangas, con el circuito de `mdc/` cuyo `rounds` es ese conjunto (`--track` para decir otro; `--check` compara con el
  disco y no escribe). Las mangas limpias (las clases oficiales de FPVScores, ya sin rellenos ni pasos falsos) las
  guarda quien construye el conjunto y no van al repositorio. Hay que rehacerlo cada vez que cambie la línea de
  referencia del circuito. Sin `--heats` la orden sigue haciendo solo la final, como siempre.
- `node mdc/tools/check_rounds.mjs --set <conjunto>[,<otro>]` monta cada manga con todos y en el lugar de cada piloto
  y mide cuándo cruza cada fantasma la puerta de cronometraje. Sin `--set` mide las lecturas de `mdc26`, como antes.
- `funcional.mjs --solo=pruebas` vuelve a mirar cada conjunto dado de alta.

### Las pruebas de la temporada 2026

| Prueba (`id`) | Documento | Rondas | Carrera | Qué tiene |
|---|---|---|---|---|
| Prueba 1, Drift Monkeys BCN, 25 abr (`r1`) | `mdc/mdc-2026-r1-driftmonkeys.json` | `mdc26r1`, 30 carreras | 2 vueltas | 25 puertas. **Orden de puertas sin confirmar** |
| Prueba 2, Drift Monkeys BCN de noche, 4 jul (`r2`) | `mdc/mdc-2026-r2-driftmonkeys.json` | `mdc26r2`, 20 carreras | 3 vueltas | 21 puertas, la misma nave de noche |
| Prueba 3, hangar de Lleida-Alguaire, 3 oct (`r3`) | `mdc/mdc-2026-r3-alguaire.json` | `mdc26r3`, 28 carreras | 2 vueltas | 23 puertas |
| Final, Biblioteca UPC Manresa, 12 dic (`final`) | `mdc/mdc-2026-final-manresa.json` | `mdc26`, 18 carreras | 2 vueltas | 35 puertas, lecturas puerta a puerta del directo |

- **Las tres primeras son un primer borrador.** No hay directo completo de ninguna: salas y circuitos salen de los
  vídeos públicos que hay (un resumen, un vídeo corto de a bordo, un paseo grabado), con partes puestas a ojo. Lo que
  cada una tiene de dudoso lo dice su `note` en `mdc/events.json`, que es lo que se lee en la fila «Prueba».
- **Sus rondas son de solo tiempos de vuelta** (arriba), y solo las clases oficiales.
  **Sin «Ver retransmisión»:** la retransmisión (`src/mdc/tele.js`) es de las lecturas del directo y de las cámaras y
  el mapa de la biblioteca de Manresa, y `src/mdc/mdc.js` quita su fila en un conjunto de solo tiempos de vuelta.
- **Su fantasma del circuito es la línea de referencia**, dibujada por las puertas y puesta al ritmo de vueltas
  reales: no es el vuelo grabado de nadie, y la fila Fantasma lo dice (`oneNote…:laps` en `src/mdc/rondas.js`).
- **Cada circuito trae su generador en su carpeta:** `mdc/<documento sin .json>/build_track.js` y, en `tools/`,
  `regenerar.cjs` (genera, comprueba la línea y escribe el JSON), `check_route.js` y `mirar.mjs` (lo mira en el
  simulador de verdad). Las pruebas 1 y 2 comparten la nave: `mdc/driftmonkeys/hall.js`. Como en la final, el JSON no
  se edita a mano. Después de `regenerar.cjs`, rehacer sus rondas.

## Idiomas: el catalán

Desde la 1.0.3 el simulador va en catalán, además de los idiomas de Mathew (castellano, inglés…).

- **Dónde está:**
  - `src/i18n/lang/ca.js`: las 5224 frases de WebFPV en catalán. Cada línea es `"id": "traducción"`; el id es el
    hash de la frase inglesa, y el inglés de cada id está en `scripts/i18n/source.json`.
  - `src/i18n/i18n.js`: el catalán está dado de alta en `LANGUAGES` y `SHIPPED` (lo único que tocamos ahí).
  - Los textos propios de la edición (que no pasan por el catálogo) están en `src/mdc/mdc.js`, en catalán y
    castellano: «basat en WebFPV» bajo el logo, la fila «WebFPV, la versió completa», «‹ Sortir i tornar a la web de
    la MDC» y su nota. Se eligen con `currentLanguage()`.
- **Qué idioma sale:**
  - `?lang=ca` (o `es`, `en`) lo fuerza; la web en catalán ya abre el simulador con `lang=ca` (web 1.4.1).
  - Si nadie lo ha elegido, `mdc/load.html` abre en catalán un navegador en catalán, y en castellano uno en euskera
    o gallego.
  - Lo que el piloto elige en Configuración se guarda en `localStorage` (`webfpv.lang.v1`) y manda las veces
    siguientes.
- **Corregir una traducción:**
  1. busca el texto en `ca.js` (o el id en el listado) y cambia solo la traducción, nunca el id;
  2. respeta los huecos (`{0}`, `{1}`, `{throttle}`…) y las etiquetas, tantas veces como en inglés, y no uses guiones
     largos (— ni –): el lint los rechaza;
  3. `npm run lint:i18n` tiene que decir `ok`;
  4. mírala en local con `http://127.0.0.1:8766/mdc/load.html?lang=ca`.
- **Repasar todas:** `node mdc/traduccio/llistat.mjs` saca `mdc/traduccio/traduccio-ca.csv` (inglés, castellano y
  catalán, separados por `;`, se abre en Excel). El CSV no va a git.
- **Al traer cambios de Mathew:** si añade frases, `npm run lint:i18n` dice qué ids faltan en `ca.js`. Tradúcelas
  ahí (el castellano de `es.js` ayuda) antes de publicar; si no, esas frases salen en inglés.
- **Vocabulario usado** (para que todo suene igual): emissora, comandament, accelerador, guinyada, alabeig,
  capcineig, estacionari, enlairar-se, topada, porta, volta, forat, tauler (el board de Mathew), sala, amfitrió,
  graella de sortida, de cantell, cap per avall, «Manga i puntuació». Las personas con artículo: «en Mathew»,
  «en Joshua Bardwell», «en Heads».

## Tests

Dos órdenes, desde la raíz. Piden Node 22 y Chrome o Edge; no instalan ni publican nada.

| Orden | Qué responde | Tarda |
|---|---|---|
| `node mdc/tests/compat.mjs` | ¿Lo último de Mathew es compatible con nuestra edición? | 40 s |
| `node mdc/tests/funcional.mjs` | ¿Nuestra edición hace lo que tiene que hacer? | 3 min |

- **`compat.mjs`** pide lo último a GitHub, lo fusiona con lo commiteado en una carpeta temporal (no toca la rama),
  enseña los commits nuevos, los ficheros que hemos tocado los dos, los conflictos con su línea y las frases por
  traducir, y pasa los tests funcionales sobre el resultado. Acepta otro commit (`compat.mjs <commit>`), `--sin-red` y
  `--conservar` (deja la carpeta para mirarla).
- **`funcional.mjs`** va por partes (`--solo=menus,web`): `ficheros` (versión, música, licencias), `circuito` (la línea
  de carrera, el JSON y el formato), `pruebas` (cada entrada de `mdc/events.json` con su circuito y sus rondas, y unas
  rondas de solo tiempos de vuelta), `lints` (traducciones y lista de módulos), `menus` (filas, piel, «Acerca de», red
  cerrada, volar, pausa y salida), `web` (`?back=`, `?title=`, `?piel=off`), `entrada` (con qué idioma abre `load.html`),
  `eventos` (qué prueba sienta `load.html`, la fila «Prueba» y el cambio de prueba, con una lista de mentira)
  y `vuelta` (la vuelta de carrera grabada por el contador de puertas de verdad, y el aspecto en siete sitios).
  `--todo` enseña también lo que va bien. Los perfiles de sus navegadores (unos 160 MB cada uno) van a una carpeta
  temporal propia, que borra al acabar; lo mismo hacen las herramientas `mirar.mjs` de cada circuito. `compat.mjs` y
  los tests de Mathew los dejan en la carpeta temporal del sistema (`sim-page-…`): si el disco se llena, es eso.
- **`publicar.mjs`** y **`pr.mjs`**, en la misma carpeta, comprueban una publicación y un pull request de fuera: ver
  `mdc/PROCEDIMIENTOS.md`.

- **En GitHub:** `funcional.mjs` corre solo en cada push a `staging` y a las ramas `prueba/…`, y en los pull requests de
  fuera cuando alguien los aprueba (`.github/workflows/tests.yml`). Se ve en la pestaña Actions, en «Tests»: el resumen
  dice lo que falla, y las fotos de lo que se ve distinto se descargan abajo. No publica nada. Para lanzarlos a mano:
  Actions, «Tests», «Run workflow», elegir la rama y confirmar (o `gh workflow run tests.yml --ref staging`).
- **Qué se pasa en cada sitio:**

  | Partes | GitHub | En tu ordenador |
  |---|---|---|
  | `ficheros`, `circuito`, `pruebas`, `telefono`, `rondas`, `lints`, `menus`, `web`, `entrada`, `eventos`, `vuelta`, `diario` | siempre | sí |
  | `movil`, `prestada`, `gafas` (todo lo que dibuja dentro de unas gafas) | no: sin tarjeta gráfica se cortan por tiempo | **obligatorio** antes de publicar y de mandar un pull request |

  Un verde en GitHub **no dice nada de la VR**. Lo exigen `publicar.mjs antes`, que lo pasa todo y no deja seguir si falla, y
  `pr.mjs`, que mira que la línea pegada lleve esas partes. Del 22 al 24 de diciembre de 2026 las gafas fallaron en GitHub en 14
  de 27 pasadas, siempre por tiempo: un rojo que sale a menudo sin motivo acaba por no mirarse.

### Leer el resultado

Sale en la misma consola, sin informe aparte. Solo se escribe lo que falla, y la última línea lo resume. Si todo va bien:

```
funcional: 86 de 86 bien, 0 rotas, 0 por revisar (30 s: ficheros 0, circuito 0, menus 11, lints 14, web 10, entrada 2, vuelta 6)
```

(los números de detrás son los segundos de cada parte). Si algo falla, una línea dice qué se esperaba, y debajo va lo que
se ha encontrado:

```
  ROTURA   solo se vuela el whoop
  REVISAR  pilot: las mismas filas que se dieron por buenas
         {"nuevas":["pilot:new-art-style (New art style)"],"ya no están":[]}
```

| Sale | Qué es | Qué se hace |
|---|---|---|
| `ROTURA` | algo nuestro ha dejado de funcionar | arreglarlo; no se publica así |
| `REVISAR` … filas | hay una fila de menú nueva, o falta una | decidir si se queda (`--actualizar`) o se quita |
| `REVISAR` … se ve | la biblioteca se ve distinta | abrir las fotos de la carpeta que indica y comparar volando en local |
| `REVISAR` … catalán | frases sin traducir | traducirlas en `src/i18n/lang/ca.js` |
| `… ha llegado al final` | esa parte se ha parado a medias | casi siempre por lo que ya ha fallado antes; si no, repetirla sola con `--solo=` y `--todo` |

Para un programa, el código de salida: 0 bien, 1 roto, 3 solo por revisar (`compat.mjs`, además, 2 si hay conflictos).
Si algo falla una vez y a la siguiente no, repetirlo sin nada pesado abierto: el navegador de las pruebas dibuja sin
tarjeta gráfica.

- **Si el cambio es bueno** (una fila que se queda, un circuito con otro aspecto): mirarlo antes en local y luego
  `node mdc/tests/funcional.mjs --actualizar`, que reescribe `mdc/tests/pantallas.json` y `aspecto.json`. Para quitar una
  fila: `MDC_HIDDEN_ACTIONS` en `src/mdc/mdc.js` y `PROHIBIDAS` en `funcional.mjs`.
- **Lo que no dicen:** si se vuela bien, si suena bien, ni cómo va en un móvil o con una emisora de verdad.

## Probar en local

- Es una web estática, sin compilar. Sírvela desde la raíz con cualquier servidor (p. ej. `python -m http.server 8766`)
  y abre `http://127.0.0.1:8766/mdc/load.html`.
- Para depurar, `window.__ui`: `act('quad'|'pilot'|'fly'|'title'|'back')`, `items()`, `cursor`, `screen`.
- Para comprobaciones rápidas, mira las del `CLAUDE.md` de Mathew (`npm run lint:*`, `node scripts/shots.js`).
  `npm run verify` es lento: solo si se toca la física.

## Despliegue

Cloudflare, solo archivos estáticos (gratis). **Publicar es hacer push a una rama de despliegue**; en `staging` y
`production` se trabaja y se comparte sin publicar nada.

| Rama de despliegue | Dominio | Se publica con |
|---|---|---|
| `staging_deploy` | https://sim-staging.minidronechampionship.com | `git push origin staging:staging_deploy` |
| `production_deploy` | https://sim.minidronechampionship.com | `git push origin production:production_deploy` |

- El push lo despliega GitHub Actions (`.github/workflows/deploy.yml`, pestaña Actions del repositorio), que al acabar
  comprueba que la web responde. No hace falta cuenta de Cloudflare: basta con poder hacer push. Usa los secretos
  `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID` del repositorio.
- **Seguridad:** el repositorio es público, pero solo quien tiene permiso de escritura puede hacer push, y la acción
  solo corre con un push a las ramas de despliegue (nunca con pull requests ni en forks). El token vive en los
  entornos `staging` y `production` de GitHub, que solo se abren desde su rama de despliegue. Una regla impide forzar
  o borrar `staging`, `production`, `staging_deploy` y `production_deploy`. Solo se admiten acciones de GitHub,
  fijadas a un commit. Si se cambia la acción, mantener todo esto.
- Siempre en avance rápido, nunca forzado. `production_deploy` solo cuando lo diga quien lleva la MDC, con la versión
  cerrada antes (ver «Versión»).
- A mano (necesita `wrangler login` con la cuenta de Cloudflare de la MDC): `bash mdc/deploy/deploy.sh staging|production`
  sube lo commiteado en `origin/<entorno>_deploy` (con `git archive`), no la carpeta de trabajo.
- La configuración está en `mdc/deploy/wrangler.jsonc`.
- **Diario de las gafas VR (solo en la web de pruebas):** al entrar en las gafas, el simulador manda los pasos de la
  entrada, el estado del dibujo dos veces por segundo, los errores, los ajustes de imagen y qué navegador y gráfica son.
  Nada del piloto, y no se guarda: solo se ve en vivo, con `node mdc/tools/diario.mjs` abierto (necesita `wrangler
  login`). Está en `src/mdc/diario.js`, `src/mdc/diario-hilo.js` y `mdc/deploy/receptor.js`. En producción no se carga.
- La web tiene su propio staging en https://staging.minidronechampionship.com: fuera de buscadores, sin avisos y
  volando sim-staging. La web de producción vuela `sim.`.

## Pendiente

- Prueba en móvil.
- Exigir verificación en dos pasos en la organización cuando Miquel haya aceptado (quien no la tenga, sale).
- Avisar a Mathew de tres errores suyos: el scroll de «Atrás», el temblor de la ayuda del menú y el hueco XHR.
  Hay una propuesta de PR en `mdc/pr-volver-a-la-web/`.
