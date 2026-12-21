# Edición MDC del simulador: plan y esfuerzo

Decidido el 2026-12-21:

- **Sin online:** ni salas ni board.
- **Menús recortados** y con el aspecto de la web.
- **Se hace sobre el repositorio que publica el compañero**, no sobre la copia del zip.
- **Prioridad:** que las versiones nuevas de Mathew Harvey (WebFPV) se integren con facilidad.

## Lo que condiciona todo

- **Mathew va muy rápido.** Hubo 231 commits en el mes hasta el 18 de diciembre (unos 8 al día) y 7 más del 18 al 21.
  - `src/ui/ui.js`, con todos los menús, tiene 25.000 líneas y cambia unas 36 veces al mes.
  - `src/main.js` cambia unas 32 veces al mes.
  - `index.html`, con todos los estilos, unas 11.
  - Todo lo que editemos dentro de esos ficheros chocará con sus cambios una y otra vez.
- **Ya existe un sistema de ediciones** en `src/steam/edition.js`, para la de Steam. Una lista dice qué contiene cada edición:
  - `partnerAllowed`, `likenessAllowed`, `boardEnabled`, `recordedMusicAllowed`, `betaflightLogoAllowed`, `sourceUrl`…
  - una guarda de red que corta toda conexión fuera del propio dominio (`installNetworkGuard`).
  - Se elige con `<html data-edition="…">` o `?edition=`.

  La edición Steam ya es casi lo que queremos: **sin red, sin socios, sin caras, sin música sin licencia**.

## Estrategia: tres capas, de menos a más roce con sus actualizaciones

1. **Una edición «mdc» dentro de su mecanismo** (`edition.js` + un `content` propio).
   - Hace la limpieza legal: sin socios, caras, voces, logo de Betaflight ni música.
   - Sin red: sin board, sin salas, sin informes de errores.
   - Enlace al código fuente: nuestro repositorio.
   - Lo ideal es **proponer a Mathew que acepte un tercer tipo de edición genérico** (por ejemplo, una edición «alojada por terceros»). Así nuestro código vive en su repo y no hay nada que fusionar.
2. **Menús:** unas pocas condiciones nuevas en sus filas (`roomsAllowed`, `modesAllowed`, solo circuitos de la lista MDC). Son pocas líneas en `ui.js`, pero en el fichero que más cambia, así que también conviene proponérselas como opciones de edición. Si no las acepta, son pocos conflictos y fáciles.
3. **Aspecto:** **una hoja de estilos aparte** (`mdc.css`), cargada la última, que reescribe sus variables de color, pone Barlow Condensed y cambia el logo WEBFPV por el nuestro, con «basado en WebFPV». Solo hace falta una línea en `index.html`. No da conflictos; el riesgo es que cambie el nombre de alguna clase y la piel se rompa en silencio, así que hay que revisarla a ojo en cada actualización.

**Descartado:** rehacer los menús a nuestro estilo. Sería reescribir partes de `ui.js`, y cada versión suya sería una fusión a mano.

## Esfuerzo estimado (días de trabajo conmigo, aproximado)

| Pieza | Esfuerzo | Roce con sus versiones |
|---|---|---|
| Edición «mdc» (limpieza legal + sin red) | 0,5 a 1 día | Muy bajo si la acepta en su repo; bajo si no |
| Recorte de menús (sin Fly together, Maps and Tracks, puerta de modos; solo circuitos MDC) | 1 día | Bajo si acepta las opciones; medio si no |
| Piel MDC (colores, fuente, logo) | 1 a 2 días | Bajo, con revisión visual en cada versión |
| Nuestros parches (`?back=`, `?title=start`) | hecho | Ninguno si entran en el PR |
| Catalán (opcional) | 1 a 2 días con traducción automática y revisión | Bajo: fichero nuevo; lo nuevo sale en inglés hasta traducirlo |
| Alojarlo (estático, Cloudflare como la web) | 0,5 días | Ninguno |
| **Total** | **unos 4 a 6 días** | |

## Cómo se integran sus versiones

- **Ramas:**
  - `upstream` = WebFPV de Mathew;
  - `main` del compañero = fork MDC (circuito + formato v3);
  - nuestra edición encima, en su repo o en uno nuestro.
- **Cada cierto tiempo** (mejor por versión que por commit): `git fetch upstream` y `git merge`.
  - Los cambios del fork están casi todos en `scene.js`, que él toca unas 4 veces al mes.
  - Nuestra parte está en ficheros propios.
- **Comprobación tras cada fusión:**
  - que arranca y carga la biblioteca;
  - una captura del título y de la pausa (su `node scripts/shots.js` o el navegador);
  - que no sale ninguna petición fuera del dominio.
- **Lo que más facilita todo:** que Mathew acepte en su repo el formato v3 del compañero, las opciones de edición y nuestros dos parámetros. Entonces la edición MDC es casi solo configuración, la piel y el circuito.

## Para hablar con el compañero y con Mathew

- [ ] ¿Proponer el formato v3 y las opciones de edición a WebFPV?
- [ ] Permiso para el modelo Fractal65 (o usar otro whoop).
- [ ] Su modo ghost: ¿qué es y cuándo llega?
- [ ] Nuestro PR (`pr-volver-a-la-web/`) y «empezar en vuelo».

## Ramas (desde 2026-12-21)

- **`staging`** (por defecto): cada cambio terminado se fusiona aquí y se despliega en la dirección de pruebas.
- **`production`**: lo que se sirve al público. Solo entra por fusión desde `staging`, cuando se decide publicar.
- **Ramas cortas para cada cambio** (`piel-mdc`, `catalan`…): salen de `staging`, vuelven a ella y se borran.
- **`main`**: copia del WebFPV de Mathew (`upstream/main`). Cada versión suya entra por una rama corta
  (`git merge upstream/main`), se prueba y pasa a `staging`.
