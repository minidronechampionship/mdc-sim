/*
 * novedades.mjs: lo que se cuenta al público de cada versión (novedades.json), comprobado. La web de la MDC tiene una copia
 * de este fichero en pruebas/. Las normas: mdc/PROCEDIMIENTOS.md, «Novedades para el público».
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */
const IDIOMAS = ['ca', 'es', 'en'];
const numero = (v) => v.split('.').map(Number);
const menor = (a, b) => { const [x, y] = [numero(a), numero(b)]; for (let i = 0; i < 3; i += 1) { const d = (x[i] || 0) - (y[i] || 0); if (d) { return d < 0; } } return false; };

/* Los fallos de forma de la lista; [] si está bien. */
export function fallosDeForma(lista) {
  if (!Array.isArray(lista) || !lista.length) {
    return ['no es una lista con novedades'];
  }
  const mal = [];
  lista.forEach((n, i) => {
    if (!/^\d+\.\d+(\.\d+)?$/.test(n.v || '')) {
      mal.push(`entrada ${i + 1}: versión «${n.v}»`);
      return;
    }
    if (!/^\d{4}-\d\d-\d\d$/.test(n.fecha || '') || Number.isNaN(Date.parse(n.fecha))) {
      mal.push(`${n.v}: fecha «${n.fecha}»`);
    }
    if (i && !menor(n.v, lista[i - 1].v)) {
      mal.push(`${n.v}: tiene que ir de la última versión a la primera, sin repetir`);
    }
    for (const l of IDIOMAS) {
      const t = n[l];
      if (!t || typeof t.t !== 'string' || !t.t.trim() || !Array.isArray(t.l) || !t.l.length || t.l.some((x) => typeof x !== 'string' || !x.trim())) {
        mal.push(`${n.v}: falta el texto en «${l}»`);
      } else if (t.l.length !== n[IDIOMAS[0]]?.l?.length) {
        mal.push(`${n.v}: «${l}» no tiene las mismas frases que «ca»`);
      } else if ([t.t, ...t.l].some((x) => /[<>`]|https?:|\.(js|json|mjs|css)\b/.test(x) || x.length > 220)) {
        mal.push(`${n.v}: «${l}» lleva código, un enlace o una frase de más de 220 letras`);
      }
    }
  });
  return mal;
}

/* Lo que se cuenta de una versión: { fallo } o { texto }. `changelog`: el CHANGELOG técnico, que dice «Novedades: no (motivo)». */
export function novedadDe(lista, changelog, version, fecha) {
  const parte = changelog.replace(/\r/g, '').split(/^## /m).find((x) => x.startsWith(`${version} `)) || '';
  const no = /^Novedades: no \((.{4,})\)\.?$/m.exec(parte);
  const n = lista.find((x) => x.v === version);
  if (n && no) {
    return { fallo: `la ${version} tiene novedad y el CHANGELOG dice que no` };
  }
  if (no) {
    return { texto: `sin novedades para el público: ${no[1]}` };
  }
  if (!n) {
    return { fallo: `falta qué se cuenta de la ${version}: una entrada en novedades.json, o «Novedades: no (motivo)» en el CHANGELOG` };
  }
  return n.fecha === fecha ? { texto: `«${n.es.t}». ${n.es.l.join(' ')}` } : { fallo: `la novedad de la ${version} es del ${n.fecha} y se publica el ${fecha}` };
}
