// Regenera el circuito de la final de Manresa con Node, en cualquier sistema (make_json.sh y check_route.sh piden
// macOS). Hace lo mismo que se ha hecho a mano en cada cambio de la 1.0:
//   1. build_track.js -> documento nuevo;
//   2. tools/pilotos_sentados.py pone los pilotos sentados (necesita Python 3);
//   3. tools/check_route.js comprueba la vuelta («bad: 0» es lo bueno);
//   4. conserva id y createdUtc del JSON que había, pone modifiedUtc y respeta su fin de línea.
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
