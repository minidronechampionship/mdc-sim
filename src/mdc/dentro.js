/*
 * dentro.js: el simulador cargado DENTRO de la web de la MDC (un iframe suyo, en
 * su misma dirección), con las gafas ya abiertas por ella. Así se pasa de la
 * maqueta a la sala, y se vuelve, sin que las gafas se cierren: la sesión es
 * siempre la misma y solo cambia quién dibuja en ella.
 *
 * La web (public/vr.js) deja en su ventana `mdcPas`:
 *   lista(entra)  el simulador está cargado; entra(k) lo pone en marcha con la luz de la bola k
 *   presta()      le da la sesión y deja de dibujar
 *   vuelve(k)     la recupera, con la misma luz llenándolo todo
 *   falla(que)    no ha podido ser
 *
 * Lo cargan mdc/load.html e index.html, como script normal y antes que nada.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */
(function () {
  var pas = null;
  try { pas = window.parent !== window && window.parent.mdcPas; } catch (e) { /* dentro de una web de otro */ }
  if (!pas) {
    return;
  }
  /* Con unas gafas abiertas, el navegador no da imágenes a las páginas: el simulador se carga con un reloj propio.
   * `cada`: ms entre una y otra. Seguido mientras carga; luego, casi parado, para no quitarle gráfica a la web. */
  window.mdcDentro = { pas: pas, cada: 16, entrando: false };
  window.requestAnimationFrame = function (cb) {
    return setTimeout(function () { cb(performance.now()); }, window.mdcDentro.cada);
  };
  window.cancelAnimationFrame = function (id) { clearTimeout(id); };
}());
