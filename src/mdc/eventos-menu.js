/*
 * eventos-menu.js: la fila «Prueba» del título, donde el piloto elige qué
 * prueba del campeonato vuela (src/mdc/eventos.js dice qué es una prueba).
 *
 * Es una fila de lista, como las de Configuración: se abre y se elige. Elegir
 * otra prueba trae su circuito, lo sienta y avisa al simulador de que sus
 * ajustes han cambiado (ui.onSettings); main.js ve que el mundo construido ya
 * no es el del asiento y lo rehace, por el mismo camino por el que WebFPV
 * cambia de circuito. Con el mundo vienen sus vueltas, sus fantasmas y sus
 * rondas, que el documento nombra. Los tiempos se guardan por circuito, como
 * siempre: cada documento tiene su propio id.
 *
 * La elección queda guardada (EVENTO_CLAVE) y mdc/load.html la respeta en la
 * próxima visita. La fila solo enseña las pruebas cuyo circuito está: al
 * arrancar se pregunta por cada uno, y el que no existe no sale.
 *
 * Cómo entra: mdcItems (src/mdc/mdc.js) la pone en el título, fuera de las
 * gafas, detrás de «Volar».
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */

import { MDC_EDITION } from '../steam/edition.js';
import { currentLanguage } from '../i18n/i18n.js';
import { rondaTexto } from './rondas.js';
import {
  eligeEvento, eventoPorId, eventosDeLaSesion, hayEvento, sientaEvento, traeEventos,
} from './eventos.js';

let eventos = null;          /* { lista, defecto }, cuando se sabe */
let actual = '';             /* el id de la prueba que se vuela */
const faltan = new Set();    /* los ids cuyo circuito no está */
let cargando = '';           /* el id de la que se está trayendo */
let fallo = '';              /* el id de la última que no se pudo traer */

function adopta(lista) {
  eventos = lista;
  actual = eligeEvento(eventos).id;
  for (const e of eventos.lista) {
    if (e.id !== actual) {
      hayEvento(e).then((si) => {
        if (!si) {
          faltan.add(e.id);
        }
      });
    }
  }
}

if (MDC_EDITION && typeof window !== 'undefined') {
  const dejada = eventosDeLaSesion();
  if (dejada) {
    adopta(dejada);
  } else {
    /* Abierto sin pasar por load.html: la fila sale en cuanto llega la lista. */
    traeEventos().then(adopta);
  }
}

const idioma = () => (['es', 'ca'].includes(currentLanguage()) ? currentLanguage() : 'en');
const dicho = (t) => (t ? t[idioma()] : '');

/* «12 de diciembre de 2026», como se escribe en el idioma del simulador. */
function fecha(iso) {
  if (!iso) {
    return '';
  }
  try {
    const [a, m, d] = iso.split('-').map(Number);
    return new Date(Date.UTC(a, m - 1, d, 12)).toLocaleDateString(idioma() === 'en' ? 'en-GB' : idioma(), {
      day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
    });
  } catch (e) {
    return iso;
  }
}

/* Trae la prueba y la sienta; el mundo lo rehace main.js. Si no llega, no cambia nada. */
async function cambia(id, ui) {
  const e = eventoPorId(eventos, id);
  if (!e || id === actual || cargando) {
    return;
  }
  /* ui.pick, que es quien llama, vuelve a pintar el menú al volver de aquí. */
  cargando = id;
  fallo = '';
  try {
    await sientaEvento(e);
    actual = id;
  } catch (err) {
    fallo = id;
    faltan.add(id);
  }
  cargando = '';
  if (!fallo) {
    /* El título lo pinta el cambio de mundo, con la prueba nueva en la fila. */
    ui.onSettings(ui.settings);
  } else if (ui.screen === 'title') {
    ui.renderMenu();
  }
}

/* La fila, o null mientras no hay lista. El id es fijo para que sea el mismo
 * en los tres idiomas (mdc/tests/pantallas.json). */
export function eventoFila(ui) {
  if (!MDC_EDITION || !eventos || !ui) {
    return null;
  }
  const e = eventoPorId(eventos, actual);
  if (!e) {
    return null;
  }
  const lista = eventos.lista.filter((x) => x.id === actual || !faltan.has(x.id));
  const donde = [dicho(e.venue), fecha(e.date)].filter(Boolean).join(', ');
  const nota = [
    fallo && eventoPorId(eventos, fallo) ? rondaTexto('eventFailed', dicho(eventoPorId(eventos, fallo).title)) : '',
    donde ? `${donde}.` : '',
    e.laps ? rondaTexto(e.laps === 1 ? 'eventLaps1' : 'eventLapsN', e.laps) : '',
    dicho(e.note),
    rondaTexto(lista.length > 1 ? 'eventPick' : 'eventOnly'),
  ].filter(Boolean).join(' ');
  return {
    id: 'title:event',
    label: rondaTexto('event'),
    value: cargando ? rondaTexto('eventLoading', dicho(eventoPorId(eventos, cargando).title)) : dicho(e.title),
    current: actual,
    note: nota,
    options: lista.map((x) => ({ value: x.id, label: dicho(x.title) })),
    /* Se abre la lista: un paso a ciegas cambiaría de sala entera. */
    pickOnly: true,
    pick: (id) => { cambia(id, ui); },
  };
}

/* Solo para las pruebas (mdc/tests/funcional.mjs): qué se sabe ahora mismo. */
export function eventosEstado() {
  return {
    actual,
    cargando,
    fallo,
    lista: eventos ? eventos.lista.map((e) => e.id) : null,
    faltan: [...faltan],
  };
}
