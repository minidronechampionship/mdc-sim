/*
 * tele.js: la retransmisión de una manga. Se mira la carrera, no se vuela:
 * cámaras fijas por el edificio o detrás de un dron, un mapa con los pilotos, la clasificación
 * con las diferencias y una barra para parar, ir lento o saltar.
 *
 * main.js la abre con el paquete de fantasmas de la manga (rounds.js) y la
 * llama una vez por fotograma. Va encima del menú de rondas, sin vuelo ni
 * físicas, y con su propio reloj: `t` son los ms desde el GO. Al abrirla se
 * calcula la carrera entera cada PASO ms (sitio, avance, a quién ve cada
 * cámara), así que saltar en el tiempo no cuesta nada y las cámaras
 * automáticas cortan siempre igual.
 *
 * Los tiempos en las puertas son los del directo; lo de en medio es la línea
 * del piloto de referencia, y se dice en pantalla.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */

import { currentLanguage } from '../i18n/i18n.js';

const ANTES = -3000; /* la cuenta: 3, 2, 1 */
const DESPUES = 2500;
const PASO = 50;
const PASO_CAM = 250;
const PRESENTACION_MS = 9000;
const FOV = 56;
/* Detrás de un dron: a qué distancia y cuánto más alta, en metros, y con qué ángulo. */
const DETRAS = 0.65;
const ENCIMA = 0.16;
const FOV_DETRAS = 74;
const VELOCIDADES = [[0.25, '¼×'], [0.5, '½×'], [1, '1×']];

/* Del plano del circuito (x, y, altura, en metros de la biblioteca) a la escena. */
const K = 3.428853754940711;
const aEscena = ([x, y, z]) => [(x - 11) * K, z * K, (17 - y) * K];

/*
 * Las cámaras: dónde están y a dónde miran, en metros de la biblioteca. Los
 * sitios salieron de medir, con las paredes del propio mapa, qué puntos del
 * recorrido se ven desde cada rincón: entre todas ven más del 90 %.
 */
const CAMARAS = [
  { id: 'salida', de: [10.2, 17, 5.3], a: [8.3, 17, 4.55] },
  { id: 'galeria', de: [7.6, 1.6, 6.3], a: [9.1, 7.1, 4.5] },
  { id: 'panal', de: [10.6, 11.6, 2.4], a: [13.6, 16.8, 1.8] },
  { id: 'estudio', de: [1.6, 29.6, 6.3], a: [4.5, 24.6, 4.5] },
  { id: 'pasillo', de: [5.6, 13.6, 6.3], a: [3, 9.2, 3.2] },
  { id: 'fondo', de: [14.6, 32.6, 6.3], a: [12, 28.2, 3.2] },
  { id: 'eslalon', de: [13.6, 10.6, 2.4], a: [12.1, 4.8, 1.8] },
  { id: 'escalera', de: [21.6, 22.6, 5.2], a: [17.5, 18.5, 3.4] },
  { id: 'arbol', de: [15.6, 24.6, 2.4], a: [9.9, 24.6, 0.6] },
  { id: 'libros', de: [0.6, 22.6, 6.3], a: [3.2, 18.2, 3.2] },
];

const TEXTOS = {
  ver: { en: 'Watch the broadcast', es: 'Ver retransmisión', ca: 'Veure la retransmissió' },
  verNota: {
    en: 'Watch the race instead of flying it: fixed cameras around the building, a map, the order and the gaps. You can pause it, slow it down and jump back and forth.',
    es: 'Mira la carrera en vez de volarla: cámaras fijas por el edificio, un mapa, la clasificación y las diferencias. Puedes pararla, verla a cámara lenta y saltar adelante y atrás.',
    ca: 'Mira la cursa en lloc de volar-la: càmeres fixes per l’edifici, un mapa, la classificació i les diferències. La pots aturar, veure-la a càmera lenta i saltar endavant i enrere.',
  },
  atras: { en: 'Back', es: 'Atrás', ca: 'Enrere' },
  menos: { en: 'Back 5 seconds', es: '5 segundos atrás', ca: '5 segons enrere' },
  mas: { en: 'Forward 5 seconds', es: '5 segundos adelante', ca: '5 segons endavant' },
  pausa: { en: 'Pause', es: 'Pausa', ca: 'Pausa' },
  sigue: { en: 'Play', es: 'Reproducir', ca: 'Reproduir' },
  velocidad: { en: 'Speed', es: 'Velocidad', ca: 'Velocitat' },
  momento: { en: 'Moment of the race', es: 'Momento de la carrera', ca: 'Moment de la cursa' },
  camara: { en: 'Camera', es: 'Cámara', ca: 'Càmera' },
  dron: { en: 'Drone {0}', es: 'Dron {0}', ca: 'Dron {0}' },
  oculta: { en: 'Hide', es: 'Ocultar', ca: 'Amagar' },
  noche: { en: 'Night', es: 'Noche', ca: 'Nit' },
  ocultaTodo: { en: 'Hide the controls', es: 'Ocultar la interfaz', ca: 'Amagar la interfície' },
  vuelve: { en: 'Tap to bring the controls back', es: 'Toca para volver a mostrarla', ca: 'Toca per tornar-la a mostrar' },
  auto: { en: 'Automatic', es: 'Automática', ca: 'Automàtica' },
  mapa: { en: 'Map, larger or smaller', es: 'Mapa, más grande o más pequeño', ca: 'Mapa, més gran o més petit' },
  salida: { en: 'Start', es: 'Salida', ca: 'Sortida' },
  galeria: { en: 'Gallery', es: 'Galería', ca: 'Galeria' },
  panal: { en: 'Honeycomb', es: 'Panal', ca: 'Rusc' },
  estudio: { en: 'Study room', es: 'Sala de estudio', ca: "Sala d'estudi" },
  pasillo: { en: 'Corridor', es: 'Pasillo', ca: 'Passadís' },
  fondo: { en: 'Far end', es: 'Fondo', ca: 'Fons' },
  eslalon: { en: 'Slalom', es: 'Eslalon', ca: 'Eslàlom' },
  escalera: { en: 'Stairs', es: 'Escalera', ca: 'Escala' },
  arbol: { en: 'Christmas tree', es: 'Árbol de Navidad', ca: 'Arbre de Nadal' },
  libros: { en: 'Bookshelves', es: 'Estanterías', ca: 'Prestatgeries' },
  vuelta: { en: 'Lap {0}/{1}', es: 'Vuelta {0}/{1}', ca: 'Volta {0}/{1}' },
  final: { en: 'Finish', es: 'Final', ca: 'Final' },
  lider: { en: 'leader', es: 'líder', ca: 'líder' },
  fuera: { en: 'out', es: 'fuera', ca: 'fora' },
  aviso: {
    en: "Gate times are the real ones. Between gates, the line is the reference pilot's.",
    es: 'Los tiempos en las puertas son los reales. Entre puertas, la línea es la del piloto de referencia.',
    ca: 'Els temps a les portes són els reals. Entre portes, la línia és la del pilot de referència.',
  },
  asiento0: { en: 'Left stand', es: 'Soporte izquierdo', ca: 'Suport esquerre' },
  asiento1: { en: 'Middle stand', es: 'Soporte central', ca: 'Suport central' },
  asiento2: { en: 'Right stand', es: 'Soporte derecho', ca: 'Suport dret' },
  temporada: { en: 'Season', es: 'Temporada', ca: 'Temporada' },
  puntos: { en: '{0} · {1} points', es: '{0} · {1} puntos', ca: '{0} · {1} punts' },
  mejorVuelta: { en: 'Best lap of the day', es: 'Mejor vuelta del día', ca: 'Millor volta del dia' },
  gano: { en: 'Won round {0}', es: 'Ganó la {0} ronda', ca: 'Va guanyar la {0} ronda' },
  puestoEn: { en: '{0} in round {1}', es: '{0} en la {1} ronda', ca: '{0} a la {1} ronda' },
  puestoEnDos: { en: '{0} in two rounds', es: '{0} en dos rondas', ca: '{0} en dues rondes' },
  vueltas: { en: '{0} laps', es: '{0} vueltas', ca: '{0} voltes' },
  salta: { en: 'Tap to skip ›', es: 'Toca para saltar ›', ca: 'Toca per saltar ›' },
};

export function teleTexto(clave, ...partes) {
  const t = TEXTOS[clave];
  const s = t[currentLanguage()] || t.en;
  return partes.reduce((r, p, i) => r.replace(`{${i}}`, p), s);
}
const T = teleTexto;

/* 1º, 1ª, 1st... */
function ordinal(n, femenino = false) {
  const l = currentLanguage();
  if (l === 'es') {
    return `${n}${femenino ? 'ª' : 'º'}`;
  }
  if (l === 'ca') {
    return `${n}${femenino ? 'a' : ({ 1: 'r', 2: 'n', 3: 'r', 4: 't' }[n] || 'è')}`;
  }
  return `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th')}`;
}

const el = (tipo, clase, texto) => {
  const e = document.createElement(tipo);
  if (clase) {
    e.className = clase;
  }
  if (texto != null) {
    e.textContent = texto;
  }
  return e;
};
const boton = (clase, texto, nombre, alPulsar) => {
  const b = el('button', clase, texto);
  b.type = 'button';
  if (nombre) {
    b.setAttribute('aria-label', nombre);
  }
  b.addEventListener('click', alPulsar);
  return b;
};
const reloj = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const segundos = (ms) => (Math.round(ms / 10) / 100).toFixed(2);

/* ------------------------------------------------------------------ */
/* La carrera, calculada de una vez                                    */
/* ------------------------------------------------------------------ */

function calcula({ pack, course, segAt, libre }) {
  /* Quien no acaba, hasta donde llegó su último dato. */
  const fines = pack.map((g) => (Number.isFinite(g.totalMs) ? g.totalMs : g.flight.t[g.flight.n - 1]));
  const fin = Math.max(...fines) + DESPUES;
  const n = Math.ceil((fin - ANTES) / PASO) + 1;
  const o = { px: 0, py: 0, pz: 0, qx: 0, qy: 0, qz: 0, qw: 1, cut: false };
  const [d1, d2] = course.laps.map((l) => l.durationMs);
  const avance = (g, t) => {
    if (g.flight) {
      return g.flight.along(t).s;
    }
    const seg = segAt(g, t);
    if (seg.kind !== 'lap') {
      return seg.kind === 'pad' ? Math.min(0, t / seg.lap.durationMs - 1) : 0;
    }
    const f = Math.min(1, (t - seg.t0) / seg.lap.durationMs);
    return course.place(seg.n ? d1 + f * d2 : f * d1, 1);
  };
  const pilotos = pack.map((g, i) => {
    const sitio = new Float32Array(n * 3);
    const s = new Float32Array(n);
    let mas = -Infinity;
    for (let k = 0; k < n; k += 1) {
      const t = ANTES + k * PASO;
      const seg = segAt(g, t);
      seg.lap.sample(t - seg.t0, o);
      sitio.set([o.px, o.py, o.pz], k * 3);
      mas = Math.max(mas, avance(g, Math.max(0, t)));
      s[k] = mas;
    }
    /* Lo recorrido hasta cada momento, para ir detrás por el mismo camino. */
    const largo = new Float32Array(n);
    for (let k = 1; k < n; k += 1) {
      const a = k * 3;
      largo[k] = largo[k - 1] + Math.hypot(sitio[a] - sitio[a - 3], sitio[a + 1] - sitio[a - 2], sitio[a + 2] - sitio[a - 1]);
    }
    return { g, sitio, s, largo, fin: fines[i], acaba: Number.isFinite(g.totalMs) };
  });
  const c = { pilotos, fin, n };

  /* A quién ve cada cámara y qué cámara pinchar. */
  const m = Math.ceil((fin - ANTES) / PASO_CAM) + 1;
  const tv = Math.tan((FOV * Math.PI) / 360) * 0.92;
  const th = tv * 1.5;
  const ve = CAMARAS.map(() => new Uint8Array(m));
  const nota = CAMARAS.map(() => new Float32Array(m));
  for (let k = 0; k < m; k += 1) {
    const t = ANTES + k * PASO_CAM;
    const j = Math.min(n - 1, Math.round((t - ANTES) / PASO));
    const orden = clasifica(c, t);
    for (let q = 0; q < CAMARAS.length; q += 1) {
      const cam = ejes(CAMARAS[q]);
      let suma = 0;
      orden.forEach(({ p }, puesto) => {
        const i = pilotos.indexOf(p);
        const x = p.sitio[j * 3] - cam.de[0];
        const y = p.sitio[j * 3 + 1] - cam.de[1];
        const z = p.sitio[j * 3 + 2] - cam.de[2];
        const f = x * cam.f[0] + y * cam.f[1] + z * cam.f[2];
        if (f < K * 0.6 || Math.abs(x * cam.r[0] + y * cam.r[1] + z * cam.r[2]) > f * th
          || Math.abs(x * cam.u[0] + y * cam.u[1] + z * cam.u[2]) > f * tv
          || !libre(cam.de[0], cam.de[1], cam.de[2], p.sitio[j * 3], p.sitio[j * 3 + 1], p.sitio[j * 3 + 2])) {
          return;
        }
        ve[q][k] |= 1 << i;
        if (t < p.fin + 800) {
          suma += [1, 0.75, 0.6][puesto] / Math.sqrt(1 + (f / (6 * K)) ** 2);
        }
      });
      /* Ver a alguien vale más que el plano más bonito de nadie. */
      nota[q][k] = suma + (ve[q][k] ? 0.4 : 0) + (CAMARAS[q].id === 'salida' && t < 1500 ? 9 : 0);
    }
  }
  const auto = realiza(nota);
  return Object.assign(c, { ve, auto, m });
}

/* Suaviza una lista de números con una campana de `ancho` ms. La carrera se sabe entera, así que no se retrasa. */
function suaviza(v, ancho) {
  const r = Math.ceil((ancho * 2.5) / PASO);
  const peso = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-0.5 * (((i - r) * PASO) / ancho) ** 2));
  return v.map((_, k) => {
    let suma = 0;
    let total = 0;
    for (let i = -r; i <= r; i += 1) {
      const q = v[Math.max(0, Math.min(v.length - 1, k + i))];
      suma += q * peso[i + r];
      total += peso[i + r];
    }
    return suma / total;
  });
}

/*
 * La cámara detrás de un dron, para toda la carrera: el rumbo de por dónde va,
 * suavizado para que no dé tirones, y el dron siempre delante. Donde hay una
 * pared detrás, se acerca a él antes de llegar.
 */
function camaraDetras(p, libre) {
  const { sitio, largo } = p;
  const n = Math.min(largo.length, Math.ceil((p.fin - ANTES) / PASO) + 1);
  const en = (k, i) => sitio[Math.max(0, Math.min(n - 1, k)) * 3 + i];
  const rumbo = [];
  const alza = [];
  let a = 0;
  let b = 0;
  for (let k = 0; k < n; k += 1) {
    while (a < k && largo[k] - largo[a] > 0.8 * K) {
      a += 1;
    }
    while (b < n - 1 && largo[b] - largo[k] < 0.6 * K) {
      b += 1;
    }
    const d = [0, 1, 2].map((i) => en(b, i) - en(a, i));
    const h = Math.hypot(d[0], d[2]);
    /* Subiendo o bajando a plomo no hay rumbo: vale el que llevaba. */
    let y = h > 0.3 * K ? Math.atan2(d[0], d[2]) : null;
    if (y != null && rumbo.length && rumbo[k - 1] != null) {
      y = rumbo[k - 1] + Math.atan2(Math.sin(y - rumbo[k - 1]), Math.cos(y - rumbo[k - 1]));
    }
    rumbo.push(y == null && k ? rumbo[k - 1] : y);
    alza.push(Math.max(-0.5, Math.min(0.35, Math.atan2(d[1], Math.max(h, 0.3 * K)))));
  }
  const primero = rumbo.find((y) => y != null) || 0;
  const yaw = suaviza(rumbo.map((y) => (y == null ? primero : y)), 260);
  const cab = suaviza(alza, 300);
  const xyz = [0, 1, 2].map((i) => suaviza(Array.from({ length: n }, (_, k) => en(k, i)), 60));
  const pone = (k, lejos) => {
    const c = Math.cos(cab[k]) * lejos * K;
    return [xyz[0][k] - Math.sin(yaw[k]) * c, xyz[1][k] - Math.sin(cab[k]) * lejos * K + ENCIMA * K * (lejos / DETRAS), xyz[2][k] - Math.cos(yaw[k]) * c];
  };
  const cabe = yaw.map((_, k) => {
    let lejos = DETRAS;
    /* Un poco más allá también tiene que estar libre: la cámara no va pegada a la pared. */
    while (lejos > 0.3 && !libre(en(k, 0), en(k, 1), en(k, 2), ...pone(k, lejos + 0.1))) {
      lejos -= 0.05;
    }
    return lejos;
  });
  const minimo = cabe.map((_, k) => Math.min(...cabe.slice(Math.max(0, k - 4), k + 5)));
  const lejos = suaviza(minimo, 90);
  return yaw.map((_, k) => {
    const pos = pone(k, lejos[k]);
    return [...pos, xyz[0][k], xyz[1][k] + 0.06 * K, xyz[2][k]];
  });
}

/* Cuando llega a la meta, la cámara se queda donde lo dejó. */
function detrasDe(p, t, libre) {
  p.cam = p.cam || camaraDetras(p, libre);
  const x = Math.max(0, Math.min(p.cam.length - 1.001, (t - ANTES) / PASO));
  const i = Math.floor(x);
  const v = p.cam[i].map((q, k) => q + (p.cam[i + 1][k] - q) * (x - i));
  return { pos: v.slice(0, 3), mira: v.slice(3) };
}

/*
 * El realizador: de todas las sucesiones de planos, la que mejor enseña la
 * carrera cobrando CORTE por cada cambio, que es lo que evita los saltos.
 * `nota[q][k]`: lo que vale la cámara q en el momento k.
 */
function realiza(nota) {
  const m = nota[0].length;
  const CORTE = 2.6;
  const mejor = nota.map((v) => v[0]);
  const viene = nota.map(() => new Uint8Array(m));
  for (let k = 1; k < m; k += 1) {
    let top = 0;
    for (let q = 1; q < mejor.length; q += 1) {
      if (mejor[q] > mejor[top]) {
        top = q;
      }
    }
    const tope = mejor[top] - CORTE;
    for (let q = 0; q < mejor.length; q += 1) {
      viene[q][k] = mejor[q] >= tope ? q : top;
      mejor[q] = Math.max(mejor[q], tope) + nota[q][k];
    }
  }
  const auto = new Uint8Array(m);
  auto[m - 1] = mejor.indexOf(Math.max(...mejor));
  for (let k = m - 1; k > 0; k -= 1) {
    auto[k - 1] = viene[auto[k]][k];
  }
  return auto;
}

/*
 * La carrera de un solo piloto: por dónde gira la cámara para seguirlo, sin
 * temblar, y qué cámara lo enseña mejor en cada momento. Donde no lo ve
 * ninguna, detrás de su dron (el plano que va después de las CAMARAS).
 */
function soloPara(c, p, libre) {
  const en = (k, i) => p.sitio[k * 3 + i];
  const xyz = [0, 1, 2].map((i) => suaviza(Array.from({ length: c.n }, (_, k) => en(k, i)), 90));
  const nota = CAMARAS.map((x) => {
    const { de } = ejes(x);
    return Float32Array.from({ length: c.m }, (_, k) => {
      const j = Math.min(c.n - 1, Math.round((k * PASO_CAM) / PASO));
      const lejos = Math.hypot(en(j, 0) - de[0], en(j, 1) - de[1], en(j, 2) - de[2]);
      const seVe = lejos > 1.2 * K && libre(de[0], de[1], de[2], en(j, 0), en(j, 1), en(j, 2));
      return seVe ? 0.4 + 1 / Math.sqrt(1 + (lejos / (6 * K)) ** 2) : 0;
    });
  });
  nota.push(new Float32Array(c.m).fill(0.6));
  return { xyz, auto: realiza(nota) };
}

/* Una cámara fija que gira para seguir a un piloto, y se acerca con el zoom cuando lo tiene lejos. */
function girada(cam, solo, t) {
  const x = Math.max(0, Math.min(solo.xyz[0].length - 1.001, (t - ANTES) / PASO));
  const i = Math.floor(x);
  const mira = solo.xyz.map((v) => v[i] + (v[i + 1] - v[i]) * (x - i));
  const { de } = ejes(cam);
  const lejos = Math.hypot(...mira.map((v, k) => v - de[k]));
  const fov = Math.max(20, Math.min(FOV, (Math.atan((1.5 * K) / lejos) * 360) / Math.PI));
  return { pos: [...de], mira, fov };
}

function ejes(c) {
  if (!c.f) {
    c.pos = c.pos || aEscena(c.de);
    c.mira = c.mira || aEscena(c.a);
    const d = c.mira.map((v, i) => v - c.pos[i]);
    const l = Math.hypot(...d);
    const f = d.map((v) => v / l);
    const h = Math.hypot(f[0], f[2]) || 1e-6;
    const r = [-f[2] / h, 0, f[0] / h];
    c.f = f;
    c.r = r;
    c.u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  }
  return { de: c.pos, f: c.f, r: c.r, u: c.u };
}

function avanceEn(p, t, n) {
  const x = Math.max(0, Math.min(n - 1.001, (t - ANTES) / PASO));
  const i = Math.floor(x);
  return p.s[i] + (p.s[i + 1] - p.s[i]) * (x - i);
}

/* El orden en t, con la diferencia con el primero: el tiempo que hace que
 * pasó por donde está ahora cada uno. */
function clasifica(c, t) {
  const filas = c.pilotos.map((p) => ({ p, s: avanceEn(p, t, c.n), meta: p.acaba && t >= p.fin, fuera: !p.acaba && t >= p.fin, dif: 0 }));
  filas.sort((a, b) => {
    if (a.meta || b.meta) {
      return a.meta && b.meta ? a.p.fin - b.p.fin : (a.meta ? -1 : 1);
    }
    return b.s - a.s || a.p.g.seat - b.p.g.seat;
  });
  const uno = filas[0];
  for (const f of filas.slice(1)) {
    if (f.meta) {
      f.dif = f.p.fin - uno.p.fin;
      continue;
    }
    let a = 0;
    let b = Math.max(0, Math.min(c.n - 1, Math.ceil(((uno.meta ? uno.p.fin : t) - ANTES) / PASO)));
    while (a < b) {
      const k = (a + b) >> 1;
      if (uno.p.s[k] >= f.s) {
        b = k;
      } else {
        a = k + 1;
      }
    }
    f.dif = Math.max(0, t - (ANTES + a * PASO));
  }
  return filas;
}

/* ------------------------------------------------------------------ */
/* La pantalla                                                         */
/* ------------------------------------------------------------------ */

/*
 * d: { pack, course, laps, heat, titulo, prueba, segAt, libre(ax..bz),
 * base (URL de la ronda), datos (pilotos.json), antes: [mangas anteriores],
 * tono(n), noche: { puesta(), pon(si) } o null, alCerrar() }.
 */
export function teleAbre(d) {
  const c = calcula(d);
  const ficha = (g) => (d.datos && d.datos[g.pilot]) || { nombre: g.name };
  const nombre = (g) => ficha(g).nombre;
  /* El final de cada vuelta de quien gana: las marcas de la línea de tiempo. */
  const gana = c.pilotos.filter((p) => p.acaba).sort((a, b) => a.fin - b.fin)[0];

  let t = ANTES;
  let parado = false;
  let vel = 1;
  let fija = -1; /* -1: la elige el realizador; después de las CAMARAS, detrás de cada dron */
  let foco = null; /* el piloto que se sigue, o nadie: la carrera entera */
  let limpia = false;
  let antes = null;
  let presenta = 0; /* ms de presentación que llevamos; -1: ya pasó */
  let dicho = null;
  let cerrado = false;
  let ahora = 0;

  const raiz = el('div', 'mdc-tv');
  raiz.setAttribute('role', 'application');
  raiz.setAttribute('aria-label', `${T('ver')}: ${d.titulo}`);
  const capa = el('canvas', 'mdc-tv-capa');
  const cuadro = el('div', 'mdc-tv-orden');
  const cabeza = el('div', 'mdc-tv-cabeza');
  const vuelta = el('span');
  cabeza.append(el('b', '', d.titulo), vuelta);
  cuadro.append(cabeza);
  const filas = c.pilotos.map((_, i) => {
    /* Tocar a un piloto es seguirlo con la cámara que haya, y tocarlo otra vez, dejarlo. Vale el que había al apoyar el dedo, por si justo entonces lo adelantan. */
    let tocado = null;
    const f = boton('mdc-tv-fila', '', '', () => {
      const p = tocado || filas[i].p;
      tocado = null;
      if (fija >= CAMARAS.length) {
        ponCam(CAMARAS.length + drones.indexOf(p));
      } else {
        foco = foco === p ? null : p;
      }
      lista.hidden = true;
    });
    f.addEventListener('pointerdown', () => { tocado = filas[i].p; });
    f.addEventListener('pointerleave', () => { tocado = null; });
    const color = el('i');
    const cara = el('div');
    const n = el('b');
    const v = el('span');
    f.append(color, el('em', '', String(i + 1)), cara, n, v);
    cuadro.append(f);
    return { f, color, cara, n, v };
  });
  const caras = new Map(c.pilotos.map((p) => [p, pintaCara(ficha(p.g), p.g.color)]));
  const lado = el('div', 'mdc-tv-lado');
  const mapa = el('canvas', 'mdc-tv-mapa');
  /* Con el teléfono de pie, el mapa es pequeño y crece al tocarlo; en lo demás, este botón no se ve. */
  const amplia = boton('mdc-tv-amplia', '', T('mapa'), () => {
    amplia.setAttribute('aria-expanded', String(raiz.classList.toggle('mapa-grande')));
    mide();
  });
  amplia.setAttribute('aria-expanded', 'false');
  lado.append(mapa, el('p', '', T('aviso')), amplia);

  const barra = el('div', 'mdc-tv-barra');
  const linea = el('div', 'mdc-tv-linea');
  linea.tabIndex = 0;
  linea.setAttribute('role', 'slider');
  linea.setAttribute('aria-label', T('momento'));
  linea.setAttribute('aria-valuemin', '0');
  linea.setAttribute('aria-valuemax', String(Math.round(c.fin / 1000)));
  const hecho = el('i', 'mdc-tv-hecho');
  const bola = el('i', 'mdc-tv-bola');
  linea.append(hecho);
  const enLinea = (ms) => `${(100 * (ms - ANTES)) / (c.fin - ANTES)}%`;
  for (const x of gana ? [0, ...gana.g.lapEnd] : [0]) {
    const marca = el('i', 'mdc-tv-marca');
    marca.style.left = enLinea(x);
    linea.append(marca);
  }
  linea.append(bola);
  const mandos = el('div', 'mdc-tv-mandos');
  const tiempo = el('span', 'mdc-tv-tiempo');
  const izq = el('div', 'mdc-tv-izq');
  /* Lo que va en `mdc-tv-largo` se calla con el teléfono de pie, que solo tiene una fila de mandos. */
  const conLargo = (b, corto, largo) => {
    b.append(corto, el('span', 'mdc-tv-largo', largo));
    return b;
  };
  izq.append(conLargo(boton('', '', T('atras'), () => cierra()), '‹', ` ${T('atras')}`), tiempo, boton('mdc-tv-oculta', T('oculta'), T('ocultaTodo'), () => limpiaPantalla(true)));
  /* De día o de noche, donde el mapa lo tiene. */
  const luz = d.noche && boton('mdc-tv-luz', T('noche'), '', () => anochece());
  const anochece = (si = !d.noche.puesta()) => {
    d.noche.pon(si);
    luz.setAttribute('aria-pressed', String(d.noche.puesta()));
  };
  if (luz) {
    luz.setAttribute('aria-pressed', String(d.noche.puesta()));
    izq.append(luz);
  }
  const play = boton('mdc-tv-play', '', T('pausa'), () => para());
  const centro = el('div', 'mdc-tv-centro');
  centro.append(conLargo(boton('', '', T('menos'), () => ve(t - 5000)), '−5', ' s'), play, conLargo(boton('', '', T('mas'), () => ve(t + 5000)), '+5', ' s'));
  const vels = el('div', 'mdc-tv-vels');
  vels.setAttribute('role', 'group');
  vels.setAttribute('aria-label', T('velocidad'));
  const bVel = VELOCIDADES.map(([v, txt]) => {
    const b = boton('', txt, '', () => ponVel(v));
    vels.append(b);
    return b;
  });
  /* De pie, una sola velocidad a la vista: al tocarla, la siguiente más lenta, y de la última a la normal. */
  const gira = boton('mdc-tv-gira', '', '', () => {
    const i = VELOCIDADES.findIndex(([v]) => v === vel);
    ponVel(VELOCIDADES[(i + VELOCIDADES.length - 1) % VELOCIDADES.length][0]);
  });
  vels.append(gira);
  const der = el('div', 'mdc-tv-der');
  const lista = el('div', 'mdc-tv-lista');
  lista.hidden = true;
  /* Los drones, en el orden de los soportes, como en la presentación. */
  const drones = [...c.pilotos].sort((a, b) => a.g.seat - b.g.seat);
  const planos = CAMARAS.length + drones.length;
  const bCams = [T('auto'), ...CAMARAS.map((x, i) => `${i + 1} · ${T(x.id)}`),
    ...drones.map((p, i) => `${T('dron', i + 1)} · ${nombre(p.g)}`)].map((txt, i) => {
    const b = boton('', txt, '', () => {
      ponCam(i - 1);
      lista.hidden = true;
    });
    lista.append(b);
    return b;
  });
  const cual = boton('mdc-tv-cual', '', T('camara'), () => { lista.hidden = !lista.hidden; });
  const cualModo = el('span');
  const cualSitio = el('span', 'mdc-tv-sitio');
  cual.append(cualModo, cualSitio, el('span', '', ' ›'));
  der.append(lista, cual);
  mandos.append(izq, centro, vels, der);
  barra.append(linea, mandos);
  const intro = pintaPresentacion(d, c, ficha);
  raiz.classList.add('presenta');
  raiz.append(capa, cuadro, lado, barra, el('p', 'mdc-tv-vuelve', T('vuelve')), intro);
  document.body.append(raiz);
  document.documentElement.classList.add('mdc-tele');

  function para(si = !parado) {
    if (!si && t >= c.fin) {
      t = ANTES;
      dicho = null;
    }
    parado = si;
    play.classList.toggle('para', !parado);
    play.setAttribute('aria-label', T(parado ? 'sigue' : 'pausa'));
  }
  function ve(ms) {
    t = Math.max(ANTES, Math.min(c.fin, ms));
    if (t < c.fin && parado === 'fin') {
      para(false);
    }
  }
  function ponVel(v) {
    vel = v;
    bVel.forEach((b, i) => b.setAttribute('aria-pressed', String(VELOCIDADES[i][0] === v)));
    ponTexto(gira, VELOCIDADES.find(([x]) => x === v)[1]);
  }
  /* Elegir una cámara vuelve a la carrera entera; las de los drones, a la de cada uno. */
  function ponCam(q) {
    fija = q;
    foco = drones[q - CAMARAS.length] || null;
    bCams.forEach((b, i) => b.setAttribute('aria-pressed', String(i - 1 === q)));
  }
  /* Solo la carrera, sin paneles ni nombres, hasta que se toca la pantalla. */
  function limpiaPantalla(si) {
    limpia = si;
    lista.hidden = true;
    raiz.classList.toggle('limpia', si);
    if (si && document.activeElement) {
      document.activeElement.blur();
    }
  }
  function empieza() {
    if (presenta >= 0) {
      presenta = -1;
      intro.remove();
      raiz.classList.remove('presenta');
      t = ANTES;
    }
  }
  function cierra() {
    if (cerrado) {
      return;
    }
    cerrado = true;
    window.removeEventListener('keydown', tecla, true);
    window.removeEventListener('resize', mide);
    raiz.remove();
    document.documentElement.classList.remove('mdc-tele');
    d.alCerrar();
  }
  function orden(que) {
    if (que === 'atras') {
      if (limpia) {
        limpiaPantalla(false);
      } else if (!lista.hidden) {
        lista.hidden = true;
      } else {
        cierra();
      }
    } else if (presenta >= 0) {
      if (que === 'para') {
        empieza();
      }
    } else if (que === 'para') {
      para();
    } else if (que === 'menos') {
      ve(t - 5000);
    } else if (que === 'mas') {
      ve(t + 5000);
    } else if (que === 'cam+') {
      ponCam(fija + 1 >= planos ? -1 : fija + 1);
    } else if (que === 'cam-') {
      ponCam(fija < 0 ? planos - 1 : fija - 1);
    }
  }

  /* El teclado es de la retransmisión: el menú que hay debajo no lo oye. */
  const TECLAS = {
    Escape: 'atras', Backspace: 'atras', ' ': 'para', k: 'para', ArrowLeft: 'menos', ArrowRight: 'mas', ArrowUp: 'cam-', ArrowDown: 'cam+',
  };
  function tecla(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab' || /^F\d/.test(e.key)) {
      return;
    }
    e.stopImmediatePropagation();
    /* Intro y espacio en un botón elegido con el tabulador lo pulsan. */
    const enBoton = document.activeElement && document.activeElement.tagName === 'BUTTON' && raiz.contains(document.activeElement);
    if (enBoton && (e.key === 'Enter' || e.key === ' ')) {
      return;
    }
    e.preventDefault();
    if (e.key === 'h' && presenta < 0) {
      limpiaPantalla(!limpia);
    } else if (e.key === 'n' && luz && presenta < 0) {
      anochece();
    } else if (/^\d$/.test(e.key) && presenta < 0) {
      ponCam(Number(e.key) - 1);
    } else {
      orden(e.key === 'Enter' ? 'para' : TECLAS[e.key]);
    }
  }
  window.addEventListener('keydown', tecla, true);

  /* La emisora o el mando. El primer sondeo solo aprende dónde está. */
  let mandoAntes = null;
  function mando(nav) {
    const m = { atras: nav.back, para: nav.select, menos: nav.left, mas: nav.right, 'cam-': nav.up, 'cam+': nav.down };
    if (mandoAntes) {
      for (const k of Object.keys(m)) {
        if (m[k] && !mandoAntes[k]) {
          orden(k);
        }
      }
    }
    mandoAntes = m;
  }

  intro.addEventListener('click', empieza);
  capa.addEventListener('click', () => {
    if (limpia) {
      limpiaPantalla(false);
    } else if (!lista.hidden) {
      lista.hidden = true;
    } else {
      para();
    }
  });
  const arrastra = (e) => {
    const r = linea.getBoundingClientRect();
    ve(ANTES + ((e.clientX - r.left) / r.width) * (c.fin - ANTES));
  };
  linea.addEventListener('pointerdown', (e) => {
    linea.setPointerCapture(e.pointerId);
    arrastra(e);
  });
  linea.addEventListener('pointermove', (e) => {
    if (linea.hasPointerCapture(e.pointerId)) {
      arrastra(e);
    }
  });

  /* El mapa de fondo: la planta (mdc/tools/planta.cjs) y, en magenta como en la maqueta de la web, por donde pasa el circuito. */
  const planta = new Image();
  let fondo = null;
  let W = 0;
  let H = 0;
  let dpr = 1;
  let mw = 0;
  let mh = 0;
  /* La planta es una vista desde 45 m de altura: lo alto sale un poco más
   * hacia fuera, y así cae cada dron en su sitio del dibujo. */
  const F = (600 * 41) / 13.2;
  const enMapa = (sitio, i) => {
    const alto = 45 - sitio[i + 1] / K;
    const e = mw / 1600;
    return [(800 + (F * (-sitio[i + 2] / K)) / alto) * e, (496 + (F * (sitio[i] / K)) / alto) * e];
  };
  function mide() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    capa.width = W * dpr;
    capa.height = H * dpr;
    mw = mapa.clientWidth || 340;
    mh = Math.round(mw * 0.62);
    mapa.width = mw * dpr;
    mapa.height = mh * dpr;
    fondo = document.createElement('canvas');
    fondo.width = mapa.width;
    fondo.height = mapa.height;
    const x = fondo.getContext('2d');
    x.scale(dpr, dpr);
    x.fillStyle = '#0b0b0f';
    x.fillRect(0, 0, mw, mh);
    if (planta.naturalWidth) {
      x.drawImage(planta, 0, 0, mw, mh);
    }
    const uno = (gana || c.pilotos[0]).sitio;
    x.strokeStyle = 'rgba(255, 43, 214, 0.75)';
    x.lineWidth = 1.2;
    x.beginPath();
    for (let i = 0; i < uno.length; i += 6) {
      x.lineTo(...enMapa(uno, i));
    }
    x.stroke();
  }
  planta.onload = mide;
  planta.src = new URL('planta.svg', d.base).href;
  window.addEventListener('resize', mide);
  mide();
  para(false);
  ponVel(1);
  ponCam(-1);

  const punto = new Float32Array(3);
  const sitioEn = (p, ms) => {
    const x = Math.max(0, Math.min(c.n - 1.001, (ms - ANTES) / PASO));
    const i = Math.floor(x);
    for (let k = 0; k < 3; k += 1) {
      punto[k] = p.sitio[i * 3 + k] + (p.sitio[i * 3 + 3 + k] - p.sitio[i * 3 + k]) * (x - i);
    }
    return punto;
  };

  function pintaMapa(filasAhora) {
    const x = mapa.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.drawImage(fondo, 0, 0);
    x.scale(dpr, dpr);
    for (const { p } of [...filasAhora].reverse()) {
      x.strokeStyle = p.g.color;
      x.lineWidth = 3;
      x.globalAlpha = 0.75;
      x.beginPath();
      for (let ms = Math.max(ANTES, t - 1600); ms <= t; ms += 50) {
        x.lineTo(...enMapa(sitioEn(p, ms), 0));
      }
      x.stroke();
      x.globalAlpha = 1;
      const [a, b] = enMapa(sitioEn(p, t), 0);
      x.beginPath();
      x.arc(a, b, mw < 260 ? 5 : 6.5, 0, 7);
      x.fillStyle = p.g.color;
      x.fill();
      x.lineWidth = 1.6;
      x.strokeStyle = '#fff';
      x.stroke();
    }
  }

  /* Encima de la imagen: el rastro y el nombre de cada uno. */
  function pintaCapa(filasAhora, plano, fov, sigue) {
    const x = capa.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, W, H);
    if (presenta >= 0) {
      return;
    }
    const cam = ejes(plano);
    const fl = H / 2 / Math.tan((fov * Math.PI) / 360);
    const enPantalla = (s) => {
      const a = [s[0] - cam.de[0], s[1] - cam.de[1], s[2] - cam.de[2]];
      const z = a[0] * cam.f[0] + a[1] * cam.f[1] + a[2] * cam.f[2];
      return z < 1 ? null : [
        W / 2 + (fl * (a[0] * cam.r[0] + a[1] * cam.r[1] + a[2] * cam.r[2])) / z,
        H / 2 - (fl * (a[0] * cam.u[0] + a[1] * cam.u[1] + a[2] * cam.u[2])) / z, z / K,
      ];
    };
    const letra = H < 500 || W < 600 ? 15 : 19;
    const puestos = [];
    x.lineCap = 'round';
    for (const { p } of filasAhora) {
      const s = sitioEn(p, t);
      const tapado = p !== sigue && !d.libre(cam.de[0], cam.de[1], cam.de[2], s[0], s[1], s[2]);
      x.strokeStyle = p.g.color;
      let ult = null;
      for (let ms = Math.max(ANTES, t - (p === sigue ? 50 : 700)); ms < t + 25; ms += 25) {
        const a = enPantalla(sitioEn(p, Math.min(ms, t)));
        if (a && ult && p !== sigue) {
          const k = Math.max(0, 1 - (t - ms) / 760);
          x.globalAlpha = k * (tapado ? 0.25 : 0.85);
          x.lineWidth = Math.min(9, 22 / a[2]) * k + 0.5;
          x.beginPath();
          x.moveTo(ult[0], ult[1]);
          x.lineTo(a[0], a[1]);
          x.stroke();
        }
        ult = a;
      }
      /* El dron que se sigue no lleva nombre encima, que taparía lo que viene. */
      if (limpia || p === sigue || !ult || ult[0] < 0 || ult[0] > W || ult[1] < 0 || ult[1] > H) {
        continue;
      }
      x.globalAlpha = tapado ? 0.45 : 1;
      x.font = `700 ${letra}px "Barlow Condensed", system-ui, sans-serif`;
      const alto = letra * 1.75;
      const ancho = x.measureText(nombre(p.g)).width + alto + 16;
      const cx = Math.max(ancho / 2 + 4, Math.min(W - ancho / 2 - 4, ult[0]));
      let y = ult[1] - (letra < 19 ? 34 : 46);
      while (puestos.some((o) => Math.abs(o[0] - cx) < (o[2] + ancho) / 2 + 4 && Math.abs(o[1] - y) < alto + 4)) {
        y -= alto + 4;
      }
      puestos.push([cx, y, ancho]);
      x.lineWidth = 2;
      x.beginPath();
      x.moveTo(ult[0], y);
      x.lineTo(ult[0], ult[1] - 8);
      x.stroke();
      x.beginPath();
      x.roundRect(cx - ancho / 2, y - alto / 2, ancho, alto, [8, 0, 8, 0]);
      x.fillStyle = 'rgba(11, 11, 15, 0.88)';
      x.fill();
      x.stroke();
      x.fillStyle = '#fff';
      x.textAlign = 'left';
      x.textBaseline = 'middle';
      x.drawImage(caras.get(p), cx - ancho / 2 + 3, y - alto / 2 + 2, alto - 4, alto - 4);
      x.fillText(nombre(p.g), cx - ancho / 2 + alto + 5, y + 1);
    }
    x.globalAlpha = 1;
    /* La cuenta de la salida. */
    if (t < 900) {
      const cuenta = t < 0 ? String(Math.min(3, Math.ceil(-t / 1000))) : 'GO';
      x.font = `italic 800 ${Math.min(W, H) * 0.26}px "Barlow Condensed", system-ui, sans-serif`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.shadowColor = '#00ffb3';
      x.shadowBlur = 24 * dpr;
      x.fillStyle = '#fff';
      x.fillText(cuenta, W / 2, H * 0.42);
      x.shadowBlur = 0;
    }
  }

  function pintaDatos(o) {
    const lider = o[0].p;
    const n = lider.g.lapStart.filter((v) => v <= t).length;
    const todos = o.every((f) => f.meta || f.fuera);
    ponTexto(vuelta, todos ? T('final') : T('vuelta', Math.max(1, Math.min(d.laps, n)), d.laps));
    o.forEach((f, i) => {
      const v = filas[i];
      if (v.p !== f.p) {
        v.p = f.p;
        v.color.style.background = f.p.g.color;
      }
      ponTexto(v.n, nombre(f.p.g));
      if (v.cara.firstChild !== caras.get(f.p)) {
        v.cara.replaceChildren(caras.get(f.p));
      }
      let txt = `+${(f.dif / 1000).toFixed(1)}`;
      if (f.fuera) {
        txt = T('fuera');
      } else if (i === 0) {
        txt = f.meta ? segundos(f.p.fin) : (t < 0 ? '' : T('lider'));
      } else if (f.meta) {
        txt = `+${segundos(f.dif)}`;
      } else if (t < 1000) {
        txt = '';
      }
      ponTexto(v.v, txt);
      v.f.classList.toggle('uno', i === 0);
      v.f.setAttribute('aria-pressed', String(foco === f.p));
    });
    ponTexto(tiempo, `${t < 0 ? `−${reloj(-t + 999)}` : reloj(t)} / ${reloj(c.fin)}`);
    hecho.style.width = enLinea(t);
    bola.style.left = enLinea(t);
    linea.setAttribute('aria-valuenow', String(Math.max(0, Math.round(t / 1000))));
    linea.setAttribute('aria-valuetext', reloj(t));
  }

  /* Qué cámara toca en `ms`: cuál es, si va detrás de alguien, y dónde está y a dónde mira. */
  function planoEn(ms) {
    const k = Math.min(c.m - 1, Math.max(0, Math.round((ms - ANTES) / PASO_CAM)));
    if (presenta >= 0) {
      return { q: 0, cam: CAMARAS[0] };
    }
    if (foco && !foco.solo) {
      foco.solo = soloPara(c, foco, d.libre);
    }
    let q = fija >= 0 ? fija : (foco ? foco.solo.auto : c.auto)[k];
    if (q >= CAMARAS.length) {
      const sigue = foco;
      q = CAMARAS.length + drones.indexOf(sigue);
      return { q, sigue, cam: detrasDe(sigue, ms, d.libre) };
    }
    return { q, cam: foco ? girada(CAMARAS[q], foco.solo, ms) : CAMARAS[q] };
  }

  /*
   * Un fotograma. Devuelve la cámara de main.js (camOverride) y el instante
   * en el que hay que poner a los pilotos.
   */
  function fotograma(ms) {
    const dt = antes == null ? 0 : Math.min(100, ms - antes);
    antes = ms;
    if (presenta >= 0) {
      presenta += dt;
      if (presenta >= PRESENTACION_MS) {
        empieza();
      }
    } else if (!parado) {
      t = Math.min(c.fin, t + dt * vel);
      if (t >= c.fin) {
        para('fin');
      }
      /* Los pitidos de la salida, solo a velocidad normal. */
      const n = t < 0 ? Math.min(3, Math.ceil(-t / 1000)) : 0;
      if (vel === 1 && n !== dicho && t < 400) {
        d.tono(n);
      }
      dicho = n;
    }
    const { q, sigue, cam } = planoEn(t);
    ahora = q;
    /* De pie, el teléfono ve menos a los lados: se abre el plano. */
    const base = sigue ? FOV_DETRAS : (cam.fov || FOV);
    const fov = Math.max(base, Math.min(96, (Math.atan((Math.tan((base * Math.PI) / 360) * 1.18) / (W / H)) * 360) / Math.PI));
    const o = clasifica(c, t);
    pintaDatos(o);
    pintaMapa(o);
    pintaCapa(o, cam, fov, sigue);
    /* De pie, el modo va en su línea, encima del sitio. */
    let modo = T('auto');
    if (sigue) {
      modo = T('dron', q - CAMARAS.length + 1);
    } else if (fija >= 0) {
      modo = W > 620 ? String(q + 1) : `${T('camara')} ${q + 1}`;
    }
    ponTexto(cualModo, W > 620 ? `${modo} · ` : modo);
    ponTexto(cualSitio, sigue ? nombre(sigue.g) : T(CAMARAS[q].id));
    return { t, cam: [...cam.pos, ...cam.mira, 0, fov, 0] };
  }

  return {
    fotograma,
    mando,
    cierra,
    pack: d.pack,
    /* Para los tests y las capturas. */
    ve(ms) { empieza(); ve(ms); },
    para,
    /* Qué tal va la cámara de detrás en toda la carrera: cuánto ve a su dron, a qué distancia y lo más empinada que se pone y el mayor giro en 50 ms. */
    detras: () => drones.map((p) => {
      let ve1 = 0;
      let n = 0;
      let cerca = Infinity;
      let picado = 0;
      let tiron = 0;
      let otro = null;
      for (let ms = ANTES; ms < p.fin; ms += 50) {
        const cam = ejes(detrasDe(p, ms, d.libre));
        const s = sitioEn(p, ms);
        ve1 += d.libre(cam.de[0], cam.de[1], cam.de[2], s[0], s[1], s[2]) ? 1 : 0;
        n += 1;
        cerca = Math.min(cerca, Math.hypot(...cam.de.map((v, i) => v - s[i])) / K);
        picado = Math.max(picado, Math.abs(cam.f[1]));
        if (otro) {
          const giro = (Math.acos(Math.min(1, cam.f.reduce((q, v, i) => q + v * otro[i], 0))) * 180) / Math.PI;
          tiron = Math.max(tiron, giro);
        }
        otro = cam.f;
      }
      return { ve: ve1 / n, cerca, picado, tiron };
    }),
    /* Lo mismo siguiendo a alguien en automático: cuánto se le ve, lo que se aparta del centro (1: el borde) y los cortes por minuto. */
    siguiendo: () => drones.map((p) => {
      const era = [fija, foco];
      [fija, foco] = [-1, p];
      let visto = 0;
      let n = 0;
      let aparta = 0;
      let cortes = 0;
      let otra = null;
      for (let ms = 0; ms < p.fin; ms += 50) {
        const plano = planoEn(ms);
        const cam = ejes(plano.cam);
        const s = sitioEn(p, ms);
        const v = s.slice(0, 3).map((x, i) => x - cam.de[i]);
        const l = Math.hypot(...v);
        visto += d.libre(...cam.de, s[0], s[1], s[2]) ? 1 : 0;
        aparta = Math.max(aparta, plano.sigue ? 0 : (Math.acos(Math.min(1, v.reduce((a, x, i) => a + (x / l) * cam.f[i], 0))) * 360) / Math.PI / plano.cam.fov);
        cortes += otra != null && otra !== plano.q ? 1 : 0;
        otra = plano.q;
        n += 1;
      }
      [fija, foco] = era;
      return { visto: visto / n, aparta, cortes: (cortes * 60000) / p.fin };
    }),
    estado: () => ({
      t, parado: Boolean(parado), vel, fija, limpia, foco: foco && nombre(foco.g), camara: CAMARAS[ahora] ? CAMARAS[ahora].id : `dron${ahora - CAMARAS.length + 1}`, presenta: presenta >= 0, fin: c.fin,
      orden: clasifica(c, t).map((f) => ({ nombre: nombre(f.p.g), dif: Math.round(f.dif), meta: f.meta, fuera: f.fuera })),
      planos: [...c.auto].reduce((r, q, k) => (k && q === c.auto[k - 1] ? r : [...r, [ANTES + k * PASO_CAM, CAMARAS[q].id]]), []),
      aCiegas: [...c.auto].filter((q, k) => !c.ve[q][k]).length / c.m,
    }),
  };
}

function ponTexto(e, s) {
  if (e.textContent !== s) {
    e.textContent = s;
  }
}

/* ------------------------------------------------------------------ */
/* La presentación                                                     */
/* ------------------------------------------------------------------ */

/* Las fotos son las de la web, y se le piden a la web: aquí no se guardan. */
const FOTO = 'https://minidronechampionship.com/api/avatar?f=';

/* La cara de cada piloto en redondo, con el borde de su color: la foto, o su inicial mientras llega o si no tiene. */
function pintaCara(f, color) {
  const L = 96;
  const lienzo = el('canvas', 'mdc-tv-cara');
  lienzo.dataset.de = f.nombre;
  lienzo.width = L;
  lienzo.height = L;
  const x = lienzo.getContext('2d');
  const pinta = (img) => {
    x.clearRect(0, 0, L, L);
    x.save();
    x.beginPath();
    x.arc(L / 2, L / 2, L / 2 - 3, 0, 7);
    x.fillStyle = '#0b0b0f';
    x.fill();
    x.clip();
    if (img) {
      const e = L / Math.min(img.naturalWidth, img.naturalHeight);
      const w = img.naturalWidth * e;
      const h = img.naturalHeight * e;
      x.drawImage(img, (L - w) / 2, (L - h) / 2, w, h);
    } else {
      x.fillStyle = color;
      x.font = 'italic 800 62px "Barlow Condensed", system-ui, sans-serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(f.nombre[0].toUpperCase(), L / 2 - 2, L / 2 + 4);
    }
    x.restore();
    x.lineWidth = 6;
    x.strokeStyle = color;
    x.beginPath();
    x.arc(L / 2, L / 2, L / 2 - 3, 0, 7);
    x.stroke();
  };
  pinta(null);
  if (f.foto) {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.onload = () => pinta(img);
    img.src = FOTO + encodeURIComponent(f.foto);
  }
  return lienzo;
}

function pintaPresentacion(d, c, ficha) {
  const intro = el('div', 'mdc-tv-intro');
  intro.append(el('h2', '', d.titulo), el('p', 'mdc-tv-prueba', `${d.prueba} · ${T('vueltas', d.laps)}`));
  const cartas = el('div', 'mdc-tv-cartas');
  /* La mejor vuelta de cada uno en las mangas anteriores: nada de esta. */
  const mejores = new Map();
  for (const h of d.antes) {
    for (const s of h.seats) {
      for (const l of s.laps || []) {
        if (!l.skip && !(mejores.get(s.pilot) <= l.ms)) {
          mejores.set(s.pilot, l.ms);
        }
      }
    }
  }
  const puesto = (id) => 1 + [...mejores.values()].filter((v) => v < mejores.get(id)).length;
  for (const { g } of [...c.pilotos].sort((a, b) => a.g.seat - b.g.seat)) {
    const f = ficha(g);
    const carta = el('div', 'mdc-tv-carta');
    carta.style.setProperty('--piloto', g.color);
    const foto = el('div', 'mdc-tv-foto');
    foto.append(el('b', '', f.nombre[0].toUpperCase()));
    if (f.foto) {
      const img = new Image();
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.onload = () => { foto.replaceChildren(img); };
      img.src = FOTO + encodeURIComponent(f.foto);
    }
    const quien = el('div', 'mdc-tv-quien');
    const nom = el('div');
    nom.append(el('h3', '', f.nombre), el('p', '', T(`asiento${g.seat}`)));
    const dron = new Image();
    dron.alt = '';
    dron.src = new URL(`whoop-${g.seat}.webp`, d.base).href;
    quien.append(nom, dron);
    const datos = el('dl');
    const dato = (k, v) => datos.append(el('dt', '', k), el('dd', '', v));
    if (f.pos) {
      dato(T('temporada'), T('puntos', ordinal(f.pos), f.puntos));
    }
    if (mejores.has(g.pilot)) {
      dato(T('mejorVuelta'), `${segundos(mejores.get(g.pilot))} s · ${ordinal(puesto(g.pilot), true)}`);
    }
    if (f.mejor) {
      const { puesto: p, rondas } = f.mejor;
      const ronda = currentLanguage() === 'en' ? rondas[0] : ordinal(rondas[0], true);
      dato('2026', p === 1 ? T('gano', ronda) : (rondas.length === 2 ? T('puestoEnDos', ordinal(p)) : T('puestoEn', ordinal(p), ronda)));
    }
    carta.append(foto, quien, datos);
    cartas.append(carta);
  }
  intro.append(cartas, el('p', 'mdc-tv-salta', T('salta')));
  return intro;
}
