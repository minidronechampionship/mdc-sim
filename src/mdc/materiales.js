/*
 * Edición MDC, solo en Alta (`?brillos=0` los quita): los materiales de la biblioteca, sacados de las tomas de la final (DJI 0017 y 0018).
 *
 * Yeso pintado en las paredes y la celosía, hormigón visto en el techo de la planta baja y las escaleras, y moqueta
 * jaspeada. No cambia ni una pieza: añade unas líneas al sombreador de los materiales que ya hay, escogidos por su color
 * (scene.js junta en una sola malla todo lo de un color), y una textura que se calcula al cargar, sin descargar nada.
 *
 * Además: el resplandor rojo de la zona de trabajo en grupo, sobre el techo y la pared, en vez del panel naranja; las
 * estanterías, de metal negro con testeros de cristal verdoso y libros de colores; y las letras de los peldaños.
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
  '8f8d84': 'hormigon', b4b2a8: 'hormigon',
  '5f666e': 'moqueta',
  efc0b6: 'roja',
  '9fc4cc': 'cristal', '9fc2b8': 'cristal',
  '4a4d52': 'balda', b9bcbe: 'balda',
  c98a45: 'silla', d9ae74: 'canto', c9a36b: 'tablero', c08a52: 'armario', '9c6b3c': 'armario',
  c08a4e: 'silla', f2b417: 'sillaClara', d2a878: 'armario',
  '2a2d33': 'negra', f4f4f0: 'mesa', '7a5636': 'patas',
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

/* La barra de led roja del suelo, al pie de la pared: tiñe la pared y el techo de la planta baja, y nada del piso de arriba. */
const ROJO = /* glsl */ `
  if (sitio.y < 3.45 && uMdc < 1.5) {
    vec3 hasta = (sitio - vec3(4.75, 1.9, 0.3)) / vec3(2.5, 3.2, 2.9);
    float rojo = exp(-dot(hasta, hasta)) * 0.95;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.10, 0.13) * (0.45 + 0.75 * dot(diffuseColor.rgb, vec3(0.333))), rojo);
  }
`;
/* El relieve es una luz rasante de mentira: lo que sube hacia la ventana se aclara y lo que baja se oscurece. Muy suave: la
 * pared es casi lisa. El tono compensa la luz cálida de la escena, para que quede blanca; con más, se quema junto a los leds. */
const YESO = /* glsl */ `
  vec2 y1 = uv / 3.1;
  vec2 y2 = uv / 0.8;
  float onda = texture2D(tMdc, y1).r;
  float relieve = (onda - texture2D(tMdc, y1 + vec2(0.012, 0.02)).r) * 0.2
    + (texture2D(tMdc, y2).g - texture2D(tMdc, y2 + vec2(0.003, 0.005)).g) * 0.3;
  diffuseColor.rgb *= vec3(1.05, 1.075, 1.13) * (1.0 + (onda - 0.5) * 0.04 + clamp(relieve * 0.5, -0.035, 0.035));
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
  float hilo = texture2D(tMdc, uv / 1.1).a;
  float paso = texture2D(tMdc, uv / 5.0).r;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.333))), 0.8)
    * (0.71 + hilo * 0.7) * (0.96 + paso * 0.08);
`;
/* Haya barnizada: la veta a lo largo y las pintas cortas que tiene, sobre el tono que se le dé (en lineal). */
const haya = (tono) => /* glsl */ `
  float veta = texture2D(tMdc, uv * vec2(0.22, 3.4)).r;
  float pinta = texture2D(tMdc, uv * vec2(0.9, 7.0)).g;
  diffuseColor.rgb = vec3(${tono}) * (0.8 + veta * 0.28 + pinta * 0.14);
`;
/* Una raya oscura donde la distancia d (metros) llega a cero: la junta entre dos tableros. */
const RAYA = /* glsl */ `
  diffuseColor.rgb *= 1.0 - 0.55 * (1.0 - smoothstep(0.004, 0.004 + max(0.004, fwidth(uv.x) + fwidth(uv.y)), d));
`;
/* Tapa negra satinada: de frente es negra y de refilón se aclara con la luz de las ventanas. */
const NEGRA = /* glsl */ `
  vec3 ojo = normalize(cameraPosition - vCelWorld);
  float refilon = pow(1.0 - abs(dot(ojo, cara)), 3.0);
  diffuseColor.rgb = vec3(0.022, 0.021, 0.022) + vec3(0.30, 0.31, 0.33) * refilon * step(0.5, cara.y);
`;
const MIEL = '0.52, 0.27, 0.10';
const CLARA = '0.66, 0.46, 0.27';
const CUERPO = {
  tablero: haya(MIEL),
  /* El canto claro del mostrador, casi sin veta. */
  canto: haya('0.80, 0.56, 0.31'),
  /* Los armarios de detrás: dos columnas de tres cajones hasta 0,98 m. */
  armario: `${haya(CLARA)}
    if (sitio.y < 0.975 && cara.x > 0.5 && sitio.x < -4.0) {
      float medio = sitio.z > -0.05 ? 1.32 : -1.43;
      float alto = min(abs(sitio.y - 0.36), min(abs(sitio.y - 0.66), min(abs(sitio.y - 0.07), abs(sitio.y - 0.955))));
      float d = min(alto, abs(sitio.z - medio));
      ${RAYA}
    }`,
  silla: haya('0.53, 0.27, 0.10'),
  sillaClara: haya('0.64, 0.33, 0.10'),
  negra: NEGRA,
  /* Las mesas de la planta baja, como las otras: tapa negra y canto de haya. Las de arriba se quedan blancas. */
  mesa: `if (sitio.y < 2.0) { if (lado.y > 0.5) { ${NEGRA} } else { ${haya(MIEL)} } }`,
  /* Patas de acero en sillas y mesas; el tronco del árbol de Navidad usa el mismo color y se queda como está. */
  patas: 'if (distance(sitio.xz, vec2(0.2, -8.0)) > 1.2) { diffuseColor.rgb = vec3(0.42, 0.43, 0.44); }',

  yeso: YESO + ROJO,
  /* El panel rosa de la pared: el mismo yeso que lo demás, y el rojo se lo da la luz. */
  roja: `diffuseColor.rgb = vec3(0.905, 0.905, 0.88);${YESO}${ROJO}`,
  hormigon: HORMIGON,
  moqueta: MOQUETA,
  /* La losa del piso de arriba: hormigón por debajo y en el hueco de las escaleras, pintada por los demás cantos. */
  losa: `if (cara.y < -0.5) { ${HORMIGON} ${JUNTAS} }
    else if (abs(sitio.x) > 5.5 && sitio.z > -5.9 && sitio.z < -3.9) { ${HORMIGON} }
    else { ${YESO} }
    ${ROJO}`,
  /* Más claro por arriba, que es por donde le entra la luz. */
  cristal: 'diffuseColor.rgb = vec3(0.17, 0.215, 0.195) * (0.75 + 0.5 * fract(sitio.y / 3.7));',
  balda: 'diffuseColor.rgb = vec3(0.028, 0.029, 0.032);',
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

function lienzo(ancho, alto, pinta) {
  const c = document.createElement('canvas');
  c.width = ancho;
  c.height = alto;
  pinta(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/* Los libros: lomos de colores con su tejuelo blanco abajo, baldas negras y huecos sin llenar. Mismas medidas que la
 * textura de serie (cuatro baldas por azulejo). */
function libros() {
  let s = 20261212;
  const azar = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return (s >>> 8) / 0x1000000;
  };
  const lomos = ['#e3dfd5', '#d3cec1', '#eceae3', '#c2bcae', '#dad6cc', '#b3aea3', '#f0eee8', '#9c9a94', '#8e4247', '#a8604f',
    '#4f6d82', '#7b9aa6', '#55765f', '#8fa891', '#b99a55', '#6f4a5e', '#5b5470', '#3c434e'];
  const N2 = 1024;
  const t = lienzo(N2, N2, (ctx) => {
    ctx.fillStyle = '#1d1c1b';
    ctx.fillRect(0, 0, N2, N2);
    const fila = N2 / 4;
    const balda = 18;
    for (let f = 0; f < 4; f += 1) {
      const suelo = (f + 1) * fila;
      let x = 14;
      while (x < N2 - 40) {
        /* Tandas de libros parecidos, y entre tanda y tanda, a veces un hueco. */
        const alto = (fila - balda) * (0.62 + azar() * 0.2);
        const cuantos = 8 + Math.floor(azar() * 20);
        const tono = Math.floor(azar() * lomos.length);
        for (let i = 0; i < cuantos && x < N2 - 40; i += 1) {
          const w = 6 + azar() * 9;
          const h = alto * (0.86 + azar() * 0.2);
          ctx.fillStyle = lomos[azar() < 0.35 ? tono : Math.floor(azar() * lomos.length)];
          ctx.fillRect(x, suelo - h, w - 1, h);
          ctx.fillStyle = '#f4f3ee';
          ctx.fillRect(x + 0.5, suelo - 28, w - 2, 15);
          x += w;
        }
        x += azar() < 0.4 ? 30 + azar() * 90 : 3;
      }
      ctx.fillStyle = '#26282c';
      ctx.fillRect(0, f * fila, N2, balda);
    }
    ctx.fillRect(0, 0, 12, N2);
    ctx.fillRect(N2 - 12, 0, 12, N2);
  });
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* Las letras de la escalera este, «xst!» cada vez más largo según se sube (DJI 0017, 13 a 17 s). De la otra escalera no hay
 * toma, así que se queda sin ellas. [peldaño, veces que se repite cada letra, hacia qué lado] */
const LETRAS = [[3, 1, -1], [5, 1, 1], [9, 2, -1], [12, 2, 1], [15, 3, -1], [17, 5, 1], [19, 5, 0]];
function letras() {
  const alto = 96;
  const ancho = 1024;
  const tex = lienzo(ancho, alto * LETRAS.length, (ctx) => {
    ctx.fillStyle = '#17181a';
    ctx.textBaseline = 'middle';
    ctx.font = '600 76px "Barlow Condensed", "Segoe UI", Arial, sans-serif';
    LETRAS.forEach(([, n, lado], i) => {
      ctx.textAlign = lado < 0 ? 'left' : (lado > 0 ? 'right' : 'center');
      const texto = ['x', 's', 't', '!'].map((l) => l.repeat(n)).join('');
      ctx.fillText(texto, lado < 0 ? 40 : (lado > 0 ? ancho - 40 : ancho / 2), alto * (i + 0.5), ancho - 80);
    });
  });
  const position = [];
  const uv = [];
  LETRAS.forEach(([peldano], i) => {
    /* La contrahuella: x de la biblioteca a la escena, 5 mm por delante; 1,2 m de ancho y 16 cm de alto. */
    const x = (15.94 + peldano * 0.265 - 0.005 - 11) * K;
    const y0 = (0.6 + 0.16 * peldano + 0.025) * K;
    const y1 = y0 + 0.1125 * K;
    const z0 = (17 - 22.5) * K;
    const z1 = (17 - 21.3) * K;
    const v1 = 1 - i / LETRAS.length;
    const v0 = 1 - (i + 1) / LETRAS.length;
    position.push(x, y0, z0, x, y0, z1, x, y1, z1, x, y0, z0, x, y1, z1, x, y1, z0);
    uv.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.layers.set(1);
  return {
    mesh,
    dispose() {
      geo.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}

/* El panel naranja del techo va junto con todo lo que brilla, en una sola malla: se recoge en un punto. Devuelve cómo
 * quitarlo y ponerlo. */
function panelNaranja(scene) {
  const tocados = [];
  scene.traverse((o) => {
    if (!o.isMesh || !o.material.vertexColors || !o.material.isMeshBasicMaterial || !o.geometry.attributes.position) {
      return;
    }
    const a = o.geometry.attributes.position;
    const v = new THREE.Vector3();
    o.updateMatrixWorld();
    for (let i = 0; i < a.count; i += 1) {
      v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).divideScalar(K);
      if (v.y > 2.96 && v.y < 2.995 && v.x > 2.2 && v.x < 4.9 && v.z > -2.7 && v.z < 3.2) {
        tocados.push([a, i, a.getX(i), a.getY(i), a.getZ(i)]);
      }
    }
  });
  return (fuera) => {
    for (const [a, i, x, y, z] of tocados) {
      const [, , x0, y0, z0] = tocados[0];
      if (fuera) {
        a.setXYZ(i, x0, y0, z0);
      } else {
        a.setXYZ(i, x, y, z);
      }
      a.needsUpdate = true;
    }
    return tocados.length;
  };
}

/* Viste la sala. Devuelve { pon(sí o no), quita() }. */
export function ponMateriales(renderer, scene) {
  const tex = textura(renderer);
  const uniforms = { tMdc: { value: tex }, uMdc: { value: 1 } };
  const hechos = new Map();
  const estantes = new Map();
  scene.traverse((o) => {
    for (const m of o.isMesh ? [].concat(o.material) : []) {
      if (/^mdc-shelf\|/.test(m.userData.celKey || '')) {
        estantes.set(m, m.map);
      }
      const clase = m.userData.cel && !m.vertexColors && !m.transparent && VESTIDO[m.color.getHexString()];
      if (clase && !hechos.has(m) && m.onBeforeCompile.comicUser) {
        hechos.set(m, viste(m, clase, uniforms));
      }
    }
  });
  const lomos = libros();
  const rotulo = letras();
  const sinPanel = panelNaranja(scene);
  scene.add(rotulo.mesh);
  const pon = (si) => {
    uniforms.uMdc.value = si ? 1 : 0;
    estantes.forEach((antes, m) => { m.map = si ? lomos : antes; });
    rotulo.mesh.visible = si;
    return sinPanel(si);
  };
  const panel = pon(true);
  return {
    cuantos: [hechos.size, estantes.size, panel],
    pon,
    /* De noche, la luz roja la pone noche.js. */
    rojo(si) {
      if (uniforms.uMdc.value) {
        uniforms.uMdc.value = si ? 1 : 2;
      }
    },
    quita() {
      pon(false);
      scene.remove(rotulo.mesh);
      rotulo.dispose();
      lomos.dispose();
      hechos.forEach((deshaz) => deshaz());
      tex.dispose();
    },
  };
}
