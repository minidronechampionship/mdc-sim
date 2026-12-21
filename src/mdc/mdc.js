/*
 * mdc.js: lo que la edición MDC (Mini Drone Championship) cambia en los
 * menús, en un solo sitio y en un fichero propio, para que las versiones
 * nuevas de WebFPV se fusionen sin pelear con nuestros cambios.
 *
 * Fuera de la edición MDC no hace nada: mdcItems devuelve las filas tal cual.
 *
 * Cómo se engancha: ui.js pasa todas las filas de todas las pantallas por
 * items() -> stampIds(mdcItems(this.buildItems()), ...). Quitar una fila de
 * aquí la quita del título, de la pausa y de cualquier otra pantalla.
 *
 * This file is part of the MDC edition of WebFPV.
 *
 * It is free software: you can redistribute it and/or modify it under the
 * terms of the GNU General Public License as published by the Free Software
 * Foundation, either version 3 of the License, or (at your option) any later
 * version. It is distributed in the hope that it will be useful, but WITHOUT
 * ANY WARRANTY, without even the implied warranty of MERCHANTABILITY or
 * FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License for
 * more details: <https://www.gnu.org/licenses/>.
 */

import { MDC_EDITION } from '../steam/edition.js';

export { MDC_EDITION };

/*
 * Filas que la edición MDC no enseña, por su `action`:
 * - lo online: salas (Fly together), el board (Maps and Tracks, tiempos,
 *   publicar la vuelta), Patreon y socios;
 * - salir del circuito de la MDC: elegir pista, la siguiente pista, la
 *   puerta de modos (cinco pulgadas, freestyle, constructor) y volver al
 *   constructor;
 * - informar de un fallo, que va al board de WebFPV.
 */
export const MDC_HIDDEN_ACTIONS = new Set([
  'rooms', 'room-back',
  'leaderboard', 'seat-board', 'card-board', 'autopost', 'postrun',
  'support', 'partners',
  'courses', 'next-track', 'mode-gate',
  // el constructor (el circuito de la MDC se abre como si viniera de él)
  'editown', 'trackbuilder', 'mapbuilder',
  // informar de un fallo va al board de WebFPV
  'reportbug',
]);

export function mdcItems(rows) {
  if (!MDC_EDITION || !Array.isArray(rows)) {
    return rows;
  }
  return rows.filter((r) => !(r && MDC_HIDDEN_ACTIONS.has(r.action)));
}

/* La hoja de estilos de la edición (src/mdc/mdc.css), la última de la página
 * para que mande sobre las de WebFPV. */
if (MDC_EDITION && typeof document !== 'undefined') {
  document.documentElement.classList.add('mdc');
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./mdc.css', import.meta.url).href;
  document.head.append(link);
}
