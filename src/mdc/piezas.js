/*
 * Edición MDC: piezas pequeñas del circuito hechas con geometría de verdad.
 *
 * - hojas(): la copa de una planta, hoja a hoja. Antes eran dos láminas con las hojas recortadas en la textura, y la
 *   pasada de contorno, que no mira la textura, dibujaba en negro el rectángulo entero.
 * - whoop(): un whoop posado, para los que esperan su tanda encima de la mesa.
 * - vidrio(): una barandilla de cristal a tope, translúcida, con el canto de arriba marcado y juntas finas; o un suelo.
 * - soporteSalida(): el trípode con su panel led, tumbado y del color de la bola, del que sale cada dron.
 *
 * hojas() y whoop() devuelven [geometría, color] en metros de la escena, centradas en su caja (w, h, d).
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ALTO_SOPORTE } from './salida.js';

const oscuro = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex();

export function hojas(w, h, d, hex, azar) {
  const tonos = [0.7, 0.95, 1.2].map((k) => ({ color: oscuro(hex, k), g: [] }));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  for (let i = 0; i < 340; i += 1) {
    /* Dentro de un huevo: lo más ancho, a un tercio de arriba; abajo, en punta. Más hojas cerca de la piel. */
    const v = azar();
    const r = (Math.sin(Math.PI * Math.min(1, v * 1.08) ** 0.75) * 0.45 + 0.03) * (0.35 + 0.65 * Math.sqrt(azar()));
    const a = azar() * Math.PI * 2;
    const largo = w * (0.07 + azar() * 0.04);
    const una = new THREE.CircleGeometry(1, 5);
    const cara = new THREE.CircleGeometry(1, 5).rotateY(Math.PI);
    q.setFromEuler(new THREE.Euler(azar() * 3, azar() * 6.28, azar() * 3));
    m.compose(new THREE.Vector3(Math.cos(a) * r * w, h * (0.47 - v * 0.94), Math.sin(a) * r * d), q,
      new THREE.Vector3(largo, largo * 0.42, largo));
    tonos[i % 3].g.push(una.applyMatrix4(m), cara.applyMatrix4(m));
  }
  return tonos.map((t) => [mergeGeometries(t.g, false), t.color]);
}

export function whoop(w, h, d, hex) {
  const marco = [];
  const negro = [];
  const R = w * 0.215;                       // cuatro aros que casi se tocan, como en un 65 mm
  const c = w / 2 - R;
  const y0 = -h / 2;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const en = (g, y) => g.translate(sx * c, y0 + y * h, sz * c);
      marco.push(en(new THREE.TorusGeometry(R * 0.92, R * 0.1, 5, 14).rotateX(Math.PI / 2), 0.42));
      marco.push(en(new THREE.TorusGeometry(R * 0.92, R * 0.07, 4, 14).rotateX(Math.PI / 2), 0.12));
      negro.push(en(new THREE.CylinderGeometry(R * 0.2, R * 0.2, h * 0.4, 6), 0.22));
      for (const g of [0.4, 1.97]) {
        negro.push(en(new THREE.BoxGeometry(R * 1.65, h * 0.05, R * 0.3).rotateY(g + sx * 0.7), 0.4));
      }
    }
  }
  negro.push(new THREE.BoxGeometry(w * 0.3, h * 0.2, d * 0.5).translate(0, y0 + h * 0.14, 0));           // batería y placa
  marco.push(new THREE.CylinderGeometry(w * 0.07, w * 0.15, h * 0.5, 6).translate(0, y0 + h * 0.6, 0));   // carcasa
  negro.push(new THREE.BoxGeometry(w * 0.11, h * 0.24, w * 0.12).translate(0, y0 + h * 0.64, -w * 0.11)); // cámara
  negro.push(new THREE.BoxGeometry(w * 0.02, h * 0.5, w * 0.02).rotateX(0.5).translate(0, y0 + h * 0.78, w * 0.15)); // antena
  const une = (l) => mergeGeometries(l.map((g) => { g.deleteAttribute('uv'); return g; }), false);
  return [[une(marco), hex], [une(negro), 0x1b1c20]];
}

/* Un soporte de salida, con el origen en la base del pad: el panel queda justo en el plano en el que descansa el dron
 * (casiPlano: misma inclinación y altura) y las patas bajan hasta el suelo. `d`: las medidas del pad, y `M`, un metro,
 * en la escena. Devuelve lo negro, la cara encendida, la luz que irradia (en gris, para teñirla), y el borde del panel como tramos para ledRun. El poste es, además,
 * un bloque macizo del circuito: esto solo se dibuja. */
export function soporteSalida(d, M) {
  const ancho = 0.11 * M;
  const largo = 0.16 * M;
  const fondo = 0.02 * M;
  const suelo = -ALTO_SOPORTE * M;
  const cara = d.baseH + d.railT + d.foamT + d.rise / 2;
  const enPanel = (g) => g.rotateX(-d.tilt).translate(0, cara, 0);
  const negro = [enPanel(new THREE.BoxGeometry(ancho + 0.012 * M, fondo, largo + 0.012 * M).translate(0, -fondo / 2 - 0.003 * M, 0))];
  for (const s of [-1, 1]) {                       // las pinzas del canto
    for (const k of [-0.3, 0, 0.3]) {
      negro.push(enPanel(new THREE.BoxGeometry(0.02 * M, 0.02 * M, 0.012 * M).translate(k * ancho, -0.006 * M, s * (largo / 2 + 0.006 * M))));
      negro.push(enPanel(new THREE.BoxGeometry(0.012 * M, 0.02 * M, 0.02 * M).translate(s * (ancho / 2 + 0.006 * M), -0.006 * M, k * largo)));
    }
  }
  const barra = (a, b, r) => {
    const va = new THREE.Vector3(...a).multiplyScalar(M);
    const vb = new THREE.Vector3(...b).multiplyScalar(M);
    const dir = vb.clone().sub(va);
    return new THREE.CylinderGeometry(r * M, r * M, dir.length(), 8)
      .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()))
      .translate(...va.add(vb).multiplyScalar(0.5).toArray());
  };
  const y0 = suelo / M;
  const cuello = cara / M - 0.055;
  negro.push(barra([0, y0 + 0.1, 0], [0, cuello, 0], 0.011), barra([0, y0 + 0.3, 0], [0, y0 + 0.36, 0], 0.019));
  negro.push(new THREE.SphereGeometry(0.022 * M, 10, 8).translate(0, cuello * M, 0));     // la rótula y su palomilla
  negro.push(barra([0, cuello - 0.03, 0], [0.05, cuello - 0.03, 0], 0.008));
  for (const a of [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6]) {
    const x = Math.cos(a);
    const z = Math.sin(a);
    negro.push(barra([0, y0 + 0.29, 0], [x * 0.21, y0 + 0.008, z * 0.21], 0.009));
    negro.push(barra([0, y0 + 0.11, 0], [x * 0.115, y0 + 0.136, z * 0.115], 0.006));
  }
  const e = 0.004 * M;
  const borde = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => new THREE.Vector3(x * (ancho / 2 - e), e / 2, z * (largo / 2 - e))
    .applyAxisAngle(new THREE.Vector3(1, 0, 0), -d.tilt).add(new THREE.Vector3(0, cara, 0)).toArray());
  /* La luz que irradia: del borde del panel hacia arriba y hacia fuera, de su color a nada. Aditiva y con el degradado en
   * los vértices: es un dibujo, no una lámpara más (el circuito ya tiene once, y cada una se paga en toda la sala). */
  const aura = [];
  for (const [abre, sube, fuerza] of [[0.05, 0.05, 0.5], [0.025, 0.16, 0.34], [-0.02, 0.26, 0.2]]) {
    const pos = [];
    const col = [];
    const idx = [];
    const esq = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [k, luz] of [[0, fuerza], [0.45, fuerza * 0.32], [1, 0]]) {
      for (const [x, z] of esq) {
        pos.push(x * (ancho / 2 + abre * k * M), (0.002 + sube * k) * M, z * (largo / 2 + abre * k * M));
        col.push(luz, luz, luz);
      }
    }
    for (const f of [0, 4]) {
      for (let i = 0; i < 4; i += 1) {
        const a = f + i;
        const b = f + ((i + 1) % 4);
        idx.push(a, b, b + 4, a, b + 4, a + 4, a, b + 4, b, a, a + 4, b + 4);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    aura.push(enPanel(g));
  }
  return {
    negro: mergeGeometries(negro, false),
    aura: mergeGeometries(aura, false),
    cara: enPanel(new THREE.PlaneGeometry(ancho, largo).rotateX(-Math.PI / 2)),
    borde: borde.map((p, i) => [p, borde[(i + 1) % 4]]),
    r: e,
  };
}

/* Todo el cristal del circuito es un solo material (una llamada de dibujo). Sin tinta: la pasada de contorno lo tomaría
 * por opaco y borraría las líneas de lo que hay detrás. El tono y la transparencia van en los vértices. */
let matVidrio = null;
export function vidrio(w, h, d, K = 1) {
  if (!matVidrio) {
    matVidrio = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
    matVidrio.userData.noInk = true;
    matVidrio.userData.noTone = true;
  }
  const largo = Math.max(w, d);
  const enX = w >= d;
  const partes = [];
  const caja = (a, alto, x, y, hex, alfa) => {
    const g = new THREE.BoxGeometry(enX ? a : w, alto, enX ? d : a).translate(enX ? x : 0, y, enX ? 0 : x);
    const c = new THREE.Color(hex);
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 4);
    for (let i = 0; i < n; i += 1) {
      col.set([c.r, c.g, c.b, alfa], i * 4);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 4));
    partes.push(g);
  };
  const canto = 0.025 * K;
  const junta = 0.012 * K;
  if (h < Math.min(w, d)) {      // tumbado: el suelo de un puente visto desde abajo; la cara de arriba, opaca, la pone scene.js
    caja(largo, h, 0, 0, 0x8fb9b4, 0.45);
    return [partes[0], matVidrio];
  }
  const n = Math.max(1, Math.round(largo / (1.3 * K)));
  const hoja = largo / n;
  for (let i = 0; i < n; i += 1) {
    const x = -largo / 2 + hoja * (i + 0.5);
    caja(hoja - junta, h - canto, x, -canto / 2, 0x8fc7bd, 0.22);
    if (i) {
      caja(junta, h - canto, x - hoja / 2, -canto / 2, 0x4f7f78, 0.55);
    }
  }
  caja(largo, canto, 0, h / 2 - canto / 2, 0x5f9d92, 0.9);
  return [mergeGeometries(partes, false), matVidrio];
}
