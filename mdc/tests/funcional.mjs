// funcional.mjs: comprueba que la edición MDC hace lo que tiene que hacer.
//
//   node mdc/tests/funcional.mjs                todo, medio minuto
//   node mdc/tests/funcional.mjs --todo         enseña también lo que va bien
//   node mdc/tests/funcional.mjs --solo=menus   una parte: ficheros, circuito, pruebas, lints, menus, web, vuelta, entrada, eventos, gafas, diario
//   node mdc/tests/funcional.mjs --actualizar   da por buenos los menús y el aspecto de ahora (mirarlos antes)
//
// Sale con 0 si todo va bien, 1 si hay algo roto y 3 si solo hay cosas que revisar.
// Necesita Node 22 y un Chrome o Edge; no instala nada. El navegador va sin ventana y con perfil propio.
//
// Lo que no puede decir: si se vuela bien, si suena bien, ni cómo va en un móvil o con una emisora de verdad.
//
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RAIZ, correr, libreta } from './comun.mjs';
import { openPage } from '../../tests/lib/page.js';
import { pretendHeadset } from '../../scripts/lib/pretend-headset.js';

const ruta = (p) => path.join(RAIZ, p);
const leer = (p) => fs.readFileSync(ruta(p), 'utf8');
const modulo = (p) => import(pathToFileURL(ruta(p)).href);
const opcion = (n) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || '').slice(n.length + 3);
const ACTUALIZAR = process.argv.includes('--actualizar');
const SOLO = opcion('solo');
const { notas, comprobar, revisar } = libreta();

/* La carpeta temporal de esta pasada. Cada navegador que abre tests/lib/page.js deja en la carpeta temporal un perfil
 * de unos 160 MB que nadie borra, y unas cuantas pasadas llenan el disco: aquí van todos a una carpeta propia, que se
 * borra al acabar (también con Ctrl+C). Lo que es para mirarlo después (las fotos de «aspecto») va a la de siempre. */
const TEMPORAL_DE_SIEMPRE = os.tmpdir();
const TEMPORAL = fs.mkdtempSync(path.join(TEMPORAL_DE_SIEMPRE, 'mdc-funcional-'));
process.env.TMPDIR = TEMPORAL;
process.on('exit', () => {
  try {
    fs.rmSync(TEMPORAL, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch (e) { /* Un navegador que aún no ha soltado su perfil: queda una carpeta, no un fallo. */ }
});
for (const aviso of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(aviso, () => process.exit(130));
}

const F_PANTALLAS = 'mdc/tests/pantallas.json';
const F_ASPECTO = 'mdc/tests/aspecto.json';
const CIRCUITO = 'mdc/mdc-2026-final-manresa.json';

/* Lo que la edición no puede enseñar en ninguna pantalla. Escrito aquí y no leído de mdc.js: si alguien quita una de
 * su lista sin querer, el test lo dice. */
const PROHIBIDAS = [
  'rooms', 'room-back', 'leaderboard', 'seat-board', 'card-board', 'autopost', 'postrun', 'posttime', 'publishcourse',
  'support', 'partners', 'courses', 'next-track', 'mode-gate', 'editown', 'trackbuilder', 'mapbuilder', 'reportbug',
  'howto', 'feel',
];

/* ------------------------------------------------------------------ */
/* Sin navegador                                                       */
/* ------------------------------------------------------------------ */

async function ficheros() {
  const v = await modulo('src/mdc/version.js');
  const cambios = leer('mdc/CHANGELOG.md');
  const m = /^## (\d+\.\d+(?:\.\d+)?) — (.+)$/m.exec(cambios);
  comprobar('la versión es la primera del CHANGELOG', m && m[1] === v.MDC_VERSION, { version: v.MDC_VERSION, changelog: m && m[1] });
  comprobar('«en pruebas» o publicada, como dice el CHANGELOG', m && /en preparación/.test(m[2]) === !v.MDC_RELEASED,
    { MDC_RELEASED: v.MDC_RELEASED, changelog: m && m[2] });

  const { TRACKS, MENU_TRACKS } = await modulo('src/render/tracks.js');
  const ids = [...TRACKS, ...MENU_TRACKS].map((t) => t.id);
  const hay = fs.readdirSync(ruta('assets/music')).sort();
  const debe = ids.flatMap((i) => [`${i}.mp3`, `${i}.webm`]).sort();
  comprobar('en assets/music está la música de la lista y ninguna otra', hay.join() === debe.join(),
    { sobran: hay.filter((f) => !debe.includes(f)), faltan: debe.filter((f) => !hay.includes(f)) });
  const PERMITIDAS = ['invisible', 'fulltank', 'dadada', 'bodyinmotion', 'technofestival3', 'chillhouse3'];
  comprobar('toda la música tiene licencia (CC BY 4.0, apuntada en NOTICE)', ids.every((i) => PERMITIDAS.includes(i)),
    ids.filter((i) => !PERMITIDAS.includes(i)));

  const i18n = await modulo('src/i18n/i18n.js');
  comprobar('el catalán está dado de alta', i18n.SHIPPED.includes('ca') && i18n.LANGUAGES.some((l) => l.code === 'ca'));
  comprobar('index.html es de la edición MDC, con su pantalla de carga',
    /<html[^>]*data-edition="mdc"/.test(leer('index.html')) && leer('index.html').includes('src/mdc/mdc-boot.css'));
  for (const f of ['LICENSE', 'NOTICE', 'dist/sim.wasm', 'tests/lib/simmod.js', 'mdc/deploy/wrangler.jsonc']) {
    comprobar(`está ${f}`, fs.existsSync(ruta(f)));
  }
}

async function circuito() {
  const doc = JSON.parse(leer(CIRCUITO));

  /* La vuelta, con la comprobación del propio circuito. */
  const sala = {};
  const src = leer('mdc/build_track.js');
  const out = (0, eval)(`${src}\n;buildMdc();`);
  (0, eval)(leer('mdc/tools/check_route.js'));
  const res = globalThis.checkMdc(out, JSON.parse(leer('mdc/notes/gate_truth.json')), JSON.parse(leer('mdc/notes/plan.json')));
  comprobar('la línea de carrera está limpia (check_route: bad 0)', res.bad === 0,
    res.lines.filter((l) => /SOLID|CLEAR|FAIL|BAD|COUNT|ORDER|TIME/.test(l)).slice(0, 8));

  /* El JSON es lo que sale de build_track.js: nadie lo ha tocado a mano. Los pilotos sentados los pone Python. */
  const sinPilotos = (els) => els.filter((e) => !/^Seated pilot/.test(e.name || ''))
    .map((e) => JSON.stringify({ ...e, id: undefined })).sort();
  const a = sinPilotos(doc.elements);
  const b = sinPilotos(JSON.parse(JSON.stringify(out.doc.elements)));
  comprobar('el JSON es el que genera build_track.js', a.length === b.length && a.every((e, i) => e === b[i]),
    { json: a.length, generado: b.length, distinta: a.find((e, i) => e !== b[i]) });
  comprobar('están los tres pilotos sentados', doc.elements.filter((e) => /^Seated pilot/.test(e.name || '')).length === 69,
    doc.elements.filter((e) => /^Seated pilot/.test(e.name || '')).length);

  /* Las barandillas de cristal chocan enteras: con solo el zócalo macizo se pasaba por debajo del pasamanos. */
  const cristal = doc.elements.filter((e) => e.name === 'Glass balustrade');
  comprobar('las ocho barandillas de cristal chocan a toda su altura', cristal.length === 8
    && cristal.every((e) => e.look === 'glass' && e.solid !== false && e.position.z === 3.8 && e.dims.height === 1.1), cristal.map((e) => [e.solid, e.position.z, e.dims.height]));

  /* El formato: lo que el simulador lee y vuelve a escribir es lo mismo, sin perder ningún campo nuestro. Salvo lo que
   * el lector ajusta siempre: grosor mínimo de 2 cm, inclinación máxima de 80 grados, media vuelta con otro signo y
   * espacios dobles de los carteles. */
  const igual = (k, x, y) => {
    if (typeof x === 'number' && typeof y === 'number') {
      const giro = Math.abs(x - y) % (2 * Math.PI);
      return Math.abs(x - y) < 1e-3 || (k === 'yaw' && Math.min(giro, 2 * Math.PI - giro) < 1e-3)
        || (['width', 'depth', 'height'].includes(k) && x < 0.02 && y === 0.02) || (k === 'tilt' && Math.abs(x) > 80 && Math.abs(y) === 80);
    }
    return JSON.stringify(x) === JSON.stringify(y) || (k === 'text' && x.replace(/\s+/g, ' ') === y);
  };
  const model = await modulo('src/trackbuilder/model.js');
  const plano = model.toPlain(model.normalize(doc).doc);
  const perdidos = {};
  const porId = new Map(plano.elements.map((e) => [e.id, e]));
  const mirar = (quien, antes, luego) => {
    for (const k of Object.keys(antes)) {
      if (!igual(k, antes[k], (luego || {})[k])) {
        (perdidos[`${quien}.${k}`] ||= []).push([antes[k], (luego || {})[k]]);
      }
    }
  };
  for (const e of doc.elements) {
    const { position, dims, ...resto } = e;
    const l = porId.get(e.id);
    mirar(e.type, resto, l);
    mirar(`${e.type}.position`, position, l && l.position);
    mirar(`${e.type}.dims`, dims || {}, l && l.dims);
  }
  mirar('field', doc.field, plano.field);
  for (const k of ['lights', 'ambient', 'sequence', 'name', 'trackClass']) {
    mirar('doc', { [k]: doc[k] }, plano);
  }
  comprobar('el lector de circuitos conserva todos los campos', Object.keys(perdidos).length === 0,
    Object.fromEntries(Object.entries(perdidos).slice(0, 8).map(([k, v]) => [k, `${v.length}: ${JSON.stringify(v[0])}`])));

  const { courseFromDocument } = await modulo('src/game/trackdoc.js');
  const curso = courseFromDocument(doc);
  sala.estilo = curso.roomStyle;
  comprobar('la nave: medidas, colores, luces y sin las lámparas del motor',
    curso.roomOwn === true && curso.roomStyle && curso.roomStyle.bare === true && curso.roomStyle.wall === 0xf4f4f1
    && curso.lights && curso.lights.length === doc.lights.length && curso.ambient === doc.ambient
    && Math.abs(curso.room.width / curso.room.depth - 22 / 34) < 1e-6,
    { room: curso.room, estilo: sala.estilo, luces: curso.lights && curso.lights.length, ambient: curso.ambient });
  /* Un circuito corriente, de los de Mathew, no cambia por llevar nuestro formato. */
  const llano = { ...doc, elements: doc.elements.filter((e) => e.type === 'chair').slice(0, 2).map(({ color, raised, ...e }) => e), sequence: [], field: { width: 22, depth: 34 } };
  delete llano.lights;
  delete llano.ambient;
  const l2 = model.toPlain(model.normalize(llano).doc);
  comprobar('un circuito sin nada nuestro sale sin nada nuestro', !('lights' in l2) && !('ambient' in l2) && !('room' in l2.field)
    && l2.elements.every((e) => !('color' in e) && !('raised' in e)), l2.field);
}

/* Las pruebas del campeonato (mdc/events.json): cada una con su circuito y, si las nombra, sus rondas. Sin navegador. */
async function pruebas() {
  const ev = await modulo('src/mdc/eventos.js');
  const cruda = JSON.parse(leer('mdc/events.json'));
  const eventos = ev.leeEventos(cruda);
  comprobar('events.json: todas sus entradas valen', eventos && eventos.lista.length === cruda.events.length,
    { escritas: cruda.events.map((e) => e.id), leidas: eventos && eventos.lista.map((e) => e.id) });
  comprobar('events.json: la prueba por defecto es la final de Manresa', eventos && eventos.defecto === 'final'
    && ev.eventoPorDefecto(eventos).track === CIRCUITO.replace(/^mdc\//, '') && ev.eventosDeCasa().lista[0].track === ev.eventoPorDefecto(eventos).track, eventos && eventos.defecto);
  comprobar('events.json: qué prueba toca (la pedida, la guardada, la de por defecto)', eventos && ev.eligeEvento(eventos, 'no-existe', '').id === 'final'
    && ev.eligeEvento(eventos, '', 'no-existe').id === 'final' && ev.eligeEvento(eventos, 'final', 'otra').id === 'final');
  comprobar('events.json: una entrada mal escrita se salta y una lista sin pruebas no es una lista', ev.leeEventos({ events: [
    { id: 'MAL', title: 'x', track: 'x.json' }, { id: 'sin-circuito', title: 'x' }, { id: 'fuera', title: 'x', track: '../x.json' },
    { id: 'sin-titulo', track: 'x.json' }, { id: 'bien', title: 'x', track: 'a/x.json' }, { id: 'bien', title: 'repetida', track: 'y.json' }] }).lista.map((e) => e.id).join() === 'bien'
    && ev.leeEventos({ events: [] }) === null && ev.leeEventos(null) === null);

  const model = await modulo('src/trackbuilder/model.js');
  const { courseFromDocument } = await modulo('src/game/trackdoc.js');
  const rondas = await modulo('src/game/rounds.js');
  const { GhostLap } = await modulo('src/game/ghost.js');
  const { decodeGhost, ghostFromBase64 } = await modulo('src/share/ghostdata.js');
  const vuelta = (b64) => new GhostLap(decodeGhost(ghostFromBase64(b64)), { source: 'round' });
  /* Monta todas las mangas de un conjunto y mira que cada fantasma sin lecturas esté en la puerta de cronometraje a su
   * hora: la salida y, después, cada vuelta de FPVScores. Devuelve lo que no cuadra. */
  const vuela = (index, shapes, gates) => {
    const mal = [];
    let fantasmas = 0;
    for (const heat of index.heats) {
      for (const g of rondas.buildRoundPack(index, shapes, heat, null, {}, gates, {})) {
        fantasmas += 1;
        if (g.gated) {
          continue;
        }
        const s = heat.seats.find((x) => x.pilot === g.pilot);
        let t = s.holeshotMs == null ? rondas.HOLESHOT_GUESS_MS : s.holeshotMs;
        const fin = s.laps.map((l) => { t += l.ms; return l.skip ? null : t; }).filter((x) => x != null);
        const o = {};
        if (g.lapEnd.join() !== fin.join() || g.laps.some((l, n) => !(l.sample(0, o) && Number.isFinite(o.px) && l.sample(l.durationMs, o) && Number.isFinite(o.px)) || rondas.roundTimeAt(g, n, Infinity) !== fin[n])) {
          mal.push(`${heat.id}:${g.name}`);
        }
      }
    }
    return { mal, fantasmas };
  };
  const ids = new Set();
  for (const e of (eventos ? eventos.lista : [])) {
    const f = `mdc/${e.track}`;
    if (!comprobar(`prueba ${e.id}: está su circuito (${f})`, fs.existsSync(ruta(f)))) {
      continue;
    }
    const doc = JSON.parse(leer(f));
    comprobar(`prueba ${e.id}: su circuito tiene un id propio`, typeof doc.id === 'string' && doc.id && !ids.has(doc.id), doc.id);
    ids.add(doc.id);
    let curso = null;
    try {
      curso = courseFromDocument(model.normalize(doc).doc);
    } catch (x) {
      curso = null;
    }
    comprobar(`prueba ${e.id}: el simulador lee su circuito, que es de whoop y tiene puertas`, curso && curso.trackClass === 'micro' && curso.stations.length > 0,
      curso && { clase: curso.trackClass, estaciones: curso.stations.length });
    comprobar(`prueba ${e.id}: las vueltas de la lista son las del circuito`, !e.laps || !doc.race || doc.race.laps === e.laps, { lista: e.laps, circuito: doc.race });
    comprobar(`prueba ${e.id}: las rondas de la lista son las del circuito`, !e.rounds || !doc.rounds || doc.rounds === e.rounds, { lista: e.rounds, circuito: doc.rounds });
    const set = doc.rounds || e.rounds;
    if (!set) {
      continue;
    }
    const dir = `mdc/rounds/${set}`;
    if (!comprobar(`prueba ${e.id}: están sus rondas (${dir}/index.json y shapes.json)`, ['index.json', 'shapes.json'].every((x) => fs.existsSync(ruta(`${dir}/${x}`))))) {
      continue;
    }
    const index = rondas.readRoundsIndex(JSON.parse(leer(`${dir}/index.json`)), doc.id);
    const formas = JSON.parse(leer(`${dir}/shapes.json`));
    const bien = index && formas.track === doc.id && Array.isArray(formas.pads) && formas.pads.length === 3
      && formas.pads.every((x) => Array.isArray(x) && x.length === 3 && x.every(Number.isFinite));
    if (!comprobar(`prueba ${e.id}: sus rondas son de este circuito, con sus tres plataformas`, bien, { index: Boolean(index), circuito: formas.track, plataformas: formas.pads })) {
      continue;
    }
    comprobar(`prueba ${e.id}: las rondas son a las vueltas de la carrera`, index.raceLaps === ((doc.race && doc.race.laps) || e.laps || index.raceLaps), { rondas: index.raceLaps, circuito: doc.race, lista: e.laps });
    const shapes = { l1: vuelta(formas.l1), l2: vuelta(formas.l2), pads: formas.pads };
    shapes.course = new rondas.GateCourse(shapes.l1, shapes.l2);
    const gates = index.gates && fs.existsSync(ruta(`${dir}/gates.json`)) ? rondas.readRoundsGates(JSON.parse(leer(`${dir}/gates.json`)), doc.id) : null;
    comprobar(`prueba ${e.id}: si las rondas dicen tener lecturas de puertas, están`, !index.gates || Boolean(gates));
    const r = vuela(index, shapes, gates);
    comprobar(`prueba ${e.id}: todas sus mangas se montan y cada fantasma cruza la puerta de cronometraje a su hora`, r.fantasmas > 0 && r.mal.length === 0, r);
    /* Antes de la salida no hay dos fantasmas en el mismo sitio, ni con todos ni en el lugar de cada piloto. Con tres
     * pilotos y «con todos», el del asiento central cede su plataforma al jugador y espera un paso más allá en la
     * fila, vaya la fila en la dirección que vaya en esa sala (0.6 m de escena son unos 17 cm). */
    const juntos = [];
    for (const heat of index.heats) {
      for (const como of [null, ...heat.seats.map((x) => x.pilot)]) {
        const sitios = rondas.buildRoundPack(index, shapes, heat, como, {}, gates, {})
          .map((g) => ({ g, o: g.segs[0].lap.sample(-5000, { px: 0, py: 0, pz: 0, qx: 0, qy: 0, qz: 0, qw: 1, cut: false }) }));
        sitios.forEach((a, i) => sitios.slice(i + 1).forEach((c) => {
          if (Math.hypot(a.o.px - c.o.px, a.o.py - c.o.py, a.o.pz - c.o.pz) < 0.6) {
            juntos.push(`${heat.id} ${a.g.name} y ${c.g.name}${como ? ` (en el lugar de ${como})` : ''}`);
          }
        }));
      }
    }
    comprobar(`prueba ${e.id}: en la salida de cada manga no hay dos fantasmas en el mismo sitio`, juntos.length === 0, juntos.slice(0, 6));
  }

  /* Un conjunto con solo tiempos de vuelta (sin gates.json), que es lo que tendrán las pruebas sin directo: el de la
   * final, sin sus lecturas y con una vuelta más por piloto, como una carrera a tres. */
  const crudo = JSON.parse(leer('mdc/rounds/mdc26/index.json'));
  delete crudo.gates;
  crudo.raceLaps = 3;
  for (const h of crudo.heats) {
    delete h.stream;
    for (const s of h.seats) {
      for (const k of ['x', 'xs', 'ev', 'q', 'ld', 'line', 'fpv', 'own']) {
        delete s[k];
      }
      if (s.laps.length) {
        s.laps.push({ ms: s.laps[s.laps.length - 1].ms + 111 });
      }
    }
  }
  const index = rondas.readRoundsIndex(crudo, crudo.track);
  const formas = JSON.parse(leer('mdc/rounds/mdc26/shapes.json'));
  const r = index && vuela(index, { l1: vuelta(formas.l1), l2: vuelta(formas.l2), pads: formas.pads }, null);
  comprobar('rondas con solo tiempos de vuelta: se leen sin gates.json, a tres vueltas, y cada fantasma cruza la puerta a su hora',
    index && index.gates === false && index.raceLaps === 3 && index.heats.length === crudo.heats.length && r.fantasmas > 30 && r.mal.length === 0
    && index.heats.every((h) => h.seats.every((s) => !s.gated)), r);
}

async function lints() {
  const nodo = (f, ...a) => correr(process.execPath, [ruta(`scripts/${f}`), ...a]);
  const [i18n, preload, fresco] = await Promise.all([nodo('i18n-check.js'), nodo('gen-preload.js', '--check'), nodo('fresh-check.js', '--static')]);
  const malas = i18n.salida.split('\n').filter((l) => /^FAIL/.test(l));
  /* Sin traducir es una tarea; un hueco o una etiqueta perdidos en una traducción, un error. */
  const faltan = malas.filter((l) => /missing|no translation|not translated/i.test(l) && /\bca\b/.test(l));
  revisar('todas las frases están en catalán (mdc/GUIA.md, «Idiomas»)', faltan.length === 0, faltan.slice(0, 12).join('\n         '));
  comprobar('las traducciones conservan huecos y etiquetas (lint:i18n)', i18n.codigo === 0 || malas.length === faltan.length,
    malas.filter((l) => !faltan.includes(l)).slice(0, 8).join('\n         ') || i18n.salida.slice(-600));
  comprobar('la lista de módulos está al día (si no: node scripts/gen-preload.js)', preload.codigo === 0 && fresco.codigo === 0,
    `${preload.salida.slice(0, 160)} ${fresco.salida.split('\n').filter((l) => /FAIL/.test(l)).join(' ')}`);
}

/* ------------------------------------------------------------------ */
/* Con navegador                                                       */
/* ------------------------------------------------------------------ */

/* El juego enseña otras filas en una pantalla táctil: aquí ninguna lo es, la tenga o no el ordenador. */
const SIN_TACTIL = "Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 0 })";

/* Sin las gafas que haya conectadas al ordenador, que cambian los menús. Las simuladas se ponen después. */
const SIN_GAFAS = "Object.defineProperty(navigator, 'xr', { configurable: true, writable: true, value: undefined })";
async function navegador({ ancho = 960, alto = 540, semilla = [] } = {}) {
  /* Se abre en un fichero de texto, para oír la red desde la primera petición del simulador. */
  const p = await openPage({
    root: RAIZ, width: ancho, height: alto, url: '/LICENSE', physics: 'pilot', seed: [SIN_TACTIL, SIN_GAFAS, ...semilla],
  });
  const red = [];
  p.cdp.onEvent((m) => {
    if (m.method === 'Network.requestWillBeSent' && m.sessionId === p.sessionId) {
      red.push(m.params.request.url);
    }
  });
  await p.cdp.send('Network.enable', {}, p.sessionId);
  p.red = red;
  p.fuera = () => [...new Set(red.filter((u) => /^(https?|wss?):/.test(u) && !u.startsWith(p.origin)).map((u) => new URL(u).host))];
  p.ir = (url) => p.cdp.send('Page.navigate', { url: `${p.origin}${url}` }, p.sessionId);
  p.titulo = async (url) => {
    await p.ir(url);
    await p.until("window.__shellReady && window.__ui && window.__ui.screen === 'title'", 60000);
  };
  p.pantalla = () => p.evaluate('window.__ui.screen');
  p.accion = (a) => p.evaluate(`void window.__ui.act(${JSON.stringify(a)})`);
  p.filas = () => p.evaluate("window.__ui.items().map((r) => ({ id: r.action || r.key || r.id, texto: r.label, seccion: Boolean(r.section) }))");
  /* La red sí la oye p.errors, pero un icono que falta no es cosa nuestra. */
  p.fallos = () => p.errors.filter((e) => !/favicon\.ico/.test(e));
  return p;
}
const BAJA = "localStorage.getItem('webfpv.settings.v3') || localStorage.setItem('webfpv.settings.v3', JSON.stringify({ graphics: 'low' }))";

async function menus() {
  const p = await navegador({ semilla: [BAJA] });
  try {
    await p.titulo('/mdc/load.html?lang=ca');
    comprobar('load.html deja el circuito y abre el simulador con el whoop',
      await p.evaluate("/map=custom&craft=whoop65/.test(location.search) && JSON.parse(localStorage.getItem('webfpv.trackbuilder.autosave.micro.v1')).name.startsWith('MDC 2026 Final')"));
    comprobar('lleva la piel MDC', await p.evaluate("['mdc', 'mdc-piel', 'no-manga'].every((c) => document.documentElement.classList.contains(c))"));
    await p.until("document.querySelector('.mdc-brand img')?.complete", 8000).catch(() => {});
    comprobar('el logo de la MDC, con «basat en WebFPV»', await p.evaluate("(() => { const b = document.querySelector('.mdc-brand'); const r = b && b.querySelector('img').getBoundingClientRect(); return Boolean(b && r.width > 40 && b.querySelector('img').naturalWidth > 0 && /basat en WebFPV/.test(b.textContent)); })()"));
    comprobar('la letra de los menús es Barlow Condensed, servida desde aquí', await p.evaluate("[...document.fonts].some((f) => /Barlow Condensed/.test(f.family) && f.status === 'loaded')")
      && await p.evaluate("[...document.querySelectorAll('.screen-title *')].some((e) => e.offsetWidth && /Fly|Vola|Volar/.test(e.textContent) && /^\"?Barlow Condensed/.test(getComputedStyle(e).fontFamily))"),
    await p.evaluate("[...document.fonts].map((f) => `${f.family} ${f.weight} ${f.status}`).join()"));
    comprobar('antes de tocar nada no se descarga música', !p.red.some((u) => /assets\/music\//.test(u)), p.red.filter((u) => /assets\/music/.test(u)));

    /* Las filas de cada pantalla. */
    const ahora = {};
    const textos = {};
    const apuntar = async (nombre) => {
      const f = await p.filas();
      ahora[nombre] = f.map((r) => r.id);
      textos[nombre] = Object.fromEntries(f.map((r) => [r.id, r.texto]));
    };
    await apuntar('title');
    const fin = textos.title;
    comprobar('al final del título, «WebFPV, la versió completa» y la salida', ahora.title.slice(-2).join() === 'mdc-webfpv,host-back'
      && fin['mdc-webfpv'] === 'WebFPV, la versió completa' && fin['host-back'] === '‹ Sortir i tornar a la web de la MDC', fin);
    for (const [accion, pantalla] of [['quad', 'quad'], ['pilot', 'pilot'], ['credits', 'credits']]) {
      await p.accion(accion);
      await p.until(`window.__ui.screen === '${pantalla}'`, 5000);
      await apuntar(pantalla);
      if (pantalla === 'credits') {
        const c = await p.evaluate(`(() => { const r = window.__ui.creditsRoll; return {
          texto: r.querySelector('.mdc-about')?.textContent || '', socios: r.querySelectorAll('.credit.partner').length,
          fotos: r.querySelectorAll('.credit.person img, .credit.person .credit-stack').length,
          betaflight: r.querySelectorAll('[aria-label="Betaflight"], img[alt="Betaflight"]').length, nombre: /Betaflight/.test(r.textContent),
          mathew: /Mathew Harvey/.test(r.textContent), legal: r.querySelector('.credits-legal')?.textContent || '' }; })()`);
        const v = await modulo('src/mdc/version.js');
        comprobar('«Acerca de»: la edición, su versión y el código', c.texto.includes(v.versionLine()) && /miquelferrarons/.test(c.texto) && /mdc-sim/.test(c.texto), c.texto);
        comprobar('«Acerca de»: los créditos de la música', /Camilla North x Jens East/.test(c.texto) && /Sascha Ende/.test(c.texto) && /CC BY 4\.0/.test(c.texto), c.texto);
        comprobar('«Acerca de»: Mathew y Betaflight, en palabras', c.mathew && c.nombre && c.betaflight === 0, c);
        comprobar('«Acerca de»: sin socios ni fotos de personas', c.socios === 0 && c.fotos === 0 && !/partners' marks/.test(c.legal), c);
      }
      await p.accion('back');
      await p.until("window.__ui.screen === 'title'", 5000);
      comprobar(`«Atrás» desde ${pantalla} vuelve al título, no a las cartas de modos`, await p.evaluate('window.__ui.craftGate !== true'));
    }
    comprobar('solo se vuela el whoop', await p.evaluate("(() => { const u = window.__ui; u.act('quad'); const r = u.items().find((x) => x.label === 'Aircraft'); u.act('back'); return u.settings.airframe === 'whoop65' && r.action === 'noop'; })()"));

    /* Escape en el título no lleva a ningún sitio. */
    await p.tap('Escape');
    await p.sleep(400);
    comprobar('Escape en el título se queda en el título', (await p.pantalla()) === 'title' && await p.evaluate('window.__ui.craftGate !== true'));
    /* El primer gesto (Escape no lo es para el navegador): suena la música de los menús. */
    await p.tap('ArrowDown');
    await p.until("window.__audio.music.el && !window.__audio.music.el.paused && window.__audio.music.el.currentTime > 0", 8000).catch(() => {});
    comprobar('con el primer gesto suena Chill House en los menús', await p.evaluate("/chillhouse3\\./.test(window.__audio.music.el?.src || '') && window.__audio.music.el.currentTime > 0"), p.red.filter((u) => /assets\/music/.test(u)));

    /* Las puertas de WebFPV que la edición cierra. */
    await p.evaluate("void (window.__abre = [], window.open = (...a) => { window.__abre.push(a); return null; })");
    await p.accion('mdc-webfpv');
    comprobar('«WebFPV, la versió completa» abre webfpv.org en otra pestaña', (await p.evaluate("window.__abre.map((a) => a.join(' ')).join()")) === 'https://webfpv.org/sim/ _blank noopener');
    comprobar('sin ventana de donativos ni cuestionario', await p.evaluate("(() => { const u = window.__ui; u.openFeelReport(); return u.supportPromptBlocked() === true && !document.querySelector('.name-dialog:not([hidden])'); })()"));

    /* A volar y pausa. */
    await p.accion('fly');
    await p.until("window.__ui.screen === 'launch'", 10000);
    await apuntar('launch');
    await p.accion('launch-go');
    await p.until("window.__map().ready && window.__ui.screen === 'flight'", 60000);
    const m = await p.evaluate('window.__map()');
    comprobar('se vuela el circuito de la MDC, con sus 35 pasos', m.id === 'custom' && /^MDC 2026 Final/.test(m.name) && m.gates === 35, { id: m.id, name: m.name, gates: m.gates });
    /* El dron descansa en el panel azul, a 0,74 m del suelo de arriba (3,8 m). */
    const alto = await p.evaluate("import('/src/game/track.js').then(({ MICRO_SCALE: k }) => { const g = window.__ground(); return [g.y / k - 3.8, g.surf / k - 3.8].map((x) => Number(x.toFixed(3))); })");
    comprobar('el dron sale de encima del panel led', alto.every((x) => x > 0.73 && x < 0.76), alto);
    await p.tap('Escape');
    await p.until("window.__ui.screen === 'paused'", 10000);
    await apuntar('paused');
    comprobar('al final de la pausa, WebFPV y la salida', ahora.paused.slice(-2).join() === 'mdc-webfpv,host-back', ahora.paused.slice(-3));
    await p.accion('title');
    await p.until("window.__ui.screen === 'title'", 20000);
    comprobar('«Salir al título» vuelve al título, no a las cartas de modos', await p.evaluate('window.__ui.craftGate !== true'));

    /* Las que cuesta alcanzar: sus filas, pedidas al simulador sin entrar. */
    for (const s of ['results', 'advanced', 'rates', 'pids']) {
      const f = await p.evaluate(`(() => { const u = window.__ui; const o = u.screen; u.screen = '${s}'; try { return u.items().map((r) => r.action || r.key || r.id); } finally { u.screen = o; } })()`);
      ahora[s] = f;
    }

    for (const [s, f] of Object.entries(ahora)) {
      const malas = f.filter((id) => PROHIBIDAS.includes(id));
      comprobar(`${s}: nada de lo que la edición quita`, malas.length === 0, malas);
    }
    if (ACTUALIZAR) {
      fs.writeFileSync(ruta(F_PANTALLAS), `${JSON.stringify(ahora, null, 1)}\n`);
      console.log(`  escrito  ${F_PANTALLAS}`);
    } else {
      const antes = JSON.parse(leer(F_PANTALLAS));
      for (const s of Object.keys(antes)) {
        const nuevas = (ahora[s] || []).filter((x) => !antes[s].includes(x));
        const faltan = antes[s].filter((x) => !(ahora[s] || []).includes(x));
        revisar(`${s}: las mismas filas que se dieron por buenas`, nuevas.length + faltan.length === 0,
          { nuevas: nuevas.map((x) => `${x} (${(textos[s] || {})[x] || '?'})`), 'ya no están': faltan });
      }
    }
    /* El cierre de red de la edición: aunque algo nuevo quiera llamar a casa de Mathew, no sale. */
    const cierre = await p.evaluate(`Promise.all(['https://webfpv.org/board/api/x', 'https://example.com/x'].map((u) => fetch(u).then((r) => 'salió ' + r.status, () => 'cerrado')))`);
    comprobar('la red está cerrada: una llamada a otro servidor no sale', cierre.every((c) => c === 'cerrado')
      && !p.fuera().some((h) => /webfpv\.org|example\.com/.test(h)), { cierre, fuera: p.fuera() });
    comprobar('no se habla con ningún servidor, salvo el de three.js', p.fuera().every((h) => h === 'cdn.jsdelivr.net'), p.fuera());
    comprobar('sin errores en la consola (menús)', p.fallos().length === 0, p.fallos().slice(0, 5));

    /* La salida, de verdad y lo último: se va de la página. */
    let salida = '';
    p.cdp.onEvent((x) => {
      if (x.method === 'Network.requestWillBeSent' && x.params.type === 'Document') {
        salida = x.params.request.url;
      }
    });
    await p.cdp.send('Network.setBlockedURLs', { urls: ['*minidronechampionship.com*'] }, p.sessionId);
    await p.accion('host-back');
    for (let i = 0; i < 30 && !salida; i += 1) {
      await p.sleep(100);
    }
    comprobar('la salida lleva a la web de la MDC, en catalán', salida === 'https://minidronechampionship.com/?menu&from=sim&lang=ca', salida);
  } finally {
    await p.close();
  }
}

/* Lo que la web de la MDC le pasa al simulador. */
async function web() {
  /* En un navegador en castellano: cuenta el idioma del simulador, no el suyo. */
  const p = await navegador({ semilla: [BAJA, "Object.defineProperty(navigator, 'languages', { get: () => ['es-ES'] })"] });
  try {
    const vuelta = encodeURIComponent('https://minidronechampionship.com/?menu&from=sim&lang=es');
    await p.titulo(`/mdc/load.html?back=${vuelta}&backLabel=${encodeURIComponent('‹ Volver a la MDC')}&title=start&lang=es`);
    const fila = () => p.evaluate("window.__ui.items().find((r) => r.action === 'host-back')");
    let f = await fila();
    comprobar('?back= y ?backLabel= ponen la fila de salida', f && f.label === '‹ Volver a la MDC' && /Sale del simulador/.test(f.note), f);
    comprobar('en castellano, la fila de WebFPV también', await p.evaluate("window.__ui.items().find((r) => r.action === 'mdc-webfpv').label") === 'WebFPV, la versión completa');
    /* La cámara del título, a su distancia de los pads (en metros del motor: 3,4 por metro de verdad). */
    const lejos = () => p.evaluate("(() => { const c = window.__replayInfo().cameraPosition; const s = window.__map().spawn; return Number(Math.hypot(c.x - s.x, c.y - s.y, c.z - s.z).toFixed(1)); })()");
    const cerca = await lejos();
    comprobar('el título mira desde la salida', cerca < 6, { distancia: cerca });

    /* Una dirección que no es de web no entra. */
    await p.titulo('/index.html?map=custom&craft=whoop65&lang=en&piel=off&back=javascript:alert(1)');
    f = await fila();
    comprobar('?back=javascript: no entra: manda la salida de la MDC', f && f.label === '‹ Exit to the MDC website', f);
    comprobar('?piel=off quita la piel y nada más', await p.evaluate("document.documentElement.classList.contains('mdc') && !document.documentElement.classList.contains('mdc-piel')"));

    /* Con ?edition=web es WebFPV: nuestros ganchos no hacen nada. */
    await p.titulo('/index.html?map=custom&craft=whoop65&edition=web&lang=en');
    const w = await p.filas();
    comprobar('con ?edition=web los ganchos no tocan nada', !w.some((r) => r.id === 'mdc-webfpv' || r.id === 'host-back')
      && await p.evaluate("!document.documentElement.classList.contains('mdc')") && w.some((r) => PROHIBIDAS.includes(r.id)), w.map((r) => r.id));
    const orbita = await lejos();
    comprobar('y allí el título da la vuelta al circuito, como siempre', orbita > 12, { distancia: orbita });
  } finally {
    await p.close();
  }
}

/* Con qué idioma abre load.html según el navegador y lo que ya haya elegido el piloto. */
async function entrada() {
  const casos = [
    ['ca-ES', '', '', 'ca'], ['es-ES', '', '', 'es'], ['eu', '', '', 'es'], ['gl', '', '', 'es'], ['fr-FR', '', '', null],
    ['ca', '', 'en', null], ['es', '?lang=ca', '', 'ca'], ['ca', '?lang=en&title=start', '', 'en'],
  ];
  /* El caso va detrás de la almohadilla, que load.html no mira. */
  const p = await navegador({ ancho: 320, alto: 180, semilla: [`{ const [nav, elegido] = location.hash.slice(1).split(',');
    if (nav) { Object.defineProperty(navigator, 'languages', { get: () => [nav] }); localStorage.clear(); if (elegido) { localStorage.setItem('webfpv.lang.v1', elegido); } } }`] });
  let destino = '';
  p.cdp.onEvent((m) => {
    if (m.method === 'Network.requestWillBeSent' && m.params.type === 'Document' && /index\.html/.test(m.params.request.url)) {
      destino = m.params.request.url;
    }
  });
  try {
    await p.cdp.send('Network.setBlockedURLs', { urls: ['*index.html*'] }, p.sessionId);
    for (const [nav, query, elegido, espera] of casos) {
      destino = '';
      await p.ir(`/mdc/load.html${query || `?caso=${casos.findIndex((c) => c[0] === nav)}`}#${nav},${elegido}`);
      /* Hasta que lo pida, sin rato fijo: load.html trae antes la lista de pruebas y el circuito. */
      for (let i = 0; i < 900 && !destino; i += 1) {
        await p.sleep(50);
      }
      const q = destino ? new URL(destino).searchParams : new URLSearchParams('lang=nada');
      comprobar(`load.html${query} en un navegador en ${nav}${elegido ? `, con ${elegido} elegido` : ''}: ${espera || 'lo decide el simulador'}`,
        q.get('lang') === espera && q.get('map') === 'custom' && q.getAll('lang').length <= 1, destino);
    }
  } finally {
    await p.close();
  }
}

/*
 * Elegir la prueba. Aquí la página recibe una lista de mentira (su fetch, envuelto), para que la prueba no dependa de
 * las que haya dadas de alta: delante de la final, una copia de su circuito con otro id, a tres vueltas y con rondas de
 * solo tiempos de vuelta; detrás, una prueba cuyo circuito no existe y tres entradas mal escritas. Nada de eso está en
 * el repositorio.
 */
const LISTA_DE_MENTIRA = `{
  const de = window.fetch.bind(window);
  const json = (o) => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json' } });
  const trae = (f) => de(new URL(f, location.origin + '/mdc/'), { cache: 'no-store' }).then((r) => r.json());
  window.fetch = async (u, o) => {
    const p = new URL(typeof u === 'string' ? u : (u.url || String(u)), location.href).pathname;
    if (p.endsWith('/mdc/events.json')) {
      const l = await trae('events.json');
      /* De la lista de verdad solo se queda la final: lo que se dé de alta después no cambia esta prueba. */
      l.events = l.events.filter((e) => e.id === 'final');
      l.events.unshift({ id: 'copia', title: { en: 'Copy', es: 'Copia', ca: 'Còpia' }, date: '2026-07-04', venue: 'Nave de prueba', laps: 3,
        track: 'copia-de-prueba.json', rounds: 'copia', note: { en: 'Lap time ghosts.', es: 'Fantasmas de tiempos de vuelta.', ca: 'Fantasmes de temps de volta.' } });
      l.events.push({ id: 'falta', title: 'Falta', track: 'no-existe.json' }, { id: 'MAL ID', title: 'x', track: 'x.json' },
        { id: 'sin-circuito', title: 'x' }, { id: 'fuera', title: 'x', track: '../index.json' });
      return json(l);
    }
    if (p.endsWith('/mdc/copia-de-prueba.json')) {
      if (o && o.method === 'HEAD') { return new Response(null, { status: 200 }); }
      const d = await trae('mdc-2026-final-manresa.json');
      d.id = 'trk-copia'; d.name = 'Copia de prueba'; delete d.race; delete d.rounds;
      return json(d);
    }
    if (p.endsWith('/mdc/rounds/copia/index.json')) {
      const i = await trae('rounds/mdc26/index.json');
      i.track = 'trk-copia'; i.set = 'copia'; i.raceLaps = 3; delete i.gates; i.event = 'Copia de prueba, 4 Jul 2026';
      for (const h of i.heats) { delete h.stream; for (const s of h.seats) { for (const k of ['x', 'xs', 'ev', 'q', 'ld', 'line', 'fpv', 'own', 'flags']) { delete s[k]; }
        if (s.laps.length) { s.laps.push({ ms: s.laps[s.laps.length - 1].ms }); } } }
      return json(i);
    }
    if (p.endsWith('/mdc/rounds/copia/shapes.json')) {
      const s = await trae('rounds/mdc26/shapes.json');
      s.track = 'trk-copia';
      return json(s);
    }
    return de(u, o);
  };
}`;

async function eventos() {
  const p = await navegador({ semilla: [BAJA, LISTA_DE_MENTIRA] });
  let destino = '';
  p.cdp.onEvent((m) => {
    if (m.method === 'Network.requestWillBeSent' && m.params.type === 'Document' && /index\.html/.test(m.params.request.url)) {
      destino = m.params.request.url;
    }
  });
  try {
    /* Qué sienta load.html: en cuanto pide el simulador se va a otra página, y desde ella se leen el asiento y la elección.
     * Se espera a que lo pida, no un rato fijo: con el ordenador ocupado load.html tarda más de 6 s en traer la lista
     * y el circuito, y la comprobación daba por no abierto un simulador que se abría bien. */
    const entra = async (query) => {
      destino = '';
      await p.ir(`/mdc/load.html${query}`);
      for (let i = 0; i < 900 && !destino; i += 1) {
        await p.sleep(50);
      }
      await p.ir('/LICENSE');
      await p.sleep(150);
      const q = destino ? new URL(destino).searchParams : new URLSearchParams();
      return { ...(await p.evaluate(`(() => { const d = JSON.parse(localStorage.getItem('webfpv.trackbuilder.autosave.micro.v1') || '{}');
        return { elegida: localStorage.getItem('webfpv.mdc.event.v1'), circuito: d.id, vueltas: d.race && d.race.laps, rondas: d.rounds }; })()`)),
      abre: destino ? `${q.get('map')},${q.get('craft')},${q.get('lang')},${q.has('event')}` : '' };
    };
    const FINAL = { elegida: 'final', circuito: 'trk-mdc26r5a', vueltas: 2, rondas: 'mdc26' };
    const COPIA = { elegida: 'copia', circuito: 'trk-copia', vueltas: 3, rondas: 'copia' };
    const es = (a, b, abre = 'custom,whoop65,en,false') => same(a, { ...b, abre });
    let v = await entra('?lang=en');
    comprobar('load.html: quien no ha elegido nada vuela la final de Manresa', es(v, FINAL), v);
    v = await entra('?lang=en&event=no-existe');
    comprobar('load.html: ?event= con un id que no existe se ignora', es(v, FINAL), v);
    v = await entra('?event=copia&lang=es&title=start');
    comprobar('load.html: ?event= sienta esa prueba, con las vueltas y las rondas de la lista si el circuito las calla, y no pasa el parámetro',
      es(v, COPIA, 'custom,whoop65,es,false'), v);
    v = await entra('?lang=en');
    comprobar('load.html: la prueba elegida se recuerda', es(v, COPIA), v);
    v = await entra('?lang=en&event=no-existe');
    comprobar('load.html: y un id que no existe tampoco la cambia', es(v, COPIA), v);
    v = await entra('?lang=en&event=falta');
    comprobar('load.html: una prueba cuyo circuito no llega deja paso a la de por defecto', es(v, FINAL), v);

    /* En el simulador: la fila del título, y cambiar de prueba sin recargar la página. */
    const fila = () => p.evaluate("(() => { const r = window.__ui.items().find((x) => x.id === 'title:event'); return r ? { rotulo: r.label, valor: r.value, nota: r.note, lista: r.options.map((o) => o.value).join(), es: r.current } : null; })()");
    await p.titulo('/mdc/load.html?lang=es');
    await p.until("document.getElementById('loading').hidden", 8000).catch(() => {});
    let f = await fila();
    comprobar('fila «Prueba»: en el título, detrás de «Volar», con la final elegida', f && f.rotulo === 'Prueba' && f.valor === 'Final · Manresa' && f.es === 'final'
      && /Biblioteca UPC Manresa, 12 de diciembre de 2026\. Su carrera es a 2 vueltas\./.test(f.nota)
      && (await p.filas()).map((r) => r.id).slice(0, 2).join() === 'fly,title:event', f);
    await p.until("import('/src/mdc/eventos-menu.js').then((m) => m.eventosEstado().faltan.includes('falta'))", 8000).catch(() => {});
    f = await fila();
    comprobar('fila «Prueba»: salen las pruebas que están; la que no tiene circuito y las mal escritas, no', f && f.lista === 'copia,final', f);
    comprobar('fila «Prueba»: ni en «Antes de volar» ni en la pausa', await p.evaluate(`(() => { const u = window.__ui; const o = u.screen; const hay = [];
      for (const s of ['launch', 'paused']) { u.screen = s; try { hay.push(u.items().some((r) => r.id === 'title:event')); } finally { u.screen = o; } } return hay.join(); })()`) === 'false,false');
    /* Quien aún no ha volado tiene «Primer vuelo» en lugar de «Volar»: la fila va detrás igual, no encima de todo. */
    const primera = await p.evaluate(`(() => { const u = window.__ui; const o = u.firstRun; u.firstRun = true;
      try { return u.items().map((r) => r.action || r.id).slice(0, 2).join(); } finally { u.firstRun = o; } })()`);
    comprobar('fila «Prueba»: detrás de «Primer vuelo» en la primera visita', primera === 'firstflight,title:event', primera);
    /* Se abre la lista y se elige, como con el ratón. */
    await p.evaluate("(() => { const u = window.__ui; u.setCursor(u.items().findIndex((x) => x.id === 'title:event')); u.select(); })()");
    await p.until("document.querySelectorAll('.drop-opt').length === 2", 3000).catch(() => {});
    comprobar('fila «Prueba»: se abre una lista con las pruebas', await p.evaluate("[...document.querySelectorAll('.drop-opt')].map((o) => o.textContent + (o.classList.contains('on') ? '*' : '')).join()") === 'Copia,Final · Manresa*');
    await p.evaluate("void [...document.querySelectorAll('.drop-opt')].find((o) => o.textContent === 'Copia').click()");
    await p.until("window.__map().ready && window.__map().name === 'Copia de prueba' && window.__ui.screen === 'title'", 90000);
    await p.until("document.getElementById('loading').hidden", 8000).catch(() => {});
    f = await fila();
    const m = await p.evaluate("(() => { const m = window.__map(); return { id: m.id, name: m.name, gates: m.gates, vueltas: window.__ui.trackLaps, elegida: localStorage.getItem('webfpv.mdc.event.v1'), pagina: location.pathname }; })()");
    comprobar('elegir otra prueba rehace la sala con su circuito, sin recargar la página', m.name === 'Copia de prueba' && m.gates === 35 && /index\.html$/.test(m.pagina) && f && f.es === 'copia' && f.valor === 'Copia', { m, f });
    comprobar('y con sus vueltas, y la elección queda guardada', m.vueltas === 3 && m.elegida === 'copia' && /Su carrera es a 3 vueltas\. Fantasmas de tiempos de vuelta\./.test(f.nota), { m, f });
    await p.until('window.__ui.roundsModel && !window.__ui.roundsModel.pending', 15000).catch(() => {});
    const r = await p.evaluate(`(() => { const u = window.__ui; const r = u.roundsModel; if (!r || r.pending) { return null; }
      u.act('rounds'); const lede = u.roundsLede.textContent; u.act('back');
      return { prueba: r.event, mangas: r.groups.reduce((n, g) => n + g.heats.length, 0), nota: r.groups[0].heats[0].note, lede }; })()`);
    comprobar('sus rondas, de solo tiempos de vuelta, cargan sin gates.json y a tres vueltas', r && r.mangas === 18 && /^Copia de prueba, 4 de julio de 2026$/.test(r.prueba) && /Una carrera a 3 vueltas/.test(r.nota), r);
    comprobar('y dicen lo que son: fantasmas de tiempos de vuelta, sin directo', r && /no hay directo completo/.test(r.lede) && /fantasmas de tiempos de vuelta/.test(r.lede)
      && !/leído del directo/.test(r.lede) && !/directo/.test(r.nota), r);
    const armada = await p.evaluate("window.__roundArm('h13r1', null).then(() => { const k = window.__roundPack(); return { n: k.length, vueltas: k.map((g) => g.laps.length).join(), lecturas: k.some((g) => g.gated) }; })");
    comprobar('y una manga suya se arma con sus pilotos, a tres vueltas y sin lecturas', armada.n === 2 && armada.vueltas === '3,3' && armada.lecturas === false, armada);
    await p.evaluate('void window.__roundClear()');
    /* De vuelta a la final, por la fila: sus rondas vuelven a decir que son lecturas del directo. */
    await p.evaluate("void window.__ui.items().find((x) => x.id === 'title:event').pick('final')");
    await p.until("window.__map().ready && /^MDC 2026 Final/.test(window.__map().name) && window.__ui.screen === 'title'", 90000);
    await p.until('window.__ui.roundsModel && !window.__ui.roundsModel.pending', 15000).catch(() => {});
    const vuelve = await p.evaluate("(() => { const u = window.__ui; u.act('rounds'); const lede = u.roundsLede.textContent; u.act('back'); return { lede, vueltas: u.trackLaps, elegida: localStorage.getItem('webfpv.mdc.event.v1') }; })()");
    comprobar('de vuelta a la final: sus dos vueltas y sus rondas leídas del directo', vuelve.vueltas === 2 && vuelve.elegida === 'final' && /leído del directo/.test(vuelve.lede), vuelve);
    /* Fuera lo que no es de la edición: el circuito que falta a propósito, y las peticiones a three.js que quedaron a
     * medias cada vez que `entra` se fue de la página del simulador nada más abrirse. */
    const errores = p.fallos().filter((e) => !/no-existe\.json/.test(e) && !/^cdn proxy failed .*Invalid InterceptionId/.test(e));
    comprobar('sin errores en la consola (pruebas), salvo el circuito que falta', errores.length === 0, errores.slice(0, 5));
  } finally {
    await p.close();
  }
}

/* Las gafas VR dentro de nuestra edición, con un visor simulado. El modo en sí lo prueba npm run test:goggles. */
async function gafas() {
  const p = await navegador({ semilla: [BAJA, `(${pretendHeadset})()`] });
  const boton = () => p.evaluate("(() => { const b = document.querySelector('.mdc-vr'); const r = b.getBoundingClientRect(); return { se_ve: r.width > 0 && r.height > 0 && Boolean(b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))), texto: b.textContent }; })()");
  const foto = async (nombre) => {
    if (process.env.MDC_FOTOS) {
      fs.mkdirSync(process.env.MDC_FOTOS, { recursive: true });
      const { picture } = await p.evaluate('window.__xr.look(true)');
      fs.writeFileSync(path.join(process.env.MDC_FOTOS, `gafas-${nombre}.png`), Buffer.from(picture.split(',')[1], 'base64'));
    }
  };
  try {
    await p.titulo('/mdc/load.html?lang=ca');
    await p.until("document.getElementById('loading').hidden", 5000);     // la cortina de la carga tarda 320 ms en irse
    const t = await boton();
    comprobar('gafas: en el título, un solo botón «VR» en la barra de abajo', t.se_ve && t.texto === 'VR'
      && await p.evaluate("document.querySelector('.goggles-chip').offsetHeight === 0 && document.querySelector('.mdc-vr').getBoundingClientRect().top > innerHeight - 80"), t);
    await p.evaluate("void (window.__ui.act('pilot'), window.__ui.act('vr'))");
    await p.evaluate("void (window.__ui.settings.vrMode = 'fpv', window.__ui.renderMenu())");
    comprobar('gafas: fuera del título y de la pausa, el botón no está', !(await boton()).se_ve);
    const opciones = await p.evaluate("[...window.__ui.vrMenu.querySelectorAll('.row-label')].map((n) => n.textContent)");
    comprobar('gafas: la pantalla «Opcions VR», con sus filas en catalán', ['Mode de visió', 'Format de la pantalla', 'Volar amb els comandaments VR', 'Mode fàcil amb els comandaments VR', 'Seguiment del cap', 'Volar', 'Enrere']
      .every((x) => opciones.includes(x)), opciones);
    await p.evaluate("void (window.__ui.settings.vrMode = 'web', window.__ui.act('title'))");
    await p.accion('fly');
    await p.until("window.__ui.screen === 'launch'", 10000);
    await p.accion('launch-go');
    await p.until("window.__map().ready && window.__ui.screen === 'flight'", 60000);
    comprobar('gafas: volando no hay nada encima de la imagen', !(await boton()).se_ve);
    /* Como una pulsación de verdad: el navegador no da las gafas de otra forma. */
    await p.cdp.send('Runtime.evaluate', { expression: "void (window.__ui.settings.vrMode = 'fpv', window.__ui.act('resume'))", userGesture: true }, p.sessionId);
    await p.until('window.__xr.frames > 10', 120000);
    await p.sleep(800);
    const v = await p.evaluate('window.__xr.look()');
    comprobar('gafas: la biblioteca se ve en los dos ojos', v.left.r - v.left.l > 100 && v.right.r - v.right.l > 100 && v.sum > 0, v);
    await foto('volando');
    /* El modo fácil: sube despacio, se queda a la altura al soltar, y recolocado en el suelo no despega solo. */
    await p.evaluate(`void (window.__palancas = (lx, ly, rx, ry) => { window.__xr.left.axes[2] = lx; window.__xr.left.axes[3] = ly; window.__xr.right.axes[2] = rx; window.__xr.right.axes[3] = ry; },
      window.__nave = () => { const s = window.__stateRef(); return { alto: s[3], sube: s[6], corre: Math.hypot(s[4], s[5]), modo: window.__flightMode() }; })`);
    const vuela = async (palancas, ms) => {
      await p.evaluate(`window.__palancas(${palancas})`);
      let max = 0;
      for (let i = 0; i < ms / 100; i += 1) {
        await p.sleep(100);
        max = Math.max(max, (await p.evaluate('window.__nave()')).sube);
      }
      return { ...(await p.evaluate('window.__nave()')), max };
    };
    const suyos = await p.evaluate('JSON.stringify([window.__ui.settings.rates, window.__ui.settings.cameraAngle, window.__ui.settings.autoReset])');
    const arriba = await vuela([0, -1, 0, 0], 900);
    const quieto = await vuela([0, 0, 0, 0], 2500);
    comprobar('modo fácil: en Angle, sube sin dispararse y al soltar se queda a la altura', quieto.modo === 'angle' && arriba.max > 0.8 && arriba.max < 3
      && quieto.alto > 0.3 && quieto.alto < 3 && Math.abs(quieto.sube) < 0.25 && quieto.corre < 0.5, { arriba, quieto });
    await vuela([0, -1, 0, 0], 500);
    await p.evaluate("void (window.__palancas(0, 0, 0, 0), window.__ui.act('restart'))");
    const suelo = await vuela([0, 0, 0, 0], 1500);
    comprobar('modo fácil: al volver a la salida se queda en el suelo', Math.abs(suelo.alto) < 0.15 && suelo.max < 0.1, suelo);
    comprobar('modo fácil: los ajustes del piloto no cambian', await p.evaluate('JSON.stringify([window.__ui.settings.rates, window.__ui.settings.cameraAngle, window.__ui.settings.autoReset])') === suyos);
    await p.evaluate('void (window.__ui.settings.vrFacil = false)');
    await p.sleep(300);
    comprobar('modo fácil: apagado, vuelve su modo de vuelo', (await p.evaluate('window.__nave()')).modo === 'acro');
    /* Los modos con profundidad: una imagen por ojo. En VR llena los dos ojos de lado a lado. */
    const modo = async (m, dibujados) => {
      await p.evaluate(`void (window.__ui.settings.vrMode = '${m}', window.__ui.onSettings(window.__ui.settings))`);
      await p.sleep(dibujados);
      await foto(m);
      return p.evaluate("(() => { const o = window.__xr.look(); return { l: o.left, r: o.right, eye: o.eye, error: window.__xr.error, ojos: window.__renderStats().calls }; })()");
    };
    const plano = await p.evaluate('window.__renderStats().calls');
    const tresD = await modo('fpv3d', 1500);
    await p.evaluate("void (window.__ui.settings.vrSharp = 'normal')");
    const vr = await modo('vr', 1500);
    const ancho = () => p.evaluate("document.querySelector('canvas').width");
    comprobar('gafas: en VR manda su resolución, no el tope de los gráficos', (await ancho()) === 1200, await ancho());
    comprobar('gafas: FPV 3D, la biblioteca una vez para cada ojo', tresD.l.r - tresD.l.l > 100 && tresD.r.r - tresD.r.l > 100 && tresD.ojos > plano * 1.4 && tresD.error === 0, { plano, tresD });
    comprobar('gafas: VR, la biblioteca llena los dos ojos', [vr.l, vr.r].every((b) => b.r - b.l > vr.eye * 0.97 && b.t - b.b > vr.eye * 0.97) && vr.error === 0, vr);
    await modo('fpv', 900);
    comprobar('gafas: y al dejar el VR vuelve el tope', (await ancho()) !== 1200, await ancho());
    await p.evaluate("void window.__ui.act('back')");
    await p.tap('Escape');
    await p.until("window.__ui.screen === 'paused'", 10000);
    await p.sleep(600);
    const m = await p.evaluate('(() => { const o = {}; window.__ui.gogglesRead(o); return o; })()');
    const filas = m.rows.map((r) => r.label);
    comprobar('gafas: la pausa, en catalán y con las filas de la edición', filas.some((x) => /Sortir i tornar a la web/.test(x))
      && filas.includes('Sortir de VR') && !filas.includes('WebFPV, la versió completa') && !filas.some((x) => /^(Resume|Settings|Restart run)$/.test(x)), filas);
    await foto('pausa');
    await p.evaluate('void window.__xr.session.end()');
    await p.until("!window.__xr.session && window.__ui.screen === 'paused'", 10000);
    comprobar('gafas: al quitárselas, el botón sigue ahí', (await boton()).se_ve);
    comprobar('gafas: y vuelve la fila de WebFPV', await p.evaluate("window.__ui.items().some((r) => r.action === 'mdc-webfpv') && !window.__ui.items().some((r) => r.action === 'mdc-sal-vr')"));

    /* Desde el título: el botón grande, y el menú apuntando con el mando. La hoja cuelga a 1,6 m y mide 1,5 de ancho. */
    await p.evaluate("void (window.__ui.settings.vrMode = 'web', window.__ui.settings.vrSharp = 'normal', window.__ui.act('title'))");
    await p.until("window.__ui.screen === 'title'", 10000);
    await p.evaluate(`void (window.__mando = { handedness: 'right', targetRayMode: 'tracked-pointer', targetRaySpace: { ray: null }, gamepad: { axes: [0, 0, 0, 0], buttons: Array.from({ length: 6 }, () => ({ pressed: false })) } },
      window.__apunta = (px, py) => { const v = [(px / 1240 - 0.5) * 1.5, (0.5 - py / 1080) * 1.5 * 1080 / 1240 - 0.05, -1.6]; const n = Math.hypot(...v); const z = v.map((c) => -c / n);
        window.__mando.targetRaySpace.ray = [1, 0, 0, 0, 0, 1, 0, 0, ...z, 0, 0, 0, 0, 1]; },
      window.__apunta(300, 900), window.__xr.sources = [window.__mando])`);
    /* Mientras se abren las gafas la página no puede trabajar: en un Quest, rehacer el menú ahí las deja congeladas. */
    await p.evaluate(`void (window.__pasos = [], window.__nota = window.__gogglesNote, window.__gogglesNote = (s) => { window.__pasos.push([s, performance.now()]); if (window.__nota) { window.__nota(s); } },
      window.__pinta = window.__ui.renderMenu, window.__ui.renderMenu = function (...a) { window.__pasos.push(['MENU', performance.now()]); return window.__pinta.apply(this, a); })`);
    await p.cdp.send('Runtime.evaluate', { expression: "void document.querySelector('.mdc-vr').click()", userGesture: true }, p.sessionId);
    await p.until('window.__xr.session && window.__gogglesState().shown > 45', 120000).catch(async (e) => {
      throw new Error(`${e.message} ${await p.evaluate('JSON.stringify([window.__pasos, window.__gogglesState(), window.__ui.settings.graphics, window.__map().graphics, window.__xr.error])')}`);
    });
    await p.sleep(500);
    const pasos = await p.evaluate("(window.__ui.renderMenu = window.__pinta, window.__pasos)");
    const de = pasos.findIndex((x) => x[0] === 'ask');
    const a = pasos.findIndex((x) => x[0] === 'settled');
    comprobar('gafas: mientras se abren, el menú no se rehace', de >= 0 && a > de && !pasos.slice(de, a).some((x) => x[0] === 'MENU'), pasos);
    const dentro = await p.evaluate("({ modo: window.__ui.settings.vrMode, filas: window.__ui.items().map((r) => r.action) })");
    comprobar('gafas: del título se entra en VR, sin las filas que piden el navegador', dentro.modo === 'vr' && dentro.filas.join() === 'fly,quad,pilot,mdc-sal-vr,host-back', dentro);
    const gatillo = async () => {
      await p.evaluate('void (window.__mando.gamepad.buttons[0].pressed = true)');
      await p.sleep(120);
      await p.evaluate('void (window.__mando.gamepad.buttons[0].pressed = false)');
      await p.sleep(400);
    };
    await p.evaluate('window.__apunta(300, 214 + 66 * 2 + 33)');
    await p.sleep(200);
    comprobar('gafas: apuntar a una fila la elige', await p.evaluate("window.__ui.items()[window.__ui.cursor].action") === 'pilot');
    await foto('titulo');
    await gatillo();
    comprobar('gafas: y el gatillo la abre, sin salir', await p.evaluate("window.__ui.screen === 'pilot' && Boolean(window.__xr.session)"));
    await p.evaluate("void (window.__ui.act('vr'), window.__apunta(1100, 214 + 66 + 33))");
    await p.sleep(200);
    await gatillo();
    comprobar('gafas: una fila con valor cambia al pulsarla', await p.evaluate('window.__ui.settings.vrSharp') === 'high');
    const modos = [];
    for (let i = 0; i < 4; i += 1) {
      modos.push(await p.evaluate("(window.__ui.items().find((r) => r.label === 'View mode').adjust(1), window.__ui.onSettings(window.__ui.settings), window.__ui.renderMenu(), window.__ui.settings.vrMode)"));
      await p.sleep(150);
    }
    comprobar('gafas: cambiar de modo dentro da la vuelta sin pasar por «Web», que las cerraba', modos.join() === 'fpv,fpv3d,vr,fpv' && await p.evaluate('Boolean(window.__xr.session)'), modos);
    await p.evaluate("void (window.__ui.settings.vrMode = 'vr', window.__ui.act('back'))");
    /* Los gráficos cambiados dentro piden reiniciar: aplicar, o como estaban. */
    const antes = await p.evaluate('window.__ui.settings.graphics');
    const otros = antes === 'medium' ? 'high' : 'medium';
    const cambia = () => p.evaluate(`void (window.__ui.settings.graphics = '${otros}', window.__ui.settings.graphicsAuto = false, window.__ui.onSettings(window.__ui.settings), window.__ui.renderMenu(), window.__ui.back())`);
    const pantalla = () => p.evaluate('({ en: window.__ui.screen, filas: window.__ui.items().map((r) => r.action || r.label), graficos: window.__ui.settings.graphics })');
    await cambia();
    const pide = await pantalla();
    comprobar('gafas: al salir de Configuración con otros gráficos, pregunta', pide.en === 'pilot' && pide.filas.join() === 'mdc-aplica,mdc-deixa', pide);
    await p.sleep(200);
    await foto('pregunta');
    await p.evaluate("void window.__ui.act('mdc-deixa')");
    const deja = await pantalla();
    comprobar('gafas: «Dejarlos como estaban» los devuelve y sale', deja.en === 'title' && deja.graficos === antes, deja);
    await p.evaluate("void (window.__ui.act('pilot'), window.__ui.back())");
    comprobar('gafas: sin cambios no pregunta nada', (await pantalla()).en === 'title');
    await p.evaluate("void window.__ui.act('pilot')");
    await cambia();
    await p.evaluate("void window.__ui.act('mdc-aplica')");
    await p.until(`!window.__xr.session && window.__map().ready && window.__map().graphics !== '${antes}'`, 40000);
    comprobar('gafas: «Aplicar y reiniciar» rehace la sala con ellos', (await pantalla()).graficos === otros);
    await p.evaluate(`void (window.__ui.settings.graphics = '${antes}', window.__ui.onSettings(window.__ui.settings))`);
    await p.sleep(300);
    await p.until("window.__map().ready && window.__ui.screen !== 'loading'", 40000);
    await p.evaluate("void window.__ui.act('title')");
    await p.sleep(300);
    await p.until('!window.__xr.session', 10000);

    /* Desde la maqueta de la web, con una bola en la mano (?llum=): su luz lo tapa todo hasta estar dentro. */
    await p.ir('/mdc/load.html?lang=ca&title=start&llum=0');
    await p.until("document.querySelector('.mdc-llum-peu')", 60000);
    comprobar('luz: con el circuito listo, solo «Entrar en VR» y el menú normal', await p.evaluate("[...document.querySelectorAll('.mdc-llum-peu button')].map((b) => b.textContent).join()") === 'Entrar en VR,Veure el menú normal'
      && await p.evaluate("document.elementFromPoint(640, 30).closest('.mdc-vr') === null"));
    await p.evaluate("void (window.__ui.settings.vrMode = 'fpv')");
    await p.cdp.send('Runtime.evaluate', { expression: "void document.querySelector('.mdc-llum-peu .mdc-entra-vr').click()", userGesture: true }, p.sessionId);
    await p.until('window.__xr.session && window.__gogglesState().shown > 2', 30000);
    comprobar('luz: se entra de pie en la sala, aunque se hubiera elegido otro modo', await p.evaluate("window.__ui.settings.vrMode") === 'vr');
    await p.evaluate('void window.__xr.session.end()');
    await p.until('!window.__xr.session', 10000);
    await p.sleep(300);
    comprobar('luz: al salir, el título de siempre', await p.evaluate("!document.querySelector('.mdc-llum-peu') && !document.documentElement.classList.contains('mdc-llum') && !location.search.includes('llum') && window.__ui.screen === 'title'"));
    comprobar('gafas: sin errores en la consola', p.fallos().length === 0, p.fallos().slice(0, 5));
  } finally {
    await p.close();
  }
}

/* La vuelta de carrera grabada, pasada por el contador de puertas de verdad, y el aspecto en unos cuantos sitios. */
async function vuelta() {
  /* Con «menos movimiento»: las luces y las pantallas, quietas, para que la foto no dependa del momento en que se hace. */
  const QUIETA = "{ const de = matchMedia.bind(window); window.matchMedia = (q) => (/reduced-motion/.test(q) ? { matches: true, addEventListener() {}, removeEventListener() {} } : de(q)); }";
  const p = await navegador({ ancho: 640, alto: 480, semilla: [BAJA, QUIETA] });
  try {
    await p.ir('/mdc/load.html?lang=ca&fly=1&still=24&size=320&route=/mdc/tools/route.json&look=/mdc/tools/look.json');
    await p.until('window.__fly && window.__fly.isReady', 60000);
    const r = await p.evaluate("import('/mdc/tools/fly_race.js').then((m) => m.flyRace())");
    const orden = r.list.map((x) => x.station);
    comprobar('la vuelta grabada pasa las 35 puertas, en orden', r.stations === 35 && orden.slice(0, 35).every((s, i) => s === i), { ...r, list: orden.join(' ') });
    comprobar('y cierra una vuelta en su tiempo (55,46 s)', r.laps.length === 1 && Math.abs(r.laps[0] - 55460) < 150, r.laps);
    /* Movida medio metro a un lado, la misma vuelta no puede contar: que el contador no regale puertas. */
    const mal = await p.evaluate("import('/mdc/tools/fly_race.js').then((m) => m.flyRace(60, [0, 0, 6]))");
    comprobar('volando seis metros por encima no cuenta', mal.credited < 3, { contadas: mal.credited });

    const LADO = [16, 12];
    const ahora = {};
    const fotos = {};
    for (const t of [24, 30, 38, 46, 56, 64, 74]) {
      await p.evaluate(`window.__fly.pose(${t}).then(() => window.__fly.pose(${t})).then(() => 0)`);
      const g = await p.evaluate(`window.__fly.grab().then((u) => new Promise((ok) => { const i = new Image(); i.onload = () => {
        const c = document.createElement('canvas'); c.width = ${LADO[0]}; c.height = ${LADO[1]}; const x = c.getContext('2d', { willReadFrequently: true });
        x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data; const o = [];
        for (let k = 0; k < d.length; k += 4) { o.push(d[k], d[k + 1], d[k + 2]); } ok({ u, o }); }; i.src = u; }))`);
      ahora[t] = g.o;
      fotos[t] = g.u;
    }
    const media = (l) => l.reduce((s, v) => s + v, 0) / l.length;
    comprobar('en ningún sitio se ve negro ni quemado', Object.values(ahora).every((l) => media(l) > 25 && media(l) < 235),
      Object.fromEntries(Object.entries(ahora).map(([t, l]) => [t, Math.round(media(l))])));
    if (ACTUALIZAR) {
      fs.writeFileSync(ruta(F_ASPECTO), `${JSON.stringify(ahora)}\n`);
      console.log(`  escrito  ${F_ASPECTO}`);
    } else {
      const antes = JSON.parse(leer(F_ASPECTO));
      const dif = Object.fromEntries(Object.keys(antes).map((t) => [t, Number(media(antes[t].map((v, i) => Math.abs(v - ahora[t][i]))).toFixed(1))]));
      const lejos = Object.keys(dif).filter((t) => !(dif[t] < 6));
      let donde = '';
      if (lejos.length) {
        const dir = process.env.MDC_FOTOS || fs.mkdtempSync(path.join(TEMPORAL_DE_SIEMPRE, 'mdc-aspecto-'));
        fs.mkdirSync(dir, { recursive: true });
        for (const t of lejos) {
          fs.writeFileSync(path.join(dir, `segundo-${t}.jpg`), Buffer.from(fotos[t].split(',')[1], 'base64'));
        }
        donde = `fotos en ${dir}`;
      }
      revisar('la biblioteca se ve como cuando se dio por buena', lejos.length === 0, { 'diferencia por segundo de vuelta (máximo 6)': dif, donde });
      if (process.argv.includes('--todo')) {
        console.log(`           diferencia de aspecto: ${JSON.stringify(dif)}`);
      }
    }
    comprobar('sin errores en la consola (vuelo)', p.fallos().length === 0, p.fallos().slice(0, 5));
  } finally {
    await p.close();
  }
}

/* ------------------------------------------------------------------ */

/* El diario de las gafas (src/mdc/diario.js), con el receptor de verdad detrás: que cuente los pasos, que avise si la
 * página se queda colgada y que no lleve nada del piloto. */
async function diario() {
  const receptor = (await modulo('mdc/deploy/receptor.js')).default;
  const lineas = [];
  const TIPOS = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', wasm: 'application/wasm' };
  const casa = http.createServer((q, r) => {
    const url = new URL(q.url, `http://${q.headers.host}`);
    if (url.pathname === '/mdc/diario') {
      const trozos = [];
      q.on('data', (d) => trozos.push(d));
      q.on('end', async () => {
        const de = console.log;
        console.log = (x) => lineas.push(JSON.parse(x));
        const s = await receptor.fetch(new Request(url, { method: q.method, headers: { origin: q.headers.origin || '' }, body: q.method === 'POST' ? Buffer.concat(trozos) : undefined }));
        console.log = de;
        r.writeHead(s.status).end();
      });
      return;
    }
    const f = path.join(RAIZ, decodeURIComponent(url.pathname));
    fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': TIPOS[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' }).end(d)));
  });
  await new Promise((listo) => { casa.listen(0, '127.0.0.1', listo); });
  const aqui = `http://127.0.0.1:${casa.address().port}`;
  const p = await navegador({ semilla: [BAJA, `(${pretendHeadset})()`] });
  try {
    await p.cdp.send('Page.navigate', { url: `${aqui}/mdc/load.html?lang=es` }, p.sessionId);
    await p.until("window.__shellReady && window.__ui && window.__ui.screen === 'title'", 60000);
    comprobar('diario: fuera de la web de pruebas no se carga', await p.evaluate('window.__gogglesNote === undefined'));
    await p.cdp.send('Page.navigate', { url: `${aqui}/index.html?map=custom&craft=whoop65&lang=es&diario` }, p.sessionId);
    await p.sleep(500);
    await p.until("window.__shellReady && window.__ui && window.__ui.screen === 'title' && !!window.__gogglesNote", 60000);
    await p.sleep(1200);
    await p.accion('fly');
    await p.until("window.__ui.screen === 'launch'", 10000);
    comprobar('diario: sin gafas no manda nada', lineas.length === 0, lineas);
    await p.cdp.send('Runtime.evaluate', { expression: "void (window.__ui.settings.vrMode = 'vr', window.__ui.settings.vrSharp = 'normal', window.__ui.act('launch-go'))", userGesture: true }, p.sessionId);
    await p.until('window.__xr.frames > 5', 120000);
    await p.sleep(1500);
    await p.evaluate("void setTimeout(() => { throw new Error('prueba del diario'); }, 0)");
    /* Sin los pasos durante el atasco: el «wake» del vigilante alarga el plazo y taparía el fallo. */
    await p.evaluate('void setTimeout(() => { window.__gogglesNote = null; const t = performance.now(); while (performance.now() - t < 6000) {} }, 100)');
    await p.sleep(3500);
    const todo = () => lineas.flatMap((l) => l.lote);
    /* Hasta que llegue, y no un rato fijo: el ordenador de GitHub va mucho más lento. */
    const llega = async (que) => {
      for (let i = 0; i < 100 && !que(); i += 1) {
        await p.sleep(200);
      }
    };
    await llega(() => todo().some((x) => x.que === 'callada'));
    const callada = todo().find((x) => x.que === 'callada');
    comprobar('diario: avisa mientras la página está colgada', Boolean(callada && callada.dato.ultimo), callada);
    const hay = (que, si) => todo().some((x) => x.que === que && si(x.dato));
    await llega(() => hay('error', (d) => /prueba del diario/.test(d)) && hay('vuelve', (d) => d > 5000) && hay('paso', (d) => d === 'shown'));
    const pasos = todo().filter((x) => x.que === 'paso').map((x) => x.dato);
    comprobar('diario: los pasos de la entrada', ['ask', 'session', 'compatible', 'layer', 'spaces', 'start', 'started', 'shown'].every((x) => pasos.includes(x)), pasos);
    const e = todo().filter((x) => x.que === 'estado').at(-1);
    comprobar('diario: y el estado del dibujo', e && e.dato.up && e.dato.asked > 0 && e.dato.drawn > 0 && e.dato.canvas[0] === 1200, e);
    comprobar('diario: los errores y la vuelta', hay('error', (d) => /prueba del diario/.test(d)) && hay('vuelve', (d) => d > 5000),
      todo().filter((x) => x.que === 'error' || x.que === 'vuelve' || x.que === 'callada'));
    await llega(() => todo().slice(todo().findIndex((x) => x.que === 'vuelve' && x.dato > 5000)).some((x) => x.que === 'estado'));
    comprobar('diario: y sigue contando después de un atasco', !hay('fin', () => true)
      && todo().slice(todo().findIndex((x) => x.que === 'vuelve' && x.dato > 5000)).some((x) => x.que === 'estado'), todo().slice(-4));
    comprobar('diario: nada del piloto', !/pilotName|callsign|"name"|email|lap/i.test(JSON.stringify(lineas)));
    const pide = (cabeza, body) => receptor.fetch(new Request(`${aqui}/mdc/diario`, { method: 'POST', headers: cabeza, body })).then((s) => s.status);
    comprobar('diario: el receptor rechaza lo de fuera, lo enorme y lo roto', same([await pide({ origin: 'https://otra.web' }, '{}'), await pide({ origin: aqui }, 'x'.repeat(40000)), await pide({ origin: aqui }, '{')], [403, 413, 400]));
  } finally {
    await p.close();
    casa.closeAllConnections();
    casa.close();
  }
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const PARTES = { ficheros, circuito, pruebas, lints, menus, web, entrada, eventos, vuelta, gafas, diario };
const elegidas = Object.entries(PARTES).filter(([n]) => !SOLO || SOLO.split(',').includes(n));
if (!elegidas.length) {
  console.error(`No hay ninguna parte «${SOLO}»: ${Object.keys(PARTES).join(', ')}`);
  process.exit(1);
}
const t0 = Date.now();
const tiempos = [];
const hacer = async ([n, fn]) => {
  const t = Date.now();
  await fn().catch((e) => comprobar(`${n}: ha llegado al final`, false, e.stack || e.message));
  tiempos.push(`${n} ${((Date.now() - t) / 1000).toFixed(0)}`);
};
/* Los navegadores, de uno en uno: dibujan sin tarjeta gráfica y dos a la vez tardan más que uno detrás de otro. */
const CON_NAVEGADOR = ['menus', 'web', 'entrada', 'eventos', 'vuelta', 'gafas', 'diario'];
await Promise.all([
  ...elegidas.filter(([n]) => !CON_NAVEGADOR.includes(n)).map(hacer),
  (async () => {
    for (const e of elegidas.filter(([n]) => CON_NAVEGADOR.includes(n))) {
      await hacer(e);
    }
  })(),
]);
const rotas = notas.filter((n) => !n.ok && n.tipo === 'ROTURA').length;
const dudas = notas.filter((n) => !n.ok && n.tipo === 'REVISAR').length;
console.log(`funcional: ${notas.length - rotas - dudas} de ${notas.length} bien, ${rotas} rotas, ${dudas} por revisar (${((Date.now() - t0) / 1000).toFixed(0)} s: ${tiempos.join(', ')})`);
process.exit(rotas ? 1 : dudas ? 3 : 0);
