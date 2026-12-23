/*
 * luz.js: quien viene de la maqueta de la web con las gafas trae en la mano una
 * de las bolas de los pads (?llum=0|1|2). Su luz tapa la carga y el título desde
 * la primera imagen; mdc.js pone debajo «Entrar en VR» cuando el circuito está
 * listo, y dentro la misma luz se apaga y deja ver la sala.
 *
 * Lo cargan mdc/load.html e index.html, como script normal y antes que nada.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */
(function () {
  /* Si el navegador deja seguir en las gafas al pasar de una web a otra, avisa así. De momento solo se anota (diario.js). */
  if (navigator.xr && navigator.xr.addEventListener) {
    navigator.xr.addEventListener('sessiongranted', function () {
      try { sessionStorage.setItem('mdc-concedida', location.pathname); } catch (e) { /* sin permiso para guardar */ }
    });
  }
  var k = new URLSearchParams(location.search).get('llum');
  var colores = ['#ff2a3a', '#3a6bff', '#ffd23a'];
  if (!colores[k]) {
    return;
  }
  var raiz = document.documentElement;
  raiz.classList.add('mdc-llum');
  raiz.style.setProperty('--llum', colores[k]);
  window.__llum = { k: Number(k), color: colores[k] };
}());
