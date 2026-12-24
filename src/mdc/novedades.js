/*
 * novedades.js: la pantalla «Novedades», lo que ha cambiado contado a quien
 * vuela. Los textos están en mdc/novedades.json (catalán, castellano e
 * inglés; en cualquier otro idioma, en inglés) y la web de la MDC lee el
 * mismo fichero. Lo técnico va en mdc/CHANGELOG.md. Qué se cuenta y qué no:
 * mdc/PROCEDIMIENTOS.md, «Novedades para el público».
 *
 * Se piden al abrir la pantalla, no al cargar.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */
import { currentLanguage } from '../i18n/i18n.js';

const TEXTOS = {
  ca: { titulo: 'Novetats', nota: 'Què ha canviat al simulador.', falla: "Ara no es poden llegir les novetats. Torna-ho a provar d'aquí a una estona." },
  es: { titulo: 'Novedades', nota: 'Qué ha cambiado en el simulador.', falla: 'Ahora no se pueden leer las novedades. Vuelve a probar en un rato.' },
  en: { titulo: 'What’s new', nota: 'What has changed in the simulator.', falla: 'The news cannot be read right now. Try again in a while.' },
};
const idioma = () => (TEXTOS[currentLanguage()] ? currentLanguage() : 'en');

export const novedadesTexto = (clave) => TEXTOS[idioma()][clave];

const nodo = (tag, clase, texto) => {
  const n = document.createElement(tag);
  if (clase) {
    n.className = clase;
  }
  n.textContent = texto;
  return n;
};

/* Pinta la lista en `host`. Todo entra como texto, nunca como HTML. */
export async function novedadesPinta(host) {
  const l = idioma();
  try {
    const r = await fetch(new URL('../../mdc/novedades.json', import.meta.url), { cache: 'no-cache' });
    if (!r.ok) {
      throw new Error(`HTTP ${r.status}`);
    }
    const bloques = (await r.json()).map((n) => {
      const b = nodo('section', 'credit-block mdc-novedad', '');
      const k = nodo('div', 'credit-kicker', '');
      const dia = new Date(`${n.fecha}T12:00:00Z`).toLocaleDateString(l, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
      k.append(nodo('span', '', `${n.v} · ${dia}`));
      b.append(k, nodo('h3', '', n[l].t), ...n[l].l.map((x) => nodo('p', '', x)));
      return b;
    });
    host.replaceChildren(...bloques);
  } catch (e) {
    host.replaceChildren(nodo('p', 'mdc-novedad', novedadesTexto('falla')));
  }
}
