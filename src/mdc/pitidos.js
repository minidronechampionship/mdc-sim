/*
 * pitidos.js: la señal de salida de una ronda. Tres pitidos cortos (3, 2, 1)
 * y uno largo y más agudo en el GO, con el mismo reloj que mueve a los
 * fantasmas y escribe la cuenta. En solo no suena: allí no hay salida, el
 * reloj arranca al cruzar la puerta.
 *
 * Los tonos se generan aquí, sin archivos. Cada uno lleva su propio
 * oscilador, y no el de los demás efectos, porque el golpe del despegue
 * cortaría el del GO. Los gobiernan «Sonido», «Volumen» y «Efectos».
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */

export const SALIDA_CORTO = { hz: 740, dura: 0.16 };
export const SALIDA_LARGO = { hz: 1110, dura: 0.75 };
const FUERZA = 0.5;
/* Si el GO llega tarde (la pestaña estaba parada), mejor callar que darlo mal. */
const TARDE_MS = 400;

/* Un tono en el bus de efectos. */
export function salidaTono(audio, { hz, dura }) {
  const { ctx, cueBus } = audio;
  const fx = audio.mix.effects;
  if (!ctx || !cueBus || !audio.enabled || !(fx > 0)) {
    return;
  }
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.value = hz;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(FUERZA * fx, t + 0.012);
  g.gain.setValueAtTime(FUERZA * fx, t + dura * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  osc.connect(g);
  g.connect(cueBus);
  osc.onended = () => { osc.disconnect(); g.disconnect(); };
  osc.start(t);
  osc.stop(t + dura + 0.02);
  audio.duckFlight(t, 0.4, dura);
  audio.music.duckNow(t, 0.35, dura);
}

/* Cada fotograma: `reloj` es el de la ronda ({ goMs }) y `t`, los ms desde
 * el GO (negativos en la cuenta). Cada número suena una vez. */
export function salidaFrame(audio, reloj, t) {
  if (reloj.goMs == null || reloj.dicho === 0) {
    return;
  }
  const n = t < 0 ? Math.min(3, Math.ceil(-t / 1000)) : 0;
  if (n === reloj.dicho) {
    return;
  }
  reloj.dicho = n;
  if (n > 0) {
    salidaTono(audio, SALIDA_CORTO);
  } else if (t < TARDE_MS) {
    salidaTono(audio, SALIDA_LARGO);
  }
}
