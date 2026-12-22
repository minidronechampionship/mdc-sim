/*
 * goggles-suite.js: everything that tests the headset view, in one command,
 * and how much of it they ran.
 *
 *   npm run test:goggles              about half a minute
 *   npm run test:goggles -- --lines   and name every line not wholly run
 *
 * Side by side: the selftest (Node), the browser check (Chromium with a
 * pretend headset), the input selftest, because the controllers fly through
 * it, and the lints a new module or a new word can break.
 *
 * THE COVERAGE IS A GATE. A line counts only when every character of its code
 * ran, so the far side of a ?: or an && nobody took is a miss, which is
 * stricter than scripts/coverage.js's own table. src/xr is held to 95 percent
 * a file and the hooks in main.js and ui.js to 90. A line being run is not a
 * line being checked: the number says where a fault could hide, not that
 * there is none.
 *
 * This file is part of WebFPVSimulator.
 *
 * WebFPVSimulator is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or (at
 * your option) any later version.
 *
 * WebFPVSimulator is distributed in the hope that it will be useful, but
 * WITHOUT ANY WARRANTY, without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU
 * General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with WebFPVSimulator. If not, see <https://www.gnu.org/licenses/>.
 */

import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { executedChars } from './coverage.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const TIMEOUT_MS = 180000;

/* The two that open a browser take turns: side by side, two software
 * rasterisers starve each other into the timeout. */
const RUNS = [[
  ['goggles-selftest.js', true],
  ['goggles-check.js', true],
  ['input-selftest.js', false],
  ['gen-preload.js', false, '--check'],
], [
  ['i18n-check.js', false],
  ['fresh-check.js', false],
]];

/* What is measured: a file, or the part of one between two pieces of it. */
const WANT = [
  { file: 'src/xr/goggles.js', min: 95 },
  { file: 'src/xr/panel.js', min: 95 },
  { file: 'src/xr/xrsticks.js', min: 95 },
  {
    file: 'src/main.js', min: 90, name: 'main.js, the goggles hook', from: 'let loopParked = false;', to: 'function frame(nowWall) {',
  },
  {
    file: 'src/ui/ui.js', min: 90, name: 'ui.js, the goggles words', from: 'offerGoggles(on) {', to: '* WRITE ONLY WHAT CHANGED.',
  },
];

function run([script, covered, ...args], raw) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const env = covered ? { ...process.env, NODE_V8_COVERAGE: raw, WEBFPV_COVERAGE: raw } : process.env;
    const p = spawn(process.execPath, [join(root, 'scripts', script), ...args], { cwd: root, env });
    let log = '';
    p.stdout.on('data', (d) => { log += d; });
    p.stderr.on('data', (d) => { log += d; });
    const timer = setTimeout(() => { log += '\nTIMEOUT'; p.kill(); }, TIMEOUT_MS);
    p.on('close', (code) => {
      clearTimeout(timer);
      const s = ((Date.now() - t0) / 1000).toFixed(1).padStart(5);
      console.log(`${code === 0 ? 'ok  ' : 'FAIL'} ${s} s  ${script}`);
      if (code !== 0) {
        const bad = log.split('\n').filter((l) => /FAIL|Error|TIMEOUT/.test(l));
        console.log((bad.length ? bad : log.trim().split('\n').slice(-15)).map((l) => `      ${l}`).join('\n'));
      }
      resolve(code === 0);
    });
  });
}

/* Blanks the comments, keeping every offset, so only code is counted. No
 * string in the measured parts holds a comment's own marks. */
const bare = (src) => src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

function measure(want, ran) {
  const src = readFileSync(join(root, want.file), 'utf8');
  const a = want.from ? src.indexOf(want.from) : 0;
  const b = want.to ? src.indexOf(want.to, a) : src.length;
  if (a < 0 || b < 0) {
    return { lines: 0, hit: 0, missed: [`${want.file}: its marks have moved, see WANT in goggles-suite.js`] };
  }
  const acc = ran.get(want.file);
  const code = bare(src);
  const missed = [];
  let lines = 0;
  let hit = 0;
  let off = 0;
  code.split('\n').forEach((line, i) => {
    const start = off;
    off += line.length + 1;
    if (start < a || start >= b || /^[\s}\]);,]*$/.test(line)) {
      return;
    }
    lines += 1;
    let whole = Boolean(acc);
    for (let k = 0; whole && k < line.length; k += 1) {
      whole = /[\s}\]);,]/.test(line[k]) || acc[start + k] === 1;
    }
    if (whole) {
      hit += 1;
    } else {
      missed.push(`${want.file}:${i + 1}  ${line.trim()}`);
    }
  });
  return { lines, hit, missed };
}

const raw = mkdtempSync(join(tmpdir(), 'goggles-cover-'));
let ok = true;
try {
  for (const together of RUNS) {
    const all = await Promise.all(together.map((r) => run(r, raw)));
    ok = ok && all.every(Boolean);
  }
  const files = new Set(WANT.map((w) => w.file));
  const ran = executedChars(raw, (rel) => files.has(rel));
  console.log('\nlines wholly run:');
  for (const w of WANT) {
    const m = measure(w, ran);
    const pct = m.lines ? (100 * m.hit) / m.lines : 0;
    const good = pct >= w.min;
    ok = ok && good;
    console.log(`${good ? 'ok  ' : 'FAIL'} ${pct.toFixed(1).padStart(5)}%  ${String(m.hit).padStart(3)}/${String(m.lines).padEnd(3)}  ${w.name || w.file}  (at least ${w.min}%)`);
    if (!good || process.argv.includes('--lines')) {
      m.missed.forEach((l) => console.log(`        ${l}`));
    }
  }
} finally {
  rmSync(raw, { recursive: true, force: true });
}
console.log(ok ? '\ngoggles-suite: ok' : '\ngoggles-suite: FAILED');
process.exit(ok ? 0 : 1);
