/*
 * diario-hilo.js: el hilo que manda el diario de las gafas (ver diario.js).
 * Junta lo que le llega, lo envía cada segundo a la web de pruebas y, si la
 * página calla más de CALLA_MS, lo dice con lo último que supo de ella.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */

const CALLA_MS = 1500;
let id = '';
let cola = [];
let ultimo = 0;
let calla = false;
let previo = null;
let abierto = false;

self.onmessage = ({ data }) => {
  const ahora = performance.now();
  if (data.abre) {
    id = data.abre;
    abierto = true;
    ultimo = ahora;
    return;
  }
  if (calla) {
    cola.push({ t: data.t, que: 'vuelve', dato: Math.round(ahora - ultimo) });
    calla = false;
  }
  ultimo = ahora;
  previo = data;
  cola.push(data);
  if (data.que === 'fin') {
    abierto = false;
  }
};

setInterval(() => {
  if (abierto && !calla && performance.now() - ultimo > CALLA_MS) {
    calla = true;
    cola.push({ que: 'callada', dato: { desde: previo && previo.t, ultimo: previo } });
  }
  if (cola.length === 0) {
    return;
  }
  const lote = cola.splice(0, 20);
  fetch('/mdc/diario', { method: 'POST', body: JSON.stringify({ id, lote }) }).catch(() => {});
}, 1000);
