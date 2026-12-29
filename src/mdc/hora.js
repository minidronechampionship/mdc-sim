/*
 * hora.js: de día o de noche, lo que eligió quien vuela. Vale para el vuelo libre, las rondas y la retransmisión. La noche
 * en sí está en noche.js, que solo se carga con su circuito.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */

/* Lo que se eligió la última vez, o de noche si la dirección lleva `?noche=1`. */
const CLAVE = 'webfpv.mdc.noche.v1';
export function nocheGuardada() {
  try {
    return new URLSearchParams(location.search).has('noche') || localStorage.getItem(CLAVE) === '1';
  } catch {
    return false; /* Sin almacenamiento: de día. */
  }
}
export function guardaNoche(si) {
  try {
    localStorage.setItem(CLAVE, si ? '1' : '0');
  } catch {
    /* Dura lo que la sesión. */
  }
}
