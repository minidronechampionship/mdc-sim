/*
 * fantasma-whoop.js: los pilotos de una ronda, en un whoop de verdad.
 *
 * Los fantasmas de WebFPV son el quad de 5 pulgadas en verde. En la MDC se
 * corre con whoops, así que en las rondas y en su retransmisión cada piloto
 * lleva el modelo de whoop del simulador (src/render/whoopcraft.js) con los
 * aros de su color. Tiene la misma forma que lo que devuelve buildGhostCraft
 * (ghostcraft.js), para que main.js y estela.js los traten igual.
 *
 * El modelo llega de la red: hasta entonces solo se ve el nombre. Todo va en
 * tres mallas (cuerpo, aros y hélices) con la luz ya puesta en el color de
 * cada vértice, que es lo que menos cuesta con tres en pantalla.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sectionGeometry, whoopModelReady } from '../render/whoopcraft.js';
import { WORLD_SCALE } from '../render/frame.js';
import { MICRO_SCALE, WHOOP_TRUE_DIMS } from '../../configs/airframes.js';
import { estelaAdopta } from './estela.js';

const CUERPO = 0.95;
const AROS = 0.9;
const HELICES = 0.16;
const NOMBRE = 0.88;
const ALTURA_HELICE = 0.0118;

/* Luz fija, de arriba y un poco de lado, multiplicada en los vértices. */
function ilumina(geo, minimo) {
  const n = geo.attributes.normal;
  const c = geo.attributes.color;
  for (let i = 0; i < n.count; i += 1) {
    const l = minimo + (1 - minimo) * Math.max(0, Math.min(1, 0.5 + 0.42 * n.getY(i) + 0.2 * n.getX(i) - 0.16 * n.getZ(i)));
    c.setXYZ(i, c.getX(i) * l, c.getY(i) * l, c.getZ(i) * l);
  }
  geo.deleteAttribute('normal');
  return geo;
}

export function buildWhoopGhost() {
  const group = new THREE.Group();
  group.name = 'mdc-whoop-ghost';
  group.scale.setScalar(MICRO_SCALE / WORLD_SCALE);
  const mat = (o, mas) => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o, fog: true, ...mas });
  const mCuerpo = mat(CUERPO, { vertexColors: true });
  const mAros = mat(AROS, { vertexColors: true, side: THREE.DoubleSide });
  const mHelices = mat(HELICES, { depthWrite: false });

  const pon = (geo, material, nombre) => {
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, material);
    m.name = nombre;
    m.renderOrder = 2;
    group.add(m);
  };
  whoopModelReady().then(({ palette, pivot, sections }) => {
    const [cuerpo, aro, motor, poste, camara] = sections;
    const cam = sectionGeometry(camara, palette);
    cam.translate(pivot.x, pivot.y, pivot.z);
    pon(mergeGeometries([cuerpo, motor, poste].map((s) => sectionGeometry(s, palette)).concat(cam).map((g) => ilumina(g, 0.45))), mCuerpo, 'ghost-body');
    /* Los aros, blancos: el color del piloto lo pone el material. */
    const g = sectionGeometry(aro, palette);
    g.attributes.color.array.fill(1);
    pon(ilumina(g, 0.4), mAros, 'ghost-ducts');
    const discos = [];
    for (const [x, , z] of motor.inst) {
      const d = new THREE.CircleGeometry(WHOOP_TRUE_DIMS.propR, 20);
      d.rotateX(-Math.PI / 2);
      d.translate(x, ALTURA_HELICE, z);
      discos.push(d);
    }
    mHelices.side = THREE.DoubleSide;
    pon(mergeGeometries(discos), mHelices, 'ghost-discs');
  }).catch((e) => {
    console.warn(`fantasma-whoop: ${e && e.message}`);
  });

  /* El nombre, del mismo tamaño en el mundo que el de los demás fantasmas. */
  const lienzo = document.createElement('canvas');
  lienzo.width = 512;
  lienzo.height = 96;
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  const mNombre = new THREE.SpriteMaterial({ map: textura, transparent: true, opacity: NOMBRE, depthWrite: false, fog: false });
  const nombre = new THREE.Sprite(mNombre);
  nombre.position.set(0, 0.34 / MICRO_SCALE, 0);
  nombre.scale.set(1.5 / MICRO_SCALE, 0.28 / MICRO_SCALE, 1);
  nombre.renderOrder = 3;
  nombre.visible = false;
  group.add(nombre);
  let texto = '';
  let tinta = '#ffffff';

  function setLabel(t, repinta = false) {
    const n = String(t || '').slice(0, 32);
    if (n === texto && !repinta) {
      return;
    }
    texto = n;
    const ctx = lienzo.getContext('2d');
    ctx.clearRect(0, 0, 512, 96);
    if (n) {
      ctx.font = '600 52px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(12, 18, 14, 0.85)';
      ctx.fillText(n, 259, 51);
      ctx.fillStyle = tinta;
      ctx.fillText(n, 256, 48);
    }
    nombre.visible = Boolean(n);
    textura.needsUpdate = true;
  }

  function setPresence(a) {
    const k = Math.max(0, Math.min(1, a));
    group.visible = k > 0.004;
    mCuerpo.opacity = CUERPO * k;
    mAros.opacity = AROS * k;
    /* Entero tapa lo que tiene detrás; desvanecido, no. */
    mCuerpo.depthWrite = k > 0.9;
    mAros.depthWrite = k > 0.9;
    mHelices.opacity = HELICES * k;
    mNombre.opacity = NOMBRE * k;
  }
  setPresence(0);

  function setColor(hex) {
    if (hex === tinta) {
      return;
    }
    tinta = hex;
    mAros.color.set(hex);
    mHelices.color.set(hex);
    setLabel(texto, true);
  }

  return estelaAdopta({ group, setLabel, setPresence, setColor, ink: () => tinta, label: () => texto });
}
