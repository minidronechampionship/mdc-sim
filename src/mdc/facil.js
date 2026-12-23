/*
 * facil.js: el modo fácil con los mandos de las gafas VR, para quien se las
 * pone por primera vez y no sabe qué es un acelerador ni unos rates.
 *
 * Va entre los mandos (src/xr/xrsticks.js) y la entrada del simulador, así que
 * ni la física ni los ajustes del piloto se tocan: al apagarlo, o con una
 * emisora, todo es como lo tenía.
 *
 *   - Angle siempre, y la cámara casi recta (main.js pregunta `activo`).
 *   - La que mueve pide velocidad, con un tope bajo, y al soltarla el dron frena
 *     (en Angle solo se nivelaría, y seguiría deslizándose). La inclinación que
 *     hace falta se busca en la curva de rates del piloto, tenga la que tenga.
 *   - El acelerador no se ve: arriba sube, abajo baja y al soltar se queda a esa
 *     altura. Es un piloto automático de velocidad vertical sobre el
 *     acelerador de siempre.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */
import { angleRateDeg } from '../fc/ratescurve.js';
import { normaliseRates, rateAxis } from '../../configs/rates.js';
import { stickSideOf } from '../input/stickmode.js';
import { currentLanguage } from '../i18n/i18n.js';
import { MDC_EDITION } from '../steam/edition.js';

export const FACIL = {
  hay: MDC_EDITION,
  camara: 10,        // grados
  inclina: 30,       // tope de inclinación, grados
  angulo: 60,        // el de Betaflight a tope de palanca (angle_limit)
  giro: 150,         // guiñada a tope, grados por segundo
  sube: 1.6,         // m/s
  baja: 1.3,
  corre: 6,          // m/s a tope de palanca
  empuje: 11,        // grados de inclinación por cada m/s que falte o sobre
  despega: 0.25,     // cuánto hay que subir la palanca para salir del suelo
};

const PASOS = 64;
/* Para cada fracción de `tope`, la palanca que la da en la curva de estos rates. */
function inversa(rates, eje, tope) {
  const r = normaliseRates(rates);
  const a = rateAxis(r, eje);
  const max = tope(angleRateDeg(r.type, a, 1));
  const out = [];
  for (let i = 0; i <= PASOS; i += 1) {
    let lo = 0;
    let hi = 1;
    for (let k = 0; k < 14; k += 1) {
      const m = (lo + hi) / 2;
      if (angleRateDeg(r.type, a, m) < max * (i / PASOS)) { lo = m; } else { hi = m; }
    }
    out.push(hi);
  }
  out[0] = 0;
  return out;
}
function lee(tabla, v) {
  const x = Math.min(1, Math.abs(v)) * PASOS;
  const i = Math.min(PASOS - 1, Math.floor(x));
  return Math.sign(v) * (tabla[i] + (tabla[i + 1] - tabla[i]) * (x - i));
}
/* Fina cerca del centro y sin escalón. */
const suave = (v) => v * (0.45 + 0.55 * Math.abs(v));

/*
 * `nave()`: { vuela, posado, sube, avanza e izquierda (m/s, según mira el dron), nivel (1 derecho, 0 de canto), estable (acelerador que la aguanta, 0 a 1) }.
 */
export function creaFacil(nave) {
  let tablas = null;
  let de = '';
  let suma = 0;
  const f = {
    activo: false,
    /* Los rates del piloto: al encenderse y cada vez que se guardan ajustes. */
    rates(r) {
      const texto = JSON.stringify(r);
      if (texto === de) { return; }
      de = texto;
      const incl = (max) => max * (FACIL.inclina / FACIL.angulo);
      tablas = {
        roll: inversa(r, 'roll', incl),
        pitch: inversa(r, 'pitch', incl),
        yaw: inversa(r, 'yaw', (max) => Math.min(max, FACIL.giro)),
      };
    },
    /* Los mandos, con el modo por delante. */
    sobre(mandos) {
      let reposo = 0;
      return {
        ...mandos,
        /* Recolocada en el suelo: nada del choque puede quedar puesto. */
        reset() { suma = 0; mandos.reset(); },
        setRestThrottle(v) { reposo = v; mandos.setRestThrottle(v); },
        sample(dtMs) {
          if (!f.activo || !tablas) {
            suma = 0;
            return mandos.sample(dtMs);
          }
          mandos.setRestThrottle(0.5);              // la palanca entera, y no solo la mitad de arriba
          const s = mandos.sample(dtMs);
          mandos.setRestThrottle(reposo);
          return {
            roll: lee(tablas.roll, inclina(s.roll, 'izquierda')),
            pitch: lee(tablas.pitch, inclina(s.pitch, 'avanza')),
            yaw: lee(tablas.yaw, suave(s.yaw)),
            throttle: altura(s.throttle * 2 - 1, dtMs),
          };
        },
      };
    },
  };
  /* Los dos ejes son negativos hacia donde se avanza: adelante y a la izquierda. */
  function inclina(palanca, eje) {
    const n = nave();
    if (!n || !n.vuela || n.posado) {
      return 0;
    }
    return Math.max(-1, Math.min(1, (suave(palanca) * FACIL.corre + n[eje]) * FACIL.empuje / FACIL.inclina));
  }
  function altura(palanca, dtMs) {
    const n = nave();
    if (!n || !n.vuela) {
      suma = 0;
      return 0;
    }
    if (n.posado) {
      suma = 0;
      return palanca > FACIL.despega ? Math.max(0.4, n.estable + 0.15) : 0;
    }
    const p = suave(palanca);
    const falta = p * (p > 0 ? FACIL.sube : FACIL.baja) - n.sube;
    const dt = Math.min(50, dtMs || 0) / 1000;
    suma = Math.max(-0.3, Math.min(0.3, suma + falta * 0.12 * dt));
    /* Inclinado empuja menos hacia arriba. */
    const aguanta = n.estable / Math.max(0.6, n.nivel);
    return Math.max(0, Math.min(1, aguanta + falta * 0.1 + suma));
  }
  return f;
}

const AVISO = {
  ca: (sube, va) => `Palanca ${sube} amunt per enlairar-te; amb la ${va} et mous.\nSi les deixes anar, s'atura. Busca la porta verda.`,
  es: (sube, va) => `Palanca ${sube} arriba para despegar; con la ${va} te mueves.\nSi las sueltas, se para. Busca la puerta verde.`,
  en: (sube, va) => `Push the ${sube} stick up to take off; the ${va} one moves you.\nLet go and it stops. Look for the green gate.`,
};
const LADO = { ca: { left: 'esquerra', right: 'dreta' }, es: { left: 'izquierda', right: 'derecha' }, en: { left: 'left', right: 'right' } };
/* Lo que se lee posado en los pads, antes de salir. */
export function avisoFacil(modo) {
  const l = AVISO[currentLanguage()] ? currentLanguage() : 'en';
  return AVISO[l](LADO[l][stickSideOf(modo, 'throttle')], LADO[l][stickSideOf(modo, 'roll')]);
}
