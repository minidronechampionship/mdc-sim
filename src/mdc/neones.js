/*
 * Edición MDC: luces que pasan de un color a otro.
 *
 * Cada vértice lleva escritos sus tres colores y su compás, y la tarjeta gráfica los mezcla con un solo reloj: no se
 * toca nada fotograma a fotograma y todas las luces que cambian son dos llamadas de dibujo (el tubo y su halo).
 * Siempre despacio, sin parpadeos; quien pide menos movimiento en su sistema las ve quietas en su primer color.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */
import * as THREE from 'three';

const reloj = { value: 0 };
export const quieto = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Los periodos han de dividir 3600: el reloj vuelve a cero cada hora y así no se nota. */
export const VUELTA_NEON = 8;
export const VUELTA_ARBOL = 4;
/* Cuánto se adelanta el color por unidad de la escena: el cambio recorre el tubo y pasa a la puerta de al lado. */
const ONDA = 0.045;

const hechos = new Map();
function vivo(material) {
  if (!hechos.has(material)) {
    const m = material.clone();
    m.onBeforeRender = () => {
      reloj.value = (performance.now() / 1000) % 3600;
    };
    m.onBeforeCompile = (s) => {
      s.uniforms.relojNeon = reloj;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>
          uniform float relojNeon;
          attribute vec3 tonoB;
          attribute vec3 tonoC;
          attribute vec3 compas;`)
        .replace('#include <color_vertex>', `
          vec3 sitioNeon = (modelMatrix * vec4(position, 1.0)).xyz;
          float faseNeon = 3.0 * fract(relojNeon * compas.y + compas.x + compas.z * (sitioNeon.x + sitioNeon.y + sitioNeon.z));
          float mezclaNeon = smoothstep(0.25, 1.0, fract(faseNeon));
          vColor = faseNeon < 1.0 ? mix(color, tonoB, mezclaNeon)
            : (faseNeon < 2.0 ? mix(tonoB, tonoC, mezclaNeon) : mix(tonoC, color, mezclaNeon));`);
    };
    hechos.set(material, m);
  }
  return hechos.get(material);
}

/* Pone a cambiar una pieza ya pintada. `otros(r, g, b)` da los otros dos colores de un vértice, como [r, g, b, r, g, b]. */
export function neonea(mesh, otros, { fase = 0, vuelta = VUELTA_NEON, onda = ONDA } = {}) {
  if (quieto) {
    return;
  }
  const c = mesh.geometry.attributes.color;
  const b = new Float32Array(c.count * 3);
  const d = new Float32Array(c.count * 3);
  const k = new Float32Array(c.count * 3);
  for (let i = 0; i < c.count; i += 1) {
    const o = otros(c.getX(i), c.getY(i), c.getZ(i));
    b.set(o.slice(0, 3), i * 3);
    d.set(o.slice(3), i * 3);
    k.set([typeof fase === 'function' ? fase(i) : fase, 1 / vuelta, onda], i * 3);
  }
  mesh.geometry.setAttribute('tonoB', new THREE.BufferAttribute(b, 3));
  mesh.geometry.setAttribute('tonoC', new THREE.BufferAttribute(d, 3));
  mesh.geometry.setAttribute('compas', new THREE.BufferAttribute(k, 3));
  mesh.material = vivo(mesh.material);
}

/* Los otros dos colores de una tira: los de `fade`, con la misma fuerza que tenga el vértice; o, si es arcoíris, el
 * mismo color un tercio y dos tercios de rueda más allá, que es cambiar de sitio los canales. */
export function otrosColores(hex, fade, fuerza) {
  if (!fade) {
    return (r, g, b) => [b, r, g, g, b, r];
  }
  const pinta = (h) => new THREE.Color(h).multiplyScalar(fuerza(h));
  const [a, x, y] = [hex, ...fade].map(pinta);
  const alto = Math.max(a.r, a.g, a.b);
  return (r, g, b) => {
    const k = Math.max(r, g, b) / alto;
    return [x.r * k, x.g * k, x.b * k, y.r * k, y.g * k, y.b * k];
  };
}

/* El color que tiene ahora mismo una tira de tres tonos en un sitio (`donde`, la suma de sus coordenadas): la misma cuenta
 * que el sombreador de arriba, para que la luz que echa vaya con ella (noche.js). */
export function colorNeon(sale, [a, b, c], donde, t) {
  if (quieto) {
    return sale.copy(a);
  }
  const f = (((t % 3600) / VUELTA_NEON + ONDA * donde) % 1 + 1) % 1 * 3;
  const k = THREE.MathUtils.smoothstep(f % 1, 0.25, 1);
  return f < 1 ? sale.lerpColors(a, b, k) : (f < 2 ? sale.lerpColors(b, c, k) : sale.lerpColors(c, a, k));
}
