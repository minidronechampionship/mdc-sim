/*
 * bolas.js: las tres bolas de luz de la maqueta de la web, en el título y con
 * las gafas. Al apagarse la luz están donde la maqueta las dejó, al alcance de
 * la mano, y bajan cada una al panel led de su color, en los soportes de salida. Solo para quien viene de allí (luz.js).
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */
import * as THREE from 'three';
import { mdcLuzT } from './mdc.js';

const COLORES = [0xff2a3a, 0x3a6bff, 0xffd23a];     // de derecha a izquierda, como en la web
const LADO = [1, 0, -1];
let grupo = null;

function halo() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, 'rgba(255,255,255,.9)');
  d.addColorStop(0.3, 'rgba(255,255,255,.35)');
  d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function crea(m) {
  const g = new THREE.Group();
  const esfera = new THREE.SphereGeometry(0.035 * m, 20, 14);
  const mapa = halo();
  for (const color of COLORES) {
    const b = new THREE.Group();
    const brillo = new THREE.Sprite(new THREE.SpriteMaterial({ map: mapa, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    brillo.scale.setScalar(0.32 * m);
    const nucleo = new THREE.Mesh(esfera, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.45) }));
    nucleo.frustumCulled = false;
    brillo.frustumCulled = false;
    b.add(nucleo, brillo);
    g.add(b);
  }
  return g;
}

/* En cada imagen. `pie`: dónde está de pie el piloto y hacia dónde mira (mdcGafasPie), o null si no está en el título. */
export function mdcBolas(scene, pie, m) {
  /* Antes de entrar también se dibujan, tapadas por la luz: así la gráfica las tiene listas al abrirse las gafas. */
  const antes = !pie && window.__llum && mdcLuzT() === 0;
  if (!window.__llum || !scene || !(pie || antes)) {
    if (grupo) {
      grupo.visible = false;
    }
    return;
  }
  if (!grupo) {
    grupo = crea(m);
  }
  if (grupo.parent !== scene) {
    scene.add(grupo);
  }
  grupo.visible = true;
  if (antes) {
    return;
  }
  const t = mdcLuzT();
  const baja = THREE.MathUtils.smoothstep(t, 0.9, 2.4);
  grupo.children.forEach((b, k) => {
    const lejos = 0.8 + 0.1 * baja;
    const lado = LADO[k] * (0.33 + 0.17 * baja);
    b.position.set(
      pie.x + (pie.dx * lejos - pie.dz * lado) * m,
      pie.y + (-0.3 - 0.47 * baja) * m,
      pie.z + (pie.dz * lejos + pie.dx * lado) * m,
    );
  });
}
