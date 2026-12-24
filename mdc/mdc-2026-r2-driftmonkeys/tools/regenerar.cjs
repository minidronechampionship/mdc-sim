// Regenera el circuito de la prueba 2 (Drift Monkeys BCN, de noche) con Node, como mdc/tools/regenerar.cjs hace con
// el de Manresa:
//   1. ../../driftmonkeys/hall.js (la nave, que comparte con la prueba 1) y ../build_track.js -> documento nuevo,
//      con la línea de dos vueltas: la primera desde parado y una lanzada;
//   2. check_route.js (el de esta carpeta, sobre las funciones de mdc/tools/check_route.js) comprueba la línea:
//      «bad: 0» es lo bueno. Si no sale, no se escribe nada;
//   3. mdc/tools/make_ghost.js hace el fantasma del circuito (las dos vueltas de referencia, y la lanzada otra vez
//      como tercera: la carrera era a 3) y lo mete en el documento (doc.ghosts): de ahí salen también las formas de
//      las rondas (mdc/GUIA.md, «Rondas de solo tiempos»);
//   4. escribe mdc/mdc-2026-r2-driftmonkeys.json (conserva id y createdUtc del que hubiera, y modifiedUtc si no cambió
//      nada más) y, en esta carpeta, route2.json y look2.json (la línea, para src/flythrough.js y mirar.mjs).
//
//   node mdc/mdc-2026-r2-driftmonkeys/tools/regenerar.cjs              (desde cualquier carpeta)
//   node mdc/mdc-2026-r2-driftmonkeys/tools/regenerar.cjs --check      comprueba y no escribe
//   node mdc/mdc-2026-r2-driftmonkeys/tools/regenerar.cjs --selftest   además, la autoprueba del comprobador
//   node mdc/mdc-2026-r2-driftmonkeys/tools/regenerar.cjs --todo       enseña el informe entero, no solo lo malo
//
// Después hay que mirarlo en el simulador: node mdc/mdc-2026-r2-driftmonkeys/tools/mirar.mjs
//
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
'use strict';
const fs = require('fs');
const path = require('path');

const aqui = path.resolve(__dirname, '..');           // mdc/mdc-2026-r2-driftmonkeys
const mdc = path.resolve(aqui, '..');                 // mdc
const rd = (p) => fs.readFileSync(p, 'utf8');
const target = path.join(mdc, 'mdc-2026-r2-driftmonkeys.json');
const args = process.argv.slice(2);

(0, eval)(rd(path.join(mdc, 'tools', 'check_route.js')));     // mdcV, mdcLine, mdcStations, mdcFine, mdcScoreLaps
(0, eval)(rd(path.join(mdc, 'tools', 'make_ghost.js')));      // mdcPilotGhost
(0, eval)(rd(path.join(aqui, 'tools', 'check_route.js')));    // checkMdcR2, selfTestMdcR2
const src = rd(path.join(mdc, 'driftmonkeys', 'hall.js')) + '\n' + rd(path.join(aqui, 'build_track.js'));   // dmKit, dmHall, buildMdcR2
const build = () => (0, eval)(src + '\n;buildMdcR2();');

const out = build();
console.log('piezas:', out.doc.elements.length, '· estaciones:', out.doc.sequence.length, '· puntos de la línea:', out.route2.length);
console.log('modelo de ritmo:', JSON.stringify(out.pace));
const res = globalThis.checkMdcR2(out);
const malas = res.lines.filter((l) => /^[A-Z][A-Z0-9]+ /.test(l) && !/^ROUTE CLEAR/.test(l));
console.log((args.includes('--todo') ? res.lines : malas.slice(0, 40).concat(res.lines.filter((l) => /^(sim scoring|timing line|pace|speed |video: the)/.test(l)))).join('\n'));
console.log('bad:', res.bad, '· líneas:', res.lines.length);
if (args.includes('--selftest')) {
  const st = globalThis.selfTestMdcR2(build);
  console.log(st.lines.join('\n'));
  if (st.bad) process.exit(1);
}
if (res.bad !== 0) {
  console.error('La línea no está limpia: no se ha tocado', path.basename(target));
  process.exit(1);
}

// El fantasma del circuito: las dos vueltas de la línea, cortadas en la línea de cronometraje.
const g = globalThis.mdcPilotGhost({ doc: out.doc, out }, out.ref);
console.log(g.lines.join('\n'));
if (g.laps.length !== 2 || g.lines.some((l) => /WARNING/.test(l))) {
  console.error('El fantasma no sale con sus dos vueltas: no se ha tocado', path.basename(target));
  process.exit(1);
}
out.doc.ghosts = [{ name: g.name, note: g.note.slice(0, 40), laps: [g.laps[0], g.laps[1], g.laps[1]] }];
if (args.includes('--check')) process.exit(0);

const escribe = (p, texto) => {
  if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== texto) { fs.writeFileSync(p, texto); console.log('escrito', path.relative(process.cwd(), p)); }
};
escribe(path.join(aqui, 'tools', 'route2.json'), JSON.stringify(out.route2) + '\n');
escribe(path.join(aqui, 'tools', 'look2.json'), '[]\n');

const nuevo = out.doc;
const crudo = fs.existsSync(target) ? fs.readFileSync(target) : null;
nuevo.modifiedUtc = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
if (crudo) {
  const viejo = JSON.parse(crudo.toString('utf8'));
  for (const k of ['id', 'createdUtc']) if (viejo[k] !== undefined) nuevo[k] = viejo[k];
  const sinFecha = (d) => JSON.stringify({ ...d, modifiedUtc: '' });
  if (sinFecha(viejo) === sinFecha(nuevo)) nuevo.modifiedUtc = viejo.modifiedUtc;
}
let texto = JSON.stringify(nuevo, null, 1) + '\n';
if (crudo && crudo.includes('\r\n')) texto = texto.replace(/\n/g, '\r\n');
escribe(target, texto);
