/*
 * Edición MDC: la biblioteca de noche, como en los vuelos de las 19:16 del día de la final
 * (DJI 0040 y 0044): las ventanas negras, los fluorescentes apagados y la sala iluminada por los leds del circuito y los
 * cuatro apliques de la nave.
 *
 * Todo lo que recibe luz en la sala usa el mismo tipo de material (celmat.js). Aquí se le cambia la cuenta de la luz: en vez
 * de las luces de día, la lista LUCES, cada una un punto o una tira con su alcance y, si hace falta, la zona de la que no
 * sale (las luces no dan sombra, así que sin zona atravesarían los forjados y las paredes). Las de los postes y los
 * hexágonos que cambian de color van a la vez que su led. Se calculan una sola vez (MAQUETA).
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

/* Las que cambian de color. */
const VIVAS = LUCES.filter((l) => l[6]);

/* Los datos de una luz, en las medidas del sombreador. */
const tira = (l) => {
  const de = sitio(l[0]);
  const a = sitio(l[1] || l[0]);
  /* La y de la planta va al revés en la escena. */
  const [m, x] = l[5];
  return { de, a, min: sitio([m[0], x[1], m[2]]), max: sitio([x[0], m[1], x[2]]), alcance: l[4], fuerza: l[3] };
};
/*
 * MAQUETA. La luz se calcula una vez, al cargar, en una rejilla de un cuarto de metro que llena la biblioteca: cuánta
 * llega a cada celda y, en promedio, de qué lado. El sombreador la consulta en vez de repasar la lista. De las que
 * cambian de color se guarda hasta dónde llega cada una, y el color se pone en el momento.
 *
 * Los centros caen dentro de los tabiques de las alas (x = 6 y 16), y se lee un poco por delante de la superficie,
 * para que la luz de una sala no asome en la de al lado.
 */
const PASO = 0.25;
const CELDAS = [89, 53, 137];
function maqueta() {
  const [nx, ny, nz] = CELDAS;
  const total = nx * ny * nz;
  const luz = new Float32Array(total * 3);
  const lado = new Float32Array(total * 4);
  const alcances = Array.from({ length: Math.ceil(VIVAS.length / 4) }, () => new Uint8Array(total * 4));
  const tope = (v, n) => Math.min(n - 1, Math.max(0, v));
  const suave = (v, a, b) => Math.min(1, Math.max(0, (v - a + 0.04) / 0.08)) * Math.min(1, Math.max(0, (b + 0.04 - v) / 0.08));
  for (const l of LUCES) {
    const viva = VIVAS.indexOf(l);
    const suya = alcances[viva >> 2];
    const { de, a, min, max, alcance } = tira(l);
    const c = new THREE.Color(l[2]).multiplyScalar(l[3]);
    const t = a.clone().sub(de);
    const tt = Math.max(1e-4, t.lengthSq());
    const lo = de.clone().min(a).subScalar(alcance).max(min);
    const hi = de.clone().max(a).addScalar(alcance).min(max);
    const [i0, i1] = [tope(Math.floor((lo.x + 11) / PASO), nx), tope(Math.ceil((hi.x + 11) / PASO), nx)];
    const [j0, j1] = [tope(Math.floor(lo.y / PASO - 0.5), ny), tope(Math.ceil(hi.y / PASO - 0.5), ny)];
    const [k0, k1] = [tope(Math.floor((lo.z + 17) / PASO), nz), tope(Math.ceil((hi.z + 17) / PASO), nz)];
    for (let k = k0; k <= k1; k += 1) {
      const z = k * PASO - 17;
      const sz = suave(z, min.z, max.z);
      for (let j = j0; sz > 0 && j <= j1; j += 1) {
        const y = (j + 0.5) * PASO;
        const szy = sz * suave(y, min.y, max.y);
        for (let i = i0; szy > 0 && i <= i1; i += 1) {
          const x = i * PASO - 11;
          const h = Math.min(1, Math.max(0, ((x - de.x) * t.x + (y - de.y) * t.y + (z - de.z) * t.z) / tt));
          const dx = de.x + t.x * h - x;
          const dy = de.y + t.y * h - y;
          const dz = de.z + t.z * h - z;
          const d2 = dx * dx + dy * dy + dz * dz;
          const r2 = d2 / (alcance * alcance);
          if (r2 >= 1) {
            continue;
          }
          const cae = ((1 - r2) * (1 - r2) / (1 + 9 * r2)) * szy * suave(x, min.x, max.x);
          const o = i + nx * (j + ny * k);
          if (suya) {
            /* La raíz, para que en lo oscuro no se vean escalones con ocho bits. */
            suya[o * 4 + (viva & 3)] = Math.round(Math.sqrt(cae) * 255);
          } else {
            luz[o * 3] += c.r * cae;
            luz[o * 3 + 1] += c.g * cae;
            luz[o * 3 + 2] += c.b * cae;
          }
          const peso = cae * Math.max(c.r, c.g, c.b);
          const f = peso / Math.sqrt(Math.max(1e-4, d2));
          lado[o * 4] += dx * f;
          lado[o * 4 + 1] += dy * f;
          lado[o * 4 + 2] += dz * f;
          lado[o * 4 + 3] += peso;
        }
      }
    }
  }
  const luz16 = new Uint16Array(total * 4);
  const lado8 = new Uint8Array(total * 4);
  for (let o = 0; o < total; o += 1) {
    const peso = Math.max(1e-6, lado[o * 4 + 3]);
    for (let e = 0; e < 3; e += 1) {
      luz16[o * 4 + e] = THREE.DataUtils.toHalfFloat(luz[o * 3 + e]);
      lado8[o * 4 + e] = Math.round((lado[o * 4 + e] / peso) * 127 + 128);
    }
  }
  return [luz16, lado8, ...alcances].map((datos) => {
    const tex = new THREE.Data3DTexture(datos, nx, ny, nz);
    tex.format = THREE.RGBAFormat;
    tex.type = datos === luz16 ? THREE.HalfFloatType : THREE.UnsignedByteType;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  });
}

/* Las que cambian de color: de cuatro en cuatro, cuánto llega de cada una, por el color que tiene ahora. */
const EN_VIVO = Array.from({ length: Math.ceil(VIVAS.length / 4) }, (_, g) => {
  const suma = ['x', 'y', 'z', 'w'].slice(0, VIVAS.length - g * 4).map((e, i) => `a.${e} * nColor[${g * 4 + i}]`).join(' + ');
  return `a = texture(nAlcance${g}, q); a *= a; luz += ${suma};`;
}).join('\n    ');

const CUENTA = /* glsl */ `
  precision mediump sampler3D;
  uniform sampler3D nLuz, nLado;
  uniform vec3 nColor[${VIVAS.length}];
  ${Array.from({ length: Math.ceil(VIVAS.length / 4) }, (_, g) => `uniform sampler3D nAlcance${g};`).join(' ')}
  vec3 luzNoche(vec3 p, vec3 n) {
    /* Lo que queda sin leds: un azul muy apagado que baja de las ventanas altas. */
    vec3 suma = mix(vec3(0.018, 0.018, 0.026), vec3(0.040, 0.038, 0.042), smoothstep(1.0, 9.0, p.y)) * (0.8 + 0.2 * n.y);
    /* El canto blanco del piso de arriba, por los cuatro lados del hueco, recoge lo que rebota en la nave. Las dos
     * paredes de los extremos (a 17 m del centro) no tienen piso, ni el cubo de la entrada. */
    float canto = smoothstep(2.95, 3.0, p.y) * smoothstep(3.86, 3.82, p.y) * smoothstep(2.4, 2.34, abs(p.x))
      * smoothstep(14.2, 14.1, abs(p.z) * step(0.5, abs(n.z)));
    suma += vec3(0.185, 0.160, 0.190) * canto * (1.0 - abs(n.y));
    /* Los leds, de la maqueta. */
    vec3 q = ((p + n * 0.15 + vec3(11.0, 0.0, 17.0)) / ${PASO} + vec3(0.5, 0.0, 0.5)) / vec3(${CELDAS.map((c) => c.toFixed(1)).join(', ')});
    vec3 lado = texture(nLado, q).xyz * 2.008 - 1.008;
    vec3 luz = texture(nLuz, q).rgb;
    vec4 a;
    ${EN_VIVO}
    return suma + luz * (0.22 + 0.78 * max(0.0, dot(n, lado)));
  }
`;

function oscurece(mat, uniforms) {
  const antes = mat.onBeforeCompile.comicUser;
  const clave = mat.customProgramCacheKey.comicUserKey;
  mat.onBeforeCompile = function mdcNoche(shader, renderer) {
    antes.call(mat, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      /* El filo claro de los bordes es luz de día. En el texto y no en su valor, que al volver el día sigue siendo el mismo. */
      .replace('celRim * uRimStrength', 'celRim * 0.06 * uRimStrength')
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
function apagaBlancas(cosas, deshacer) {
  const v = new THREE.Vector3();
  cosas.forEach((o) => {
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

/*
 * La noche de una sala, que se pone y se quita cuando se quiera. La maqueta se calcula la primera vez y se guarda: los
 * programas de la tarjeta gráfica también, y se quedan con sus valores. Devuelve { pon(sí o no), puesta(), quita() }.
 */
export function creaNoche(scene) {
  let deshacer = null;
  let maquetas = null;
  /* Lo que hay en la sala al construirla. Los fantasmas y su estela llegan después, y conservan su color. */
  const cosas = [];
  scene.traverse((o) => {
    if (o.isLight || o.isMesh) {
      cosas.push(o);
    }
  });
  const uniforms = { nColor: { value: VIVAS.map((l) => new THREE.Color(l[2]).multiplyScalar(l[3])) } };
  const vivas = VIVAS.map((l, i) => {
    const c = l[1] ? l[0].map((a, k) => (a + l[1][k]) / 2) : l[0];
    const s = sitio(c).multiplyScalar(K);
    return { i, fuerza: l[3], donde: s.x + s.y + s.z, tonos: [l[2], ...l[6]].map((h) => new THREE.Color(h)) };
  });
  /* La barra roja del suelo, la que tiñe media planta baja. */
  const barra = new THREE.Mesh(
    new THREE.BoxGeometry(0.05 * K, 0.05 * K, 1.5 * K),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2a24').multiplyScalar(2.4), fog: false }),
  );
  barra.material.userData.noInk = true;
  barra.position.copy(sitio([15.5, 16.6, 0.04])).multiplyScalar(K);
  /* Cada cuadro, el color que tiene ahora cada led que cambia. */
  const compas = () => {
    const t = performance.now() / 1000;
    for (const { i, fuerza, donde, tonos } of vivas) {
      colorNeon(uniforms.nColor.value[i], tonos, donde, t).multiplyScalar(fuerza);
    }
  };
  function anochece() {
    if (!maquetas) {
      maquetas = maqueta();
      ['nLuz', 'nLado', ...maquetas.slice(2).map((_, g) => `nAlcance${g}`)].forEach((n, i) => {
        uniforms[n] = { value: maquetas[i] };
      });
    }
    deshacer = [];
    const vistos = new Set();
    const apaga = (m, k) => {
      const antes = m.color.clone();
      m.color.multiplyScalar(k);
      deshacer.push(() => m.color.copy(antes));
    };
    for (const o of cosas) {
      if (o.isLight) {
        /* Lo que se añade después (otros drones) sigue con las luces de siempre: que no parezca de día. */
        const antes = o.intensity;
        const vista = o.visible;
        const sombra = o.castShadow;
        o.intensity *= 0.12;
        /* Los puntos de luz del día se quitan del todo: nadie los mira ya y se seguían calculando. */
        o.visible = vista && !o.isPointLight;
        /* Y la sombra del sol, que de noche no se ve. */
        o.castShadow = false;
        deshacer.push(() => {
          o.intensity = antes;
          o.visible = vista;
          o.castShadow = sombra;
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
    }
    apagaBlancas(cosas, deshacer);
    const aire = [scene.background, scene.fog && scene.fog.color].filter((c) => c && c.isColor);
    for (const c of aire) {
      const antes = c.clone();
      c.setRGB(0.006, 0.007, 0.013);
      deshacer.push(() => c.copy(antes));
    }
    scene.add(barra);
    scene.onBeforeRender = compas;
    deshacer.push(() => {
      scene.remove(barra);
      scene.onBeforeRender = () => {};
    });
  }
  const pon = (si) => {
    if (si && !deshacer) {
      anochece();
    } else if (!si && deshacer) {
      deshacer.reverse().forEach((f) => f());
      deshacer = null;
    }
  };
  return {
    pon,
    puesta: () => Boolean(deshacer),
    quita() {
      pon(false);
      barra.geometry.dispose();
      barra.material.dispose();
      maquetas?.forEach((tex) => tex.dispose());
    },
  };
}
