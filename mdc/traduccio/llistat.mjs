// Edición MDC: listado de la traducción catalana para revisar (CSV con inglés, castellano y catalán).
//   node mdc/traduccio/llistat.mjs <carpeta con ca_*.txt> [salida.csv]
// Cuando el catálogo ya existe (src/i18n/lang/ca.js), sin carpeta lo lee de ahí.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '../..');
const src = JSON.parse(fs.readFileSync(path.join(root, 'scripts/i18n/source.json'), 'utf8'));
const en = Array.isArray(src) ? Object.fromEntries(src.map((s) => [s.id || s[0], s.en || s[1]])) : src;
const es = (await import('file:///' + path.join(root, 'src/i18n/lang/es.js').replace(/\\/g, '/'))).default;
let ca = {};
const dir = process.argv[2];
if (dir && fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
  for (const f of fs.readdirSync(dir).filter((f) => /^ca_\d+\.txt$/.test(f)).sort())
    for (const line of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
      const i = line.indexOf('\t'); if (i > 0) ca[line.slice(0, i)] = JSON.parse(line.slice(i + 1));
    }
} else ca = (await import('file:///' + path.join(root, 'src/i18n/lang/ca.js').replace(/\\/g, '/'))).default;
const q = (s) => '"' + String(s ?? '').replace(/"/g, '""') + '"';
const rows = ['id;English;Castellano;Català'];
for (const id of Object.keys(es)) if (id in ca) rows.push([id, en[id], es[id], ca[id]].map(q).join(';'));
const out = process.argv[3] || path.join(root, 'mdc/traduccio/traduccio-ca.csv');
fs.writeFileSync(out, '\ufeff' + rows.join('\r\n') + '\r\n');
console.log(rows.length - 1, 'frases →', out);
