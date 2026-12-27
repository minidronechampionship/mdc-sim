/*
 * mdc.js: lo que la edición MDC (Mini Drone Championship) cambia en los
 * menús, en un solo sitio y en un fichero propio, para que las versiones
 * nuevas de WebFPV se fusionen sin pelear con nuestros cambios.
 *
 * Fuera de la edición MDC no hace nada: mdcItems devuelve las filas tal cual.
 *
 * Cómo se engancha: ui.js pasa todas las filas de todas las pantallas por
 * items() -> stampIds(mdcItems(this.buildItems(), this.screen, this), ...).
 * Quitar una fila de aquí la quita del título, de la pausa y de cualquier otra
 * pantalla.
 *
 * This file is part of the MDC edition of WebFPV.
 *
 * It is free software: you can redistribute it and/or modify it under the
 * terms of the GNU General Public License as published by the Free Software
 * Foundation, either version 3 of the License, or (at your option) any later
 * version. It is distributed in the hope that it will be useful, but WITHOUT
 * ANY WARRANTY, without even the implied warranty of MERCHANTABILITY or
 * FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License for
 * more details: <https://www.gnu.org/licenses/>.
 */

import { MDC_EDITION } from '../steam/edition.js';
import { MDC_SOURCE, WEBFPV_SOURCE, versionLine } from './version.js';
import { currentLanguage } from '../i18n/i18n.js';
import { novedadesTexto } from './novedades.js';
import { estelaFila } from './estela.js';
import { eventoFila } from './eventos-menu.js';
import { rondaSoloVueltas } from './rondas.js';

export { MDC_EDITION };

/*
 * Filas que la edición MDC no enseña, por su `action`:
 * - lo online: salas (Fly together), el board (Maps and Tracks, tiempos,
 *   publicar la vuelta), Patreon y socios;
 * - salir del circuito de la MDC: elegir pista, la siguiente pista, la
 *   puerta de modos (cinco pulgadas, freestyle, constructor) y volver al
 *   constructor;
 * - informar de un fallo, que va al board de WebFPV.
 */
export const MDC_HIDDEN_ACTIONS = new Set([
  'rooms', 'room-back',
  'leaderboard', 'seat-board', 'card-board', 'autopost', 'postrun', 'posttime', 'publishcourse',
  'support', 'partners',
  'courses', 'next-track', 'mode-gate',
  // el constructor (el circuito de la MDC se abre como si viniera de él)
  'editown', 'trackbuilder', 'mapbuilder',
  // informar de un fallo va al board de WebFPV
  'reportbug',
  // «Cómo volar» es ahora la carrera de piloto de WebFPV (lecciones en sus
  // mapas). La ayuda de los mandos sigue en Configuración (stickhelp).
  'howto',
  // «Sensación de vuelo»: la opinión sobre el ajuste va al board de WebFPV
  'feel',
]);

/* Y las que no tienen `action`, por su nombre en inglés: «Support prompts» enciende unos avisos de donativos que aquí no salen
 * nunca (mdcAction, 'support-prompt'). */
const MDC_HIDDEN_LABELS = new Set(['Support prompts']);

/*
 * WebFPV, la versión completa: una fila fija en el título y en la pausa,
 * justo antes de «‹ Mini Drone Championship» (o al final si no se vino de la
 * web). Abre webfpv.org en otra pestaña: allí están los demás circuitos, las
 * salas online, los minijuegos y el constructor.
 */
export const WEBFPV_URL = 'https://webfpv.org/sim/';
const WEBFPV_SCREENS = new Set(['title', 'paused']);
const WEBFPV_ROW = Object.freeze({
  label: 'WebFPV, la versión completa',
  action: 'mdc-webfpv',
  note: 'El simulador original de Mathew Harvey, gratis: más circuitos, salas online con otros pilotos, minijuegos y el constructor. Se abre en otra pestaña.',
});
/* La misma fila con el simulador en catalán (1.0.3). */
const WEBFPV_ROW_CA = Object.freeze({
  label: 'WebFPV, la versió completa',
  action: 'mdc-webfpv',
  note: "El simulador original d'en Mathew Harvey, gratis: més circuits, sales en línia amb altres pilots, minijocs i el constructor. S'obre en una altra pestanya.",
});

/* El único aparato de la edición. */
export const MDC_CRAFT = 'whoop65';

export function mdcItems(rows, screen, ui) {
  if (!MDC_EDITION || !Array.isArray(rows)) {
    return rows;
  }
  watchHelps();
  if (gafas.dentro) {
    if (gafas.pregunta) {
      return filasPregunta();
    }
    fotoAjustes(screen);
  }
  const out = rows.filter((r) => !(r && (MDC_HIDDEN_ACTIONS.has(r.action) || MDC_HIDDEN_LABELS.has(r.label) || (gafas.dentro && FUERA_DE_GAFAS.has(r.action)))))
    /* Un apartado que se ha quedado sin filas. */
    .filter((r, i, all) => !(gafas.dentro && r && r.section && (!all[i + 1] || all[i + 1].section)));
  if (screen === 'vr' && gafas.ui) {
    const s = gafas.ui.settings;
    /* Dentro, sin «Web»: al dar la vuelta a la lista cerraba las gafas. Para eso está «Salir de VR». */
    const modo = out.find((r) => r && r.label === 'View mode');
    if (gafas.dentro && modo) {
      modo.options = modo.options.filter((o) => o.value !== 'web');
      const n = modo.options.length;
      modo.adjust = (d) => { s.vrMode = modo.options[(modo.options.findIndex((o) => o.value === s.vrMode) + d + n) % n].value; };
    }
    const at = out.findIndex((r) => r && r.label === 'Fly with the VR controllers');
    if (at >= 0 && s.vrSticks) {
      const t = FACIL_VR[currentLanguage()] || FACIL_VR.en;
      const pon = (v) => { s.vrFacil = v; };
      out.splice(at + 1, 0, {
        label: t.label, note: s.vrFacil ? t.on : t.off, sw: true, on: s.vrFacil, value: s.vrFacil ? 'On' : 'Off', current: s.vrFacil,
        adjust: (d) => pon(d > 0), flip: () => pon(!s.vrFacil),
      });
    }
  }
  /* La estela de los fantasmas (estela.js), donde se eligen los fantasmas:
   * detrás de las filas «Ghost» y «Rondas» de la tarjeta de salida y de la
   * pausa, y en la pantalla de rondas. */
  if (screen === 'launch' || screen === 'paused') {
    let at = -1;
    out.forEach((r, i) => {
      if (r && (r.action === 'rounds' || (r.label === 'Ghost' && r.adjust))) {
        at = i;
      }
    });
    if (at >= 0) {
      out.splice(at + 1, 0, estelaFila(screen));
    }
  } else if (screen === 'rounds' && out.length > 1) {
    out.splice(out.length - 1, 0, estelaFila(screen));
  }
  /* «Ver retransmisión» solo donde la hay: unas rondas de solo tiempos de
   * vuelta (las pruebas sin directo) no tienen lecturas, mapa ni cámaras. */
  if (screen === 'rounds' && rondaSoloVueltas()) {
    for (let i = out.length - 1; i >= 0; i -= 1) {
      if (out[i] && typeof out[i].action === 'string' && out[i].action.startsWith('rounds-tele:')) {
        out.splice(i, 1);
      }
    }
  }
  /* «Novedades», encima de «Acerca de». Dentro de las gafas no: es una página para leer. */
  if (screen === 'title' && !gafas.dentro) {
    const at = out.findIndex((r) => r && r.action === 'credits');
    if (at >= 0) {
      out.splice(at, 0, { label: novedadesTexto('titulo'), action: 'novedades', note: novedadesTexto('nota') });
    }
  }
  /* La prueba del campeonato que se vuela (eventos-menu.js): en el título,
   * detrás de «Volar», o de «Primer vuelo», que es la misma fila para quien
   * aún no ha volado. Dentro de las gafas no: cambiar de prueba rehace la
   * sala, y con unas gafas abiertas eso no vuelve (syncWorld en main.js). */
  if (screen === 'title' && !gafas.dentro) {
    const fila = eventoFila(ui);
    if (fila) {
      let at = out.findIndex((r) => r && (r.action === 'fly' || r.action === 'firstflight'));
      if (at < 0) {
        at = out.findIndex((r) => r && r.primary);
      }
      out.splice(at < 0 ? out.length : at + 1, 0, fila);
    }
  }
  if (WEBFPV_SCREENS.has(screen)) {
    /* La salida a la web (?back=, fila host-back) va la última, después de
     * «WebFPV, la versión completa», y mdc.css la separa del resto: es la
     * puerta de salida y se tiene que notar. */
    const at = out.findIndex((r) => r && r.action === 'host-back');
    const exit = at < 0 ? null : out.splice(at, 1)[0];
    out.push(gafas.dentro
      ? { ...(SAL_VR[currentLanguage()] || SAL_VR.en), action: 'mdc-sal-vr' }
      : { ...(currentLanguage() === 'ca' ? WEBFPV_ROW_CA : WEBFPV_ROW) });
    if (exit) {
      out.push(exit);
    }
  }
  return out;
}

/*
 * LAS GAFAS VR. En el título y en la pausa, un botón pequeño para entrar. Dentro,
 * el menú es src/mdc/gafas-menu.js: se quitan las filas que llevan a pantallas
 * que solo existen en el navegador y se añade «Salir de VR».
 */
const gafas = { dentro: false, hay: false };

/*
 * DOS PUERTAS A LA VR. El modo de las opciones (Web, FPV, FPV 3D, VR) dice qué
 * pasa al volar. El botón «VR», y llegar de la maqueta de la web, la abren en
 * ese momento, en modo VR, y solo para esa vez: al salir vuelve el modo de las
 * opciones, y el prestado no se guarda nunca, ni si se cierra la página con las
 * gafas puestas. Si dentro se elige otro modo, ese sí se queda.
 */
let modoDeAntes = null;
export function mdcUnaVez(s) {
  modoDeAntes = modoDeAntes || s.vrMode;
  s.vrMode = 'vr';
}
/* true: se ha acabado una de esas veces, y hay que guardar con qué modo se queda. */
export function mdcAcabaLaVez(s) {
  const antes = modoDeAntes;
  modoDeAntes = null;
  if (antes && s.vrMode === 'vr') {
    s.vrMode = antes;
  }
  return Boolean(antes);
}
export function mdcParaGuardar(s) {
  return modoDeAntes && s.vrMode === 'vr' ? { ...s, vrMode: modoDeAntes } : s;
}

/*
 * TELÉFONOS. Un teléfono Android vuela en su pantalla y también en VR, metido en
 * unas gafas de cartón (Cardboard), y Chrome dice que hay gafas las tenga o no.
 * Ahí el modo elegido en las opciones de VR vale para la visita, y al volver a
 * cargar se empieza siempre en la pantalla (src/main.js). Unas gafas de verdad también son
 * Android (Quest, Pico, Android XR): si se nombran como tales, o si no se sabe
 * qué es, recuerdan el modo como siempre.
 */
export async function mdcTelefono(nav = navigator) {
  const ua = nav.userAgent || '';
  const d = nav.userAgentData;
  if (/OculusBrowser|Quest|Pico|Wolvic|\b[VX]R\b/i.test(ua)) {
    return false;
  }
  if (!/Android/i.test(ua) && !(d && d.platform === 'Android')) {
    return false;
  }
  try {
    const { formFactors = [] } = await d.getHighEntropyValues(['formFactors']);
    if (formFactors.includes('XR')) {
      return false;
    }
    if (formFactors.includes('Mobile') || formFactors.includes('Tablet')) {
      return true;
    }
  } catch (e) {
    /* Un navegador que no lo dice: por el nombre. */
  }
  return d ? d.mobile === true : /\bMobile\b/.test(ua);
}
const FUERA_DE_GAFAS = new Set([
  'credits', 'mdc-webfpv', 'setname', 'choosepad', 'calibrate', 'calibrate-check', 'stickhelp',
  'fc', 'tune-share', 'tune-load', 'downloadflightlog',
  'rounds',  /* la pantalla de rondas (ui.js) no está entre las que dibujan las gafas */
]);
/* El modo fácil: facil.js. */
const FACIL_VR = {
  ca: {
    label: 'Mode fàcil amb els comandaments VR',
    on: "Encès: per volar sense saber-ne. Una palanca puja i baja, l'altra et mou, i en deixar-les anar el dron s'atura i es queda a l'alçada. Si xoques, torna a començar sol. Amb una emissora no canvia res.",
    off: "Apagat: les palanques són les d'una emissora, amb els teus rates, la teva càmera i el teu mode de vol.",
  },
  es: {
    label: 'Modo fácil con los mandos VR',
    on: 'Encendido: para volar sin saber. Una palanca sube y baja, la otra te mueve, y al soltarlas el dron se para y se queda a esa altura. Si chocas, vuelve a empezar solo. Con una emisora no cambia nada.',
    off: 'Apagado: las palancas son las de una emisora, con tus rates, tu cámara y tu modo de vuelo.',
  },
  en: {
    label: 'Easy mode with the VR controllers',
    on: 'On: fly without knowing how. One stick goes up and down, the other moves you, and when you let go the quad stops and holds its height. After a crash it starts again by itself. With a radio nothing changes.',
    off: 'Off: the sticks are a radio, with your rates, your camera and your flight mode.',
  },
};
const SAL_VR = {
  ca: { label: 'Sortir de VR', note: 'Et treu de les ulleres i torna a la finestra del navegador.' },
  es: { label: 'Salir de VR', note: 'Te saca de las gafas y vuelve a la ventana del navegador.' },
  en: { label: 'Exit VR', note: 'Leaves the headset, back to the browser window.' },
};
/* El único botón: pequeño, en la barra de abajo, junto a «Volar». En un teléfono
 * el navegador también dice que hay VR, y arriba tapaba el logo. */
const VISOR = '<svg viewBox="0 0 32 20" width="26" height="16" aria-hidden="true"><path d="M5 2h22a3 3 0 0 1 3 3v9a4 4 0 0 1-4 4h-4.2a4 4 0 0 1-3-1.4l-1.5-1.7a1.7 1.7 0 0 0-2.6 0l-1.5 1.7a4 4 0 0 1-3 1.4H6a4 4 0 0 1-4-4V5a3 3 0 0 1 3-3z" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>VR';
const ENTRA_VR = { ca: 'Entrar en VR', es: 'Entrar en VR', en: 'Enter VR' };

/*
 * GRÁFICOS CAMBIADOS DENTRO DE LAS GAFAS. La sala solo se rehace al volver a
 * cargar, y nadie sabía si el cambio había entrado o no. Al salir de
 * Configuración se pregunta: aplicarlos ahora o dejarlos como estaban.
 */
const AJUSTES = new Set(['pilot', 'advanced', 'vr']);
const REHACEN = ['graphics', 'shadowsOff', 'raceTime'];
const CON_ELLOS = [...REHACEN, 'graphicsAuto', 'graphicsAutoMeasured', 'graphicsAutoRaised', 'graphicsAutoCeiling'];
const PREGUNTA = {
  ca: {
    titulo: 'Has canviat els gràfics: cal reiniciar el simulador. Aplicar-ho ara?',
    si: 'Aplicar i reiniciar', no: 'Deixar-los com estaven',
    dentro: "Torna a la maqueta, es carrega amb els gràfics nous i hi entres sol. No cal treure't les ulleres.",
    solo: 'Es tanca la VR i es torna a construir la sala. Per tornar-hi, prem «VR».',
    nota: 'No canvia res i continues on eres.',
  },
  es: {
    titulo: 'Has cambiado los gráficos: hay que reiniciar el simulador. ¿Aplicarlo ahora?',
    si: 'Aplicar y reiniciar', no: 'Dejarlos como estaban',
    dentro: 'Vuelve a la maqueta, se carga con los gráficos nuevos y entras solo. No hace falta quitarse las gafas.',
    solo: 'Se cierra la VR y se vuelve a construir la sala. Para volver a entrar, pulsa «VR».',
    nota: 'No cambia nada y sigues donde estabas.',
  },
  en: {
    titulo: 'You changed the graphics: the simulator has to restart. Apply now?',
    si: 'Apply and restart', no: 'Keep them as they were',
    dentro: 'Back to the model, it loads with the new graphics and you go in by yourself. Keep the headset on.',
    solo: 'VR closes and the room is built again. Press “VR” to go back in.',
    nota: 'Nothing changes and you carry on where you were.',
  },
};
const pregunta = () => PREGUNTA[currentLanguage()] || PREGUNTA.en;

/* Cómo estaban al entrar en Configuración. Lo que cambie Auto por su cuenta en vuelo no pregunta nada. */
function fotoAjustes(screen) {
  if (!AJUSTES.has(screen)) {
    gafas.foto = null;
  } else if (!gafas.foto) {
    gafas.foto = Object.fromEntries(CON_ELLOS.map((k) => [k, gafas.ui.settings[k]]));
  }
}
function filasPregunta() {
  const t = pregunta();
  return [
    { label: t.si, note: window.mdcDentro ? t.dentro : t.solo, action: 'mdc-aplica', primary: true },
    { label: t.no, note: t.nota, action: 'mdc-deixa' },
  ];
}
/* true: la acción se queda aquí. */
function preguntaGraficos(action) {
  const { ui, foto } = gafas;
  if (gafas.pregunta) {
    const sigue = gafas.pregunta;
    if (action === 'mdc-aplica') {
      if (window.mdcDentro) {
        vuelveALaWeb(true);
      } else {
        gafas.pregunta = null;
        gafas.sal();
      }
      return true;
    }
    if (action !== 'mdc-deixa' && action !== 'back') {
      return true;
    }
    gafas.pregunta = null;
    if (action === 'mdc-deixa') {
      Object.assign(ui.settings, foto);
      ui.persistSettings();
      ui.onSettings(ui.settings);
      gafas.actua(sigue);
    } else {
      ui.renderMenu();                 // atrás: a Configuración otra vez
    }
    return true;
  }
  const sale = action === 'back' ? ui.screen === 'pilot' : ['resume', 'fly', 'title'].includes(action);
  if (!sale || !foto || !AJUSTES.has(ui.screen) || !gafas.espera() || !REHACEN.some((k) => ui.settings[k] !== foto[k])) {
    return false;
  }
  gafas.pregunta = action;
  ui.renderMenu();
  ui.setCursor(ui.rowOffset);
  return true;
}
/* «Atrás» y las filas pasan antes por la pregunta. */
function vigilaAjustes(ui) {
  const act = ui.act.bind(ui);
  const back = ui.back.bind(ui);
  gafas.espera = ui.gogglesWaiting;
  gafas.actua = (a) => (a === 'back' ? back() : act(a));
  ui.gogglesWaiting = () => false;
  ui.mdcPregunta = () => (gafas.pregunta ? pregunta().titulo : '');
  ui.act = (a) => ((gafas.dentro && preguntaGraficos(a)) ? undefined : act(a));
  ui.back = () => ((gafas.dentro && !ui.dropEl && preguntaGraficos('back')) ? undefined : back());
}

/* main.js cuenta aquí lo que sabe de ellas: { ui, hay, entra, sal, dentro }. */
export function mdcGafas(que) {
  if (!MDC_EDITION) {
    return;
  }
  const antes = gafas.dentro;
  Object.assign(gafas, que);
  if (que.ui) {
    vigilaAjustes(que.ui);
  }
  if (antes && !gafas.dentro) {
    gafas.pregunta = null;
  }
  if (gafas.hay && !gafas.boton) {
    whenTitle(() => {
      const volar = document.querySelector('.frame-bot .frame-primary');
      if (gafas.boton || !volar) {
        return;
      }
      gafas.boton = botonVr();
      gafas.boton.className = 'mdc-vr';
      gafas.boton.setAttribute('aria-label', gafas.boton.textContent);
      gafas.boton.title = gafas.boton.textContent;
      gafas.boton.innerHTML = VISOR;
      volar.before(gafas.boton);
    });
  }
  if (que.ui && window.__llum) {
    esperaLuz();
  }
  if (que.ui && window.mdcDentro) {
    esperaDentro();
  }
  if (antes && !gafas.dentro && window.mdcDentro?.entrando) {
    window.mdcDentro.pas.falla('el simulador no ha podido usar las gafas');
  }
  if (antes && !gafas.dentro) {
    quitaLuz();                        // fuera de las gafas, o no han querido abrirse: el título de siempre
  }
  if (gafas.ui && antes !== gafas.dentro && gafas.ui.screen !== 'flight') {
    gafas.ui.renderMenu();             // las filas de dentro y las de fuera no son las mismas
  }
}

/* `dePie`: en modo VR aunque se hubiera elegido otro; quien viene de la maqueta sigue de pie en la sala. */
function botonVr(dePie = false) {
  const b = Object.assign(document.createElement('button'), { type: 'button', className: 'mdc-entra-vr' });
  b.textContent = ENTRA_VR[currentLanguage()] || ENTRA_VR.en;
  b.addEventListener('click', () => gafas.entra(dePie));
  return b;
}

/*
 * LA LUZ (luz.js): tapa la página hasta que el circuito está listo, y entonces
 * enseña «Entrar en VR» y nada más. Dentro empieza llenándolo todo y se apaga.
 */
const luz = { pie: null, t: 0, antes: 0, fuera: 0 };
const MENU_NORMAL = { ca: 'Veure el menú normal', es: 'Ver el menú normal', en: 'Show the normal menu' };

function esperaLuz() {
  const desde = performance.now();
  const mira = setInterval(() => {
    if (!window.__llum) {
      clearInterval(mira);
    } else if (!gafas.hay || performance.now() - desde > 60000) {
      clearInterval(mira);
      quitaLuz();                      // sin gafas, o algo no va: que se vea el simulador
    } else if (gafas.lista() && gafas.ui.screen === 'title') {
      clearInterval(mira);
      luz.pie = Object.assign(document.createElement('div'), { className: 'mdc-llum-peu' });
      const normal = Object.assign(document.createElement('button'), { type: 'button', className: 'mdc-llum-menu' });
      normal.textContent = MENU_NORMAL[currentLanguage()] || MENU_NORMAL.en;
      normal.addEventListener('click', quitaLuz);
      luz.pie.append(botonVr(true), normal);
      document.body.append(luz.pie);
      document.documentElement.classList.add('mdc-llum-llesta');
    }
  }, 200);
}

function quitaLuz() {
  if (!window.__llum) {
    return;
  }
  window.__llum = null;
  document.documentElement.classList.remove('mdc-llum', 'mdc-llum-llesta');
  if (luz.pie) {
    luz.pie.remove();
  }
  const u = new URL(location.href);
  u.searchParams.delete('llum');       // recargar ya no es llegar de la maqueta
  history.replaceState(history.state, '', u);
}

/*
 * DENTRO DE LA WEB (dentro.js): cuando el circuito está listo se avisa, y se
 * queda casi parado hasta que el visitante coge la bola.
 */
function esperaDentro() {
  const d = window.mdcDentro;
  const mira = setInterval(() => {
    if (!gafas.hay || !gafas.lista() || gafas.ui.screen !== 'title') {
      return;
    }
    clearInterval(mira);
    d.para();
    d.pas.lista((k) => {
      window.__llum = { k, color: ['#ff2a3a', '#3a6bff', '#ffd23a'][k] };
      d.anda();
      d.entrando = true;
      /* Reiniciado por los gráficos: con el modo que llevaba. */
      const otra = sessionStorage.getItem('mdc.reinicia');
      sessionStorage.removeItem('mdc.reinicia');
      gafas.entra(!otra || otra === 'vr');
    });
  }, 100);
}

/* La sesión que presta la web. null: se piden unas gafas, como siempre. */
export function mdcPresta() {
  const d = window.mdcDentro;
  if (!d || !d.entrando) {
    return null;
  }
  d.entrando = false;
  return d.pas.presta();
}

/* «Salir»: la luz de la bola lo llena todo otra vez, y la web sigue desde ahí. */
function vuelveALaWeb(reinicia = false) {
  if (luz.fuera) {
    return;
  }
  if (reinicia) {
    sessionStorage.setItem('mdc.reinicia', gafas.ui.settings.vrMode);
  }
  const { pas } = window.mdcDentro;
  luz.fuera = performance.now();
  setTimeout(() => {
    const { k } = window.__llum;
    gafas.suelta();
    pas.vuelve(k, reinicia);
  }, FUERA_MS + 60);
}
const FUERA_MS = 450;

/* Segundos desde que se empezó a ver la sala. */
export const mdcLuzT = () => luz.t;

/* Lo que pregunta goggles.js en cada imagen: de qué color es la luz, cuánto
 * tapa y cuánto se ha encendido el menú. null: no hay. `viva`: se ve la sala. */
export function mdcLuz(viva) {
  if (!window.__llum || (luz.t > 4 && !luz.fuera)) {
    return null;
  }
  const ahora = performance.now();
  if (viva) {
    luz.t += Math.min(0.1, (ahora - luz.antes) / 1000);     // un tirón al empezar no se come el fundido
  }
  luz.antes = ahora;
  const c = parseInt(window.__llum.color.slice(1), 16);
  const paso = (a, b) => { const x = Math.max(0, Math.min(1, (luz.t - a) / (b - a))); return x * x * (3 - 2 * x); };
  return {
    rgb: [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((v) => (v / 255) * 0.75),
    tapa: luz.fuera ? Math.min(1, (ahora - luz.fuera) / FUERA_MS) : 1 - paso(0.3, 1.9),
    menu: paso(2.7, 3.1),
  };
}

/* En el título, en modo VR: de pie detrás de los pads, a la altura de los ojos
 * y con el suelo a nivel, justo donde deja la maqueta de la web (vr.js). `m`: un
 * metro en unidades del mundo. */
export function mdcGafasPie(camera, attract, m) {
  const f = attract && attract.fpv;
  if (!MDC_EDITION || !f) {
    return null;
  }
  const dx = f.look.x - f.eye.x;
  const dz = f.look.z - f.eye.z;
  const n = Math.hypot(dx, dz) || 1;
  const y = (attract.pies ?? attract.y) + 1.6 * m;
  camera.position.set(f.eye.x - (dx / n) * 0.9 * m, y, f.eye.z - (dz / n) * 0.9 * m);
  camera.up.set(0, 1, 0);
  camera.lookAt(camera.position.x + dx, y, camera.position.z + dz);
  return { x: camera.position.x, y, z: camera.position.z, dx: dx / n, dz: dz / n };
}

/* La fila Aircraft de la pantalla Quad: en la edición MDC solo se vuela el
 * whoop (es un campeonato de whoops), así que es una lectura y no una
 * elección, como la de un mapa de un solo quad (onlyCraftItem en ui.js).
 * Null fuera de la edición, y entonces manda la fila de WebFPV. */
export function mdcCraftItem(s, airframeById) {
  if (!MDC_EDITION || !s) {
    return null;
  }
  return {
    label: 'Aircraft',
    value: airframeById(MDC_CRAFT).name,
    note: 'Mini Drone Championship is a whoop championship, so this edition flies the whoop only. The five inch is in the full version, WebFPV.',
    action: 'noop',
  };
}

/* La salida a la web cuando el simulador se abre sin ?back= (un enlace
 * directo): en la edición MDC siempre hay salida, a la web de la MDC, con la
 * vuelta espacial (?menu&from=sim) y en el idioma del simulador. Con ?back=
 * manda lo que diga la web (HOST_BACK en ui.js). Null fuera de la edición. */
const MDC_WEB = 'https://minidronechampionship.com/';
const MDC_BACK_LABEL = {
  ca: '‹ Sortir i tornar a la web de la MDC',
  es: '‹ Salir y volver a la web de la MDC',
  en: '‹ Exit to the MDC website',
};

/* La nota de la fila de salida en el idioma del simulador (en WebFPV va
 * siempre en inglés). Null fuera de la edición o en otro idioma. */
const MDC_BACK_NOTE = {
  ca: 'Surt del simulador i torna a la web d\'on venies.',
  es: 'Sale del simulador y vuelve a la web de la que venías.',
};

export function mdcHostBackNote() {
  return MDC_EDITION ? MDC_BACK_NOTE[currentLanguage()] || null : null;
}

export function mdcHostBack() {
  if (!MDC_EDITION) {
    return null;
  }
  /* En el idioma del simulador, que ya sale del navegador si el piloto no ha
   * elegido otro. La web solo está en catalán, castellano e inglés. */
  const cur = currentLanguage();
  const lang = cur === 'ca' || cur === 'es' ? cur : 'en';
  return { url: `${MDC_WEB}?menu&from=sim&lang=${lang}`, label: MDC_BACK_LABEL[lang] };
}

/* Las acciones propias de la edición. true si la ha atendido. */
export function mdcAction(action) {
  if (!MDC_EDITION) {
    return false;
  }
  if (action === 'host-back' && window.mdcDentro && gafas.dentro) {
    if (!luz.fuera) {
      vuelveALaWeb();
    }
    return true;
  }
  if (action === 'mdc-sal-vr') {
    gafas.sal?.();
    return true;
  }
  if (action === 'mdc-webfpv') {
    window.open(WEBFPV_URL, '_blank', 'noopener');
    return true;
  }
  /* Escape en el título: en WebFPV abre las cartas (Volar solo, Freestyle,
   * Mapas, Minijuegos…). En la edición MDC el título es la raíz. */
  if (action === 'title-back') {
    return true;
  }
  /* El cuestionario «¿Cómo vuela?» y su invitación: se envían a WebFPV. */
  if (action === 'feel-report') {
    return true;
  }
  /* La ventana de donativos de WebFPV («Keep it flying!»): como los enlaces de
   * Patreon, fuera; la fila «WebFPV, la versión completa» lleva a su web. */
  if (action === 'support-prompt') {
    return true;
  }
  return false;
}

/*
 * «Acerca de» en la edición MDC. fillCredits (src/ui/credits.js) lo pinta
 * como en WebFPV; aquí, justo después:
 * - arriba, quiénes somos, la versión y la base de WebFPV (version.js);
 * - fuera los socios: «a fork that is not WebFPV has no partnership to show» (NOTICE);
 * - fuera las fotos de personas (caras y avatares, material del autor, no GPL);
 * - el logo de Betaflight pasa a ser su nombre en palabras (NOTICE);
 * - el aviso legal sin la frase de los socios.
 * Si un cambio de Mathew mueve estas clases, lo peor es que algo vuelva a
 * verse: revisar «Acerca de» tras cada fusión de upstream.
 */
export function mdcCredits(roll) {
  if (!MDC_EDITION || !roll) {
    return;
  }
  roll.querySelectorAll('.credit.partner').forEach((n) => {
    const block = n.closest('.credit-block');
    (block || n).remove();
  });
  roll.querySelectorAll('.credit.person .credit-stack').forEach((n) => n.remove());
  /* credits.js mete los logos como <span class="credit-logo" role="img"
   * aria-label="…"> con el SVG en línea (y alguno como <img alt="…">). */
  roll.querySelectorAll('.credit-logo[aria-label="Betaflight"], img[alt="Betaflight"]').forEach((img) => {
    const box = img.closest('.credit-logo') || img;
    const word = document.createElement('span');
    word.className = 'credit-title-text';
    word.textContent = 'Betaflight';
    box.replaceWith(word);
  });
  const legal = roll.querySelector('.credits-legal');
  if (legal) {
    for (const t of legal.childNodes) {
      if (t.nodeType === 3) {
        t.textContent = t.textContent.replace(/ The partners' marks belong to the partners, shown with their agreement\./, '');
      }
    }
  }
  roll.prepend(mdcBlock());
}

function mdcBlock() {
  const a = (href, text) => {
    const l = document.createElement('a');
    l.href = href;
    l.target = '_blank';
    l.rel = 'noopener';
    l.textContent = text;
    return l;
  };
  const block = document.createElement('section');
  block.className = 'credit-block mdc-about';
  const k = document.createElement('div');
  k.className = 'credit-kicker';
  k.append(Object.assign(document.createElement('span'), { textContent: 'Edición MDC' }));
  const h = document.createElement('h3');
  h.textContent = 'Mini Drone Championship · FPV sim';
  const p = document.createElement('p');
  p.append(
    'Los circuitos de la Mini Drone Championship, en el navegador. Basado en ',
    a(WEBFPV_SOURCE, 'WebFPV'),
    ', de Mathew Harvey (andAgainFPV), software libre GPLv3. Circuito de la final de Manresa adaptado por miquelferrarons. Código de esta edición: ',
    a(MDC_SOURCE, 'minidronechampionship/mdc-sim'),
    '.',
  );
  /* La música (src/render/tracks.js): CC BY 4.0 pide título, autor,
   * licencia y enlace. */
  const m = document.createElement('p');
  m.append(
    'Música: «Invisible», de ',
    a('https://freemusicarchive.org/music/Camilla_North_x_Jens_East/', 'Camilla North x Jens East'),
    '; «The Real 80s, Full Tank, No Plan», «Da Da Da», «Body in Motion», «Techno Festival Vol. 3» y, en los menús, «Chill House Vol. 3», de Sascha Ende en ',
    a('https://ende.app', 'ende.app'),
    ', todas con licencia ',
    a('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0'),
    '.',
  );
  const v = document.createElement('p');
  v.className = 'mdc-version';
  v.textContent = versionLine();
  block.append(k, h, p, m, v);
  return block;
}

/* La hoja de estilos de la edición (src/mdc/mdc.css), la última de la página
 * para que mande sobre las de WebFPV, y la piel MDC (html.mdc-piel):
 * los recuadros y la letra de la web de la MDC.
 * ?piel=off la quita (para comparar con WebFPV), sin tocar lo demás. */
const SKIN = (() => {
  try {
    return new URLSearchParams(window.location.search).get('piel') !== 'off';
  } catch (e) {
    return true;
  }
})();

if (MDC_EDITION && typeof document !== 'undefined') {
  const root = document.documentElement;
  root.classList.add('mdc');
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./mdc.css', import.meta.url).href;
  document.head.append(link);
  if (SKIN) {
    root.classList.add('mdc-piel');
    /* Sin el rotulado de cómic de los títulos: es el modo «sin manga» que
     * WebFPV ya tiene (letterHeading mira .no-manga en un antecesor), así
     * los títulos quedan como texto y los pinta mdc.css. */
    root.classList.add('no-manga');
    // La fuente (Barlow Condensed) la trae mdc-boot.css, servida desde src/mdc/fonts.
    whenTitle(addLogo);
  }
}

/* LA AYUDA QUIETA. En las páginas largas (Quad, Configuración…) la nota de
 * la fila elegida (.menu-help) está en el flujo: cambia de alto con cada
 * fila y con ella el alto de la página. Con la lista al final, una nota más
 * corta (la de «Atrás» está vacía) encoge la página, el navegador baja el
 * contenido, otra fila queda bajo el ratón, su nota la alarga y vuelta a
 * empezar: el temblor al mover el ratón por abajo. Pasa igual en WebFPV.
 *
 * Aquí la nota solo crece mientras se está en una pantalla (min-height al
 * mayor alto visto) y vuelve a su tamaño al salir de ella (la pantalla deja
 * de verse y su caja pasa a 0). Se engancha desde mdcItems, que corre en
 * cada render, y cada nota se observa una sola vez. */
const helpSeen = new WeakSet();
let helpRO = null;

function watchHelps() {
  if (typeof ResizeObserver === 'undefined' || typeof document === 'undefined') {
    return;
  }
  if (!helpRO) {
    helpRO = new ResizeObserver((entries) => {
      for (const e of entries) {
        const el = e.target;
        if (el.classList.contains('menu-help')) {
          const h = el.offsetHeight;
          if (h > (el._mdcMax || 0)) {
            el._mdcMax = h;
            /* border-box: offsetHeight lleva el relleno; en content-box se
             * sumaría otra vez en cada vuelta y la nota no pararía de crecer. */
            el.style.boxSizing = 'border-box';
            el.style.minHeight = `${h}px`;
          }
        } else if (el.offsetWidth === 0 && el.offsetHeight === 0) {
          for (const help of el.querySelectorAll('.menu-help')) {
            help._mdcMax = 0;
            help.style.minHeight = '';
          }
        }
      }
    });
  }
  for (const help of document.querySelectorAll('.screen-page .menu-help')) {
    if (helpSeen.has(help)) {
      continue;
    }
    helpSeen.add(help);
    helpRO.observe(help);
    const screen = help.closest('.screen');
    if (screen && !helpSeen.has(screen)) {
      helpSeen.add(screen);
      helpRO.observe(screen);
    }
  }
}

/* El logo de la MDC en el título, en lugar de la palabra WEBFPV, con
 * «basado en WebFPV» debajo. */
function addLogo(brand) {
  if (brand.querySelector('.mdc-brand')) {
    return;
  }
  const box = document.createElement('div');
  box.className = 'mdc-brand';
  const img = document.createElement('img');
  img.src = new URL('./mdc-logo-h.svg', import.meta.url).href;
  img.alt = 'Mini Drone Championship';
  const sub = document.createElement('div');
  sub.className = 'mdc-based';
  sub.textContent = currentLanguage() === 'ca' ? 'FPV sim · basat en WebFPV' : 'FPV sim · basado en WebFPV';
  box.append(img, sub);
  brand.prepend(box);
  /* Solo en la web de pruebas, donde todas las versiones se llaman igual. */
  if (window.location.hostname.startsWith('sim-staging.')) {
    fetch(new URL('../../mdc/build.json', import.meta.url), { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => b && showBuild(b))
      .catch(() => {});
  }
}

/* «En pruebas: c8d8467 · 22/12 19:05», bajo el logo: el commit que se está
 * usando y cuándo se publicó. Lo escribe mdc/deploy/deploy.sh. */
export function showBuild({ commit, fecha }) {
  const line = document.createElement('div');
  line.className = 'mdc-build';
  line.textContent = `${currentLanguage() === 'ca' ? 'En proves' : 'En pruebas'}: ${commit} · ${fecha}`;
  document.querySelector('.mdc-brand').append(line);
}

function whenTitle(fn, tries = 600) {
  const brand = document.querySelector('.screen-title .brand');
  if (brand) {
    fn(brand);
  } else if (tries > 0) {
    requestAnimationFrame(() => whenTitle(fn, tries - 1));
  }
}

/* Música en los menús desde el primer toque. WebFPV deja los menús en
 * silencio hasta que el piloto pide la música (las flechas del dock, que en
 * el título no se ven), para no descargar una pista a quien solo mira. En la
 * edición MDC, como en la web, suena la música de los menús en cuanto hay un gesto (el
 * navegador no deja sonar nada antes), salvo que el piloto haya quitado la
 * música o el sonido en Ajustes: askMenuBed() lo respeta. Se usa
 * window.__audio, que main.js deja siempre puesto. */
function menuBedOnGesture() {
  if (!MDC_EDITION || typeof window === 'undefined') {
    return;
  }
  const kinds = ['pointerdown', 'keydown', 'touchstart'];
  const ask = () => {
    for (const k of kinds) {
      window.removeEventListener(k, ask, true);
    }
    /* Después del gesto: main.js monta el audio en ese mismo gesto. */
    setTimeout(() => window.__audio?.music?.askMenuBed?.(), 0);
  };
  for (const k of kinds) {
    window.addEventListener(k, ask, true);
  }
}
menuBedOnGesture();

/* El diario de las gafas VR, solo en la web de pruebas, o en local con
 * ?diario: ver diario.js. */
if (MDC_EDITION && typeof window !== 'undefined'
  && (window.location.hostname.startsWith('sim-staging.')
    || (/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) && new URLSearchParams(window.location.search).has('diario')))) {
  import('./diario.js').then((m) => m.abrirDiario()).catch(() => {});
}
