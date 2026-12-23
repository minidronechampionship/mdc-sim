/*
 * asiento.js: recuerda el resumen del circuito montado mientras no cambie nada
 * de lo que sale. activeCourseSummary() lo saca del autoguardado, y el de la
 * final de Manresa pesa medio mega: analizarlo entero cada vez que se pinta el
 * menú paraba la página un buen rato, y en unas gafas que se están abriendo
 * eso las deja congeladas.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */
import { MDC_EDITION } from '../steam/edition.js';

/* Los ajustes cambian con cada fila y el resumen no los lee; qué asiento es lo dice `cual`. */
const AJUSTES = /^webfpv\.settings/;
let huella = null;
let ultimo = null;

function mira(cual) {
  const partes = [cual];
  for (let i = 0; i < localStorage.length; i += 1) {
    const k = localStorage.key(i);
    if (!AJUSTES.test(k)) {
      partes.push(k, localStorage.getItem(k));
    }
  }
  return partes;
}

/* `calcula` es la función de Mathew; `cual`, la clave del asiento que leería. */
export function asiento(cual, calcula) {
  if (!MDC_EDITION) {
    return calcula();
  }
  let ahora;
  try {
    ahora = mira(cual);
  } catch (e) {
    return calcula();
  }
  if (!huella || huella.length !== ahora.length || ahora.some((v, i) => v !== huella[i])) {
    ultimo = calcula();
    huella = ahora;
  }
  return ultimo;
}
