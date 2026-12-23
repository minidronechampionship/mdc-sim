/*
 * Edición MDC: las medidas de los soportes de salida (el dibujo, en piezas.js). Aparte y sin three, porque el circuito
 * (src/game/trackdoc.js) también se lee sin pantalla, en los tests.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */

/* Lo que levanta del suelo la base de los pads cuando son soportes con panel (build_track.js los pone a esa altura). */
export const ALTO_SOPORTE = 0.72;

/* Los paneles van casi planos: las medidas de un pad (startBlockDims) o de su apoyo (startBlockDeck) con 10 grados en vez
 * de los 28 de la rampa de WebFPV. Se calcula una vez, al montar el circuito. */
export const PLANO = 10 * Math.PI / 180;
export function casiPlano(d, largo = d.railLen) {
  return { ...d, tilt: PLANO, rise: largo * Math.tan(PLANO) };
}
