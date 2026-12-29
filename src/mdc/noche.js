/*
 * Edición MDC, PRUEBA (`?brillos=1&noche=1`): la biblioteca de noche, como en los vuelos de las 19:16 del día de la final
 * (DJI 0040 y 0044): las ventanas negras, los fluorescentes apagados y la sala iluminada por los leds del circuito y los
 * cuatro apliques de la nave.
 *
 * Todo lo que recibe luz en la sala usa el mismo tipo de material (celmat.js). Aquí se le cambia la cuenta de la luz: en vez
 * de las luces de día, la lista LUCES, cada una un punto o una tira con su alcance y, si hace falta, la zona de la que no
 * sale (las luces no dan sombra, así que sin zona atravesarían los forjados y las paredes). Las de los postes y los
 * hexágonos que cambian de color van a la vez que su led.
 *
 * Solo cambia la imagen: ni piezas, ni choques, ni recorrido, ni física.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */
import * as THREE from 'three';
import { colorNeon } from './neones.js';

const K = 3.428853754940711;
/* De metros de la biblioteca (x, y en planta, z de alto) a los del sombreador (escena sin ampliar). */
const sitio = ([x, y, z]) => new THREE.Vector3(x - 11, z, 17 - y);

/* Zonas: [desde, hasta] en metros de la biblioteca. */
const BAJA = [[-1, -1, -1], [23, 35, 3.42]];
const OESTE = [[-1, -1, 3.6], [6.12, 35, 14]];
const ESTE = [[15.88, -1, 3.6], [23, 35, 14]];
const ALTA = [[5.9, -1, 3.6], [16.1, 35, 14]];
/* El canto del piso de arriba que da al hueco, de 3 a 3,8 m: la barra roja también le llega. */
const CANTO = [[8.6, -1, 3.42], [13.4, 35, 3.86]];
const NAVE = [[5.9, -1, -1], [16.1, 35, 14]];
const ESCALERA = [[15.7, 21.2, -1], [23, 22.6, 6.6]];
const POSTE = ['#5a8cff', '#ff6fd0'];
const PANAL = ['#ff5fa8', '#a070ff'];
const ROSA = ['#b060ff', '#ff8a3c'];
const VIOLETA = ['#3fb4ff', '#e070ff'];
const AMBAR = ['#ff9a3c', '#ff5f7a'];
const SALIDA = ['#3a6bff', '#ff2a3a'];

/* [desde, hasta (o null), color, fuerza, alcance, zona, otros dos colores si cambia]. */
const LUCES = [
  /* Planta baja: la barra roja al pie de la pared del este, que llega hasta el frente del mostrador. */
  [[15.55, 14.6, 0.12], [15.55, 18.6, 0.12], '#ff0c12', 3.4, 9.5, BAJA],
  [[15.55, 14.6, 0.12], [15.55, 18.6, 0.12], '#ff0c12', 3.4, 9.5, CANTO],
  [[11, 15, 1.7], [12.72, 15, 1.7], '#ffb070', 1.3, 5.2, BAJA, PANAL],
  [[14.05, 11.3, 0.9], [14.05, 11.3, 2.2], '#cfe0ff', 1.7, 5.2, BAJA, POSTE],
  [[13, 9.1, 0.9], [13, 9.1, 2.2], '#7fe8ff', 1.7, 5.2, BAJA, POSTE],
  [[14.05, 6.9, 0.9], [14.05, 6.9, 2.2], '#40ff80', 1.7, 5.2, BAJA, POSTE],
  [[13, 5.7, 0.9], [13, 5.7, 2.2], '#ffa040', 1.7, 5.2, BAJA, POSTE],
  [[14, 3.5, 0.9], [14, 3.5, 2.2], '#cfe0ff', 1.7, 5.2, BAJA, POSTE],
  [[13.1, 10.9, 0.8], [13.9, 3.9, 0.8], '#3a50ff', 0.5, 2.4, BAJA],
  [[10.6, 21.9, 1.0], null, '#f4f6ff', 0.7, 4.4, NAVE],
  [[10.05, 25, 2.2], null, '#ff9cc0', 1.1, 4.8, NAVE, ROSA],
  [[13.1, 25.2, 1.3], null, '#c8f6ff', 0.55, 3.8, NAVE],
  [[11.2, 25, 0.7], [11.2, 25, 2.4], '#ffb060', 0.4, 2.6, NAVE],
  [[9.9, 27.1, 2.45], [12.1, 27.1, 2.45], '#ff2a1c', 0.7, 3.4, NAVE],
  [[7.2, 13.4, 1.4], [8.5, 13.4, 1.4], '#6aa8ff', 0.6, 3.6, [[5.9, -1, -1], [16.1, 13.76, 3.42]]],
  [[8.1, 15.42, 1.05], [8.1, 17.92, 1.05], '#cfe4ff', 0.3, 1.9, BAJA],
  [[15.8, 21.9, 1.6], null, '#ffb818', 0.55, 3.2, BAJA],
  [[16.2, 21.9, 2.0], [21.4, 21.9, 5.0], '#ffb818', 0.6, 2.8, ESCALERA],
  [[3.0, 21.9, 4.4], null, '#ffc060', 0.4, 3.0, [[-1, 21.2, -1], [6.2, 22.6, 7]]],
  [[6.25, 21.9, 2.75], null, '#20ff70', 0.18, 1.8, BAJA],
  [[15.75, 21.9, 2.75], null, '#20ff70', 0.18, 1.8, BAJA],
  /* Planta de arriba, ala oeste: el azul de los aros, el rojo del pasillo de las estanterías y la salida en ámbar. */
  [[3.6, 2.4, 4.8], [3.7, 7.6, 4.8], '#1a1cff', 3.2, 8.2, OESTE],
  [[1.2, 12.1, 4.7], [3.6, 12.1, 4.7], '#ff1c10', 1.5, 6.4, OESTE],
  [[4.3, 18.0, 5.4], null, '#ffb84a', 0.8, 4.2, OESTE],
  [[3.8, 26.9, 5.0], null, '#ffd24a', 1.1, 4.6, OESTE, AMBAR],
  [[1.15, 20.4, 4.3], null, '#4a90ff', 0.5, 3.0, OESTE],
  /* Las galerías: las tiras rojas del suelo y las que cruzan el hueco. */
  [[6.4, 7.3, 4.2], [15.6, 7.3, 4.2], '#ff1a18', 0.75, 3.3, ALTA],
  [[6.4, 12.1, 4.2], [15.6, 12.1, 4.2], '#ff1a18', 0.75, 3.3, ALTA],
  [[8.8, 0.2, 4.9], [8.8, 1.9, 4.9], '#ff2010', 0.6, 3.2, NAVE],
  /* La puerta doble arcoíris: cada altura va por un color distinto de la rueda. */
  [[6.9, 3.7, 5.1], null, '#ff3030', 1.0, 3.8, ALTA, ['#30ff30', '#3030ff']],
  [[6.9, 3.7, 6.1], null, '#30ff30', 1.0, 3.8, ALTA, ['#3030ff', '#ff3030']],
  [[13.9, 27, 4.4], null, '#8f8aff', 1.2, 4.4, ALTA, VIOLETA],
  /* El aro verde tiñe todo el testero de la entrada; y los cuatro apliques de la nave, lo único blanco que queda encendido
   * (DJI 0044, 30 s). */
  [[13.5, 32.2, 5.2], null, '#38ff58', 1.7, 7.0, ALTA],
  /* Lo que sube de ese verde y de los apliques al techo: oliva, y se pierde hacia la mitad de la nave. */
  [[11.8, 31.5, 6.6], null, '#b8e078', 0.42, 17, ALTA],
  [[6.45, 32.7, 7.3], null, '#f4f2d2', 0.75, 8.5, ALTA],
  [[15.55, 32.7, 7.3], null, '#f4f2d2', 0.75, 8.5, ALTA],
  [[6.6, 4.86, 7.3], null, '#f4f2d2', 0.75, 8.5, ALTA],
  [[15.4, 4.86, 7.3], null, '#f4f2d2', 0.75, 8.5, ALTA],
  [[6.5, 8.4, 3.9], [6.5, 8.4, 5.7], '#ff3fa4', 1.2, 4.2, ALTA, ROSA],
  /* La puerta del pasillo de las estanterías, por los dos lados, y las plataformas de salida. */
  [[6.1, 12.1, 4.0], [6.1, 12.1, 5.8], '#ff4070', 1.0, 3.8, ALTA, ROSA],
  [[5.9, 12.1, 4.0], [5.9, 12.1, 5.8], '#ff4070', 0.9, 3.8, OESTE, ROSA],
  [[8.3, 16.5, 4.6], [8.3, 17.5, 4.6], '#ffd23a', 0.7, 2.8, ALTA, SALIDA],
  /* Ala este. */
  [[18.3, 9.3, 4.6], [18.3, 9.3, 5.9], '#b070ff', 1.7, 5.4, ESTE, VIOLETA],
  [[17.2, 7.6, 3.9], [17.2, 11.8, 3.9], '#ff1a18', 0.7, 3.4, ESTE],
  [[21.1, 21.55, 4.4], null, '#ffb818', 0.55, 3.0, ESTE],
];

const N = LUCES.length;

const CUENTA = /* glsl */ `
  uniform vec3 nDe[${N}], nA[${N}], nColor[${N}], nMin[${N}], nMax[${N}];
  uniform float nAlcance[${N}];
  vec3 luzNoche(vec3 p, vec3 n) {
    /* Lo que queda sin leds: un azul muy apagado que baja de las ventanas altas. */
    vec3 suma = mix(vec3(0.018, 0.018, 0.026), vec3(0.040, 0.038, 0.042), smoothstep(1.0, 9.0, p.y)) * (0.8 + 0.2 * n.y);
    /* El canto blanco del piso de arriba, por los cuatro lados del hueco, recoge lo que rebota en la nave. Las dos
     * paredes de los extremos (a 17 m del centro) no tienen piso, ni el cubo de la entrada. */
    float canto = smoothstep(2.95, 3.0, p.y) * smoothstep(3.86, 3.82, p.y) * smoothstep(2.4, 2.34, abs(p.x))
      * smoothstep(14.2, 14.1, abs(p.z) * step(0.5, abs(n.z)));
    suma += vec3(0.185, 0.160, 0.190) * canto * (1.0 - abs(n.y));
    for (int i = 0; i < ${N}; i++) {
      /* Lo que queda fuera de su zona no hace cuentas. */
      if (any(lessThan(p, nMin[i] - 0.04)) || any(greaterThan(p, nMax[i] + 0.04))) continue;
      vec3 t = nA[i] - nDe[i];
      vec3 d = nDe[i] + t * clamp(dot(p - nDe[i], t) / max(1e-4, dot(t, t)), 0.0, 1.0) - p;
      float r2 = dot(d, d) / (nAlcance[i] * nAlcance[i]);
      if (r2 >= 1.0) continue;
      vec3 dentro = smoothstep(nMin[i] - 0.04, nMin[i] + 0.04, p) * smoothstep(nMax[i] + 0.04, nMax[i] - 0.04, p);
      float cae = (1.0 - r2) * (1.0 - r2) / (1.0 + 9.0 * r2);
      float mira = 0.22 + 0.78 * max(0.0, dot(n, d) / sqrt(max(1e-4, dot(d, d))));
      suma += nColor[i] * (cae * mira * dentro.x * dentro.y * dentro.z);
    }
    return suma;
  }
`;

function oscurece(mat, uniforms) {
  const antes = mat.onBeforeCompile.comicUser;
  const clave = mat.customProgramCacheKey.comicUserKey;
  mat.onBeforeCompile = function mdcNoche(shader, renderer) {
    antes.call(mat, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    /* El filo claro de los bordes es luz de día. */
    shader.uniforms.uRimStrength = { value: shader.uniforms.uRimStrength.value * 0.06 };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${CUENTA}`)
      .replace('#include <opaque_fragment>', `
        outgoingLight = diffuseColor.rgb * luzNoche(vCelWorld / ${K.toFixed(6)}, inverseTransformDirection(normal, viewMatrix));
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => `${clave.call(mat)}|noche`;
  mat.needsUpdate = true;
  return () => {
    mat.onBeforeCompile = antes;
    mat.customProgramCacheKey = clave;
    mat.needsUpdate = true;
  };
}

/* Las tiras blancas de lo alto de la nave, apagadas; los apliques, no. Van en la malla de todo lo que brilla, por su sitio. */
function apagaBlancas(scene, deshacer) {
  const v = new THREE.Vector3();
  scene.traverse((o) => {
    const c = o.isMesh && o.material.vertexColors && o.material.isMeshBasicMaterial && o.geometry.attributes.color;
    if (!c) {
      return;
    }
    const p = o.geometry.attributes.position;
    o.updateMatrixWorld();
    const antes = c.array.slice();
    let toca = false;
    for (let i = 0; i < p.count; i += 1) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).divideScalar(K);
      const aplique = Math.abs(17 - v.z - 4.86) < 0.2 || Math.abs(17 - v.z - 32.8) < 0.2;
      if (!aplique && v.y > 7.15 && v.y < 7.75 && Math.abs(v.x) > 4.4 && Math.abs(v.x) < 5.1) {
        c.setXYZ(i, 0.02, 0.02, 0.024);
        toca = true;
      }
    }
    if (toca) {
      c.needsUpdate = true;
      deshacer.push(() => {
        c.array.set(antes);
        c.needsUpdate = true;
      });
    }
  });
}

/* Devuelve { antes(): cada cuadro, quita() }. */
export function ponNoche(scene) {
  const deshacer = [];
  const v3 = (f) => ({ value: LUCES.map(f) });
  const uniforms = {
    nDe: v3((l) => sitio(l[0])),
    nA: v3((l) => sitio(l[1] || l[0])),
    nColor: v3((l) => new THREE.Color(l[2]).multiplyScalar(l[3])),
    /* La y de la planta va al revés en la escena. */
    nMin: v3((l) => sitio([l[5][0][0], l[5][1][1], l[5][0][2]])),
    nMax: v3((l) => sitio([l[5][1][0], l[5][0][1], l[5][1][2]])),
    nAlcance: { value: LUCES.map((l) => l[4]) },
  };
  const vivas = LUCES.flatMap((l, i) => {
    if (!l[6]) {
      return [];
    }
    const c = l[1] ? l[0].map((a, k) => (a + l[1][k]) / 2) : l[0];
    const s = sitio(c).multiplyScalar(K);
    return [{ i, fuerza: l[3], donde: s.x + s.y + s.z, tonos: [l[2], ...l[6]].map((h) => new THREE.Color(h)) }];
  });
  const vistos = new Set();
  const apaga = (m, k) => {
    const antes = m.color.clone();
    m.color.multiplyScalar(k);
    deshacer.push(() => m.color.copy(antes));
  };
  scene.traverse((o) => {
    if (o.isLight) {
      /* Lo que se añade después (otros drones) sigue con las luces de siempre: que no parezca de día. */
      const antes = o.intensity;
      const vista = o.visible;
      o.intensity *= 0.12;
      /* Los puntos de luz del día se quitan del todo: nadie los mira ya y se seguían calculando. */
      o.visible = vista && !o.isPointLight;
      deshacer.push(() => {
        o.intensity = antes;
        o.visible = vista;
      });
    }
    for (const m of o.isMesh ? [].concat(o.material) : []) {
      if (vistos.has(m)) {
        continue;
      }
      vistos.add(m);
      if (m.userData.cel && m.onBeforeCompile.comicUser) {
        deshacer.push(oscurece(m, uniforms));
      } else if (m.isMeshBasicMaterial && m.map && m.userData.nightKeep && !m.userData.noTone) {
        /* Los cristales de las ventanas: noche cerrada, con un resto de azul. */
        const antes = m.color.clone();
        m.color.setRGB(0.010, 0.014, 0.030);
        deshacer.push(() => m.color.copy(antes));
      } else if (m.isMeshBasicMaterial && !m.userData.nightKeep) {
        apaga(m, 0.1);
      }
    }
  });
  apagaBlancas(scene, deshacer);
  /* La barra roja del suelo, la que tiñe media planta baja. */
  const barra = new THREE.Mesh(
    new THREE.BoxGeometry(0.05 * K, 0.05 * K, 1.5 * K),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2a24').multiplyScalar(2.4), fog: false }),
  );
  barra.material.userData.noInk = true;
  barra.position.copy(sitio([15.5, 16.6, 0.04])).multiplyScalar(K);
  scene.add(barra);
  deshacer.push(() => {
    scene.remove(barra);
    barra.geometry.dispose();
    barra.material.dispose();
  });
  const aire = [scene.background, scene.fog && scene.fog.color].filter((c) => c && c.isColor);
  for (const c of aire) {
    const antes = c.clone();
    c.setRGB(0.006, 0.007, 0.013);
    deshacer.push(() => c.copy(antes));
  }
  return {
    luces: uniforms,
    antes() {
      const t = performance.now() / 1000;
      for (const { i, fuerza, donde, tonos } of vivas) {
        colorNeon(uniforms.nColor.value[i], tonos, donde, t).multiplyScalar(fuerza);
      }
    },
    quita() {
      deshacer.reverse().forEach((f) => f());
    },
  };
}
