# Entrar y salir desde una web: `?back=` y `?title=start`

Para enlazar el circuito de la final de Manresa desde minidronechampionship.com.

Desde la web, «Vola-hi» hace una transición en 3D: la sala montada con el JSON del circuito y el whoop sobre los pads, con la cámara dándole una vuelta. Después funde al simulador.

Estos dos parámetros hacen que el simulador continúe esa imagen y que se pueda volver a la web. **Sin ellos no cambia nada.**

## `?back=<url>&backLabel=<texto>`: volver a la web

Aparece una fila más:

- en el **menú del título**, después de «Maps and Tracks»;
- en el **menú de pausa**, después de «Quit to title».

Esa fila lleva a `<url>` en la misma pestaña. El texto es `backLabel`, máximo 40 caracteres, o «Back» si no hay.

Solo se aceptan direcciones `http`/`https`, así que un `javascript:` no entra.

En `src/ui/ui.js`:

- `HOST_BACK`: lee los parámetros una vez al cargar.
- `hostBackRows()`: la fila, o nada si no hay `back`.
- Dos `...hostBackRows()`: uno en el título y otro en la pausa de carrera.
- La acción `host-back`.

## `?title=start`: el título en la vista FPV de la salida

La cámara del título rodea normalmente el centro de todo el trazado. En la biblioteca eso queda en la planta de abajo, lejos de donde se empieza.

Con `title=start` el título enseña **la vista del piloto en los pads**: la cámara del whoop flotando a un palmo del pad, mirando a la primera puerta. Lleva la inclinación de 25° y los 85° de campo de visión por defecto, y un balanceo leve de whoop en vuelo estacionario. La web acaba su transición en esa misma vista (entra en la cámara del whoop), así que al fundir se ve lo mismo.

- `src/render/scene.js`: `attractOrbit` devuelve `fpv: { eye, look, sway, fov }` desde el `spawn`. Mira hacia `gates[0]`, o hacia el yaw del spawn si no hay puertas. La altura sale de `spawn.y` cuando existe, porque `heightFn` contesta la planta baja bajo unos pads que están arriba (en Manresa, a 13 m).
- `src/render/attract.js`: `makeAttractCamera` tiene un tipo `fpv`. Cámara fija con balanceo, el whoop oculto (la cámara está dentro) y el mismo desplazamiento de lente del menú que la órbita.

## Ejemplo

`tools/load.html?title=start&back=https%3A%2F%2Fminidronechampionship.com%2F%3Fmenu%26from%3Dsim&backLabel=%E2%80%B9%20Mini%20Drone%20Championship`

`load.html` ya pasa los parámetros a `sim-fork/index.html`. El parche completo está en `host.patch`: 3 ficheros, +97 líneas.

## También os pedimos

- **CORS en `assets/whoop/fractal65.bin`** (`Access-Control-Allow-Origin`, aunque sea solo para minidronechampionship.com). La web lee el modelo del whoop del propio simulador para pintarlo en la transición, en vez de copiarlo. Según `NOTICE`, la licencia del Fractal65 aún no consta y hay que tratarlo como material del autor, no como GPLv3: necesitamos su permiso para usarlo así (o lo cambiamos por otro modelo).
- **Empezar directamente en vuelo** (con otro nombre que `?fly=1`, que ya es la herramienta de captura de `src/flythrough.js`; por ejemplo `?start=fly`): saltar el título y «Before you fly». Con `title=start` la imagen ya es la de la salida; esto quitaría además los clics. Lo podéis hacer en otro PR o como prefiráis.

## Probado

En local (`python -m http.server 8766` con CORS) y la web en `wrangler dev`:

- la fila aparece en el título y en la pausa, y vuelve a la web;
- con `title=start` el título es la vista FPV desde los pads de la planta de arriba, hacia la primera puerta;
- sin parámetros, los menús y el título quedan como estaban.
