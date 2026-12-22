// Escucha en vivo el diario de las gafas de la web de pruebas (src/mdc/diario.js) y lo escribe legible.
//   node mdc/tools/diario.mjs          necesita `wrangler login` con la cuenta de Cloudflare de la MDC
// Solo se ve lo que llega mientras está abierto. No enseña ni la IP ni las cabeceras de quien lo manda.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CONF = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'deploy', 'wrangler.jsonc');
const w = spawn(`npx --yes wrangler@4.152.0 tail --config "${CONF}" --env staging --format json`, { shell: true, stdio: ['ignore', 'pipe', 'inherit'] });
let resto = '';
let hondo = 0;
let bloque = '';
w.stdout.setEncoding('utf8');
w.stdout.on('data', (d) => {
  resto += d;
  const lineas = resto.split('\n');
  resto = lineas.pop();
  for (const l of lineas) {
    /* Cada evento es un objeto JSON en varias líneas, que abre y cierra en la primera columna. */
    if (l.startsWith('{')) { bloque = ''; hondo = 1; }
    if (hondo) { bloque += `${l}\n`; }
    if (hondo && l.startsWith('}')) { hondo = 0; evento(bloque); }
  }
});
w.on('exit', (c) => process.exit(c ?? 0));

function evento(texto) {
  let e;
  try { e = JSON.parse(texto); } catch { return; }
  for (const log of e.logs || []) {
    for (const m of log.message || []) {
      let d;
      try { d = JSON.parse(m); } catch { continue; }
      if (!d.diario) { continue; }
      for (const x of d.lote) {
        console.log(`${d.diario} ${x.t == null ? '' : (x.t / 1000).toFixed(1)}s ${x.que} ${typeof x.dato === 'string' ? x.dato : JSON.stringify(x.dato ?? '')}`);
      }
    }
  }
}
console.log('escuchando el diario de la web de pruebas…');
