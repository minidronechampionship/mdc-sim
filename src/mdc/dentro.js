/*
 * dentro.js: el simulador cargado DENTRO de la web de la MDC (un iframe suyo, en
 * su misma dirección), con las gafas ya abiertas por ella. Así se pasa de la
 * maqueta a la sala, y se vuelve, sin que las gafas se cierren: la sesión es
 * siempre la misma y solo cambia quién dibuja en ella.
 *
 * La web (public/vr.js) deja en su ventana `mdcPas`:
 *   avance(p)     por dónde va la carga, de 0 a 1
 *   lista(entra)  el simulador está cargado; entra(k) lo pone en marcha con la luz de la bola k
 *   presta()      le da la sesión y deja de dibujar
 *   vuelve(k)     la recupera, con la misma luz llenándolo todo
 *   falla(que)    no ha podido ser
 *   nota(que)     una línea para su diario (web de pruebas)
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
   * Ya cargado se queda parado, sin quitarle nada a la web, hasta que el visitante coge la bola. */
  var parado = false, cola = [], n = 0, turno = 0, trozo = 0;
  function da(cb) { return setTimeout(function () { cb(performance.now()); }, 16); }
  window.requestAnimationFrame = function (cb) {
    if (parado) { n -= 1; cola.push([n, cb]); return n; }
    return da(cb);
  };
  window.cancelAnimationFrame = function (id) {
    if (id < 0) { cola = cola.filter(function (c) { return c[0] !== id; }); } else { clearTimeout(id); }
  };
  window.mdcDentro = {
    pas: pas,
    entrando: false,
    suena: function (como) { setTimeout(function () { if (pas.nota) { pas.nota('sonido ' + como()); } }, 4000); },
    para: function () { parado = true; clearInterval(cuenta); },
    anda: function () { parado = false; cola.splice(0).forEach(function (c) { da(c[1]); }); },
    /* En medio de un trabajo largo: null para seguir, o una promesa si la web lleva demasiado sin dibujar. */
    respira: function (parte) {
      trozo = parte;
      if (performance.now() - turno < 10) { return null; }
      return new Promise(function (ok) { setTimeout(function () { turno = performance.now(); ok(); }, 0); });
    },
  };
  /* Por dónde va la carga, de 0 a 1: una cuarta parte es bajar el código; el resto, las etapas de Mathew. */
  var MODULOS = 190;
  var cuenta = setInterval(function () {
    var L = window.__loading, p = 0.25 * Math.min(1, performance.getEntriesByType('resource').length / MODULOS);
    if (L && L.index >= 0) {
      var e = L.stages[L.index], f = L.frac;
      if (e.id === 'world' && f < 0.4) { f = Math.max(f, 0.2 + 0.2 * trozo); }
      p += 0.75 * (L.base(L.index) + e.weight * f);
    }
    if (pas.avance) { pas.avance(Math.min(0.99, p)); }
  }, 60);
}());
