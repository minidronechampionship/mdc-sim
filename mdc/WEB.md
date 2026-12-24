# La web y el simulador: cómo se relacionan

La MDC tiene dos webs, en dos repositorios. Léelo antes de cambiar nada de lo que comparten: lo que se toca en una puede
romper la otra sin que ningún test de su repositorio lo note.

| | La web | El simulador |
|---|---|---|
| Qué es | La web del campeonato: portada, menú, calendario… | WebFPV de Mathew Harvey en su edición MDC |
| Repositorio | `minidronechampionship-web` (privado) | `mdc-sim` (público, GPLv3 o posterior) |
| Producción | https://minidronechampionship.com (y `www.`) | https://sim.minidronechampionship.com |
| Pruebas | https://staging.minidronechampionship.com | https://sim-staging.minidronechampionship.com |
| Se publica | con `wrangler deploy`, a mano | con un push a `production_deploy` / `staging_deploy` |

Pruebas habla siempre con pruebas, y producción con producción: la web cambia `sim.` por `sim-staging.` ella sola
(`public/data.js`) si está en `staging.` o en local.

No comparten código. Se hablan por **cuatro sitios**: la dirección (parámetros), `/sim/`, la sesión de las gafas y los datos
del piloto.

## Los dos caminos de «Vola-hi»

Qué se le ofrece a cada aparato, y qué se recuerda para la próxima vez: `VISUALIZACION.md`.

**Con pantalla (ordenador, móvil).** Son dos páginas, una detrás de otra:

```
web: menú → sección FPV sim → «Vola-hi» → la cámara entra en la maqueta
   → navega a  sim.…/mdc/load.html?title=start&lang=ca&back=…&backLabel=…
simulador: carga el circuito, título con la vista de los pads … se vuela …
   → fila «Sortir i tornar a la web» → navega a `back`  (…/?menu&from=sim)
web: hace la transición al revés y deja el menú en «FPV sim»
```

**Con gafas (VR o realidad mixta).** Cambiar de página cerraría las gafas, así que la página no cambia: la web carga el
simulador dentro de sí misma, en un marco oculto, y se pasan la sesión.

```
web (dibuja ella)                                 simulador (marco oculto en /sim/)
«Vola-hi»: sale la maqueta, apagada
   ├─ pide los datos del piloto ────────────────► sim.…/mdc/puente.html
   └─ abre el marco  /sim/mdc/load.html ────────► empieza a cargar
la maqueta se enciende, 0 a 100 %  ◄── avance(p) ─┤
crece hasta rodear al visitante    ◄── lista(entra)┘  y se queda parado, esperando
se coge una bola: su luz lo llena todo
   └─ entra(k) ─────────────────────────────────► presta(): recibe la sesión
deja de dibujar                                   dibuja él: menú, vuelo…
                                                  «Sortir»: la luz lo llena todo
vuelve a dibujar, menú             ◄── vuelve(k) ─┘
```

La luz de la bola tapa el cambio de manos: las dos webs la pintan del mismo color exacto.

**Si algo falla** (no carga, no es la versión que toca, no responde el puente), la web lo descarta y hace lo de siempre: cierra
las gafas y navega a sim.…, con `&llum=` para que siga la misma luz. Ese camino tiene que seguir funcionando.

## 1. Los parámetros de la dirección

La web los pone (`simLinks`, `simGo` en `public/index.html`); el simulador los lee.

| Hacia el simulador | Qué hace |
|---|---|
| `title=start` | El título enseña la vista desde los pads, donde acaba la transición de la web |
| `lang=ca\|es\|en` | El idioma en el que está la web |
| `back=<url>`, `backLabel=<texto>` | La fila para salir y volver |
| `llum=0\|1\|2` | Llega con la luz de una bola: roja, azul, amarilla. Solo al salir de las gafas |

| Hacia la web | Qué hace |
|---|---|
| `menu` | Abre directamente el menú |
| `from=sim` | Viene del simulador: hace la transición de vuelta |

## 2. `/sim/`: el simulador en la dirección de la web

Una sesión de gafas solo se puede prestar entre páginas de la **misma dirección**. Por eso `minidronechampionship.com/sim/…`
es el simulador.

- Lo sirve el Worker del simulador, no el de la web: las rutas están en `mdc/deploy/wrangler.jsonc`, y `deploy.sh` publica
  los archivos dos veces, en `/` y en `/sim/`. Al publicar el simulador cambian los dos sitios a la vez.
- Son archivos estáticos, que Cloudflare no cuenta. **No hacerlos pasar por el Worker de la web**: son unas 200 peticiones por
  viaje, y si se agota el límite diario del plan gratuito (100.000) deja de responder también la portada.
- El service worker de la web (`public/sw.js`) no toca `/sim/`, y los buscadores tampoco lo indexan.
- La web no puede tener nada suyo en `/sim/`.

## 3. El préstamo de la sesión: `window.mdcPas`

La web lo deja en su ventana antes de abrir el marco (`nestLoad`, en `public/vr.js`). Si al arrancar el simulador lo encuentra en
la ventana de encima, sabe que va dentro (`src/mdc/dentro.js` crea `window.mdcDentro`). Si no, es una página normal.

| El simulador llama a | Para |
|---|---|
| `avance(p)` | Decir por dónde va la carga, de 0 a 1. De ahí salen la maqueta y su porcentaje |
| `lista(entra)` | Ya está cargado. La web llamará a `entra(k)` cuando se coja la bola `k` |
| `presta()` | Recibir la sesión. La web deja de dibujar |
| `vuelve(k, reinicia)` | Devolverla, con la luz `k` llenándolo todo. Con `reinicia` (gráficos cambiados), la web lo vuelve a cargar en la maqueta y entra sola, con la misma bola |
| `falla(que)` | No ha podido ser: la web sigue por el camino de siempre |
| `nota(que)` | Una línea para el diario de la web de pruebas |

Lo que hay que saber antes de tocarlo:

- **Comparten un solo hilo.** Un trabajo largo del simulador al cargar para la imagen de la web. Por eso la maqueta no se mueve
  hasta el 100 %, y la sala se construye a trozos (`mdcDentro.respira`).
- **Con las gafas abiertas el navegador no da `requestAnimationFrame` a las páginas.** `dentro.js` pone un reloj propio.
- **Dentro no hay clics.** Lo que espere un gesto en la página (el sonido, por ejemplo) hay que arrancarlo al entrar.
- La web pide la sesión sin «layers»: con ellas no se puede prestar.
- La sesión es de la web. El simulador la suelta (`release()` en `src/xr/goggles.js`), nunca la cierra.

## 4. Los datos del piloto: `mdc/puente.html`

El navegador guarda los datos (`localStorage`) por dirección, así que en `/sim/` el piloto entraría como nuevo. **Mandan siempre los
de sim.…**; los de la dirección de la web son una copia.

1. Antes de cargar el simulador, la web abre `sim.…/mdc/puente.html` en un marco oculto, pide los datos y los copia (`simData`).
2. Mientras se vuela, cada cambio que guarda el simulador se pasa al puente al momento.
3. Si el puente no responde, no se carga dentro: mejor el camino de siempre que volar con unos datos que se perderían.

Van con `postMessage`: `listo`, `pide`, `datos` y `pon`. El puente solo contesta a la web de la MDC (comprueba el origen) y solo
comparte las claves que empiezan por `webfpv`, menos el circuito, que `load.html` pone cada vez. **Una clave nueva con otro
nombre no se compartiría**: hay que añadirla a su filtro.

## Lo que está repetido en los dos sitios

| Qué | En la web | En el simulador |
|---|---|---|
| El circuito (la maqueta) | `public/menu/sim/manresa-2026.json` | `mdc/mdc-2026-final-manresa.json` |
| Los tres colores de las bolas y su luz | `index.html` (`.trip-fade.llum`) y `vr.js` | `src/mdc/luz.js`, `luz.css`, `bolas.js` |
| Dónde se está de pie: 0,9 m detrás de los pads, ojos a 1,6 m | `vr.js` (`BEHIND`, `EYE`) | `src/mdc/mdc.js` (`mdcGafasPie`) |

Si cambia uno y no el otro, se nota un salto al pasar.

## Si cambias…

| Cambias | Mira también |
|---|---|
| El circuito | Copiar el JSON a la web, y publicarla |
| Los pads, las bolas o la vista del título | La tabla anterior |
| Una clave de `localStorage` | El filtro de `mdc/puente.html` |
| `mdcPas` o los mensajes del puente | Los dos lados, sin romper al otro: se publican por separado |
| `mdc/load.html` o sus parámetros | `simLinks` en la web |
| El dominio o las rutas | `mdc/deploy/wrangler.jsonc`, `mdc/puente.html` y `public/data.js` |

## Publicar

1. **Primero el simulador, después la web.** Una web nueva con un simulador viejo sigue funcionando, pero por el camino de siempre.
   El paso sin cerrar las gafas necesita el simulador 1.0.5 y la web 1.5.1, o posteriores.
2. Antes, en las dos webs de pruebas, y con unas gafas de verdad si se ha tocado algo de este documento.
3. Después de publicar el simulador, entrar también desde la web: es el mismo, pero por `/sim/`.

Cómo se publica el simulador: `PROCEDIMIENTOS.md`. La web la publica la MDC.

## Probar

- **Con pantalla:** el simulador con `python -m http.server 8766` (`GUIA.md`, «Probar en local»). En local, la web enlaza con el de
  pruebas.
- **Con gafas:** hace falta `/sim/` en la misma dirección que la web, así que lo normal es usar las webs de pruebas.
- **Diario de las gafas**, solo en pruebas: entrada, tiempo de carga, parones, préstamo y sonido. Desde el repositorio de la web:
  `npx wrangler tail minidronechampionship-staging`.
