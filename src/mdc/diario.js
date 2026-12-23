/*
 * diario.js: el diario de las gafas VR, SOLO en la web de pruebas (y en local
 * con ?diario). Sirve para saber en qué paso se queda la imagen cuando se
 * queda quieta en unas gafas de verdad. mdc.js no lo carga en ningún otro sitio.
 *
 * Qué manda, y solo desde que se entra en las gafas: los pasos de la entrada,
 * el estado del dibujo dos veces por segundo, los errores de la página, los
 * ajustes de imagen y qué navegador y gráfica son. Nada del piloto: ni
 * nombre, ni tiempos, ni mandos. El identificador se inventa en cada carga.
 *
 * Lo manda un hilo aparte (diario-hilo.js), que también avisa cuando la
 * página deja de dar señales: es el único que puede contarlo.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */

const CADA_MS = 500;
/* Al salir de las gafas sigue un poco, por si lo interesante es la salida. */
const COLA_MS = 3000;

export function abrirDiario() {
  const hilo = new Worker(new URL('./diario-hilo.js', import.meta.url));
  const id = Math.random().toString(36).slice(2, 8);
  const t0 = performance.now();
  let hasta = 0;
  let reloj = 0;
  const manda = (que, dato) => hilo.postMessage({ t: Math.round(performance.now() - t0), que, dato });

  function estado() {
    const s = window.__gogglesState ? window.__gogglesState() : {};
    const a = window.__auto ? window.__auto() : { gate: {} };
    return { ...s, gpuMs: Math.round(a.gate.gpuMs || 0), skipped: a.gate.skipped, factor: a.factor };
  }

  function late() {
    /* Primero si sigue en las gafas: tras un atasco largo el plazo ya ha
     * pasado, y es justo cuando interesa seguir contando. */
    const s = estado();
    if (s.up || s.starting) {
      hasta = performance.now() + COLA_MS;
    }
    if (performance.now() > hasta) {
      clearInterval(reloj);
      reloj = 0;
      manda('fin');
      return;
    }
    manda('estado', s);
  }

  window.__gogglesNote = (paso) => {
    hasta = performance.now() + COLA_MS;
    if (reloj === 0) {
      const u = window.__ui.settings;
      const gl = document.createElement('canvas').getContext('webgl2');
      const info = gl && gl.getExtension('WEBGL_debug_renderer_info');
      hilo.postMessage({ abre: id });
      manda('ajustes', {
        modo: u.vrMode,
        res: u.vrSharp,
        graficos: u.graphics,
        auto: u.graphicsAuto,
        sinSombras: u.shadowsOff,
        ritmo: u.pacing,
        escala: u.renderScale,
        cabeza: u.vrHead,
        concedida: sessionStorage.getItem('mdc-concedida') || '',
        dpr: window.devicePixelRatio,
        navegador: navigator.userAgent,
        gpu: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '',
      });
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      reloj = setInterval(late, CADA_MS);
    }
    manda('paso', paso);
  };
  const fallo = (texto) => {
    if (reloj !== 0) {
      manda('error', String(texto).slice(0, 600));
    }
  };
  window.addEventListener('error', (e) => fallo(`${e.message} ${(e.error && e.error.stack) || ''}`));
  window.addEventListener('unhandledrejection', (e) => fallo(`promesa: ${(e.reason && (e.reason.stack || e.reason.message)) || e.reason}`));
  document.addEventListener('webglcontextlost', () => fallo('contexto WebGL perdido'), true);
}
