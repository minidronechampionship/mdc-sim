/*
 * Edición MDC: pantallas que cambian de imagen.
 *
 * Una lámina es un solo archivo con los fotogramas en cuadrícula: se carga una vez y solo se mueve la ventana que se ve,
 * así que cuesta lo mismo que una imagen fija. Todas las pantallas con la misma lámina van a la vez, como en la
 * biblioteca, donde colgaban de la misma emisión.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */
import { quieto } from './neones.js';

const seguidos = (desde, n, seg) => Array.from({ length: n }, (_, i) => [desde + i, seg]);

/* La emisión de la final de Manresa (el directo del 12 de diciembre de 2026): logo, final E, cuadro, final B y general.
 * Las carreras van a su ritmo de verdad, un fotograma cada 0,7 s. El chat va tapado. */
export const LAMINAS = {
  'mdc/img/emision-final-manresa.jpg': {
    columnas: 4,
    filas: 5,
    turno: [[0, 0.5], [1, 2.5], ...seguidos(2, 8, 0.7), [10, 4], ...seguidos(11, 8, 0.7), [19, 5]],
  },
};

/* Qué fotograma toca a los `t` segundos: la secuencia vuelve a empezar al acabar. */
export function fotograma(lamina, t) {
  const total = lamina.turno.reduce((s, [, seg]) => s + seg, 0);
  let queda = ((t % total) + total) % total;
  for (const [n, seg] of lamina.turno) {
    if (queda < seg) {
      return n;
    }
    queda -= seg;
  }
  return lamina.turno[0][0];
}

/* Pone a cambiar la textura si su imagen es una lámina; si no, la deja como está. */
export function animaPantalla(url, tex) {
  const lamina = LAMINAS[url];
  if (!lamina) {
    return;
  }
  const { columnas, filas } = lamina;
  const orilla = 0.004;        // un pelo hacia dentro, para que de lejos no asome el fotograma de al lado
  tex.repeat.set((1 - 2 * orilla) / columnas, (1 - 2 * orilla) / filas);
  const pon = () => {
    const n = fotograma(lamina, quieto ? 1 : performance.now() / 1000);   // quieta, en el logo
    tex.offset.set(((n % columnas) + orilla) / columnas, 1 - (Math.floor(n / columnas) + 1 - orilla) / filas);
  };
  pon();
  if (!quieto) {
    setInterval(pon, 100);
  }
}
