/*
 * circuito.js: el circuito de Manresa que guarda el navegador, al día.
 *
 * mdc/load.html lo deja cada vez en el asiento de autoguardado de whoop. Quien entra directamente a index.html (una
 * pestaña de otro día, un marcador) volaba el de la última vez, con el código nuevo: mapa viejo y materiales nuevos.
 * Si el guardado es el nuestro y es anterior al publicado, se cambia aquí, antes de que nadie lo lea. Por eso la
 * petición es síncrona; solo la hace quien lo tiene viejo, y una vez por versión. Si falla, se vuela con el que hay.
 * Uno retocado en el editor después de publicarse tiene la fecha más nueva y se respeta.
 *
 * Lo carga index.html, como script normal. SELLO lo escribe mdc/tools/regenerar.cjs: no tocarlo a mano.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */
(function () {
  var SELLO = '2026-12-29T15:32:02Z';
  var ASIENTO = 'webfpv.trackbuilder.autosave.micro.v1';
  try {
    var guardado = JSON.parse(localStorage.getItem(ASIENTO) || 'null');
    if (!guardado || guardado.id !== 'trk-mdc26r5a' || !(guardado.modifiedUtc < SELLO)) {
      return;
    }
    var pide = new XMLHttpRequest();
    pide.open('GET', new URL('../../mdc/mdc-2026-final-manresa.json', document.currentScript.src).href, false);
    pide.send();
    if (pide.status === 200 && JSON.parse(pide.responseText).modifiedUtc > guardado.modifiedUtc) {
      localStorage.setItem(ASIENTO, pide.responseText);
    }
  } catch (e) {
    console.warn('[mdc] circuito sin renovar', e);
  }
}());
