// pr.mjs: el filtro previo de un pull request de fuera (mdc/PROCEDIMIENTOS.md, «3. Pull requests de fuera»).
//
//   node mdc/tests/pr.mjs 12            lee el pull request 12 y dice si se puede empezar a evaluar
//   node mdc/tests/pr.mjs --autotest    comprueba el propio filtro con casos inventados
//
// SOLO LEE, por la API de GitHub (gh): no descarga la rama ni ejecuta nada de ella. Tampoco comenta ni cierra nada.
// Que lo pase no quiere decir que sea bueno ni seguro: quiere decir que merece que alguien lo lea.
//
// Sale con 0 (se puede empezar), 1 (parado) o 3 (se puede empezar, mirando antes lo señalado).
//
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const REPO = 'minidronechampionship/mdc-sim';
const MAX_FICHEROS = 40;
const MAX_LINEAS = 1500;
/* Las partes de funcional.mjs. */
const PARTES = ['ficheros', 'circuito', 'lints', 'menus', 'web', 'entrada', 'vuelta', 'movil', 'prestada', 'gafas'];

export const SECRETOS = [
  ['clave privada', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['token de GitHub', /\bgh[pousr]_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{30,}/],
  ['clave de AWS', /\bAKIA[0-9A-Z]{16}\b/],
  ['token de Cloudflare', /CLOUDFLARE_API_TOKEN\s*[=:]\s*['"]?[A-Za-z0-9_-]{30,}/],
  ['clave de API', /\bsk[-_](?:live|ant|proj)[-_][A-Za-z0-9_-]{16,}|\bAIza[0-9A-Za-z_-]{35}\b/],
];

/* Ficheros que deciden qué se ejecuta, dónde se publica o qué se le dice a un agente de IA: nadie de fuera los toca. */
const CERRADOS = [
  [/^\.github\/(?!PULL_REQUEST_TEMPLATE)/i, 'automatismos de GitHub'],
  [/^mdc\/deploy\/|(^|\/)wrangler\.|^render\.yaml$/i, 'despliegue'],
  [/(^|\/)(CLAUDE|AGENTS|GEMINI)(\.local)?\.md$|(^|\/)\.(claude|cursor|vscode|devcontainer|husky)\/|(^|\/)\.cursorrules$|(^|\/)\.mcp\.json$/i, 'instrucciones o configuración de agentes y editores'],
  [/(^|\/)\.git(modules|attributes|ignore)$|(^|\/)\.(npmrc|yarnrc.*|envrc|env.*)$/i, 'configuración de git, npm o entorno'],
  [/^(dist|vendor|patches|src\/fc|src\/native)(\/|$)/i, 'núcleo de Mathew (física, Betaflight, wasm)'],
  [/^(LICENSE|NOTICE)$/i, 'licencias'],
];
/* Por donde pasa nuestra edición: se puede tocar, pero lo mira la MDC. */
const DELICADOS = [
  [/(^|\/)package(-lock)?\.json$/, 'órdenes y dependencias'],
  [/^mdc\/tests\/|^tests\//, 'los tests: que no se aflojen para que algo pase'],
  [/^src\/(boot|fresh)\.js$|^src\/steam\/|^mdc\/load\.html$|^index\.html$/, 'arranque y cierre de red'],
  [/^mdc\/mdc-2026-final-manresa\.json$/, 'el circuito se genera con build_track.js, no a mano'],
];
const NUESTRO = /^(mdc\/|src\/mdc\/|src\/i18n\/lang\/ca\.js$|assets\/music\/)/;
const MEDIOS = /\.(png|jpe?g|gif|webp|svg|ico|mp3|ogg|wav|webm|mp4|woff2?|ttf|otf|glb|gltf|hdr)$/i;
const TEXTO = /\.(m?js|cjs|json|css|html?|md|txt|py|sh|ya?ml|svg|patch|diff|c|h|swift|csv)$|(^|\/)(LICENSE|NOTICE|\.git\w+)$/i;
const CODIGO = [
  ['ejecuta texto como código', /\beval\s*\(|\bnew\s+Function\s*\(|\bset(?:Timeout|Interval)\s*\(\s*['"`]/],
  ['habla con la red', /\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|\bsendBeacon\b|\bRTCPeerConnection\b|\bimportScripts\s*\(/],
  ['carga algo de fuera', /(?:src|href)\s*=\s*['"]?(?:https?:)?\/\/|\bimport\s*\(\s*['"`]https?:|from\s+['"]https?:|@import\s+url\(\s*['"]?https?:/],
  ['lanza programas o borra ficheros', /\bchild_process\b|\bexecSync\b|\bspawn\s*\(|\bsubprocess\b|\bos\.system\b|\brm\s+-rf?\b|\brmSync\b|curl[^\n]*\|\s*(?:ba)?sh/],
  ['toca cookies, almacenamiento ajeno o el portapapeles', /\bdocument\.cookie\b|\bindexedDB\b|\bserviceWorker\b|navigator\.clipboard\b/],
  ['mete HTML', /\.innerHTML\s*=|\.outerHTML\s*=|\binsertAdjacentHTML\b|document\.write\b/],
];
/* Letras que cambian el orden del texto o no se ven: el código que se lee no es el que corre. */
const INVISIBLES = /[\u202a-\u202e\u2066-\u2069\u200b-\u200f\u2060\ufeff\u00ad]/;

/* Lo que escribe gente de fuera, sin nada que pueda mover el cursor ni pintar la consola. */
const limpio = (s, max = 160) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, ' ').slice(0, max);
const nuevas = (f) => (f.patch || '').split('\n').filter((l) => l.startsWith('+')).map((l) => l.slice(1));
const con = (reglas, nombre) => reglas.find(([re]) => re.test(nombre));

/* La decisión, sin red: { para, mira, dice }. `pr` y `ficheros` son como los da la API. */
export function filtrar(pr, ficheros) {
  const para = [];
  const mira = [];
  const dice = [];

  if (pr.state !== 'open') { para.push('no está abierto'); }
  if (pr.draft) { para.push('es un borrador: esperar a que lo dé por acabado'); }
  if (pr.base.ref !== 'staging') { para.push(`va a «${limpio(pr.base.ref)}»: tiene que ir a staging`); }
  if (pr.mergeable === false) { para.push('tiene conflictos con staging: que los resuelva quien lo manda'); }
  if (pr.mergeable === null) { mira.push('GitHub aún no sabe si tiene conflictos: repetir en un minuto'); }

  const cuerpo = String(pr.body || '').replace(/<!--[\s\S]*?-->/g, '');
  const lleno = (titulo) => {
    const m = new RegExp(`^##[^\\n]*${titulo}[^\\n]*\\n([\\s\\S]*?)(?=^##|$(?![\\s\\S]))`, 'im').exec(cuerpo);
    return Boolean(m && m[1].trim().length >= 15);
  };
  for (const [t, falta] of [['Qué cambia', 'qué cambia y por qué'], ['Cómo lo has probado', 'cómo se ha probado'], ['De dónde sale', 'de dónde sale lo que trae']]) {
    if (!lleno(t)) { para.push(`falta explicar ${falta} (plantilla)`); }
  }
  if (!/- \[x\][^\n]*GPL/i.test(cuerpo)) { para.push('falta aceptar la licencia GPLv3 (casilla de la plantilla)'); }

  /* Los tests, pasados por quien lo manda. Es su palabra: se repiten al evaluarlo. */
  const soloDocs = ficheros.length > 0 && ficheros.every((f) => /\.md$/i.test(f.filename));
  const resumen = /funcional: (\d+) de (\d+) bien, (\d+) rotas, (\d+) por revisar \(([^)]*)\)/.exec(cuerpo);
  if (!soloDocs) {
    if (!resumen) {
      para.push('falta el resultado de los tests: que pase node mdc/tests/funcional.mjs y pegue la última línea');
    } else if (Number(resumen[3]) > 0) {
      para.push(`sus tests dicen que hay ${resumen[3]} cosas rotas`);
    } else if (!PARTES.every((x) => resumen[5].includes(x))) {
      para.push('solo ha pasado una parte de los tests: que los pase enteros, sin --solo');
    } else if (Number(resumen[4]) > 0) {
      mira.push(`sus tests dejan ${resumen[4]} cosas por revisar: que explique por qué están bien`);
    }
  }

  const lineas = ficheros.reduce((n, f) => n + (f.additions || 0) + (f.deletions || 0), 0);
  if (!ficheros.length) { para.push('no cambia ningún fichero'); }
  if (pr.changed_files !== undefined && pr.changed_files !== ficheros.length) {
    para.push(`la API solo enseña ${ficheros.length} de ${pr.changed_files} ficheros: demasiado grande`);
  }
  if (ficheros.length > MAX_FICHEROS || lineas > MAX_LINEAS) {
    para.push(`es demasiado grande para leerlo (${ficheros.length} ficheros, ${lineas} líneas; máximo ${MAX_FICHEROS} y ${MAX_LINEAS}): pedir que lo parta`);
  }

  const suyos = [];
  for (const f of ficheros) {
    const nombres = [f.filename, f.previous_filename].filter(Boolean);
    const n = limpio(f.filename);
    const cerrado = nombres.map((x) => con(CERRADOS, x)).find(Boolean);
    const delicado = nombres.map((x) => con(DELICADOS, x)).find(Boolean);
    if (cerrado) { para.push(`${n}: ${cerrado[1]}, no se cambia desde fuera`); }
    if (delicado) { mira.push(`${n}: ${delicado[1]}`); }
    if (!cerrado && !NUESTRO.test(f.filename) && !/^\.github\//.test(f.filename)) { suyos.push(n); }
    if (nombres.some((x) => INVISIBLES.test(x) || /[^\x20-\x7e\u00c0-\u024f]/.test(x))) { para.push(`${n}: nombre con letras raras o invisibles`); }
    if (MEDIOS.test(f.filename) && f.status !== 'removed') { mira.push(`${n}: imagen, sonido o letra: autor y licencia, por escrito`); }
    const sinTexto = !f.patch && f.status !== 'removed' && !(f.status === 'renamed' && !f.changes);
    if (sinTexto && !MEDIOS.test(f.filename)) {
      (TEXTO.test(f.filename) ? mira : para).push(`${n}: ${TEXTO.test(f.filename) ? 'GitHub no enseña el cambio (vacío o demasiado grande): leerlo en la web' : 'binario que no se puede leer'}`);
    }
    /* Un enlace o un submódulo es una sola línea que apunta a otro sitio. */
    if (f.modo === '160000' || /^\+Subproject commit /m.test(f.patch || '')) { para.push(`${n}: submódulo`); }
    if (f.modo === '120000') { para.push(`${n}: es un enlace a otro fichero`); }
    if (f.modo === '?') { mira.push(`${n}: no se sabe si es un enlace, mirarlo en la web`); }

    const l = nuevas(f);
    for (const [que, re] of SECRETOS) {
      if (l.some((x) => re.test(x))) { para.push(`${n}: parece llevar una ${que}. Avisar a quien lo manda para que la anule`); }
    }
    if (l.some((x) => INVISIBLES.test(x))) { para.push(`${n}: líneas con letras invisibles o que cambian el orden del texto`); }
    if (!/\.(md|txt|csv)$/i.test(f.filename)) {
      for (const [que, re] of CODIGO) {
        const i = l.findIndex((x) => re.test(x));
        if (i >= 0) { mira.push(`${n}: ${que}: ${limpio(l[i].trim(), 110)}`); }
      }
      if (!/\.(json|svg|csv)$/i.test(f.filename) && l.some((x) => x.length > 500 || /[A-Za-z0-9+/=]{200,}/.test(x))) {
        para.push(`${n}: código comprimido o en clave, que no se puede leer`);
      }
    }
  }
  if (suyos.length) {
    const todos = suyos.length === ficheros.length;
    mira.push(`${todos ? 'Todo toca' : 'Toca'} ficheros de Mathew (${suyos.slice(0, 6).join(', ')}${suyos.length > 6 ? '…' : ''}): si vale para cualquier WebFPV, proponérselo a él y que nos llegue con sus versiones`);
  }
  if (['FIRST_TIMER', 'FIRST_TIME_CONTRIBUTOR', 'NONE'].includes(pr.author_association)) { dice.push('primera vez que colabora aquí'); }
  dice.push(`${ficheros.length} ficheros, +${ficheros.reduce((a, f) => a + (f.additions || 0), 0)} −${ficheros.reduce((a, f) => a + (f.deletions || 0), 0)}`);
  return { para, mira, dice };
}

/* ------------------------------------------------------------------ */

function autotest() {
  const cuerpo = '## Qué cambia y por qué\nCorrige el texto de la salida a la web.\n## Cómo lo has probado\nCon los tests, en Chrome.\nfuncional: 86 de 86 bien, 0 rotas, 0 por revisar (30 s: ficheros 0, circuito 0, menus 11, lints 14, web 10, entrada 2, vuelta 6, movil 47, prestada 27, gafas 57)\n## De dónde sale\nLo he escrito yo, sin nada de otros.\n- [x] Acepto que se publique con licencia GPLv3';
  const pr = { state: 'open', draft: false, base: { ref: 'staging' }, mergeable: true, body: cuerpo, author_association: 'NONE' };
  const f = (filename, patch = '@@ -1 +1 @@\n+const a = 1;', mas = {}) => ({ filename, patch, status: 'modified', additions: 1, deletions: 0, changes: 1, ...mas });
  const bueno = f('src/mdc/mdc.js');
  const casos = [
    ['uno pequeño y bien contado', pr, [bueno], 0, null],
    ['borrador', { ...pr, draft: true }, [bueno], 1, /borrador/],
    ['a production_deploy', { ...pr, base: { ref: 'production_deploy' } }, [bueno], 1, /tiene que ir a staging/],
    ['con conflictos', { ...pr, mergeable: false }, [bueno], 1, /conflictos/],
    ['sin explicar', { ...pr, body: '' }, [bueno], 1, /falta explicar/],
    ['plantilla sin rellenar', { ...pr, body: '## Qué cambia y por qué\n<!-- cuéntalo aquí, con detalle -->\n## Cómo lo has probado\n\n## De dónde sale\n\n- [ ] GPLv3' }, [bueno], 1, /falta explicar cómo/],
    ['licencia sin marcar', { ...pr, body: cuerpo.replace('[x]', '[ ]') }, [bueno], 1, /GPLv3/],
    ['sin pasar los tests', { ...pr, body: cuerpo.replace(/funcional:.*\n/, '') }, [bueno], 1, /falta el resultado de los tests/],
    ['con los tests rotos', { ...pr, body: cuerpo.replace('0 rotas', '2 rotas') }, [bueno], 1, /2 cosas rotas/],
    ['con media prueba', { ...pr, body: cuerpo.replace(/\(30 s.*\)/, '(1 s: entrada 1)') }, [bueno], 1, /una parte/],
    ['sin lo de las gafas, que en GitHub no se pasa', { ...pr, body: cuerpo.replace(', movil 47, prestada 27, gafas 57', '') }, [bueno], 1, /una parte/],
    ['con cosas por revisar', { ...pr, body: cuerpo.replace('0 por revisar', '1 por revisar') }, [bueno], 3, /por revisar/],
    ['solo documentos, sin tests', { ...pr, body: cuerpo.replace(/funcional:.*\n/, '') }, [f('mdc/README.md')], 0, null],
    ['un workflow', pr, [f('.github/workflows/x.yml')], 1, /automatismos/],
    ['un workflow renombrado', pr, [f('mdc/x.yml', undefined, { previous_filename: '.github/workflows/deploy.yml', status: 'renamed' })], 1, /automatismos/],
    ['instrucciones para agentes', pr, [f('mdc/CLAUDE.md')], 1, /agentes/],
    ['el despliegue', pr, [f('mdc/deploy/deploy.sh')], 1, /despliegue/],
    ['el wasm', pr, [f('dist/sim.wasm', '')], 1, /núcleo/],
    ['un binario', pr, [f('mdc/x.bin', '')], 1, /binario/],
    ['una clave', pr, [f('mdc/x.js', `+const t = '${'ghp_'}${'a'.repeat(36)}';`)], 1, /token de GitHub/],
    ['letras invisibles', pr, [f('mdc/x.js', '+if (a) { /* \u202e */ }')], 1, /invisibles/],
    ['código en clave', pr, [f('src/mdc/x.js', `+const z = '${'QUJD'.repeat(80)}';`)], 1, /en clave/],
    ['enorme', pr, [f('src/mdc/mdc.js', undefined, { additions: 9000 })], 1, /demasiado grande/],
    ['más ficheros de los que enseña la API', { ...pr, changed_files: 3001 }, [bueno], 1, /solo enseña/],
    ['submódulo', pr, [f('mdc/otro', '@@\n+Subproject commit abc')], 1, /submódulo/],
    ['enlace', pr, [f('mdc/x.js', '+../../.ssh/id', { modo: '120000' })], 1, /enlace/],
    ['llama a la red', pr, [f('src/mdc/mdc.js', "+fetch('https://x.example');")], 3, /habla con la red/],
    ['eval', pr, [f('src/mdc/mdc.js', '+eval(x);')], 3, /texto como código/],
    ['una foto', pr, [f('mdc/img/a.png', '')], 3, /licencia/],
    ['afloja los tests', pr, [f('mdc/tests/pantallas.json')], 3, /aflojen/],
    ['toca a Mathew', pr, [f('src/ui/ui.js')], 3, /proponérselo a él/],
    ['quitar una línea con fetch no es llamarla', pr, [f('src/mdc/mdc.js', "@@\n-fetch('https://x.example');\n+const a = 1;")], 0, null],
  ];
  let mal = 0;
  for (const [nombre, p, fs, espera, motivo] of casos) {
    const r = filtrar(p, fs);
    const sale = r.para.length ? 1 : r.mira.length ? 3 : 0;
    if (sale !== espera || (motivo && ![...r.para, ...r.mira].some((x) => motivo.test(x)))) {
      mal += 1;
      console.log(`  MAL  ${nombre}: sale ${sale}, se esperaba ${espera}`, r);
    }
  }
  console.log(`pr --autotest: ${casos.length - mal} de ${casos.length} bien`);
  return mal ? 1 : 0;
}

function api(ruta, ...mas) {
  const r = spawnSync('gh', ['api', ruta, ...mas], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) {
    throw new Error(limpio(r.stderr || (r.error && r.error.message), 300));
  }
  return JSON.parse(r.stdout);
}

function principal() {
  const args = process.argv.slice(2);
  if (args.includes('--autotest')) {
    return autotest();
  }
  const n = args.find((a) => /^\d+$/.test(a));
  if (!n) {
    console.log('uso: node mdc/tests/pr.mjs <número> | --autotest');
    return 1;
  }
  const repo = (args.find((a) => a.startsWith('--repo=')) || `--repo=${REPO}`).slice(7);
  let pr;
  let ficheros;
  let autor;
  try {
    pr = api(`repos/${repo}/pulls/${n}`);
    ficheros = api(`repos/${repo}/pulls/${n}/files?per_page=100`, '--paginate', '--slurp').flat();
    autor = api(`users/${pr.user.login}`);
    /* Los enlaces y submódulos no se ven en el cambio: lo dice el modo del fichero. */
    const arbol = api(`repos/${repo}/git/trees/${pr.head.sha}?recursive=1`);
    const modos = new Map(arbol.tree.map((x) => [x.path, x.mode]));
    ficheros = ficheros.map((f) => ({ ...f, modo: modos.get(f.filename) || (arbol.truncated && f.status !== 'removed' ? '?' : '') }));
  } catch (e) {
    console.log(`No se ha podido leer: ${e.message}`);
    return 1;
  }
  const { para, mira, dice } = filtrar(pr, ficheros);
  console.log(`Pull request ${n} de ${repo}: ${limpio(pr.title)}`);
  console.log(`  de ${limpio(pr.user.login)} (cuenta de ${autor.created_at.slice(0, 10)}, ${autor.public_repos} repositorios), ${dice.join(', ')}`);
  console.log(`  commit ${pr.head.sha}`);
  if (para.length) { console.log(`\nPARADO por:\n${para.map((x) => `  - ${x}`).join('\n')}`); }
  if (mira.length) { console.log(`\nMIRAR antes de nada:\n${mira.map((x) => `  - ${x}`).join('\n')}`); }
  console.log(`\npr ${n}: ${para.length ? 'NO se empieza a evaluar todavía.' : mira.length ? 'se puede empezar a evaluar, mirando antes lo señalado.' : 'se puede empezar a evaluar.'}`);
  console.log('No se ha descargado ni ejecutado nada. Vale para ese commit: si suben otro, se repite.');
  return para.length ? 1 : mira.length ? 3 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(principal());
}
