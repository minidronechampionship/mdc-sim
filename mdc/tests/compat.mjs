// compat.mjs: ¿lo último de Mathew sigue siendo compatible con la edición MDC?
//
//   node mdc/tests/compat.mjs                 fusiona en seco upstream/main con lo commiteado y pasa los tests
//   node mdc/tests/compat.mjs <commit|rama>   lo mismo con otro commit suyo
//   node mdc/tests/compat.mjs --sin-red       sin pedir antes lo último a GitHub
//   node mdc/tests/compat.mjs --conservar     deja la carpeta de la prueba para mirarla
//
// Lo hace todo en una carpeta temporal: no toca la rama, ni los ficheros, ni publica nada. Un minuto.
//
// Sale con 0 si es compatible, 1 si algo nuestro se rompe, 2 si hay conflictos al fusionar y 3 si es compatible pero
// queda algo por decidir o por traducir.
//
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RAIZ, correr } from './comun.mjs';

const UPSTREAM = 'https://github.com/Mathew-Harvey/WebFPVSimulator.git';
/* Las hace scripts/gen-preload.js: un conflicto en ellas no lo es, se vuelven a generar. */
const GENERADOS = ['src/fresh.js', 'src/maps/preload.js'];
const flag = (n) => process.argv.includes(`--${n}`);
const suyo = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'upstream/main';

const git = async (args, cwd = RAIZ, puedeFallar = false) => {
  const r = await correr('git', args, { cwd });
  if (r.codigo !== 0 && !puedeFallar) {
    throw new Error(`git ${args.join(' ')}: ${r.salida.trim()}`);
  }
  return puedeFallar ? r : r.salida.trim();
};
const lineas = (s) => s.split('\n').map((l) => l.trim()).filter(Boolean);
const lista = (l, max = 15) => l.slice(0, max).map((x) => `    ${x}`).concat(l.length > max ? [`    … y ${l.length - max} más`] : []).join('\n');

async function probar(dir) {
  /* 1. Qué trae. */
  if (!flag('sin-red')) {
    if ((await git(['remote', 'get-url', 'upstream'], RAIZ, true)).codigo !== 0) {
      await git(['remote', 'add', 'upstream', UPSTREAM]);
    }
    const r = await git(['fetch', '--quiet', '--no-tags', 'upstream', 'main'], RAIZ, true);
    if (r.codigo !== 0) {
      console.log(`AVISO: no se ha podido pedir lo último a GitHub, se prueba con lo que hay aquí. ${r.salida.trim()}`);
    }
  }
  const destino = await git(['rev-parse', '--verify', `${suyo}^{commit}`]);
  const base = await git(['merge-base', 'HEAD', destino]);
  const nuevos = lineas(await git(['log', '--format=%h %cs %s', `${base}..${destino}`]));
  if (await git(['status', '--porcelain'])) {
    console.log('AVISO: hay cambios sin commit y no entran en la prueba (se prueba lo commiteado).');
  }
  console.log(`Mathew: ${nuevos.length} commits desde nuestra base (${base.slice(0, 7)}) hasta ${destino.slice(0, 7)}`);
  console.log(lista(nuevos));
  if (!nuevos.length) {
    console.log('\nNo hay nada nuevo que traer.');
    return 0;
  }

  /* Dónde ha tocado él algo que nosotros también tocamos: es donde mirar si algo falla. */
  const cambia = async (hasta) => new Set(lineas(await git(['diff', '--name-only', `${base}..${hasta}`])));
  const [suyos, nuestros] = [await cambia(destino), await cambia('HEAD')];
  const comunes = [...suyos].filter((f) => nuestros.has(f) && !GENERADOS.includes(f));
  console.log(`\nFicheros que hemos tocado los dos: ${comunes.length ? '' : 'ninguno'}`);
  if (comunes.length) {
    console.log(lista(comunes));
  }

  /* 2. La fusión, en su carpeta. */
  await git(['worktree', 'add', '--quiet', '--detach', dir, 'HEAD']);
  const m = await git(['-c', 'user.name=compat', '-c', 'user.email=compat@localhost', 'merge', '--no-commit', '--no-ff', destino], dir, true);
  const choques = lineas(await git(['diff', '--name-only', '--diff-filter=U'], dir));
  const deVerdad = choques.filter((f) => !GENERADOS.includes(f));
  if (deVerdad.length) {
    console.log(`\nCONFLICTOS: ${deVerdad.length}. Hay que resolverlos a mano al fusionar (mdc/GUIA.md, «Traer cambios de Mathew»):`);
    for (const f of deVerdad) {
      const texto = fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f), 'utf8') : '';
      const donde = texto.split('\n').flatMap((l, i) => (l.startsWith('<<<<<<<') ? [i + 1] : []));
      console.log(`    ${f}${donde.length ? `, líneas ${donde.join(', ')}` : ' (uno lo ha borrado y el otro lo ha cambiado)'}`);
    }
    return 2;
  }
  if (m.codigo !== 0 && !choques.length) {
    throw new Error(`git merge: ${m.salida.trim()}`);
  }
  for (const f of choques) {
    await git(['checkout', '--theirs', '--', f], dir);
  }
  console.log('\nLa fusión sale sin conflictos.');

  /* 3. Las listas de módulos se generan de nuevo, como habrá que hacer al fusionar. */
  const lista2 = await correr(process.execPath, ['scripts/gen-preload.js'], { cwd: dir });
  if (lista2.codigo !== 0) {
    console.log(`ROTURA   no se puede generar la lista de módulos\n         ${lista2.salida.trim().slice(0, 600)}`);
    return 1;
  }

  /* 4. Las frases nuevas, con su inglés y su castellano, para traducirlas. */
  const cargar = async (p) => (await import(pathToFileURL(path.join(dir, p)).href)).default;
  const ingles = JSON.parse(fs.readFileSync(path.join(dir, 'scripts/i18n/source.json'), 'utf8'));
  const [ca, es] = [await cargar('src/i18n/lang/ca.js'), await cargar('src/i18n/lang/es.js')];
  const sin = Object.keys(es).filter((id) => !(id in ca));
  if (sin.length) {
    console.log(`\nPor traducir al catalán (src/i18n/lang/ca.js): ${sin.length}`);
    console.log(lista(sin.map((id) => `"${id}"  ${JSON.stringify(ingles[id] ?? '?')}\n        es: ${JSON.stringify(es[id])}`), 40));
  }

  /* 5. Los tests funcionales, sobre el resultado. */
  console.log('\nTests funcionales sobre la fusión:');
  const f = await correr(process.execPath, ['mdc/tests/funcional.mjs'], { cwd: dir, limite: 480000, eco: true });
  if (![0, 1, 3].includes(f.codigo)) {
    console.log(f.salida.slice(-400));
    return 1;
  }
  return f.codigo;
}

const t0 = Date.now();
const caja = fs.mkdtempSync(path.join(os.tmpdir(), 'mdc-compat-'));
const dir = path.join(caja, 'sim');
let codigo = 1;
try {
  codigo = await probar(dir);
} catch (e) {
  console.log(`No se ha podido hacer la prueba: ${e.message}`);
} finally {
  if (flag('conservar') && fs.existsSync(dir)) {
    console.log(`\nLa prueba se queda en ${dir} (para quitarla: git worktree remove --force "${dir}")`);
  } else {
    if (fs.existsSync(dir)) {
      await git(['worktree', 'remove', '--force', dir], RAIZ, true);
    }
    fs.rmSync(caja, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    await git(['worktree', 'prune'], RAIZ, true);
  }
}
console.log(`\ncompat: ${{
  0: 'COMPATIBLE.',
  1: 'NO COMPATIBLE: hay algo nuestro que se rompe con esos cambios.',
  2: 'CONFLICTOS al fusionar: hasta resolverlos no se puede probar.',
  3: 'COMPATIBLE, con cosas por decidir o traducir antes de publicar.',
}[codigo]} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
process.exit(codigo);
