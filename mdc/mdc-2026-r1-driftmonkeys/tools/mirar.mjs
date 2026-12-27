// Mira el circuito de la prueba 1 en el simulador de verdad, sin ventana: lo sienta en un navegador con perfil
// propio (no toca el del piloto ni ningún servidor que esté abierto), pasa la línea de las dos vueltas por el
// contador de puertas del simulador (mdc/tools/fly_race.js) y saca fotos desde la línea y desde fuera.
//
//   node mdc/mdc-2026-r1-driftmonkeys/tools/mirar.mjs --out <carpeta>      las fotos van ahí (fuera del repositorio)
//   ... --t 1.5,3.6,9.2            segundos de la línea (desde la señal de salida: 0,1 a 66,5) en vez de los de serie
//   ... --graficos medium          low (de serie), medium o high: el navegador dibuja sin tarjeta gráfica y va lento
//   ... --sin-fotos                solo el contador de puertas
//
// Necesita Node 22 y un Chrome o Edge, como mdc/tests/funcional.mjs (usa su mismo navegador, tests/lib/page.js).
// Sale con 1 si el simulador no cuenta las 55 pasadas o no da los dos tiempos de vuelta (la línea lleva las dos
// vueltas de la carrera: la primera y una lanzada).
//
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openPage } from '../../../tests/lib/page.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const out = path.resolve(arg('out', fs.mkdtempSync(path.join(os.tmpdir(), 'mdc-r1-'))));
// El perfil que el navegador deja en la carpeta temporal (unos 160 MB, tests/lib/page.js no lo borra) va a una carpeta
// propia, que se borra al acabar.
const TEMPORAL = fs.mkdtempSync(path.join(os.tmpdir(), 'mdc-mirar-'));
process.env.TMPDIR = TEMPORAL;
process.on('exit', () => {
  try {
    fs.rmSync(TEMPORAL, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch (e) { /* Un navegador que aún no ha soltado su perfil: queda una carpeta, no un fallo. */ }
});
const graficos = arg('graficos', 'low');
const DOC = '/mdc/mdc-2026-r1-driftmonkeys.json';
const RUTA = '/mdc/mdc-2026-r1-driftmonkeys/tools/route2.json';
const MIRADAS = '/mdc/mdc-2026-r1-driftmonkeys/tools/look2.json';
const doc = JSON.parse(fs.readFileSync(path.join(RAIZ, DOC), 'utf8'));
const ruta = JSON.parse(fs.readFileSync(path.join(RAIZ, RUTA), 'utf8'));

// Antes de que arranque el simulador: el circuito, al asiento del whoop; fuera lo que lo taparía.
const SIENTA = `{ const x = new XMLHttpRequest(); x.open('GET', ${JSON.stringify(DOC)}, false); x.send();
  if (x.status === 200) { localStorage.setItem('webfpv.trackbuilder.autosave.micro.v1', x.responseText); localStorage.removeItem('webfpv.share.import.micro.v1'); localStorage.removeItem('webfpv.mdc.event.v1'); } }`;
const AJUSTES = `localStorage.getItem('webfpv.settings.v3') || localStorage.setItem('webfpv.settings.v3', JSON.stringify({ graphics: ${JSON.stringify(graficos)} }))`;
const SIN_TACTIL = "Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 0 })";
const SIN_GAFAS = "Object.defineProperty(navigator, 'xr', { configurable: true, writable: true, value: undefined })";
const QUIETA = "{ const de = matchMedia.bind(window); window.matchMedia = (q) => (/reduced-motion/.test(q) ? { matches: true, addEventListener() {}, removeEventListener() {} } : de(q)); }";

// Desde fuera de la línea: [nombre, ojo, hacia dónde mira] en metros del documento, y el ángulo de la lente.
const VISTAS = [
  ['planta', [14.25, 10.2, 5.4], [14.25, 10.3, 0], 125],
  ['desde-el-testero-a', [28.2, 14.0, 3.8], [8, 8, 2.6], 75],
  ['desde-el-mural', [1.0, 10.0, 4.2], [20, 9.5, 2], 80],
  ['desde-la-tarima', [11, 2.2, 2.2], [13, 12, 2.5], 85],
  ['desde-la-otra-pared', [14, 19.6, 3.0], [14, 6, 2], 85],
  ['salida', [23.6, 5.0, 1.6], [14.0, 4.7, 1.2], 70],
  ['chicane-y-pales', [12.5, 7.2, 1.7], [5.0, 4.6, 1.5], 75],
  ['esquina-del-mural', [7.5, 6.5, 2.4], [2.2, 2.0, 3.0], 75],
  ['par-rosa-y-tarima', [13.5, 9.5, 3.6], [9.5, 5.0, 4.4], 75],
  ['cercha-del-medio', [20.5, 10.2, 4.6], [14.25, 10.2, 5.4], 75],
  ['cubo-torre-y-par-morado', [21.5, 11.5, 2.6], [15.3, 15.0, 2.6], 75],
  ['torre', [9.5, 13.0, 1.8], [13.0, 14.6, 2.2], 70],
  ['hexagonos', [14.5, 10.5, 1.6], [7.0, 13.5, 0.9], 75],
  ['hexagono-del-testero-b', [11.5, 16.6, 1.6], [4.5, 14.0, 0.9], 70],
  ['testero-a-por-el-suelo', [17.5, 12.0, 1.6], [24.0, 15.5, 0.8], 80],
];
const SEGUNDOS = arg('t', '0.4,1.3,34.4,35.5,36.6,37.7,38.8,39.9,41.0,42.1,43.2,44.3,45.4,46.5,47.6,48.7,49.8,50.9,52.0,53.1,54.2,55.3,56.4,57.5,58.6,59.7,60.8,61.9,63.0,64.1,65.2,66.3').split(',').map(Number);

const p = await openPage({ root: RAIZ, width: 1040, height: 800, url: '/LICENSE', physics: 'pilot', seed: [SIN_TACTIL, SIN_GAFAS, QUIETA, AJUSTES, SIENTA] });
let mal = 0;
try {
  await p.cdp.send('Page.navigate', { url: `${p.origin}/index.html?map=custom&craft=whoop65&lang=en&fly=1&still=${ruta[0][3]}&size=960&route=${RUTA}&look=${MIRADAS}` }, p.sessionId);
  await p.until('window.__fly && window.__fly.isReady', 180000);
  const fr = await p.evaluate('window.__fly.info().frame');
  const sentado = await p.evaluate("JSON.parse(localStorage.getItem('webfpv.trackbuilder.autosave.micro.v1')).id");
  console.log(`circuito sentado: ${sentado}; sala ${fr.w} x ${fr.d} m, factor ${fr.k}`);
  if (sentado !== doc.id || fr.w !== doc.field.width || fr.d !== doc.field.depth) { console.log('ROTURA: el simulador no ha montado este circuito'); mal += 1; }

  // La línea, por el contador de puertas del simulador.
  const r = await p.evaluate("import('/mdc/tools/fly_race.js').then((m) => m.flyRace())");
  const n = doc.sequence.length;
  const orden = r.list.map((x) => x.station);
  const bien = r.stations === n && orden.length === 2 * n + 1 && orden.every((s, i) => s === i % n);
  console.log(`contador del simulador: ${r.stations} estaciones; ${orden.length} pasadas contadas de ${2 * n + 1}; vueltas ${r.laps.map((ms) => (ms / 1000).toFixed(3)).join(' y ')} s`);
  if (!bien) { console.log(`ROTURA: orden contado: ${orden.join(' ')}`); mal += 1; }
  if (r.laps.length !== 2) { console.log('ROTURA: el simulador no cierra dos vueltas'); mal += 1; }
  const alto = await p.evaluate("import('/mdc/tools/fly_race.js').then((m) => m.flyRace(60, [0, 0, 6]))");
  console.log(`seis metros por encima cuenta ${alto.credited} (tiene que ser menos de 3)`);
  if (!(alto.credited < 3)) mal += 1;

  if (!process.argv.includes('--sin-fotos')) {
    fs.mkdirSync(out, { recursive: true });
    const guarda = (nombre, url) => fs.writeFileSync(path.join(out, `${nombre}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    const media = async () => p.evaluate(`window.__fly.grab().then((u) => new Promise((ok) => { const i = new Image(); i.onload = () => {
      const c = document.createElement('canvas'); c.width = 16; c.height = 12; const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(i, 0, 0, 16, 12); const d = x.getImageData(0, 0, 16, 12).data; let s = 0; for (let k = 0; k < d.length; k += 4) { s += d[k] + d[k + 1] + d[k + 2]; }
      ok({ u, luz: Math.round(s / (16 * 12 * 3)) }); }; i.src = u; }))`);
    const luces = {};
    for (const t of SEGUNDOS) {
      await p.evaluate(`window.__fly.pose(${t}).then(() => window.__fly.pose(${t})).then(() => 0)`);
      const g = await media();
      guarda(`linea-${t.toFixed(2).padStart(5, '0')}`, g.u);
      luces[t] = g.luz;
    }
    const K = fr.k;
    const esc = (q) => [(q[0] - fr.w / 2) * K, q[2] * K, -(q[1] - fr.d / 2) * K];
    for (const [nombre, ojo, mira, lente] of VISTAS) {
      const e = esc(ojo);
      const m = esc(mira);
      await p.evaluate(`window.__setCam(${[...e, ...m].join(', ')}, 0, ${lente}, 0)`);
      await p.sleep(400);
      const g = await media();
      guarda(`vista-${nombre}`, g.u);
      luces[nombre] = g.luz;
    }
    console.log(`luz media de cada foto (0 negro, 255 blanco): ${JSON.stringify(luces)}`);
    // De día: una foto de menos de 25 está a oscuras y una de más de 235, quemada.
    const fuera = Object.entries(luces).filter(([, v]) => !(v > 25 && v < 235));
    if (fuera.length) { console.log(`ROTURA: fotos negras o quemadas: ${fuera.map(([k]) => k).join(', ')}`); mal += 1; }
    console.log(`fotos en ${out}`);
  }
  // La página como la abre un piloto (sin la cámara de la línea): el título, y las rondas si el conjunto está.
  await p.cdp.send('Page.navigate', { url: `${p.origin}/index.html?map=custom&craft=whoop65&lang=en` }, p.sessionId);
  await p.until("window.__shellReady && window.__ui && window.__ui.screen === 'title' && window.__map && window.__map().ready", 120000);
  await p.until("document.getElementById('loading').hidden", 8000).catch(() => {});
  const m = await p.evaluate('(() => { const m = window.__map(); return { id: m.id, name: m.name, gates: m.gates, vueltas: window.__ui.trackLaps }; })()');
  console.log(`título: ${JSON.stringify(m)}`);
  if (m.gates !== n || m.vueltas !== doc.race.laps) { console.log('ROTURA: el circuito montado no tiene sus estaciones o sus vueltas'); mal += 1; }
  const foto = async (nombre) => { const r = await p.cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }, p.sessionId); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, `${nombre}.jpg`), Buffer.from(r.data, 'base64')); };
  if (!process.argv.includes('--sin-fotos')) await foto('pagina-titulo');
  if (fs.existsSync(path.join(RAIZ, 'mdc', 'rounds', doc.rounds || '-', 'index.json'))) {
    await p.until('window.__ui.roundsModel && !window.__ui.roundsModel.pending', 15000).catch(() => {});
    const r2 = await p.evaluate(`(() => { const u = window.__ui; const r = u.roundsModel; if (!r || r.pending) { return null; }
      u.act('rounds'); const lede = u.roundsLede.textContent; const h = r.groups[0].heats[0];
      return { prueba: r.event, grupos: r.groups.map((g) => g.heats.length).join(), nota: h.note, lede }; })()`);
    console.log(`rondas: ${JSON.stringify(r2)}`);
    if (!r2) { console.log('ROTURA: el conjunto de rondas está en el disco y el simulador no lo monta'); mal += 1; }
    if (!process.argv.includes('--sin-fotos')) { await p.sleep(300); await foto('pagina-rondas'); }
    await p.evaluate("void window.__ui.act('back')");
    const primera = await p.evaluate('window.__rounds().heats[0].id');
    const armada = await p.evaluate(`window.__roundArm(${JSON.stringify(primera)}, null).then(() => { const k = window.__roundPack(); return { manga: ${JSON.stringify(primera)}, n: k.length, vueltas: k.map((g) => g.laps.length).join(), lecturas: k.some((g) => g.gated) }; })`);
    console.log(`manga armada: ${JSON.stringify(armada)}`);
    if (!(armada.n > 0) || armada.lecturas) { mal += 1; }
    await p.evaluate('void window.__roundClear()');
  } else {
    console.log(`rondas: el conjunto ${doc.rounds} no está en mdc/rounds (el circuito sale sin fila «Rondas»)`);
  }
  const fallos = p.errors.filter((e) => !/favicon\.ico/.test(e));
  console.log(fallos.length ? `errores en la consola:\n  ${fallos.slice(0, 12).join('\n  ')}` : 'sin errores en la consola');
} finally {
  await p.close();
}
process.exit(mal ? 1 : 0);
