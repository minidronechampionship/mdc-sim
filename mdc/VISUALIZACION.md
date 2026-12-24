# Pantalla o VR: qué se le ofrece a cada uno, cuándo, y qué se recuerda

Léelo antes de tocar el botón «VR», las opciones de VR, la detección de gafas o lo que se guarda de ellas. Cómo se pasan la
sesión de las gafas la web y el simulador está en `WEB.md`; aquí, lo que ve y decide el visitante. Vale desde la 1.0.7.

## Las tres reglas

1. **La VR nunca se abre sola.** O se pulsa un botón que la nombra, o se ha elegido antes un modo VR en las opciones.
2. **Las opciones de VR dicen qué pasa al volar.** El botón «VR» la abre en ese momento, y solo para esa vez.
3. **Se ofrece lo que el navegador dice que puede hacer**, no lo que creemos que es el aparato. Saber que es un teléfono solo
   cambia lo que se recuerda.

## Qué se identifica, y qué se ofrece

Se pregunta al navegador (`navigator.xr.isSessionSupported`) y, si dice que sí, se mira si es un teléfono o una tableta Android
(`mdcTelefono`, en `src/mdc/mdc.js`).

| Aparato | En la web | En el simulador | ¿Recuerda el modo VR de las opciones? |
|---|---|---|---|
| Ordenador sin gafas | sin botón | solo pantalla: ni botón «VR» ni opciones de VR | no aplica |
| Ordenador con gafas conectadas | botón de gafas | botón «VR» y opciones de VR | sí |
| Quest, Pico, Wolvic, Android XR | botón de gafas | botón «VR» y opciones de VR | sí |
| Teléfono o tableta Android con VR (Cardboard) | botón de gafas | botón «VR» y opciones de VR | **no**: al cargar empieza en «Web» |
| Teléfono sin WebXR (iPhone, por ejemplo) | sin botón | solo pantalla | no aplica |
| Android que no dice qué es | botón de gafas, si hay VR | botón «VR» y opciones de VR | sí: ante la duda, como unas gafas |

- **Chrome en Android dice que hay VR en cualquier teléfono**, tenga o no Cardboard. Por eso no basta con preguntar si hay VR.
- La web pide realidad mixta (`immersive-ar`) si la hay, y si no, VR. En un teléfono con realidad aumentada eso debería ser la
  maqueta sobre la cámara, no Cardboard: **no se ha visto en un teléfono de verdad**. El simulador pide siempre `immersive-vr`.
- La web se entera de unas gafas que se conectan con la página abierta (`devicechange`). El simulador pregunta una vez, al
  cargar: hay que recargarlo.
- Un teléfono con «Versión para ordenador» puede no reconocerse como teléfono, y entonces recuerda el modo.

## Los momentos en que se puede elegir

```
LA WEB  (minidronechampionship.com)
 ├─ botón de gafas de la portada ──► la web en las gafas
 │      └─ «Vola-hi» → maqueta → coger una bola ──► simulador en VR, sin quitarse las gafas   [solo esa vez]
 │             └─ «Sortir i tornar a la web» ──► la web, aún en las gafas
 └─ «Vola-hi» en pantalla ──► simulador en pantalla

EL SIMULADOR  (sim.minidronechampionship.com)
 título ─┬─ «Volar» ──► manda el modo de las opciones:   Web → pantalla
         │                                               FPV, FPV 3D, VR → se abren las gafas
         ├─ botón «VR» ──► gafas ya, con el menú dentro  [solo esa vez]
         └─ Configuración → Opciones VR → Modo de visión: Web · FPV · FPV 3D · VR
 pausa ──┬─ «Continuar» y «Reiniciar»: como «Volar»
         └─ botón «VR»: como en el título
 dentro de las gafas: menú propio; «Salir de VR» vuelve al navegador, en pausa si se estaba volando
```

| Modo | Qué se ve |
|---|---|
| Web | La ventana del navegador |
| FPV | Una pantalla plana delante de los ojos, como unas gafas FPV |
| FPV 3D | La misma, con una imagen para cada ojo |
| VR | Dentro de la sala, con el circuito alrededor |

- **El botón «VR» usa el modo elegido** si es FPV, FPV 3D o VR. Con «Web», entra en VR.
- **Llegar de la web en las gafas entra siempre en modo VR**, aunque en las opciones haya otro: se sigue de pie en la sala.
- **Dentro de las gafas no se ofrece «Web»** en el modo de visión: al pasar por él se cerraban. Para salir está «Salir de VR».
- El navegador solo da las gafas tras una pulsación. Si el circuito tarda en construirse y la pulsación caduca, se queda en
  pausa y «Continuar» las abre.

## Qué se recuerda

Los ajustes se guardan en `localStorage`, clave `webfpv.settings.v3`: por navegador y aparato, sin cuenta.

| Qué | Al salir de la VR | Al recargar o volver otro día |
|---|---|---|
| Modo elegido en las opciones, en gafas u ordenador | se mantiene | se mantiene |
| Modo elegido en las opciones, en un teléfono o tableta Android | se mantiene | **vuelve a «Web»** |
| VR abierta con el botón, o llegando de la web | vuelve el modo de las opciones | nunca se guardó |
| Otro modo elegido estando dentro | se queda, como elegido en las opciones | como las dos primeras filas |
| Forma de la pantalla, resolución, mandos VR, modo fácil y seguir la cabeza | se mantiene | se mantiene, también en teléfonos |
| Que se estaba en las gafas | – | no: siempre se empieza en pantalla |

- **Cerrar la página con las gafas puestas** no deja la VR guardada: el modo prestado no llega a `localStorage`.
- **Cambiar los gráficos dentro** pide reiniciar. Viniendo de la web, se vuelve a entrar solo y en el mismo modo
  (`sessionStorage`, `mdc.reinicia`). En el simulador suelto se cierran las gafas, y se entra otra vez con «VR».
- **Desde la web se usan los mismos ajustes** que en sim.…: los pasa `mdc/puente.html` (ver `WEB.md`).
- **Restos de antes de la 1.0.7:** el botón dejaba «VR» guardado. En unas gafas u ordenador no se puede saber si fue el botón o
  el visitante, así que se respeta; se quita poniendo «Web» una vez. En los teléfonos se borra solo.

## Dónde está en el código

| Qué | Dónde |
|---|---|
| Preguntar si hay gafas y olvidar el modo en teléfonos | `src/main.js`, `goggles.supported()` |
| Reconocer un teléfono o tableta | `mdcTelefono`, en `src/mdc/mdc.js` |
| «Solo esa vez» | `mdcUnaVez`, `mdcAcabaLaVez` y `mdcParaGuardar`, en `src/mdc/mdc.js`; `saveSettings`, en `src/ui/ui.js` |
| Abrir las gafas al volar | `wearGoggles`, en `src/main.js` |
| Pantalla «Opciones VR» | `src/ui/ui.js` (de Mathew), y `mdcItems` para lo nuestro |
| En la web: botón y clase de sesión | `public/index.html` (`vrBtn`) y `public/vr.js` (`headset`) |

## Si cambias algo de esto

- Prueba los tres casos: teléfono, gafas y ordenador. Lo que arregla uno puede romper otro.
- `node mdc/tests/funcional.mjs --solo=telefono,movil,prestada,gafas`: quién es un teléfono, el recorrido del móvil y de unas
  Quest, la llegada desde la web y el menú de dentro. Las gafas y los teléfonos son simulados: antes de publicar, uno de cada.
- Pon al día las tablas de aquí en el mismo commit.
