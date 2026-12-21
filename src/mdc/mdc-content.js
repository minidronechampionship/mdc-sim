/*
 * mdc-content.js: el perfil de contenido de la edición MDC (Mini Drone
 * Championship). Se mezcla sobre STEAM_CONTENT_DEFAULTS en
 * src/steam/edition.js, así que todo lo que aquí no se dice es como en la
 * edición Steam: sin red, música generada, sin logos de socios ni fotos en
 * los créditos, sin logo de Betaflight (el nombre sí, en palabras).
 *
 * No importa nada: edition.js lo lee al arrancar y src/mdc/mdc.js importa
 * edition.js, así no hay importaciones en círculo.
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

export const MDC_CONTENT = Object.freeze({
  edition: 'mdc',
  /* Caras y nombres de personas reales: ninguna. El permiso de Nick Burns es
   * para WebFPV, no para un fork (NOTICE). */
  likenesses: Object.freeze([]),
  /* Ni la estantería del board ni los circuitos de otras series. */
  boardShelf: false,
  racegowRooms: false,
  eventCourses: false,
  /* Dónde está el código de lo que se sirve, como pide la GPL. */
  sourceUrl: 'https://github.com/minidronechampionship/mdc-sim',
});
