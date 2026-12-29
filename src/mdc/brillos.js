/*
 * Edición MDC, PRUEBA (`?brillos=1`): haces de luz de las ventanas altas y su mancha de sol en la moqueta.
 *
 * Va encima de lo que ya hay: attachComposer (src/maps/field.js) lo llama con el mapa y su cadena de efectos hechos, solo
 * en calidad Alta y dentro de una sala. Sin él no se descarga ni se compila nada. No toca choques, ni recorrido, ni física.
 *
 * HACES. Uno por ventana, todos en una llamada de dibujo. Cada uno es el volumen que barre la ventana en la dirección del
 * sol; el sombreador suma la luz por dentro y la corta en lo primero que encuentra, con la profundidad que ya calcula la
 * pasada de la tinta (post.js).
 *
 * MANCHA. Donde cada haz toca la planta baja, la moqueta se aclara con la forma de la ventana. La moqueta no refleja: un
 * reflejo del suelo se probó y se quitó.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */
import * as THREE from 'three';
import { ponMateriales } from './materiales.js';
import { ponNoche } from './noche.js';

/* Metros de la biblioteca a metros de la escena (los circuitos micro se construyen ampliados). */
const K = 3.428853754940711;
const ANCHO = 22;
const FONDO = 34;
const TRAMO = FONDO / 7;
/* Las ventanas altas de la nave, en la línea oeste: sitio, centro y medio alto, y medio ancho. */
const VENTANA = { x: 6.35, z: 9.65, alto: 0.8, ancho: 1.7 };
/* Hacia dónde cae la luz: con esta inclinación baja por el hueco central hasta la planta baja. */
const SOL = new THREE.Vector3(0.72, -1, 0.16);
const LUZ = new THREE.Color(1.0, 0.86, 0.66);

/* Las tres luces de cada ventana, con el borde cada vez más blando cuanto más lejos. */
const PERFIL = /* glsl */ `
  float perfil(float a, float b, float lejos) {
    float s = mix(0.05, 0.3, lejos);
    float lados = smoothstep(1.0, 1.0 - 2.0 * s, abs(a)) * smoothstep(1.0, 1.0 - 2.0 * s, abs(b));
    float m = smoothstep(0.02, 0.05 + s, abs(abs(a) - 0.34));
    return lados * mix(m, 1.0, lejos * 0.6);
  }
`;

function haces(post, camera, y0) {
  const largo = (VENTANA.z + 0.2) * K;
  const eje = SOL.clone().multiplyScalar(largo);
  const caja = new THREE.BoxGeometry(2, 2, 1).translate(0, 0, 0.5);
  const uniforms = {
    tGeo: { value: post.normalTarget.texture },
    uCerca: { value: 0.1 },
    uLejos: { value: 1000 },
    uFrente: { value: new THREE.Vector3() },
    uLuz: { value: LUZ },
    uFuerza: { value: 0.03 },
    uHora: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    vertexShader: /* glsl */ `
      varying vec3 vMira;
      varying vec3 vRayo;
      varying vec3 vOjo;
      void main() {
        mat4 m = modelMatrix * instanceMatrix;
        vec4 w = m * vec4(position, 1.0);
        mat4 inv = inverse(m);
        vMira = w.xyz - cameraPosition;
        vOjo = (inv * vec4(cameraPosition, 1.0)).xyz;
        vRayo = position - vOjo;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tGeo;
      uniform float uCerca, uLejos, uFuerza, uHora;
      uniform vec3 uFrente, uLuz;
      varying vec3 vMira;
      varying vec3 vRayo;
      varying vec3 vOjo;
      ${PERFIL}
      void main() {
        vec4 g = texelFetch(tGeo, ivec2(gl_FragCoord.xy), 0);
        float fondo = uCerca + (g.b + g.a / 255.0) * (uLejos - uCerca);
        vec3 inv = 1.0 / vRayo;
        vec3 p = (vec3(-1.0, -1.0, 0.0) - vOjo) * inv;
        vec3 q = (vec3(1.0) - vOjo) * inv;
        vec3 lo = min(p, q);
        vec3 hi = max(p, q);
        float t0 = max(0.0, max(lo.x, max(lo.y, lo.z)));
        float t1 = min(min(hi.x, min(hi.y, hi.z)), fondo / max(1e-4, dot(vMira, uFrente)));
        if (t1 <= t0) discard;
        float paso = (t1 - t0) / 14.0;
        float suma = 0.0;
        for (int i = 0; i < 14; i++) {
          vec3 s = vOjo + vRayo * (t0 + (float(i) + 0.5) * paso);
          float polvo = 0.85 + 0.15 * sin(s.x * 3.1 + s.z * 9.0 + uHora * 0.21) * sin(s.y * 2.3 - s.z * 6.0 + uHora * 0.13);
          suma += perfil(s.x, s.y, s.z) * polvo * (1.0 - 0.75 * s.z);
        }
        /* Mezcla hacia el color de la luz, con tope, en vez de sumar: a lo largo de la nave se juntan varios haces y quemaban
         * la imagen; así acaban en dorado, y también se ven contra las paredes blancas. */
        gl_FragColor = vec4(uLuz, 0.3 * (1.0 - exp(-suma * paso * length(vMira) * uFuerza / 0.3)));
      }
    `,
  });
  const mesh = new THREE.InstancedMesh(caja, material, 7);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 7; i += 1) {
    m.makeBasis(new THREE.Vector3(0, 0, VENTANA.ancho * K), new THREE.Vector3(0, VENTANA.alto * K, 0), eje);
    m.setPosition((VENTANA.x - ANCHO / 2) * K, y0 + VENTANA.z * K, (FONDO / 2 - (i + 0.5) * TRAMO) * K);
    mesh.setMatrixAt(i, m);
  }
  mesh.frustumCulled = false;
  mesh.layers.set(1);
  mesh.renderOrder = 60;
  return {
    mesh,
    antes() {
      uniforms.uCerca.value = camera.near;
      uniforms.uLejos.value = camera.far;
      camera.getWorldDirection(uniforms.uFrente.value);
      uniforms.uHora.value = (performance.now() / 1000) % 3600;
    },
    dispose() {
      mesh.dispose();
      caja.dispose();
      material.dispose();
    },
  };
}

function mancha(y0) {
  const geo = new THREE.PlaneGeometry(ANCHO * K, FONDO * K).rotateX(-Math.PI / 2);
  const material = new THREE.ShaderMaterial({
    uniforms: { uLuz: { value: LUZ }, uSol: { value: SOL } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vSitio;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vSitio = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uLuz, uSol;
      varying vec3 vSitio;
      ${PERFIL}
      void main() {
        /* Se sube por el rayo hasta la ventana y se mira por dónde entró. */
        float d = (vSitio.x - ${((VENTANA.x - ANCHO / 2) * K).toFixed(4)}) / uSol.x;
        vec3 v = vSitio - uSol * d;
        float b = (v.y - ${(y0 + VENTANA.z * K).toFixed(4)}) / ${(VENTANA.alto * K).toFixed(4)};
        float tramo = ${(TRAMO * K).toFixed(4)};
        float a = (fract((${(FONDO / 2 * K).toFixed(4)} - v.z) / tramo) - 0.5) * tramo / ${(VENTANA.ancho * K).toFixed(4)};
        gl_FragColor = vec4(uLuz * perfil(a, b, 0.55) * 0.34, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.y = y0 + 0.012 * K;
  mesh.layers.set(1);
  mesh.renderOrder = 1;
  return {
    mesh,
    dispose() {
      geo.dispose();
      material.dispose();
    },
  };
}

/* Devuelve la función que lo quita todo. */
export function ponBrillos(renderer, map, camera, post) {
  if (!post.normalTarget) {
    return () => {};
  }
  /* Desde un palmo del suelo: sin altura de partida, height() da el techo. */
  const y0 = map.height(0, 0, 0.3, 0.3);
  const luz = haces(post, camera, y0);
  const sol = mancha(y0);
  map.scene.add(luz.mesh, sol.mesh);
  const ropa = ponMateriales(renderer, map.scene);
  const oscuro = new URLSearchParams(location.search).has('noche') ? ponNoche(map.scene) : null;
  if (oscuro) {
    ropa.sinRojo();
  }
  const pinta = post.render;
  /* Para probar: window.__brillos.haces = false apaga la luz y .ropa.pon(false) los materiales. */
  const que = { haces: !oscuro, noche: oscuro, ropa, renderer, escena: map.scene, pinta: () => post.render() };
  post.render = () => {
    luz.mesh.visible = que.haces;
    sol.mesh.visible = que.haces;
    luz.antes();
    oscuro?.antes();
    pinta.call(post);
  };
  window.__brillos = que;
  return () => {
    map.scene.remove(luz.mesh, sol.mesh);
    luz.dispose();
    sol.dispose();
    oscuro?.quita();
    ropa.quita();
    delete window.__brillos;
  };
}
