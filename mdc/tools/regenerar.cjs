// Regenera el circuito de la final de Manresa con Node, en cualquier sistema (make_json.sh y check_route.sh piden
// macOS). Hace lo mismo que se ha hecho a mano en cada cambio de la 1.0:
//   1. build_track.js -> documento nuevo;
//   2. tools/pilotos_sentados.py pone los pilotos sentados (necesita Python 3);
//   3. tools/check_route.js comprueba la vuelta («bad: 0» es lo bueno), y también la línea de las dos vueltas
//      (tools/route2.json) contra los tiempos de paso del piloto (ghosts/<id>.passes.json);
//   4. tools/make_ghost.js hace los fantasmas del circuito (ghosts/index.json) y los mete en el documento
//      (doc.ghosts); escribe ghosts/<id>.ghost.json, las líneas de cada vuelta y tools/route2.json y look2.json;
//   5. conserva id y createdUtc del JSON que había, pone modifiedUtc y respeta su fin de línea.
//
// Si cambian las dos vueltas de referencia hay que rehacer también las rondas: tools/make_rounds.sh (tools/ROUNDS.md).
//
//   node mdc/tools/regenerar.cjs           (desde la raíz del repositorio o desde mdc/)
//
// Si la comprobación da «bad» distinto de 0, el JSON no se toca. Después hay que mirar el circuito en local y,
// si cambió, copiar el JSON a la web (mdc/GUIA.md, «Flujo de trabajo»).
//
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const dir = path.resolve(__dirname, '..');
const rd = (p) => fs.readFileSync(path.join(dir, p), 'utf8');
const target = path.join(dir, 'mdc-2026-final-manresa.json');

const src = rd('build_track.js');
const out = (0, eval)(src + '\n;buildMdc();');
console.log('piezas:', out.doc.elements.length);

(0, eval)(rd('tools/check_route.js'));
const res = globalThis.checkMdc(out, JSON.parse(rd('notes/gate_truth.json')), JSON.parse(rd('notes/plan.json')));
const malas = res.lines.filter((l) => /CLEAR|FAIL|BAD|ERROR/.test(l));
if (malas.length) console.log(malas.slice(0, 15).join('\n'));
console.log('bad:', res.bad, '· líneas:', res.lines.length);
if (res.bad !== 0) {
  console.error('La vuelta no está limpia: no se ha tocado', path.basename(target));
  process.exit(1);
}

// Las dos vueltas (la carrera es a 2) y los fantasmas que lleva el circuito: tools/GHOSTS.md.
const rj = (p) => JSON.parse(rd(p));
const indice = rj('ghosts/index.json');
const laps = globalThis.checkMdcLaps(out, rj('notes/gate_truth.json'), rj('notes/plan.json'), rj('ghosts/' + indice.pilots[0] + '.passes.json'));
console.log(laps.lines[laps.lines.length - 1]);
if (laps.bad !== 0) {
  console.log(laps.lines.filter((l) => /CLEAR|FAIL|BAD|ERROR/.test(l)).slice(0, 15).join('\n'));
  console.error('Las dos vueltas no están limpias: no se ha tocado', path.basename(target));
  process.exit(1);
}
(0, eval)(rd('tools/make_ghost.js'));
const lote = globalThis.mdcBundle({ doc: out.doc, out }, rj);
// Con «inTrack: false» en ghosts/index.json se hacen, porque las rondas salen del primero, pero el circuito no los ofrece.
if (lote.ghosts.length && indice.inTrack !== false) out.doc.ghosts = lote.ghosts;
console.log(lote.lines.join('\n'));
const escribe = (rel, texto) => {
  const p = path.join(dir, rel);
  if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== texto) fs.writeFileSync(p, texto);
};
for (const rel of Object.keys(lote.files)) escribe(rel, lote.files[rel]);
escribe('tools/route2.json', JSON.stringify(out.route2));
escribe('tools/look2.json', JSON.stringify(out.looks2 || []));

const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mdc-')), 'nuevo.json');
fs.writeFileSync(tmp, JSON.stringify(out.doc, null, 1));
const py = process.platform === 'win32' ? 'python' : 'python3';
process.stdout.write(execFileSync(py, ['-I', path.join(dir, 'tools', 'pilotos_sentados.py'), tmp], { encoding: 'utf8' }));

const nuevo = JSON.parse(fs.readFileSync(tmp, 'utf8'));
const crudo = fs.existsSync(target) ? fs.readFileSync(target) : null;
if (crudo) {
  const viejo = JSON.parse(crudo.toString('utf8'));
  for (const k of ['id', 'createdUtc']) if (viejo[k] !== undefined) nuevo[k] = viejo[k];
}
nuevo.modifiedUtc = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
let texto = JSON.stringify(nuevo, null, 1);
if (crudo && crudo.includes('\r\n')) texto = texto.replace(/\n/g, '\r\n');
fs.writeFileSync(target, texto);
console.log('escrito', path.relative(process.cwd(), target));
// Quien lo tenga guardado de antes lo renueva al entrar.
const sello = '../src/mdc/circuito.js';
escribe(sello, rd(sello).replace(/(var SELLO = ')[^']*/, `$1${nuevo.modifiedUtc}`));

// El mapa de la retransmisión sale del mismo circuito.
require('./planta.cjs').escribe();
