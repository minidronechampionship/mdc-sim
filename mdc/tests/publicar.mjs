// publicar.mjs: las comprobaciones de publicar a producción (mdc/PROCEDIMIENTOS.md, «2. Publicar a producción»).
// No publica nada: mira y dice.
//
//   node mdc/tests/publicar.mjs antes      en staging, con la versión cerrada: ¿se puede publicar?
//   node mdc/tests/publicar.mjs despues    tras el despliegue: ¿lo que sirve la web es lo que se publicó?
//   node mdc/tests/publicar.mjs despues staging   lo mismo con sim-staging
//
// Sale con 0 si todo va bien, 1 si algo lo impide y 3 si queda algo por revisar.
//
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RAIZ, correr, libreta } from './comun.mjs';
import { SECRETOS } from './pr.mjs';
import { fallosDeForma, novedadDe } from './novedades.mjs';

const SITIO = { staging: 'https://sim-staging.minidronechampionship.com', production: 'https://sim.minidronechampionship.com' };
/* Lo que cambia al cerrar una versión: lo único que puede diferir de lo que se ha probado en sim-staging. */
const CIERRE = ['mdc/CHANGELOG.md', 'src/mdc/version.js'];
/* Los que se comparan con la web: la entrada, el programa, la física, el circuito y lo nuestro. */
const MUESTRA = ['index.html', 'mdc/load.html', 'mdc/mdc-2026-final-manresa.json', 'src/main.js', 'src/ui/ui.js', 'src/fresh.js',
  'src/mdc/mdc.js', 'src/mdc/mdc.css', 'src/mdc/version.js', 'src/i18n/lang/ca.js', 'dist/sim.wasm', 'assets/music/chillhouse3.webm'];

const { notas, comprobar, revisar } = libreta();
const git = (...a) => {
  const r = spawnSync('git', a, { cwd: RAIZ, encoding: 'utf8', maxBuffer: 1 << 28 });
  return r.status === 0 ? r.stdout.trim() : null;
};
const lineas = (s) => (s || '').split('\n').map((l) => l.trim()).filter(Boolean);
const huella = (b) => createHash('sha256').update(b).digest('hex');

async function servido(entorno, ref) {
  const distintos = [];
  await Promise.all(MUESTRA.map(async (f) => {
    const debe = spawnSync('git', ['show', `${ref}:${f}`], { cwd: RAIZ, maxBuffer: 1 << 28 }).stdout;
    try {
      const r = await fetch(`${SITIO[entorno]}/${f}`, { cache: 'no-store', signal: AbortSignal.timeout(30000) });
      const hay = Buffer.from(await r.arrayBuffer());
      if (!r.ok || huella(hay) !== huella(debe)) {
        distintos.push(`${f} (${r.ok ? 'otro contenido' : r.status})`);
      }
    } catch (e) {
      distintos.push(`${f} (${e.message})`);
    }
  }));
  return distintos;
}

async function antes() {
  if (git('fetch', '--quiet', 'origin') === null) {
    comprobar('se puede hablar con GitHub', false, 'git fetch origin ha fallado');
    return;
  }
  comprobar('estás en staging', git('branch', '--show-current') === 'staging', git('branch', '--show-current'));
  comprobar('no hay cambios sin commit', git('status', '--porcelain') === '', lineas(git('status', '--porcelain')).slice(0, 8));
  comprobar('staging está subida', git('rev-parse', 'HEAD') === git('rev-parse', 'origin/staging'),
    `locales sin subir: ${git('rev-list', '--count', 'origin/staging..HEAD')}, de otros sin traer: ${git('rev-list', '--count', 'HEAD..origin/staging')}`);

  const v = await import(pathToFileURL(path.join(RAIZ, 'src/mdc/version.js')).href);
  comprobar('la versión está cerrada (MDC_RELEASED = true)', v.MDC_RELEASED === true);
  const [, num, fecha] = /^## (\d+\.\d+(?:\.\d+)?) — (.+)$/m.exec(git('show', 'HEAD:mdc/CHANGELOG.md').replace(/\r/g, '')) || [];
  const d = new Date();
  const hoy = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  comprobar('el CHANGELOG la abre con la fecha de hoy', num === v.MDC_VERSION && fecha.trim() === hoy, { changelog: `${num} — ${fecha}`, version: v.MDC_VERSION, hoy });
  const novedades = JSON.parse(git('show', 'HEAD:mdc/novedades.json'));
  const forma = fallosDeForma(novedades);
  comprobar('las novedades para el público, en los tres idiomas', forma.length === 0, forma);
  const cuenta = novedadDe(novedades, git('show', 'HEAD:mdc/CHANGELOG.md'), v.MDC_VERSION, hoy);
  comprobar('se ha decidido qué se cuenta de esta versión al público', !cuenta.fallo, cuenta.fallo);
  const etiquetas = lineas(git('tag', '--list', 'v*')).concat(lineas(git('ls-remote', '--tags', 'origin')).map((l) => l.split('refs/tags/')[1]?.replace('^{}', '')));
  comprobar(`v${v.MDC_VERSION} no está publicada ya`, !etiquetas.includes(`v${v.MDC_VERSION}`));

  const base = v.WEBFPV_BASE;
  const punta = git('rev-parse', `${base.tag}^{commit}`);
  comprobar('la base de WebFPV de version.js es la de su etiqueta, y está dentro', Boolean(punta) && punta.startsWith(base.commit)
    && git('merge-base', '--is-ancestor', punta, 'HEAD') !== null, { ...base, etiqueta: punta });
  if (git('rev-parse', '--verify', 'upstream/main')) {
    comprobar('no hay commits de Mathew fusionados sin anotar', git('merge-base', 'HEAD', 'upstream/main') === punta,
      `fusionado hasta ${(git('merge-base', 'HEAD', 'upstream/main') || '').slice(0, 7)}, anotado ${base.commit}`);
  }

  for (const r of ['production', 'production_deploy']) {
    comprobar(`${r} puede avanzar hasta aquí sin forzar`, git('merge-base', '--is-ancestor', `origin/${r}`, 'HEAD') !== null);
  }
  const sinProbar = lineas(git('diff', '--name-only', 'origin/staging_deploy', 'HEAD')).filter((f) => !CIERRE.includes(f));
  comprobar('lo que se publica es lo que se ha probado en sim-staging', sinProbar.length === 0,
    `no están en staging_deploy: ${sinProbar.slice(0, 10).join(', ')}${sinProbar.length > 10 ? ` y ${sinProbar.length - 10} más` : ''}`);
  const lejos = await servido('staging', 'origin/staging_deploy');
  comprobar('sim-staging sirve de verdad lo de staging_deploy', lejos.length === 0, lejos);

  const nuevo = (git('diff', '-U0', 'origin/production', 'HEAD') || '').split('\n').filter((l) => l.startsWith('+'));
  const secretos = SECRETOS.filter(([, re]) => nuevo.some((l) => re.test(l))).map(([n]) => n);
  comprobar('no se publica ninguna clave', secretos.length === 0, secretos);

  console.log('\nTests funcionales:');
  const f = await correr(process.execPath, ['mdc/tests/funcional.mjs'], { limite: 480000, eco: true });
  comprobar('tests funcionales sin nada roto', f.codigo === 0 || f.codigo === 3);
  revisar('tests funcionales sin nada por revisar', f.codigo !== 3);

  console.log(`
Lo que tiene que mirar una persona en ${SITIO.staging}/mdc/load.html:
  [ ] volar una vuelta entera y que cuente las puertas
  [ ] volar con una emisora de verdad
  [ ] que suene la música y los motores
  [ ] abrirlo y volar en un móvil
  [ ] en catalán, castellano e inglés, sin textos cortados
  [ ] leer las filas y opciones nuevas: ninguna que parezca del desarrollo (PROCEDIMIENTOS.md, 4)
  [ ] entrar desde la web de la MDC y volver
  [ ] lo que diga el CHANGELOG de esta versión
  [ ] el texto para el público: ${cuenta.texto || cuenta.fallo}
  [ ] el visto bueno de la MDC, dicho ahora y para esta versión`);
}

async function despues(entorno) {
  git('fetch', '--quiet', 'origin');
  const rama = `origin/${entorno}_deploy`;
  const distintos = await servido(entorno, rama);
  if (entorno === 'staging') {
    const b = await fetch(`${SITIO[entorno]}/mdc/build.json`, { cache: 'no-store' }).then((r) => r.json()).catch(() => ({}));
    comprobar('el título de la web de pruebas enseña ese commit', Boolean(b.commit) && git('rev-parse', rama).startsWith(b.commit), b);
  }
  comprobar(`${SITIO[entorno]} sirve lo de ${entorno}_deploy (${git('rev-parse', '--short', rama)})`, distintos.length === 0, distintos);
  if (entorno === 'production') {
    const version = /MDC_VERSION = '([^']+)'/.exec(git('show', `${rama}:src/mdc/version.js`))[1];
    comprobar('production y production_deploy son lo mismo', git('rev-parse', 'origin/production') === git('rev-parse', rama));
    const remota = lineas(git('ls-remote', '--tags', 'origin', `v${version}`, `v${version}^{}`)).map((l) => l.split(/\s+/)[0]);
    comprobar(`la etiqueta v${version} está subida y apunta aquí`, remota.includes(git('rev-parse', rama)));
  }
}

const [orden, entorno = 'production'] = process.argv.slice(2);
if (orden === 'antes') {
  await antes();
} else if (orden === 'despues' && SITIO[entorno]) {
  await despues(entorno);
} else {
  console.log('uso: node mdc/tests/publicar.mjs antes | despues [staging|production]');
  process.exit(1);
}
const mal = notas.filter((n) => !n.ok && n.tipo === 'ROTURA').length;
const dudas = notas.filter((n) => !n.ok && n.tipo === 'REVISAR').length;
const bien = orden === 'antes' ? 'lo automático está bien; faltan las casillas de arriba' : 'publicado y comprobado';
console.log(`\npublicar ${orden}: ${mal ? `NO, ${mal} por arreglar` : dudas ? `${dudas} por revisar` : bien}`);
process.exit(mal ? 1 : dudas ? 3 : 0);
