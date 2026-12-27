// funcional.mjs: comprueba que la edición MDC hace lo que tiene que hacer.
//
//   node mdc/tests/funcional.mjs                todo, medio minuto
//   node mdc/tests/funcional.mjs --todo         enseña también lo que va bien
//   node mdc/tests/funcional.mjs --solo=menus   una parte: ficheros, circuito, pruebas, telefono, rondas, lints, menus, tele, web, vuelta, entrada, eventos, movil, prestada, gafas, diario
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
  const { fallosDeForma, novedadDe } = await modulo('mdc/tests/novedades.mjs');
  const lista = JSON.parse(leer('mdc/novedades.json'));
  comprobar('novedades: en los tres idiomas y en orden', fallosDeForma(lista).length === 0, fallosDeForma(lista));
  const una = lista[0];
  comprobar('novedades: sin un idioma, con código o repetida, se nota', fallosDeForma([{ ...una, ca: undefined }]).length > 0
    && fallosDeForma([{ ...una, es: { t: '<b>', l: una.es.l } }]).length > 0 && fallosDeForma([una, una]).length > 0);
  comprobar('novedades: publicar pide el texto o el motivo, no las dos cosas ni ninguna', Boolean(!novedadDe([una], `## ${una.v} — x\n`, una.v, una.fecha).fallo
    && novedadDe([una], `## ${una.v} — x\n`, una.v, '2000-01-01').fallo && novedadDe([una], '## 9.9 — x\n', '9.9', una.fecha).fallo
    && !novedadDe([una], '## 9.9 — x\n\nNovedades: no (solo tests).\n', '9.9', una.fecha).fallo
    && novedadDe([una], `## ${una.v} — x\n\nNovedades: no (solo tests).\n`, una.v, una.fecha).fallo));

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

/* Quién no recuerda el modo VR de una vez para otra: solo teléfonos y tabletas. */
async function telefono() {
  const A = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0';
  const X = 'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/43.0 Chrome/150.0.0.0 VR Safari/537.36';
  const pistas = (platform, mobile, formFactors) => ({ platform, mobile, formFactors });
  const casos = [
    ['Pixel, Chrome', true, `${A} Mobile Safari/537.36`, pistas('Android', true, ['Mobile'])],
    ['teléfono sin formFactors', true, `${A} Mobile Safari/537.36`, pistas('Android', true)],
    ['teléfono sin pistas del navegador', true, `${A} Mobile Safari/537.36`],
    ['tableta Android', true, `${A} Safari/537.36`, pistas('Android', false, ['Tablet'])],
    ['Quest', false, X, pistas('Linux', false)],
    ['Quest en modo móvil', false, X.replace('X11; Linux x86_64', 'Linux; Android 14').replace(' VR ', ' Mobile VR '), pistas('Android', true, ['Mobile'])],
    ['Pico', false, `${A.replace('K)', 'A8110)')} PicoBrowser/4.0 Mobile Safari/537.36`, pistas('Android', true)],
    ['Wolvic', false, 'Mozilla/5.0 (Android 12; Mobile VR; rv:121.0) Gecko/121.0 Firefox/121.0 Wolvic/1.6'],
    ['Android XR', false, `${A} Safari/537.36`, pistas('Android', false, ['Desktop', 'XR'])],
    ['Android que no se sabe qué es', false, `${A} Safari/537.36`, pistas('Android', false)],
    ['Windows con unas gafas conectadas', false, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/150.0.0.0 Safari/537.36', pistas('Windows', false, ['Desktop'])],
    ['Vision Pro', false, 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15'],
    ['iPhone', false, 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Version/26.0 Mobile/15E148 Safari/604.1'],
  ];
  /* En el navegador: mdc.js arrastra módulos que fuera de él no cargan. */
  const p = await navegador({ semilla: [BAJA] });
  try {
    await p.titulo('/mdc/load.html?lang=ca');
    const salen = await p.evaluate(`(async () => {
      const { mdcTelefono } = await import('/src/mdc/mdc.js');
      return Promise.all(${JSON.stringify(casos)}.map(([, , userAgent, d]) => mdcTelefono({ userAgent,
        userAgentData: d ? { ...d, getHighEntropyValues: async () => (d.formFactors ? { formFactors: d.formFactors } : {}) } : undefined })));
    })()`);
    casos.forEach(([quien, debe], i) => comprobar(`VR en ${quien}: ${debe ? 'solo si se pide' : 'recuerda el modo'}`, salen[i] === debe, { sale: salen[i] }));
  } finally {
    await p.close();
  }
}

/*
 * Los fantasmas de las rondas pasan por cada puerta a la hora de su tabla (mdc/PROCEDIMIENTOS.md, 5). Que la tabla sea la de
 * la carrera no lo mira. Solo si el simulador lleva rondas.
 */
async function rondas() {
  if (!fs.existsSync(ruta('mdc/rounds'))) {
    return;
  }
  const r = await correr(process.execPath, [ruta('mdc/tools/check_rounds.mjs')]);
  comprobar('rondas: cada fantasma pasa por cada puerta a la hora de su tabla (mdc/tools/check_rounds.mjs)', r.codigo === 0, r.salida.slice(-800));
  const { readRoundsIndex } = await import(pathToFileURL(ruta('src/game/rounds.js')).href);
  const indice = JSON.parse(fs.readFileSync(ruta('mdc/rounds/mdc26/index.json'), 'utf8'));
  const nombres = readRoundsIndex(indice, indice.track).heats.map((h) => h.name);
  /* La señal de salida, con un audio de mentira: 3, 2, 1 y GO, cada uno una vez, y callada donde toca. */
  const { salidaFrame } = await import(pathToFileURL(ruta('src/mdc/pitidos.js')).href);
  const senal = (pasos, cambios = {}) => {
    const tonos = [];
    const nada = () => {};
    const audio = { enabled: true, mix: { effects: 1 }, cueBus: {}, duckFlight: nada, music: { duckNow: nada },
      ctx: { currentTime: 0,
        createOscillator: () => { const f = {}; return { frequency: f, connect: nada, start: () => tonos.push(f.value), stop: nada }; },
        createGain: () => ({ gain: { setValueAtTime: nada, exponentialRampToValueAtTime: nada }, connect: nada }) }, ...cambios };
    const reloj = { goMs: 3000 };
    pasos.forEach((t) => salidaFrame(audio, reloj, t));
    return tonos;
  };
  const cuenta = Array.from({ length: 400 }, (_, i) => -3000 + i * 16);
  const toca = senal(cuenta);
  comprobar('rondas: la salida suena 3, 2, 1 y GO, el GO más agudo', toca.length === 4 && toca[0] === toca[2] && toca[3] > toca[0], toca);
  comprobar('rondas: sin sonido, con los efectos a cero o con el GO pasado, callada', !senal(cuenta, { enabled: false }).length
    && !senal(cuenta, { mix: { effects: 0 } }).length && !senal([900, 1000]).length);
  comprobar('rondas: las 18 carreras, y ninguna se lee «Roun»', nombres.length === 18 && nombres.includes('A Round 1') && !nombres.some((n) => /\bRoun\b/.test(n)), nombres);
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
  /* Se abre en un fichero de texto (con extensión: sin ella, Chrome lo descarga), para oír la red desde la primera petición del simulador. */
  const p = await openPage({
    root: RAIZ, width: ancho, height: alto, url: '/mdc/novedades.json', physics: 'pilot', seed: [SIN_TACTIL, SIN_GAFAS, ...semilla],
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
const BAJA = "localStorage.getItem('webfpv.settings.v3') || localStorage.setItem('webfpv.settings.v3', JSON.stringify({ graphics: 'low', vrSharp: 'normal' }))";

/* La retransmisión de una manga (src/mdc/tele.js): las 18 se abren, acaban como la carrera y enseñan a alguien casi siempre. */
async function tele() {
  const p = await navegador({ semilla: [BAJA] });
  try {
    /* Las fotos son de la web: aquí se cortan, y tiene que salir la inicial. */
    await p.cdp.send('Network.setBlockedURLs', { urls: ['*minidronechampionship.com*'] }, p.sessionId);
    await p.titulo('/mdc/load.html?lang=es');
    await p.until('window.__ui.roundsModel && !window.__ui.roundsModel.pending', 20000);
    const abre = async (id) => {
      await p.accion(`rounds-tele:${id}`);
      await p.until('window.__tele()', 15000);
    };
    const mira = () => p.evaluate('window.__tele().estado()');
    const tecla = (key) => p.evaluate(`void window.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(key)}, bubbles: true, cancelable: true }))`);
    /* Una música sonando de verdad: la de los menús o una de las de vuelo. */
    const suena = async (cual) => {
      const es = cual === 'menu' ? '/chillhouse3\\./.test(m.el.src)' : '!/chillhouse3\\./.test(m.el.src)';
      await p.until(`(() => { const m = window.__audio.music; return m.context === '${cual}' && m.el && !m.el.paused && m.el.currentTime > 0 && ${es}; })()`, 8000).catch(() => {});
      return p.evaluate(`(() => { const m = window.__audio.music; return { bien: m.context === '${cual}' && Boolean(m.el) && !m.el.paused && m.el.currentTime > 0 && ${es}, es: m.el && m.el.src.split('/').pop() }; })()`);
    };
    await p.tap('ArrowDown'); /* el primer gesto, que es el que deja sonar */
    const musica = [await suena('menu')];
    await p.accion('rounds');
    await p.accion('rounds-heat:h30r1');
    const filas = (await p.filas()).map((f) => f.id);
    comprobar('retransmisión: su fila, justo debajo de «Volar con todos»', filas.indexOf('rounds-tele:h30r1') === filas.indexOf('rounds-go:h30r1:all') + 1, filas);
    await abre('h30r1');
    await p.sleep(500);
    const cartas = await p.evaluate(`({ cartas: [...document.querySelectorAll('.mdc-tv-carta')].map((c) => [c.querySelector('h3').textContent, c.querySelector('.mdc-tv-foto').textContent,
      ...[...c.querySelectorAll('dd')].map((d) => d.textContent)].join('|')), menu: getComputedStyle(document.querySelector('#ui')).visibility })`);
    comprobar('retransmisión: la presentación, con lo de antes de la carrera, y la inicial si no llega la foto', cartas.cartas.join() === [
      'Blessed|B|8º · 156 puntos|33.78 s · 1ª|Ganó la 1ª ronda', 'Jaume|J|3º · 188 puntos|42.22 s · 6ª|Ganó la 3ª ronda',
      'Dr. Whoop|D|2º · 212 puntos|34.06 s · 2ª|3º en dos rondas'].join() && cartas.menu === 'hidden', cartas);
    musica.push(await suena('flight'));
    await tecla('Enter');
    await p.sleep(400);
    const corre = await mira();
    await tecla(' ');
    const para = await mira();
    await tecla('ArrowRight');
    await tecla('ArrowRight');
    await p.sleep(300);
    const salto = await mira();
    comprobar('retransmisión: corre, se para y salta de 5 en 5 segundos', !corre.presenta && corre.t > -3000 && !corre.parado && para.parado && Math.abs(salto.t - para.t - 10000) < 1, { corre: corre.t, para: para.t, salto: salto.t });
    /* La cara de cada uno, con su nombre, antes y después de que cambie el orden. */
    const caras = [];
    for (const ms of [1500, 11000, 26000, 60000]) {
      await p.evaluate(`window.__tele().ve(${ms})`);
      await p.sleep(200);
      caras.push(await p.evaluate("[...document.querySelectorAll('.mdc-tv-fila')].map((f) => `${f.querySelector('b').textContent}=${f.querySelector('.mdc-tv-cara')?.dataset.de}`).join()"));
    }
    comprobar('retransmisión: en la clasificación, cada cara con su piloto aunque cambie el orden',
      new Set(caras).size > 1 && caras.every((l) => l.split(',').length === 3 && l.split(',').every((q) => q.split('=')[0] === q.split('=')[1])), caras);
    await tecla('3');
    await p.sleep(200);
    const fija = await mira();
    await tecla('0');
    await p.sleep(200);
    comprobar('retransmisión: una cámara fija, y otra vez la automática', fija.camara === 'panal' && fija.fija === 2 && (await mira()).fija === -1, fija);
    /* Detrás de cada dron: se le ve, no se le echa encima y no da tirones. Y ocultar la interfaz. */
    const dron = await p.evaluate(`(async () => {
      const tele = window.__tele();
      const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms));
      tele.para(true);
      const boton = [...document.querySelectorAll('.mdc-tv-lista button')].filter((b) => /^Dron \\d · ./.test(b.textContent));
      const camaras = [];
      for (const b of boton) { b.click(); await pausa(80); camaras.push(tele.estado().camara); }
      /* Tocar a un piloto en la clasificación, con cada tipo de cámara: 0 la automática, 3 una fija, 11 el dron 1. */
      const camara = async (i) => { document.querySelectorAll('.mdc-tv-lista button')[i].click(); await pausa(80); };
      const toca = async (i) => {
        const q = document.querySelectorAll('.mdc-tv-fila')[i].getBoundingClientRect();
        const da = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
        (da.closest('button') || da).click(); await pausa(80);
        const e = tele.estado();
        const marca = [...document.querySelectorAll('.mdc-tv-fila[aria-pressed="true"] b')].map((b) => b.textContent).join();
        return { ...e, bien: marca === (e.foco || ''), quien: document.querySelectorAll('.mdc-tv-fila b')[i].textContent };
      };
      const pilotos = [];
      await camara(0);
      for (const i of [0, 1, 2]) { const e = await toca(i); pilotos.push(e.bien && e.foco === e.quien && e.fija === -1); }
      await camara(3); pilotos.push(tele.estado().foco === null);
      let e = await toca(1); pilotos.push(e.bien && e.foco === e.quien && e.camara === 'panal');
      e = await toca(1); pilotos.push(e.bien && e.foco === null && e.camara === 'panal');
      await camara(11);
      for (const i of [0, 1, 2]) { e = await toca(i); pilotos.push(e.bien && e.foco === e.quien && document.querySelector('.mdc-tv-sitio').textContent === e.quien); }
      await camara(0); pilotos.push(tele.estado().foco === null);
      const ve = (s) => getComputedStyle(document.querySelector(s)).visibility === 'visible';
      const paneles = ['.mdc-tv-orden', '.mdc-tv-lado', '.mdc-tv-barra'];
      document.querySelector('.mdc-tv-oculta').click(); await pausa(80);
      const oculto = paneles.every((s) => !ve(s)) && tele.estado().limpia;
      const parado = tele.estado().parado;
      document.querySelector('.mdc-tv-capa').click(); await pausa(80);
      const vuelve = paneles.every(ve) && !tele.estado().limpia && tele.estado().parado === parado;
      return { camaras: camaras.join(), detras: tele.detras(), siguiendo: tele.siguiendo(), pilotos, oculto, vuelve };
    })()`);
    comprobar('retransmisión: una cámara detrás de cada dron, que lo ve, no se le echa encima y no da tirones',
      dron.camaras === 'dron1,dron2,dron3' && dron.detras.every((q) => q.ve > 0.95 && q.cerca > 0.2 && q.picado < 0.7 && q.tiron < 30), dron);
    comprobar('retransmisión: tocar a un piloto en la clasificación lo sigue con la cámara que haya, y elegir una cámara vuelve a la general',
      dron.pilotos.length === 10 && dron.pilotos.every(Boolean), dron.pilotos);
    comprobar('retransmisión: siguiendo a un piloto en automático, se le ve casi siempre, dentro del cuadro y sin cortar a cada momento',
      dron.siguiendo.every((q) => q.visto > 0.88 && q.aparta < 1 && q.cortes < 20), dron.siguiendo);
    comprobar('retransmisión: «Ocultar» deja solo la carrera y al tocar la pantalla vuelve todo, sin pararla ni arrancarla', dron.oculto && dron.vuelve, dron);
    /* De pie: que se vea la carrera, que el mapa crezca al tocarlo y que todo quepa. */
    const pie = [];
    await tecla('9'); /* la cámara de nombre más largo */
    for (const ancho of [360, 412]) {
      await p.cdp.send('Emulation.setDeviceMetricsOverride', { width: ancho, height: 740, deviceScaleFactor: 1, mobile: false }, p.sessionId);
      await p.sleep(400);
      pie.push(await p.evaluate(`(async () => {
        const r = (s) => { const q = document.querySelector(s).getBoundingClientRect(); return { x: q.left, y: q.top, x2: q.right, y2: q.bottom }; };
        const espera = () => new Promise((ok) => setTimeout(ok, 120));
        const caras = [...document.querySelectorAll('.mdc-tv-cara')].map((e) => e.getBoundingClientRect());
        const botones = [...document.querySelectorAll('.mdc-tv-mandos button')].filter((b) => b.offsetWidth && !b.closest('.mdc-tv-lista, .mdc-tv-oculta')).map((b) => b.getBoundingClientRect()).sort((a, b) => a.left - b.left);
        const chico = r('.mdc-tv-mapa');
        const libre = r('.mdc-tv-barra').y - Math.max(chico.y2, r('.mdc-tv-orden').y2);
        const aLaPar = r('.mdc-tv-orden').x2 <= chico.x && chico.x2 <= innerWidth;
        document.querySelector('.mdc-tv-amplia').click(); await espera();
        const grande = r('.mdc-tv-mapa');
        document.querySelector('.mdc-tv-amplia').click(); await espera();
        const vels = [];
        for (let i = 0; i < 3; i += 1) { const g = document.querySelector('.mdc-tv-gira'); g.click(); vels.push(g.textContent); }
        return { libre: libre / innerHeight, aLaPar, crece: grande.x2 - grande.x > 1.8 * (chico.x2 - chico.x) && r('.mdc-tv-mapa').x === chico.x, vels: vels.join(),
          caras: caras.every((q, i) => !i || q.top >= caras[i - 1].bottom), entero: [...document.querySelectorAll('.mdc-tv-sitio, .mdc-tv-fila b')].every((q) => q.scrollWidth <= q.clientWidth + 1), oculta: r('.mdc-tv-oculta').x >= 10 && r('.mdc-tv-oculta').x2 < r('.mdc-tv-tiempo').x && r('.mdc-tv-oculta').y2 <= r('.mdc-tv-barra').y + 1, botones: botones.length === 6 && botones.every((q, i) => q.right <= innerWidth - 10 && (!i || q.left >= botones[i - 1].right - 0.5)) };
      })()`));
    }
    await tecla('0');
    await p.cdp.send('Emulation.setDeviceMetricsOverride', { width: 960, height: 540, deviceScaleFactor: 1, mobile: false }, p.sessionId);
    comprobar('retransmisión: con el teléfono de pie, casi todo es carrera, el mapa crece al tocarlo y los mandos caben',
      pie.every((q) => q.libre > 0.6 && q.aLaPar && q.crece && q.caras && q.entero && q.oculta && q.botones && q.vels === '½×,¼×,1×'), pie);
    await tecla('Escape');
    await p.sleep(300);
    comprobar('retransmisión: al salir, el menú de la manga y ninguna ronda armada', await p.evaluate("!window.__tele() && !document.querySelector('.mdc-tv') && window.__ui.screen === 'rounds' && window.__ui.roundsHeat === 'h30r1' && !window.__roundPack()"));
    musica.push(await suena('menu'));
    comprobar('retransmisión: suena la música de vuelo, y al salir vuelve la de los menús', musica.every((m) => m.bien), musica);
    const indice = JSON.parse(fs.readFileSync(ruta('mdc/rounds/mdc26/index.json'), 'utf8'));
    const datos = JSON.parse(fs.readFileSync(ruta('mdc/rounds/mdc26/pilotos.json'), 'utf8'));
    const malas = [];
    for (const h of indice.heats) {
      await abre(h.id);
      await p.evaluate('window.__tele().ve(1e9)');
      const e = await mira();
      const van = h.seats.filter((s) => s.end !== 'dns').sort((a, b) => a.rank - b.rank).map((s) => `${datos[s.pilot].nombre}${s.end === 'finished' ? '' : ' (fuera)'}`).join();
      const salen = e.orden.map((o) => `${o.nombre}${o.fuera ? ' (fuera)' : ''}`).join();
      if (van !== salen || e.aCiegas > 0.1) {
        malas.push({ id: h.id, van, salen, aCiegas: e.aCiegas });
      }
      await p.evaluate('window.__tele().cierra()');
    }
    comprobar('retransmisión: las 18 acaban en el orden de la carrera, y menos de un 10 % del tiempo sin nadie en imagen', !malas.length, malas);
    comprobar('retransmisión: sin errores en la página', !p.fallos().filter((x) => !/avatar|ERR_BLOCKED/.test(x)).length, p.fallos().slice(0, 4));
  } finally {
    await p.close();
  }
}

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
    /* El circuito no ofrece el vuelo de un piloto suelto (1.2): los pilotos están en las rondas. */
    const fant = await p.evaluate("(() => { const g = window.__ghost(); return { suyos: g.track.length, filas: g.rowChoices.map((c) => c.id) }; })()");
    comprobar('la fila Fantasma no ofrece a ningún piloto del circuito', fant.suyos === 0 && fant.filas.includes('best') && !fant.filas.some((x) => /^track/.test(x)), fant);
    comprobar('ni las vueltas del board, que aquí está cerrado', !fant.filas.some((x) => /^top3|^board/.test(x)), fant);
    await p.accion('advanced');
    await p.until("window.__ui.screen === 'advanced'", 5000);
    const avanzado = await p.evaluate('window.__ui.items().map((r) => r.label)');
    comprobar('Avanzado, sin los avisos de donativos', avanzado.includes('Flight log') && !avanzado.includes('Support prompts'), avanzado);
    await p.accion('back');
    await p.until("window.__ui.screen === 'title'", 5000);
    /* «Novedades»: en su sitio, en el idioma del simulador, y sin pedirse hasta abrirla. */
    const leidas = () => p.red.filter((u) => /novedades\.json/.test(u)).length;
    const antesDeAbrir = leidas();
    await p.accion('novedades');
    await p.until("window.__ui.screen === 'novedades' && window.__ui.newsRoll.querySelector('h3')", 5000);
    await apuntar('novedades');
    const nov = await p.evaluate("(() => { const u = window.__ui, s = u.screens.novedades; return { titulo: s.querySelector('h2').textContent, uno: s.querySelector('.credits-roll h3').textContent, cuantas: s.querySelectorAll('.mdc-novedad').length, seVe: s.offsetHeight > 0 }; })()");
    const debe = JSON.parse(leer('mdc/novedades.json'));
    comprobar('«Novetats» enseña la lista en catalán, y solo se pide al abrirla', antesDeAbrir === 0 && leidas() === 1 && nov.seVe && nov.titulo === 'Novetats'
      && nov.uno === debe[0].ca.t && nov.cuantas === debe.length && fin.novedades === 'Novetats', { antesDeAbrir, leidas: leidas(), ...nov, fila: fin.novedades });
    /* Una página para leer: sin recuadro, las flechas la mueven y se sale con el «Atrás» de abajo o con Escape. */
    const un = await p.evaluate("(() => { const u = window.__ui; const b = [...u.frameLegend.children]; return { recuadro: u.newsMenu.getClientRects().length, barra: b.map((x) => Math.round(x.getBoundingClientRect().height)) }; })()");
    await p.tap('ArrowDown');
    await p.sleep(300);
    const bajo = await p.evaluate('window.__ui.screens.novedades.scrollTop');
    comprobar('en Novedades las flechas bajan por la página', bajo > 0, bajo);
    await p.tap('Escape');
    await p.sleep(300);
    comprobar('Escape sale de Novedades', (await p.pantalla()) === 'title');
    await p.accion('novedades');
    await p.sleep(300);
    await p.evaluate("window.__ui.frameLegend.querySelector('button').click()");
    await p.sleep(300);
    comprobar('y con un solo «Atrás», el de abajo, sin recuadro', un.recuadro === 0 && un.barra.length === 1 && un.barra[0] >= 44, un);
    comprobar('«Atrás» desde Novedades vuelve al título', (await p.pantalla()) === 'title' && await p.evaluate('window.__ui.craftGate !== true'));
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
 * El visor simulado pide imágenes cada 14 ms sin esperar a que se dibujen. Sin tarjeta gráfica se forma una cola que luego
 * lo para todo (casi un minuto aquí, y en GitHub, cortes por tiempo). Unas gafas de verdad esperan: aquí, leyendo un punto.
 */
function sinCola() {
  const pide = navigator.xr.requestSession;
  navigator.xr.requestSession = async (...a) => {
    const s = await pide(...a);
    const { tick } = s;
    s.tick = () => {
      tick.call(s);
      const { gl } = window.__xr.layer || {};
      if (gl) {
        const lee = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
        const guarda = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, guarda);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, lee);
      }
    };
    return s;
  };
}
/* Antes de pulsar «VR»: que la gráfica acabe lo de los pasos anteriores, o se paga con el primer fotograma de las gafas. */
const graficaLibre = async (p) => {
  const t = Date.now();
  await p.evaluate(`(() => { const gl = document.getElementById('view').getContext('webgl2'); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); })()`);
  if (process.env.MDC_TIEMPOS) {
    console.log(`           gráfica libre en ${Date.now() - t} ms`);
  }
};
/* Lo que pueden tardar unas gafas en dar la primera imagen: en GitHub, sin tarjeta gráfica, más de medio minuto. */
const ABRIR = 120000;
const VISOR = `(${pretendHeadset})(); (${sinCola})()`;

/* Un teléfono vuela en su pantalla y también en VR (Cardboard): la VR solo se abre si se pide. Unas gafas recuerdan el modo. */
async function movil() {
  const ANTES = "localStorage.getItem('webfpv.settings.v3') || localStorage.setItem('webfpv.settings.v3', JSON.stringify({ graphics: 'low', vrSharp: 'normal', vrMode: 'vr' }))";
  const p = await navegador({ semilla: [ANTES, VISOR] });
  const soy = (userAgent, platform, mobile, formFactors) => p.cdp.send('Emulation.setUserAgentOverride', {
    userAgent,
    userAgentMetadata: {
      brands: [{ brand: 'Chromium', version: '150' }], platform, platformVersion: '16', architecture: '', model: '', mobile, formFactors,
    },
  }, p.sessionId);
  const pulsa = (js) => p.cdp.send('Runtime.evaluate', { expression: `void (${js})`, userGesture: true }, p.sessionId);
  const enVr = () => p.evaluate('Boolean(window.__xr.session)');
  const modo = () => p.evaluate('window.__ui.settings.vrMode');
  const listo = async () => {
    /* Que la página de antes, que ya estaba en el título, no cuente como la nueva. */
    await p.evaluate('void (window.__vieja = true)');
    await p.ir('/mdc/load.html?lang=ca');
    await p.until("!window.__vieja && window.__shellReady && window.__ui && window.__ui.screen === 'title'", 60000);
    await p.until("document.querySelector('.mdc-vr') && window.__map().ready", 60000);
  };
  const guarda = (m) => p.evaluate(`(() => { const k = 'webfpv.settings.v3'; window.__ui.settings.vrMode = '${m}'; localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), vrMode: '${m}' })); return JSON.parse(localStorage.getItem(k)).vrMode; })()`);
  const sale = async () => {
    await p.evaluate('void window.__xr.session.end()');
    await p.until('!window.__xr.session && !window.__gogglesState().up', 20000);
    await p.sleep(300);
  };
  try {
    await soy('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36', 'Android', true, ['Mobile']);
    await listo();
    comprobar('móvil: hay botón «VR», pero se empieza en la pantalla aunque quedara guardado otro modo', await modo() === 'web', await modo());
    await pulsa("window.__ui.act('launch-go')");
    await p.until("window.__ui.screen === 'flight'", 30000);
    await p.sleep(3500);
    comprobar('móvil: «Volar» no abre la VR', !(await enVr()));
    await p.accion('pause');
    await p.until("window.__ui.screen === 'paused'", 5000).catch(() => {});
    await pulsa("document.querySelector('.mdc-vr').click()");
    await p.until('window.__xr.session', ABRIR);
    comprobar('móvil: el botón «VR» sí la abre', await modo() === 'vr', await modo());
    await sale();
    comprobar('móvil: al salir se vuelve a la pantalla, también en lo guardado', await modo() === 'web'
      && await p.evaluate("JSON.parse(localStorage.getItem('webfpv.settings.v3')).vrMode") !== 'vr', await modo());
    await pulsa("window.__ui.act('resume')");
    await p.sleep(3500);
    comprobar('móvil: y seguir volando no la abre otra vez', !(await enVr()) && await p.pantalla() === 'flight', await p.pantalla());
    for (const m of ['fpv', 'fpv3d', 'vr']) {
      await p.evaluate(`void (window.__ui.act('pause'), window.__ui.settings.vrMode = '${m}', window.__ui.onSettings(window.__ui.settings))`);
      await pulsa("window.__ui.act('resume')");
      await p.until('window.__xr.session', ABRIR);
      const dentro = await modo();
      await sale();
      comprobar(`móvil: con «${m}» elegido en las opciones, volar abre la VR y el modo sigue elegido`, dentro === m && await modo() === m, [dentro, await modo()]);
    }
    await guarda('fpv');
    await listo();
    comprobar('móvil: al volver a cargar, otra vez en la pantalla', await modo() === 'web', await modo());

    await soy('Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/43.0 Chrome/150.0.0.0 VR Safari/537.36', 'Linux', false, ['Desktop']);
    await guarda('vr');
    await listo();
    await pulsa("window.__ui.act('launch-go')");
    await p.until('window.__xr.session', ABRIR);
    await sale();
    comprobar('Quest: recuerda el modo, volar abre la VR y al salir sigue elegido', await modo() === 'vr', await modo());

    /* El botón, solo para esa vez, también en unas gafas. */
    await guarda('web');
    await listo();
    const guardado = () => p.evaluate("JSON.parse(localStorage.getItem('webfpv.settings.v3')).vrMode");
    await pulsa("document.querySelector('.mdc-vr').click()");
    await p.until('window.__xr.session && window.__gogglesState().shown > 2', ABRIR);
    await p.evaluate('void window.__ui.onSettings(window.__ui.settings)');
    const durante = [await modo(), await guardado()];
    await sale();
    comprobar('Quest: el botón «VR» entra en VR sin guardarla, y al salir vuelve «Web»', durante.join() === 'vr,web'
      && await modo() === 'web' && await guardado() === 'web', [durante, await modo(), await guardado()]);
    await pulsa("window.__ui.act('launch-go')");
    await p.until("window.__ui.screen === 'flight'", 30000);
    await p.sleep(3500);
    comprobar('Quest: después, «Volar» no abre la VR', !(await enVr()));
    await p.accion('pause');
    await pulsa("document.querySelector('.mdc-vr').click()");
    await p.until('window.__xr.session && window.__gogglesState().shown > 2', ABRIR);
    await p.evaluate("void (window.__ui.settings.vrMode = 'fpv3d', window.__ui.onSettings(window.__ui.settings))");
    await sale();
    comprobar('Quest: un modo elegido dentro sí se queda', await modo() === 'fpv3d' && await guardado() === 'fpv3d', [await modo(), await guardado()]);
    comprobar('móvil y Quest: sin errores en la consola', p.fallos().length === 0, p.fallos().slice(0, 3));
  } finally {
    await p.close();
  }
}

/* Cargado dentro de la web (src/mdc/dentro.js), que presta la sesión: se entra en VR, se sale, y el modo de las opciones no cambia. */
async function prestada() {
  const p = await navegador({ semilla: [BAJA, VISOR] });
  const S = 'document.querySelector("iframe").contentWindow';
  const guardado = () => p.evaluate("JSON.parse(localStorage.getItem('webfpv.settings.v3')).vrMode");
  const entra = async () => {
    await p.evaluate(`void (window.__pas = {}, window.mdcPas = {
      avance() {}, nota() {}, falla: (q) => { window.__pas.falla = q; }, lista: (e) => { window.__pas.entra = e; },
      presta: () => window.__pas.sesion, vuelve: (k, otra) => { window.__pas.vuelve = [k, Boolean(otra)]; } },
      document.querySelector('iframe')?.remove(), document.body.append(Object.assign(document.createElement('iframe'), { width: 960, height: 540, src: '/mdc/load.html?lang=ca&title=start&back=/x' })))`);
    await p.until('window.__pas.entra || window.__pas.falla', 60000);
    await p.evaluate(`(async () => { window.__pas.sesion = await ${S}.navigator.xr.requestSession('immersive-vr'); window.__pas.entra(1); })()`);
    await p.until(`window.__pas.falla || ${S}.__gogglesState().shown > 5`, ABRIR);
    return p.evaluate(`[window.__pas.falla || '', ${S}.__ui.settings.vrMode]`);
  };
  const pon = (m) => p.evaluate(`localStorage.setItem('webfpv.settings.v3', JSON.stringify({ ...JSON.parse(localStorage.getItem('webfpv.settings.v3')), vrMode: '${m}' }))`);
  try {
    await p.ir('/package.json');
    await p.until("location.pathname === '/package.json' && document.body", 10000);
    for (const m of ['web', 'fpv']) {
      await pon(m);
      const dentro = await entra();
      await p.sleep(1200);
      await p.evaluate(`void ${S}.__ui.act('host-back')`);
      await p.until('window.__pas.vuelve', 20000);
      comprobar(`desde la web en VR, con «${m}» en las opciones: se entra en VR y al volver no ha cambiado`, dentro.join() === ',vr'
        && await guardado() === m && await p.evaluate('window.__pas.vuelve.join()') === '1,false', [dentro, await guardado(), await p.evaluate('window.__pas.vuelve')]);
    }
    /* Los gráficos cambiados dentro vuelven a cargarlo: se entra otra vez como se iba, en VR y no en el modo de las opciones. */
    await entra();
    await p.sleep(1200);
    await p.evaluate(`void (${S}.__ui.act('pilot'), ${S}.__ui.settings.graphics = 'medium', ${S}.__ui.onSettings(${S}.__ui.settings), ${S}.__ui.renderMenu(), ${S}.__ui.back())`);
    await p.evaluate(`void ${S}.__ui.act('mdc-aplica')`);
    await p.until('window.__pas.vuelve', 20000);
    const pide = await p.evaluate('window.__pas.vuelve.join()');
    const otra = await entra();
    comprobar('desde la web en VR: reiniciado por los gráficos, se sigue en VR', pide === '1,true' && otra.join() === ',vr' && await guardado() === 'fpv', [pide, otra, await guardado()]);
    comprobar('desde la web en VR: sin errores en la consola', p.fallos().length === 0, p.fallos().slice(0, 3));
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
      await p.ir('/mdc/novedades.json');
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
      u.act('rounds'); const lede = u.roundsLede.textContent;
      u.act('rounds-heat:' + r.groups[0].heats[0].id); const filas = u.items().map((x) => String(x.action || '').split(':')[0]); u.act('back'); u.act('back');
      return { prueba: r.event, mangas: r.groups.reduce((n, g) => n + g.heats.length, 0), nota: r.groups[0].heats[0].note, lede, tele: filas.includes('rounds-tele'), volar: filas.includes('rounds-go') }; })()`);
    comprobar('sus rondas, de solo tiempos de vuelta, cargan sin gates.json y a tres vueltas', r && r.mangas === 18 && /^Copia de prueba, 4 de julio de 2026$/.test(r.prueba) && /Una carrera a 3 vueltas/.test(r.nota), r);
    comprobar('y dicen lo que son: fantasmas de tiempos de vuelta, sin directo', r && /no hay directo completo/.test(r.lede) && /fantasmas de tiempos de vuelta/.test(r.lede)
      && !/leído del directo/.test(r.lede) && !/directo/.test(r.nota), r);
    const armada = await p.evaluate("window.__roundArm('h13r1', null).then(() => { const k = window.__roundPack(); return { n: k.length, vueltas: k.map((g) => g.laps.length).join(), lecturas: k.some((g) => g.gated) }; })");
    comprobar('y una manga suya se arma con sus pilotos, a tres vueltas y sin lecturas', armada.n === 2 && armada.vueltas === '3,3' && armada.lecturas === false, armada);
    comprobar('y sin «Ver retransmisión», que es de las lecturas y las cámaras de la final', r && r.volar === true && r.tele === false, r);
    await p.evaluate('void window.__roundClear()');
    /* De vuelta a la final, por la fila: sus rondas vuelven a decir que son lecturas del directo. */
    await p.evaluate("void window.__ui.items().find((x) => x.id === 'title:event').pick('final')");
    await p.until("window.__map().ready && /^MDC 2026 Final/.test(window.__map().name) && window.__ui.screen === 'title'", 90000);
    await p.until('window.__ui.roundsModel && !window.__ui.roundsModel.pending', 15000).catch(() => {});
    const vuelve = await p.evaluate(`(() => { const u = window.__ui; u.act('rounds'); const lede = u.roundsLede.textContent;
      u.act('rounds-heat:' + u.roundsModel.groups[0].heats[0].id); const tele = u.items().some((x) => String(x.action || '').startsWith('rounds-tele:')); u.act('back'); u.act('back');
      return { lede, tele, vueltas: u.trackLaps, elegida: localStorage.getItem('webfpv.mdc.event.v1') }; })()`);
    comprobar('de vuelta a la final: sus dos vueltas, sus rondas leídas del directo y su retransmisión', vuelve.vueltas === 2 && vuelve.elegida === 'final' && /leído del directo/.test(vuelve.lede) && vuelve.tele === true, vuelve);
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
  const p = await navegador({ semilla: [BAJA, VISOR] });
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
    await graficaLibre(p);
    await p.cdp.send('Runtime.evaluate', { expression: "void document.querySelector('.mdc-vr').click()", userGesture: true }, p.sessionId);
    await p.until('window.__xr.session && window.__gogglesState().shown > 2 && window.__pasos.some((x) => x[0] === "settled")', ABRIR).catch(async (e) => {
      throw new Error(`${e.message} ${await p.evaluate('JSON.stringify([window.__pasos, window.__gogglesState(), window.__ui.settings.graphics, window.__map().graphics, window.__xr.error])')}`);
    });
    /* Que pasen imágenes, no un rato: en GitHub cada una puede tardar segundos. */
    const imagenes = async (n) => p.until(`window.__gogglesState().shown >= ${await p.evaluate('window.__gogglesState().shown') + n}`, ABRIR);
    await imagenes(3);
    const pasos = await p.evaluate("(window.__ui.renderMenu = window.__pinta, window.__pasos)");
    const de = pasos.findIndex((x) => x[0] === 'ask');
    const a = pasos.findIndex((x) => x[0] === 'settled');
    comprobar('gafas: mientras se abren, el menú no se rehace', de >= 0 && a > de && !pasos.slice(de, a).some((x) => x[0] === 'MENU'), pasos);
    const dentro = await p.evaluate("({ modo: window.__ui.settings.vrMode, filas: window.__ui.items().map((r) => r.action) })");
    comprobar('gafas: del título se entra en VR, sin las filas que piden el navegador', dentro.modo === 'vr' && dentro.filas.join() === 'fly,quad,pilot,mdc-sal-vr,host-back', dentro);
    const gatillo = async () => {
      await p.evaluate('void (window.__mando.gamepad.buttons[0].pressed = true)');
      await imagenes(3);
      await p.evaluate('void (window.__mando.gamepad.buttons[0].pressed = false)');
      await imagenes(4);
    };
    await p.evaluate('window.__apunta(300, 214 + 66 * 2 + 33)');
    await imagenes(4);
    comprobar('gafas: apuntar a una fila la elige', await p.evaluate("window.__ui.items()[window.__ui.cursor].action") === 'pilot');
    await foto('titulo');
    await gatillo();
    comprobar('gafas: y el gatillo la abre, sin salir', await p.evaluate("window.__ui.screen === 'pilot' && Boolean(window.__xr.session)"));
    await p.evaluate("void (window.__ui.act('vr'), window.__apunta(1100, 214 + 66 + 33))");
    await imagenes(4);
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
    /* Con los gráficos del principio: «Aplicar y reiniciar» dejó guardados otros, más lentos de dibujar. */
    await p.evaluate("(() => { const k = 'webfpv.settings.v3'; localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), graphics: 'low' })); })()");
    await p.ir('/mdc/load.html?lang=ca&title=start&llum=0');
    await p.until("document.querySelector('.mdc-llum-peu')", 60000);
    comprobar('luz: con el circuito listo, solo «Entrar en VR» y el menú normal', await p.evaluate("[...document.querySelectorAll('.mdc-llum-peu button')].map((b) => b.textContent).join()") === 'Entrar en VR,Veure el menú normal'
      && await p.evaluate("document.elementFromPoint(640, 30).closest('.mdc-vr') === null"));
    await p.evaluate("void (window.__ui.settings.vrMode = 'fpv')");
    await graficaLibre(p);
    await p.cdp.send('Runtime.evaluate', { expression: "void document.querySelector('.mdc-llum-peu .mdc-entra-vr').click()", userGesture: true }, p.sessionId);
    await p.until('window.__xr.session && window.__gogglesState().shown > 2', ABRIR);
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
  const p = await navegador({ semilla: [BAJA, VISOR] });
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

const PARTES = { ficheros, circuito, pruebas, telefono, rondas, lints, menus, tele, web, entrada, eventos, vuelta, movil, prestada, gafas, diario };
/*
 * Las que dibujan dentro de unas gafas simuladas solo valen en un ordenador con tarjeta gráfica. En las máquinas de GitHub, que no
 * tienen, una imagen puede tardar segundos y se cortan por tiempo sin que haya nada roto. Allí se corre con --github, que las
 * salta y lo dice; antes de publicar y de mandar un pull request se pasan aquí, y publicar.mjs y pr.mjs lo exigen.
 */
const SOLO_LOCAL = ['movil', 'prestada', 'gafas'];
const EN_GITHUB = process.argv.includes('--github');
const elegidas = Object.entries(PARTES).filter(([n]) => (!SOLO || SOLO.split(',').includes(n)) && !(EN_GITHUB && SOLO_LOCAL.includes(n)));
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
const CON_NAVEGADOR = ['telefono', 'menus', 'tele', 'web', 'entrada', 'eventos', 'vuelta', 'movil', 'prestada', 'gafas', 'diario'];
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
if (EN_GITHUB) {
  console.log(`No se pasan aquí, solo en un ordenador con tarjeta gráfica: ${SOLO_LOCAL.join(', ')} (mdc/GUIA.md, «Tests»)`);
}
console.log(`funcional: ${notas.length - rotas - dudas} de ${notas.length} bien, ${rotas} rotas, ${dudas} por revisar (${((Date.now() - t0) / 1000).toFixed(0)} s: ${tiempos.join(', ')})`);
process.exit(rotas ? 1 : dudas ? 3 : 0);
