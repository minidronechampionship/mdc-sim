/*
 * Edición MDC, solo en Alta (`?brillos=0` lo quita): haces de luz de las ventanas altas y su mancha de sol en la moqueta.
 *
 * Va encima de lo que ya hay: attachComposer (src/maps/field.js) lo llama con el mapa y su cadena de efectos hechos, solo
 * en calidad Alta y dentro de una sala. Sin él no se descarga ni se compila nada. No toca choques, ni recorrido, ni física.
 *
 * HACES. Uno por ventana, todos en una llamada de dibujo. Cada uno es el volumen que barre la ventana en la dirección del
 * sol; el sombreador suma la luz por dentro y la corta en lo primero que encuentra, con la profundidad que ya calcula la
 * pasada de la tinta (post.js).
 *
 * MANCHA. Lo primero que toca cada haz (mesas, sillas, mostrador, moqueta) se aclara con la forma de la ventana, y lo que
 * queda detrás está a la sombra. La moqueta no refleja: un reflejo del suelo se probó y se quitó.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */
import * as THREE from 'three';
import { ponMateriales } from './materiales.js';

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
/* Lado del mapa de sombras del sol, en puntos: unos 2 cm de la biblioteca cada uno. */
const LADO = 2048;

/* Las tres luces de cada ventana, con el borde cada vez más blando cuanto más lejos. */
const PERFIL = /* glsl */ `
  float perfil(float a, float b, float lejos) {
    float s = mix(0.05, 0.3, lejos);
    float lados = smoothstep(1.0, 1.0 - 2.0 * s, abs(a)) * smoothstep(1.0, 1.0 - 2.0 * s, abs(b));
    float m = smoothstep(0.02, 0.05 + s, abs(abs(a) - 0.34));
    return lados * mix(m, 1.0, lejos * 0.6);
  }
`;

/* Lo que ve el sol desde dentro de las ventanas, mirado una sola vez al cargar: hasta dónde llega cada rayo. Los muebles y el
 * edificio no se mueven, así que vale para siempre. Se recorta el muro de las ventanas, que lo taparía todo. */
function sombra(renderer, scene, y0) {
  const target = new THREE.WebGLRenderTarget(LADO, LADO, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
  target.depthTexture = new THREE.DepthTexture(LADO, LADO, THREE.UnsignedIntType);
  const cam = new THREE.OrthographicCamera();
  cam.layers.set(0);
  cam.position.set(0, y0, 0);
  cam.lookAt(SOL.x, y0 + SOL.y, SOL.z);
  cam.updateMatrixWorld();
  const caja = new THREE.Box3();
  const v = new THREE.Vector3();
  for (let i = 0; i < 8; i += 1) {
    v.set((i & 1 ? 0.5 : -0.5) * ANCHO * K, y0 + (i & 2 ? VENTANA.z + 1 : -0.1) * K, (i & 4 ? 0.5 : -0.5) * FONDO * K);
    caja.expandByPoint(v.applyMatrix4(cam.matrixWorldInverse));
  }
  Object.assign(cam, { left: caja.min.x, right: caja.max.x, bottom: caja.min.y, top: caja.max.y, near: -caja.max.z, far: -caja.min.z });
  cam.updateProjectionMatrix();
  const ciego = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false });
  const antes = [renderer.getRenderTarget(), renderer.clippingPlanes, renderer.shadowMap.autoUpdate, scene.overrideMaterial, scene.background];
  renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -(VENTANA.x + 0.15 - ANCHO / 2) * K)];
  renderer.shadowMap.autoUpdate = false;
  scene.overrideMaterial = ciego;
  scene.background = null;
  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(scene, cam);
  [, renderer.clippingPlanes, renderer.shadowMap.autoUpdate, scene.overrideMaterial, scene.background] = antes;
  renderer.setRenderTarget(antes[0]);
  ciego.dispose();
  const matriz = new THREE.Matrix4().makeTranslation(0.5, 0.5, 0.5).scale(new THREE.Vector3(0.5, 0.5, 0.5))
    .multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
  return {
    uniforms: { tSol: { value: target.depthTexture }, uSolar: { value: matriz }, uMargen: { value: 0.05 / (cam.far - cam.near) } },
    dispose() {
      target.depthTexture.dispose();
      target.dispose();
    },
  };
}

/* 1 donde da el sol y 0 donde algo lo tapa antes. */
const SOLEADO = /* glsl */ `
  uniform highp sampler2D tSol;
  uniform mat4 uSolar;
  uniform float uMargen;
  /* Con un solo punto, para el aire. */
  float alSol(vec3 w) {
    vec3 p = (uSolar * vec4(w, 1.0)).xyz;
    return step(p.z - uMargen, texelFetch(tSol, ivec2(p.xy * ${LADO}.0), 0).r);
  }
  float soleado(vec3 w) {
    vec3 p = (uSolar * vec4(w, 1.0)).xyz;
    vec2 c = p.xy * ${LADO}.0 - 0.5;
    vec2 f = fract(c);
    ivec2 i = ivec2(floor(c));
    float z = p.z - uMargen;
    float a = step(z, texelFetch(tSol, i, 0).r);
    float b = step(z, texelFetch(tSol, i + ivec2(1, 0), 0).r);
    float d = step(z, texelFetch(tSol, i + ivec2(0, 1), 0).r);
    float e = step(z, texelFetch(tSol, i + ivec2(1, 1), 0).r);
    return mix(mix(a, b, f.x), mix(d, e, f.x), f.y);
  }
`;

function haces(post, camera, y0, sol) {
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
    ...sol.uniforms,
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
      ${SOLEADO}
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
          float t = t0 + (float(i) + 0.5) * paso;
          vec3 s = vOjo + vRayo * t;
          float polvo = 0.85 + 0.15 * sin(s.x * 3.1 + s.z * 9.0 + uHora * 0.21) * sin(s.y * 2.3 - s.z * 6.0 + uHora * 0.13);
          suma += perfil(s.x, s.y, s.z) * polvo * (1.0 - 0.75 * s.z) * alSol(cameraPosition + vMira * t);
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

/* El sol sobre lo que toca: mesas, sillas, mostrador o moqueta. Va con las mismas cajas que los haces: de cada píxel se sabe,
 * por la pasada de la tinta, a qué distancia está lo que se ve y hacia dónde mira. */
function mancha(luz, tapa) {
  const material = new THREE.ShaderMaterial({
    uniforms: { ...luz.mesh.material.uniforms, uSol: { value: SOL.clone().normalize().negate() } },
    side: THREE.BackSide,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    /* Aclara lo oscuro y apenas toca lo que ya es blanco, que si no se quema. */
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneMinusDstColorFactor,
    blendDst: THREE.OneFactor,
    vertexShader: luz.mesh.material.vertexShader,
    fragmentShader: /* glsl */ `
      uniform sampler2D tGeo;
      uniform float uCerca, uLejos;
      uniform vec3 uFrente, uLuz, uSol;
      varying vec3 vMira;
      varying vec3 vRayo;
      varying vec3 vOjo;
      ${PERFIL}
      ${SOLEADO}
      void main() {
        vec4 g = texelFetch(tGeo, ivec2(gl_FragCoord.xy), 0);
        float t = (uCerca + (g.b + g.a / 255.0) * (uLejos - uCerca)) / max(1e-4, dot(vMira, uFrente));
        vec3 s = vOjo + vRayo * t;
        if (abs(s.x) > 1.0 || abs(s.y) > 1.0 || s.z < 0.02 || s.z > 1.0) discard;
        vec2 n = g.xy * 2.0 - 1.0;
        vec3 cara = vec3(n, sqrt(max(0.0, 1.0 - dot(n, n)))) * mat3(viewMatrix);
        float da = clamp(dot(cara, uSol) * 1.25, 0.0, 1.0);
        if (da < 0.02) discard;
        float k = perfil(s.x, s.y, s.z * 0.56) * da * soleado(cameraPosition + vMira * t + cara * 0.03);
        gl_FragColor = vec4(uLuz * k * 0.5, 1.0);
      }
    `,
  });
  const mesh = new THREE.InstancedMesh(luz.mesh.geometry, material, 7);
  mesh.instanceMatrix = luz.mesh.instanceMatrix;
  mesh.frustumCulled = false;
  mesh.layers.set(1);
  mesh.renderOrder = 1;
  return {
    mesh,
    dispose() {
      material.dispose();
      tapa.dispose();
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
  const tapa = sombra(renderer, map.scene, y0);
  const luz = haces(post, camera, y0, tapa);
  const sol = mancha(luz, tapa);
  map.scene.add(luz.mesh, sol.mesh);
  const ropa = ponMateriales(renderer, map.scene);
  const pinta = post.render;
  /* Para probar: window.__brillos.haces = false apaga la luz y .ropa.pon(false) los materiales. */
  const que = { haces: true, ropa, renderer, escena: map.scene, pinta: () => post.render() };
  post.render = () => {
    /* De noche, ni sol ni el rojo del día: la luz la pone noche.js. */
    const dia = !(map.noche && map.noche.puesta());
    luz.mesh.visible = que.haces && dia;
    sol.mesh.visible = que.haces && dia;
    ropa.rojo(dia);
    luz.antes();
    pinta.call(post);
  };
  window.__brillos = que;
  return () => {
    map.scene.remove(luz.mesh, sol.mesh);
    luz.dispose();
    sol.dispose();
    ropa.quita();
    delete window.__brillos;
  };
}
