/*
 * Edición MDC: piezas pequeñas del circuito hechas con geometría de verdad.
 *
 * - hojas(): la copa de una planta, hoja a hoja. Antes eran dos láminas con las hojas recortadas en la textura, y la
 *   pasada de contorno, que no mira la textura, dibujaba en negro el rectángulo entero.
 * - whoop(): un whoop posado, para los que esperan su tanda encima de la mesa.
 * - vidrio(): una barandilla de cristal a tope, translúcida, con el canto de arriba marcado y juntas finas; o un suelo.
 *
 * hojas() y whoop() devuelven [geometría, color] en metros de la escena, centradas en su caja (w, h, d).
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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
