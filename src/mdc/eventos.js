/*
 * eventos.js: las pruebas del campeonato que lleva la edición, y cuál se vuela.
 *
 * La lista es un fichero de datos, mdc/events.json: dar de alta una prueba es
 * añadirle una entrada, sin tocar código (mdc/GUIA.md, «Pruebas»). Cada entrada
 * nombra su documento de circuito, y ese documento ya dice lo demás: sus
 * vueltas (`race.laps`), sus fantasmas (`ghosts`) y su conjunto de rondas
 * (`rounds`). Elegir una prueba es, por tanto, sentar su documento en el
 * asiento del circuito; el simulador hace el resto como con cualquier otro.
 *
 * Quién lo usa:
 * - mdc/load.html, la entrada de la edición: sienta la prueba pedida con
 *   ?event=<id>, o la última elegida, o la que la lista da por defecto;
 * - src/mdc/eventos-menu.js, la fila «Prueba» del título.
 *
 * Por eso no importa nada: load.html lo carga suelto, antes de que exista el
 * simulador.
 *
 * Nada de aquí puede dejar la edición sin circuito. Una lista que no llega o
 * no se lee es la lista de casa (la final de Manresa); una entrada mal escrita
 * se salta; una prueba cuyo circuito no llega se salta también, y se vuela la
 * de por defecto.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */

/* La prueba elegida: su id. La comparte mdc/puente.html con la web de la MDC,
 * como todas las claves que empiezan por «webfpv». */
export const EVENTO_CLAVE = 'webfpv.mdc.event.v1';
/* El asiento del circuito del whoop y el de un circuito importado, que lo taparía. */
const ASIENTO = 'webfpv.trackbuilder.autosave.micro.v1';
const IMPORTADO = 'webfpv.share.import.micro.v1';
/* La lista que ya leyó load.html, para que la fila esté desde el primer dibujo
 * del título. De la pestaña y no del navegador: no es un dato del piloto. */
const LISTA_CLAVE = 'mdc.events.v1';

/* La carpeta mdc/, desde este fichero (src/mdc/). */
export const MDC_DIR = new URL('../../mdc/', import.meta.url);

const ID = /^[a-z0-9-]{1,24}$/;
/* Un fichero de mdc/ o de una carpeta suya, sin subir de ella. */
const RUTA = /^[a-z0-9_][a-z0-9_.-]*(\/[a-z0-9_][a-z0-9_.-]*){0,3}\.json$/i;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const IDIOMAS = ['en', 'es', 'ca'];
const MAX_EVENTOS = 24;

/* La lista de casa: lo que se vuela si mdc/events.json no llega. */
const DE_CASA = {
  default: 'final',
  events: [{
    id: 'final',
    title: { en: 'Final · Manresa', es: 'Final · Manresa', ca: 'Final · Manresa' },
    track: 'mdc-2026-final-manresa.json',
  }],
};

/* Un texto en los tres idiomas de la edición, o uno solo para los tres. */
function textos(v, largo) {
  const limpio = (s) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, largo) : '');
  if (typeof v === 'string') {
    const s = limpio(v);
    return s ? { en: s, es: s, ca: s } : null;
  }
  if (!v || typeof v !== 'object') {
    return null;
  }
  const en = limpio(v.en) || limpio(v.es) || limpio(v.ca);
  if (!en) {
    return null;
  }
  const out = {};
  for (const l of IDIOMAS) {
    out[l] = limpio(v[l]) || en;
  }
  return out;
}

/*
 * La lista, ajustada a su forma: { lista: [evento], defecto: id }, o null si
 * no queda ninguna prueba. Es un fichero aparte y se lee con desconfianza: una
 * entrada sin id, sin título o sin circuito, o con un id repetido, se salta.
 */
export function leeEventos(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.events)) {
    return null;
  }
  const lista = [];
  for (const e of raw.events.slice(0, MAX_EVENTOS)) {
    if (!e || typeof e.id !== 'string' || !ID.test(e.id) || lista.some((x) => x.id === e.id)) {
      continue;
    }
    const title = textos(e.title, 48);
    if (!title || typeof e.track !== 'string' || !RUTA.test(e.track) || e.track.includes('..')) {
      continue;
    }
    lista.push({
      id: e.id,
      title,
      track: e.track,
      date: typeof e.date === 'string' && FECHA.test(e.date) ? e.date : '',
      venue: textos(e.venue, 80),
      laps: Number.isInteger(e.laps) && e.laps >= 1 && e.laps <= 20 ? e.laps : 0,
      rounds: typeof e.rounds === 'string' && ID.test(e.rounds) ? e.rounds : '',
      note: textos(e.note, 400),
    });
  }
  if (!lista.length) {
    return null;
  }
  const defecto = lista.some((e) => e.id === raw.default) ? raw.default : lista[0].id;
  return { lista, defecto };
}

export const eventosDeCasa = () => leeEventos(DE_CASA);

/* La lista de mdc/events.json; la de casa si no llega o no se lee. */
export async function traeEventos() {
  try {
    const r = await fetch(new URL('events.json', MDC_DIR), { cache: 'no-store' });
    if (r.ok) {
      const eventos = leeEventos(await r.json());
      if (eventos) {
        return eventos;
      }
    }
  } catch (e) {
    /* Sin lista: la de casa. */
  }
  return eventosDeCasa();
}

/* La lista que dejó load.html en esta pestaña, o null. */
export function eventosDeLaSesion() {
  try {
    return leeEventos(JSON.parse(sessionStorage.getItem(LISTA_CLAVE)));
  } catch (e) {
    return null;
  }
}

export function recuerdaEventos(eventos) {
  try {
    sessionStorage.setItem(LISTA_CLAVE, JSON.stringify({ default: eventos.defecto, events: eventos.lista }));
  } catch (e) {
    /* Modo privado: el simulador la pide otra vez. */
  }
}

/* El id guardado de la última prueba elegida, o ''. */
export function eventoGuardado() {
  try {
    const id = localStorage.getItem(EVENTO_CLAVE);
    return typeof id === 'string' && ID.test(id) ? id : '';
  } catch (e) {
    return '';
  }
}

export const eventoPorId = (eventos, id) => (eventos && eventos.lista.find((e) => e.id === id)) || null;
export const eventoPorDefecto = (eventos) => eventoPorId(eventos, eventos.defecto) || eventos.lista[0];

/* Qué prueba toca: la pedida si está en la lista, si no la guardada, si no la
 * de por defecto. Un id que no existe no es un error: se ignora. */
export function eligeEvento(eventos, pedido = '', guardado = eventoGuardado()) {
  return eventoPorId(eventos, pedido) || eventoPorId(eventos, guardado) || eventoPorDefecto(eventos);
}

/*
 * Sienta la prueba: trae su documento, lo deja en el asiento del circuito,
 * quita el importado que lo taparía y apunta la elección. Falla (y no cambia
 * nada) si el documento no llega, no es un circuito o no cabe.
 *
 * El documento manda. Lo que la entrada dice de vueltas y de rondas solo
 * rellena lo que el documento calle, para dar de alta un circuito que aún no
 * los lleva escritos.
 */
export async function sientaEvento(evento) {
  const r = await fetch(new URL(evento.track, MDC_DIR), { cache: 'no-store' });
  if (!r.ok) {
    throw new Error(`HTTP ${r.status}`);
  }
  let texto = await r.text();
  const doc = JSON.parse(texto);
  if (!doc || typeof doc !== 'object' || typeof doc.id !== 'string' || !doc.id || !Array.isArray(doc.elements)) {
    throw new Error('not a track document');
  }
  let tocado = false;
  if (!doc.race && evento.laps) {
    doc.race = { laps: evento.laps };
    tocado = true;
  }
  if (!doc.rounds && evento.rounds) {
    doc.rounds = evento.rounds;
    tocado = true;
  }
  if (tocado) {
    texto = JSON.stringify(doc);
  }
  localStorage.setItem(ASIENTO, texto);
  localStorage.removeItem(IMPORTADO);
  localStorage.setItem(EVENTO_CLAVE, evento.id);
  return { id: doc.id, name: typeof doc.name === 'string' ? doc.name : '' };
}

/* ¿Está el circuito de esta prueba? Solo un «no existe» lo descarta: un
 * servidor que no conteste a HEAD no esconde ninguna prueba. */
export async function hayEvento(evento) {
  try {
    const r = await fetch(new URL(evento.track, MDC_DIR), { method: 'HEAD', cache: 'no-store' });
    return r.ok || (r.status !== 404 && r.status !== 410);
  } catch (e) {
    return false;
  }
}
