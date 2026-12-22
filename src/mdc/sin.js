/*
 * sin.js: apaga piezas del simulador para saber cuál deja colgadas unas gafas
 * VR al entrar. SOLO en la web de pruebas o en local, y solo si la dirección
 * lleva ?sin=mandos,sonido,… (las opciones salen en mdc/pruebas-gafas.html).
 * Es provisional: cuando se encuentre la culpable, este fichero se borra.
 *
 *   mandos    no consulta los mandos del navegador (los de VR van aparte)
 *   sonido    ni música ni motores
 *   pantalla  no pide que la pantalla siga encendida, ni pantalla completa
 *   capa      la imagen de las gafas con las opciones de serie del navegador
 *   vallas    no pregunta a la gráfica si ha terminado cada fotograma
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */

const enPruebas = typeof window !== 'undefined' && window.location
  && (window.location.hostname.startsWith('sim-staging.') || /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname));
export const SIN = enPruebas
  ? (new URLSearchParams(window.location.search).get('sin') || '').split(',').filter(Boolean) : [];

const APAGA = {
  mandos() {
    navigator.getGamepads = () => [];
  },
  sonido() {
    const Serie = window.AudioContext;
    window.AudioContext = class extends Serie {
      constructor(...a) {
        super(...a);
        super.suspend();
      }

      resume() { return Promise.resolve(); }
    };
    HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('apagado', 'NotAllowedError'));
  },
  pantalla() {
    if (navigator.wakeLock) {
      navigator.wakeLock.request = () => Promise.reject(new DOMException('apagado', 'NotAllowedError'));
    }
    Element.prototype.requestFullscreen = undefined;
  },
  capa() {
    const Serie = window.XRWebGLLayer;
    if (Serie) {
      window.XRWebGLLayer = class extends Serie {
        constructor(sesion, gl) { super(sesion, gl); }

        get fixedFoveation() { return null; }

        set fixedFoveation(v) { /* de serie */ }
      };
      window.XRWebGLLayer.getNativeFramebufferScaleFactor = undefined;
    }
  },
  vallas() {
    WebGL2RenderingContext.prototype.fenceSync = undefined;
  },
};
for (const que of SIN) {
  if (APAGA[que]) {
    APAGA[que]();
  }
}
