// El mapa de la retransmisión (src/mdc/tele.js): el circuito visto desde arriba, esquemático y en oscuro, con los colores de
// la maqueta de la web. Sale de los datos del circuito; regenerar.cjs lo rehace cada vez.
//
//   node mdc/tools/planta.cjs      escribe mdc/rounds/mdc26/planta.svg
//
// Es una vista en perspectiva desde 45 m, la misma cuenta que enMapa en tele.js: si cambia una, cambia la otra.
// De las salas y las galerías se dibuja el piso de arriba; de la nave, lo que hay abajo.
//
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
'use strict';
const fs = require('fs');
const path = require('path');

const F = (600 * 41) / 13.2;
const pr = (x, y, z) => [800 + (F * (y - 17)) / (45 - z), 496 + (F * (x - 11)) / (45 - z)];
const pt = (p) => p.map((v) => v.toFixed(1)).join(' ');
const poli = (q) => `M${q.map(pt).join('L')}Z`;
const marco = (x0, y0, x1, y1) => poli([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([a, b]) => pr(a, b, 3.8)));

// La cara de arriba de una pieza.
function tapa(e) {
  const m = e.dims;
  const c = Math.cos(e.yaw || 0);
  const s = Math.sin(e.yaw || 0);
  const w = (m.width || 0.5) / 2;
  const h = (m.depth || 0.5) / 2;
  return poli([[-w, -h], [w, -h], [w, h], [-w, h]].map(([a, b]) => pr(e.position.x + a * c - b * s, e.position.y + a * s + b * c, e.position.z + (m.height || 0.5))));
}

// En qué capa va cada pieza, por su nombre en build_track.js; null, no se dibuja.
function capaDe(e) {
  const n = e.name;
  const { x, z } = e.position;
  if (/Red LED rope|LED bar over/.test(n)) return 'rojo';
  if (/ceiling|roof|clerestory|truss|purlin|window|column (cap|ring)|lattice|glow|sheen|label|glass end|soffit|Door head|light/i.test(n)) return null;
  if (/^Bridge \d|balustrade/i.test(n)) return 'cristal';
  if (/stair step/.test(n)) return 'peldano';
  if (/upper wall|parapet|^Column base/.test(n)) return 'muro';
  if (n === 'Bookshelf') return z > 3 ? 'libros' : null;
  if (/Entrance vestibule/.test(n)) return 'mueble';
  if (z < 3 && !(x > 8.8 && x < 13.2)) return null;
  if (e.type === 'table' || /Library desk|Information desk top|carrel desk|bar desk|trolley$|cart|cabinet|Lift platform|armchair seat|sofa/.test(n)) return 'mueble';
  return /Board 'mini|GEMFAN|VCI|Team Black|iFLIGHT|KONEX/i.test(n) ? 'tela' : null;
}

// De abajo a arriba.
const ESTILO = {
  mueble: 'fill="#262735" stroke="#4d5168" stroke-width="1.6"',
  libros: 'fill="#3a3d52" stroke="#9aa0bc" stroke-width="2"',
  peldano: 'stroke="#5d617b" stroke-width="1.6"',
  muro: 'fill="#9aa0bc" stroke="#9aa0bc" stroke-width="1.5"',
  cristal: 'fill="#1b2a35" stroke="#5fa7b8" stroke-width="2"',
  tela: 'stroke="#e8e4d6" stroke-opacity=".8" stroke-width="4"',
  rojo: 'stroke="#ff3a30" stroke-width="4"',
};
const NEON = { gate: '#3cff96', hoop: '#c8ffdc', hexGate: '#ffb070', doubleStack: '#00e6ff', pole: '#ff3fa4' };

function planta(d) {
  const capas = Object.fromEntries(Object.keys(ESTILO).map((k) => [k, '']));
  for (const e of d.elements) {
    const k = e.type === 'block' || e.type === 'table' ? capaDe(e) : null;
    if (k) capas[k] += tapa(e);
  }
  const porId = new Map(d.elements.map((e) => [e.id, e]));
  const puertas = {};
  for (const { elementId, apertureIndex } of d.sequence) {
    const e = porId.get(elementId);
    const m = e.dims || {};
    const { x, y, z } = e.position;
    const color = NEON[e.type] || '#ffffff';
    puertas[color] = puertas[color] || new Set();
    if (e.type === 'pole') {
      const [a, b] = pr(x, y, z + 1);
      puertas[color].add(`<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="6"/>`);
      continue;
    }
    const alto = z + (m.sillH || 0) + (apertureIndex || 0) * (m.levelPitch || 1) + (m.clearH || 1) / 2;
    const s = (Math.sin(e.yaw || 0) * (m.clearW || 1)) / 2;
    const c = (Math.cos(e.yaw || 0) * (m.clearW || 1)) / 2;
    puertas[color].add(`<path d="M${pt(pr(x - s, y + c, alto))}L${pt(pr(x + s, y - c, alto))}"/>`);
  }
  const l = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="992" viewBox="0 0 1600 992">',
    '<rect width="1600" height="992" fill="#0b0b0f"/>',
    `<clipPath id="s"><path d="${marco(-0.1, -0.1, 22.1, 34.1)}"/></clipPath>`,
    '<g clip-path="url(#s)" stroke-linejoin="round" stroke-linecap="round" fill="none">',
    `<path d="${marco(0, 0, 22, 34)}" fill="#14141d" stroke="#9aa0bc" stroke-width="4"/>`,
    `<path d="${marco(8.8, 0, 13.2, 34)}" fill="#0b0b0f"/>`,
    ...Object.keys(ESTILO).map((k) => `<path d="${capas[k]}" ${ESTILO[k]}/>`),
  ];
  for (const e of d.elements.filter((q) => q.type === 'xmasTree')) {
    const [a, b] = pr(e.position.x, e.position.y, 1);
    l.push(`<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="32" stroke="#3cff96" stroke-opacity=".55" stroke-width="3" stroke-dasharray="3 9"/>`);
  }
  for (const [color, s] of Object.entries(puertas)) {
    const g = [...s].join('');
    l.push(`<g stroke="${color}" stroke-opacity=".22" stroke-width="18">${g}</g>`, `<g stroke="${color}" stroke-width="7">${g}</g>`);
  }
  const pads = d.elements.find((e) => e.type === 'startPads');
  for (const lado of [-0.5, 0, 0.5]) {
    const [a, b] = pr(pads.position.x, pads.position.y + lado, 4.4);
    l.push(`<rect x="${(a - 6).toFixed(1)}" y="${(b - 6).toFixed(1)}" width="12" height="12" stroke="#e8e4d6" stroke-width="3"/>`);
  }
  return `${l.join('\n')}\n</g>\n</svg>\n`;
}

const raiz = path.resolve(__dirname, '..');
function escribe() {
  const doc = JSON.parse(fs.readFileSync(path.join(raiz, 'mdc-2026-final-manresa.json'), 'utf8'));
  fs.writeFileSync(path.join(raiz, 'rounds', 'mdc26', 'planta.svg'), planta(doc));
  console.log('escrito mdc/rounds/mdc26/planta.svg');
}
module.exports = { planta, escribe };
if (require.main === module) escribe();
