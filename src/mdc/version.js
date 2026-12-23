/*
 * version.js: la versión de la edición MDC y la base de WebFPV sobre la que
 * está hecha. Se cambia al pasar a production (ver mdc/CHANGELOG.md):
 * MDC_VERSION, MDC_RELEASED = false y, si se han traído cambios de Mathew,
 * WEBFPV_BASE con el commit de upstream/main fusionado y su etiqueta
 * webfpv-AAAA-MM-DD.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */

/* Versión de la edición: 1.x contenido, 1.x.y mejoras y arreglos. */
export const MDC_VERSION = '1.0.7';

/* false mientras la versión está en staging y aún no se ha publicado. */
export const MDC_RELEASED = false;

/* El commit de WebFPV (Mathew Harvey) del que parte esta versión. */
export const WEBFPV_BASE = Object.freeze({
  commit: '3ea9293',
  date: '2026-12-21',
  tag: 'webfpv-2026-12-21',
});

export const MDC_SOURCE = 'https://github.com/minidronechampionship/mdc-sim';
export const WEBFPV_SOURCE = 'https://github.com/Mathew-Harvey/WebFPVSimulator';

/* «MDC 1.0 · WebFPV 3ea9293», o «MDC 1.0 (en pruebas) · …» en staging. */
export function versionLine() {
  const v = `MDC ${MDC_VERSION}${MDC_RELEASED ? '' : ' (en pruebas)'}`;
  return `${v} · WebFPV ${WEBFPV_BASE.commit} (${WEBFPV_BASE.date})`;
}
