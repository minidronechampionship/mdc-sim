/*
 * estela.js: la estela de los fantasmas, un ajuste que el piloto enciende o
 * apaga («Ghost trail»). Apagado de fábrica.
 *
 * Encendido, cada fantasma (los del circuito, los de una ronda y los de la
 * sesión: mejor vuelta, vuelta anterior, los tres del tablero) deja detrás
 * unos cinco segundos y medio de su camino, de su color, que se apagan hacia
 * la cola, y lleva una etiqueta pequeña con su nombre que no encoge con la
 * distancia ni se esconde tras las paredes. Sirve para saber dónde está cada
 * uno dentro de la biblioteca: la estela se dibuja dos veces, una normal y
 * otra atenuada que atraviesa el edificio. Un fantasma caído o parado
 * conserva la etiqueta, y su estela se recoge sobre él.
 *
 * Cómo entra: src/render/ghostcraft.js da de alta cada aparato al
 * construirlo (estelaAdopta), src/main.js llama a estelaFrame una vez por
 * fotograma, detrás de ghostFrame, y a estelaLimpia al reiniciar; la fila
 * del menú la pone mdcItems (src/mdc/mdc.js) con estelaFila. Tres ganchos de
 * una línea, marcados «MDC fork».
 *
 * Coste: por fantasma, una línea, una cinta en cruz (para que se vea desde
 * cualquier lado sin saber dónde está la cámara) y una etiqueta, todo
 * reservado una vez y reescrito en su sitio; nada se crea en cada fotograma.
 * Apagado no se construye nada y estelaFrame vuelve en la primera línea.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */

import * as THREE from 'three';
import { MDC_EDITION } from '../steam/edition.js';
import { rondaTexto } from './rondas.js';

const CLAVE = 'webfpv.mdc.ghosttrail.v1';
/* Puntos de la estela y cada cuánto se toma uno, en el reloj del simulador:
 * 110 puntos a 50 ms son cinco segundos y medio. */
const PUNTOS = 112;
const PASO_MS = 50;
const OPACIDAD = 0.8;
const OPACIDAD_TRAS = 0.36;
const OPACIDAD_LINEA = 0.7;

let activa = null; /* se lee de localStorage la primera vez */
const aparatos = []; /* { rig, t: la estela, o null si aún no se ha hecho } */

export function estelaActiva() {
  if (activa === null) {
    try {
      activa = MDC_EDITION && localStorage.getItem(CLAVE) === '1';
    } catch (e) {
      activa = false;
    }
  }
  return activa;
}

export function estelaPon(si) {
  activa = Boolean(si) && MDC_EDITION;
  try {
    localStorage.setItem(CLAVE, activa ? '1' : '0');
  } catch (e) {
    /* Modo privado: dura la sesión. */
  }
  if (!activa) {
    estelaLimpia();
  }
}

/* La fila del menú, donde se eligen los fantasmas. El id es fijo para que
 * sea el mismo en los tres idiomas (mdc/tests/pantallas.json). */
export function estelaFila(pantalla) {
  const si = estelaActiva();
  return {
    id: `${pantalla}:ghost-trail`,
    label: rondaTexto('trail'),
    value: rondaTexto(si ? 'trailOn' : 'trailOff'),
    note: rondaTexto('trailNote'),
    adjust: () => estelaPon(!estelaActiva()),
  };
}

/* Un aparato de fantasma recién construido (buildGhostCraft). */
export function estelaAdopta(rig) {
  aparatos.push({ rig, t: null });
  return rig;
}

/* El desvanecido es el mismo para todas las estelas: depende solo del
 * puesto en la cola, así que los colores se escriben una vez y se comparten. */
let comunes = null;
function losComunes() {
  if (comunes) {
    return comunes;
  }
  const cl = new Float32Array(PUNTOS * 4);
  const cc = new Float32Array(PUNTOS * 16);
  for (let i = 0; i < PUNTOS; i += 1) {
    const a = (1 - i / (PUNTOS - 1)) ** 1.4;
    cl.set([1, 1, 1, a], i * 4);
    for (let k = 0; k < 4; k += 1) {
      cc.set([1, 1, 1, a], (i * 4 + k) * 4);
    }
  }
  /* Dos tiras de triángulos por tramo: la vertical y la horizontal. */
  const idx = new Uint16Array((PUNTOS - 1) * 12);
  for (let i = 0; i < PUNTOS - 1; i += 1) {
    const a = i * 4;
    const b = a + 4;
    idx.set([a, a + 1, b, a + 1, b + 1, b, a + 2, a + 3, b + 2, a + 3, b + 3, b + 2], i * 12);
  }
  comunes = {
    colorLinea: new THREE.BufferAttribute(cl, 4),
    colorCinta: new THREE.BufferAttribute(cc, 4),
    indice: new THREE.BufferAttribute(idx, 1),
  };
  return comunes;
}

function hazEstela(rig) {
  const c = losComunes();
  const linea = new Float32Array(PUNTOS * 3);
  const cinta = new Float32Array(PUNTOS * 12);
  const gLinea = new THREE.BufferGeometry();
  gLinea.setAttribute('position', new THREE.BufferAttribute(linea, 3).setUsage(THREE.DynamicDrawUsage));
  gLinea.setAttribute('color', c.colorLinea);
  const gCinta = new THREE.BufferGeometry();
  gCinta.setAttribute('position', new THREE.BufferAttribute(cinta, 3).setUsage(THREE.DynamicDrawUsage));
  gCinta.setAttribute('color', c.colorCinta);
  gCinta.setIndex(c.indice);
  const mat = (o, tras) => ({
    color: 0xffffff, vertexColors: true, transparent: true, opacity: o, depthWrite: false, depthTest: !tras, fog: false,
  });
  const mCinta = new THREE.MeshBasicMaterial({ ...mat(OPACIDAD, false), side: THREE.DoubleSide });
  const mTras = new THREE.MeshBasicMaterial({ ...mat(OPACIDAD_TRAS, true), side: THREE.DoubleSide });
  const mLinea = new THREE.LineBasicMaterial(mat(OPACIDAD_LINEA, true));
  const grupo = new THREE.Group();
  grupo.name = 'mdc-estela';
  const oCinta = new THREE.Mesh(gCinta, mCinta);
  const oTras = new THREE.Mesh(gCinta, mTras);
  const oLinea = new THREE.Line(gLinea, mLinea);
  oCinta.renderOrder = 2;
  oTras.renderOrder = 2;
  oLinea.renderOrder = 2;
  /* La etiqueta: del mismo tamaño en pantalla a cualquier distancia. */
  const lienzo = document.createElement('canvas');
  lienzo.width = 256;
  lienzo.height = 64;
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  const mEtiqueta = new THREE.SpriteMaterial({
    map: textura, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, fog: false, sizeAttenuation: false,
  });
  const etiqueta = new THREE.Sprite(mEtiqueta);
  etiqueta.scale.set(0.44, 0.11, 1);
  etiqueta.center.set(0.5, -0.6);
  etiqueta.renderOrder = 6;
  for (const o of [oCinta, oTras, oLinea, etiqueta]) {
    o.frustumCulled = false;
    grupo.add(o);
  }
  /* El ancho sale del tamaño del propio aparato, así vale en cualquier
   * escala de mapa. */
  let radio = 0.05;
  rig.group.traverse((n) => {
    if (n.isMesh && n.name === 'ghost-body' && n.geometry.boundingSphere) {
      radio = n.geometry.boundingSphere.radius;
    }
  });
  return {
    grupo, linea, cinta, gLinea, gCinta, mCinta, mTras, mLinea, lienzo, textura, etiqueta, radio,
    n: 0, ultimoMs: 0, tinta: '', nombre: null, lx: 1, lz: 0,
  };
}

function suelta(t) {
  t.n = 0;
  if (t.grupo.parent) {
    t.grupo.removeFromParent();
  }
}

/* Fuera todas las estelas: al apagar el ajuste, al reiniciar, al dejar una
 * ronda. Lo reservado se conserva para la próxima vez. */
export function estelaLimpia() {
  for (const a of aparatos) {
    if (a.t) {
      suelta(a.t);
    }
  }
}

function pinta(t, nombre, tinta) {
  t.nombre = nombre;
  const ctx = t.lienzo.getContext('2d');
  ctx.clearRect(0, 0, 256, 64);
  if (nombre) {
    ctx.font = '700 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'rgba(8, 12, 10, 0.92)';
    ctx.strokeText(nombre, 128, 34, 240);
    ctx.fillStyle = tinta;
    ctx.fillText(nombre, 128, 34, 240);
  }
  t.textura.needsUpdate = true;
}

/* Escribe el punto i (0 es la cabeza): la línea y los cuatro vértices de la
 * cinta, dos arriba y abajo y dos a los lados del camino. */
function punto(t, i, x, y, z, w) {
  const l = t.linea;
  l[i * 3] = x;
  l[i * 3 + 1] = y;
  l[i * 3 + 2] = z;
  const c = t.cinta;
  const o = i * 12;
  const sx = t.lx * w;
  const sz = t.lz * w;
  c[o] = x; c[o + 1] = y + w; c[o + 2] = z;
  c[o + 3] = x; c[o + 4] = y - w; c[o + 5] = z;
  c[o + 6] = x + sx; c[o + 7] = y; c[o + 8] = z + sz;
  c[o + 9] = x - sx; c[o + 10] = y; c[o + 11] = z - sz;
}

/* Una vez por fotograma, con los fantasmas ya puestos en su sitio. */
export function estelaFrame(simMs) {
  if (!activa && !estelaActiva()) {
    return;
  }
  for (let k = 0; k < aparatos.length; k += 1) {
    const a = aparatos[k];
    const g = a.rig.group;
    if (!g.visible || !g.parent) {
      if (a.t && a.t.grupo.parent) {
        suelta(a.t);
      }
      continue;
    }
    if (!a.t) {
      a.t = hazEstela(a.rig);
    }
    const t = a.t;
    const { x, y, z } = g.position;
    const w = t.radio * g.scale.x * 0.45;
    /* Un salto (vuelta a las plataformas, otra vuelta, otro mapa) o un
     * reloj que retrocede: la estela empieza de nuevo. */
    if (t.n > 0) {
      const dx = x - t.linea[0];
      const dy = y - t.linea[1];
      const dz = z - t.linea[2];
      const lejos = t.radio * g.scale.x * 45;
      if (dx * dx + dy * dy + dz * dz > lejos * lejos || simMs < t.ultimoMs) {
        t.n = 0;
      }
    }
    if (t.grupo.parent !== g.parent) {
      g.parent.add(t.grupo);
    }
    if (t.n === 0) {
      t.n = 2;
      t.ultimoMs = simMs;
      punto(t, 0, x, y, z, w);
      punto(t, 1, x, y, z, w);
    } else if (simMs - t.ultimoMs >= PASO_MS) {
      /* Un punto más: todos un puesto hacia la cola. */
      t.linea.copyWithin(3, 0, (PUNTOS - 1) * 3);
      t.cinta.copyWithin(12, 0, (PUNTOS - 1) * 12);
      t.n = Math.min(PUNTOS, t.n + 1);
      t.ultimoMs = simMs;
    }
    /* Hacia dónde va, en planta, para poner la cinta horizontal de lado. */
    const hx = x - t.linea[3];
    const hz = z - t.linea[5];
    const h = Math.hypot(hx, hz);
    if (h > w * 0.2) {
      t.lx = -hz / h;
      t.lz = hx / h;
    }
    punto(t, 0, x, y, z, w);
    t.gLinea.attributes.position.needsUpdate = true;
    t.gCinta.attributes.position.needsUpdate = true;
    t.gLinea.setDrawRange(0, t.n);
    t.gCinta.setDrawRange(0, (t.n - 1) * 12);
    /* El color y el nombre del aparato, que cambian con el asiento. */
    const tinta = a.rig.ink();
    if (tinta !== t.tinta) {
      t.tinta = tinta;
      t.mCinta.color.set(tinta);
      t.mTras.color.set(tinta);
      t.mLinea.color.set(tinta);
      t.nombre = null;
    }
    const texto = a.rig.label();
    const corte = texto.indexOf('  ');
    const nombre = (corte < 0 ? texto : texto.slice(0, corte)).slice(0, 14);
    if (nombre !== t.nombre) {
      pinta(t, nombre, tinta);
    }
    t.etiqueta.visible = Boolean(nombre);
    t.etiqueta.position.set(x, y, z);
  }
}

/* Para las pruebas (mdc/tools, consola): qué hay dibujado ahora mismo. */
if (typeof window !== 'undefined') {
  window.__ghostTrail = (pon) => {
    if (pon === true || pon === false) {
      estelaPon(pon);
    }
    return {
      on: estelaActiva(),
      key: CLAVE,
      max: PUNTOS,
      rigs: aparatos.length,
      trails: aparatos.map((a) => (a.t ? {
        shown: Boolean(a.t.grupo.parent) && a.rig.group.visible,
        points: a.t.n,
        color: a.t.tinta,
        tag: a.t.nombre,
        head: [a.t.linea[0], a.t.linea[1], a.t.linea[2]],
        tail: a.t.n ? [a.t.linea[(a.t.n - 1) * 3], a.t.linea[(a.t.n - 1) * 3 + 1], a.t.linea[(a.t.n - 1) * 3 + 2]] : null,
      } : null)),
    };
  };
}
