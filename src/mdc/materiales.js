/*
 * Edición MDC, PRUEBA (`?brillos=1`): los materiales de la biblioteca, sacados de las tomas de la final (DJI 0017 y 0018).
 *
 * Yeso pintado en las paredes y la celosía, hormigón visto en el techo de la planta baja y las escaleras, y moqueta
 * jaspeada. No cambia ni una pieza: añade unas líneas al sombreador de los materiales que ya hay, escogidos por su color
 * (scene.js junta en una sola malla todo lo de un color), y una textura que se calcula al cargar, sin descargar nada.
 *
 * Las texturas se proyectan desde el sitio en el mundo, por la cara a la que mira cada superficie, así que no hacen falta
 * coordenadas de textura y casan de una pieza a otra. De lejos se funden en su color medio (mipmaps) y no parpadean.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */
import * as THREE from 'three';

/* Metros de la biblioteca a metros de la escena. */
const K = 3.428853754940711;
const N = 512;

/* Qué lleva cada color del documento (mdc/build_track.js). */
const VESTIDO = {
  f4f4f1: 'yeso', e9e8e2: 'yeso', fbfaf6: 'yeso', f6f5f0: 'yeso',
  f1f1ee: 'losa',
  d2d0c7: 'hormigon', bcbab0: 'hormigon', dddbd2: 'hormigon',
  '5f666e': 'moqueta',
};

/* Ruido que se repite sin costura: `celdas` por lado, suavizado. */
function ruido(celdas, semilla) {
  const v = new Float32Array(celdas * celdas);
  let s = semilla;
  for (let i = 0; i < v.length; i += 1) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    v[i] = ((s >>> 8) & 0xffff) / 0xffff;
  }
  const suave = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = (x / N) * celdas;
    const fy = (y / N) * celdas;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const x1 = (x0 + 1) % celdas;
    const y1 = (y0 + 1) % celdas;
    const tx = suave(fx - x0);
    const ty = suave(fy - y0);
    const a = v[y0 * celdas + x0] * (1 - tx) + v[y0 * celdas + x1] * tx;
    const b = v[y1 * celdas + x0] * (1 - tx) + v[y1 * celdas + x1] * tx;
    return a * (1 - ty) + b * ty;
  };
}

/* R: las ondas de la llana. G: el grano. B: las aguas del hormigón, con sus poros. A: el hilo de la moqueta. */
function textura(renderer) {
  const capas = (lista) => {
    const f = lista.map(([celdas, peso, semilla]) => [ruido(celdas, semilla), peso]);
    return (x, y) => f.reduce((suma, [r, peso]) => suma + r(x, y) * peso, 0);
  };
  const llana = capas([[5, 0.45, 11], [13, 0.35, 23], [31, 0.2, 37]]);
  const grano = capas([[64, 0.35, 41], [128, 0.35, 53], [256, 0.3, 67]]);
  const aguas = capas([[4, 0.4, 71], [9, 0.3, 83], [28, 0.2, 97], [90, 0.1, 101]]);
  const poros = ruido(110, 113);
  const hilo = capas([[256, 0.55, 127], [128, 0.3, 131], [512, 0.15, 139]]);
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y += 1) {
    for (let x = 0; x < N; x += 1) {
      const i = (y * N + x) * 4;
      data[i] = 255 * llana(x, y);
      data[i + 1] = 255 * grano(x, y);
      data[i + 2] = 255 * Math.max(0, aguas(x, y) - 0.35 * Math.max(0, poros(x, y) - 0.9) / 0.1);
      data[i + 3] = 255 * Math.min(1, Math.max(0, (hilo(x, y) - 0.5) * 2.4 + 0.5));
    }
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  t.needsUpdate = true;
  return t;
}

/* El relieve es una luz rasante de mentira: lo que sube hacia la ventana se aclara y lo que baja se oscurece. */
const YESO = /* glsl */ `
  vec2 y1 = uv / 3.1;
  vec2 y2 = uv / 0.8;
  float onda = texture2D(tMdc, y1).r;
  float relieve = (onda - texture2D(tMdc, y1 + vec2(0.012, 0.02)).r) * 0.2
    + (texture2D(tMdc, y2).g - texture2D(tMdc, y2 + vec2(0.003, 0.005)).g) * 0.3;
  diffuseColor.rgb *= vec3(0.925, 0.915, 0.895) * (1.0 + (onda - 0.5) * 0.09 + clamp(relieve, -0.09, 0.09));
`;
const HORMIGON = /* glsl */ `
  float aguas = texture2D(tMdc, uv / 4.3).b;
  float fino = texture2D(tMdc, uv / 1.1).b;
  diffuseColor.rgb = vec3(0.335, 0.325, 0.305) * (0.72 + aguas * 0.36 + fino * 0.24);
`;
/* Las juntas del encofrado, cada 2,5 por 1,25 m: solo en el techo. */
const JUNTAS = /* glsl */ `
  vec2 junta = abs(fract(uv / vec2(1.25, 2.5) + 0.5) - 0.5) * vec2(1.25, 2.5);
  float raya = 1.0 - smoothstep(0.006, 0.006 + max(0.006, fwidth(uv.x) + fwidth(uv.y)), min(junta.x, junta.y));
  diffuseColor.rgb *= 1.0 - raya * 0.22;
`;
const MOQUETA = /* glsl */ `
  float hilo = texture2D(tMdc, uv / 1.6).a;
  float paso = texture2D(tMdc, uv / 5.0).r;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.333))), 0.8)
    * (0.42 + hilo * 1.2) * (0.94 + paso * 0.12);
`;
const CUERPO = {
  yeso: YESO,
  hormigon: HORMIGON,
  moqueta: MOQUETA,
  /* La losa del piso de arriba: hormigón por debajo, pintada por los cantos. */
  losa: `if (cara.y < -0.5) { ${HORMIGON} ${JUNTAS} } else { ${YESO} }`,
};

function viste(mat, clase, uniforms) {
  const antes = mat.onBeforeCompile.comicUser;
  const clave = mat.customProgramCacheKey.comicUserKey;
  mat.onBeforeCompile = function mdc(shader, renderer) {
    antes.call(mat, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n uniform sampler2D tMdc;\n uniform float uMdc;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (uMdc > 0.5) {
          vec3 cara = normalize(cross(dFdx(vCelWorld), dFdy(vCelWorld)));
          vec3 lado = abs(cara);
          vec3 sitio = vCelWorld / ${K.toFixed(6)};
          vec2 uv = lado.y > max(lado.x, lado.z) ? sitio.xz : (lado.x > lado.z ? sitio.zy : sitio.xy);
          ${CUERPO[clase]}
        }`);
  };
  mat.customProgramCacheKey = () => `${clave.call(mat)}|mdc-${clase}`;
  mat.needsUpdate = true;
  return () => {
    mat.onBeforeCompile = antes;
    mat.customProgramCacheKey = clave;
    mat.needsUpdate = true;
  };
}

/* Viste la sala. Devuelve { pon(sí o no), quita() }. */
export function ponMateriales(renderer, scene) {
  const tex = textura(renderer);
  const uniforms = { tMdc: { value: tex }, uMdc: { value: 1 } };
  const hechos = new Map();
  scene.traverse((o) => {
    for (const m of o.isMesh ? [].concat(o.material) : []) {
      const clase = m.userData.cel && !m.vertexColors && !m.transparent && VESTIDO[m.color.getHexString()];
      if (clase && !hechos.has(m) && m.onBeforeCompile.comicUser) {
        hechos.set(m, viste(m, clase, uniforms));
      }
    }
  });
  return {
    cuantos: hechos.size,
    pon(si) { uniforms.uMdc.value = si ? 1 : 0; },
    quita() {
      hechos.forEach((deshaz) => deshaz());
      tex.dispose();
    },
  };
}
