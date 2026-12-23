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

/*
 * El autoguardado ya analizado, mientras su texto no cambie. Al arrancar se
 * pedía siete u ocho veces (menús, fantasmas, sala) y cada una analizaba el
 * medio mega entero. Aquí no hay constructor de pistas: nadie edita lo que sale.
 */
const leidos = new Map();
const nuestros = new WeakMap();
export function circuito(clave, lee) {
  if (!MDC_EDITION) {
    return lee();
  }
  let texto;
  try {
    texto = localStorage.getItem(clave);
  } catch (e) {
    return lee();
  }
  const antes = leidos.get(clave);
  if (antes && antes.texto === texto) {
    return antes.sale;
  }
  const sale = lee();
  leidos.set(clave, { texto, sale });
  if (sale && sale.doc) {
    nuestros.set(sale.doc, null);
  }
  return sale;
}

/* La huella de su trazado, que es otra vuelta al medio mega. Solo la de los que salen de arriba. */
export function huellaDe(doc, calcula) {
  if (!doc || !nuestros.has(doc)) {
    return calcula();
  }
  if (nuestros.get(doc) === null) {
    nuestros.set(doc, calcula());
  }
  return nuestros.get(doc);
}
