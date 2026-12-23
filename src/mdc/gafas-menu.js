/*
 * gafas-menu.js: el menú del simulador dentro de las gafas, con la piel de la
 * web de la MDC: una hoja oscura que flota delante del piloto, quieta en la
 * habitación, y que se maneja apuntando con el mando y pulsando.
 *
 * No sabe qué filas hay: las lee de la página (Ui.gogglesRead y las propias
 * filas del menú), así salen en el idioma del piloto y nunca se contradicen.
 * goggles.js la cuelga en la habitación y le dice dónde apunta el mando; sin
 * ella (WebFPV) se queda la lista de texto de panel.js.
 *
 * This file is part of the MDC edition of WebFPV (GPLv3 or later).
 */

import { tr } from '../i18n/i18n.js';

const W = 1240;
const H = 1080;
const PASO = 66;
const CIMA = 214;                      // donde empieza la primera fila
const FILAS = 10;
const X0 = 70;
const X1 = W - 70;
const FLECHA = 74;                     // ancho de cada flecha de una fila con valor
const VALOR = 430;                     // ancho de la zona del valor
const PIE = CIMA + FILAS * PASO + 24;  // la nota de la fila elegida
const LED = '#00ffb3';
const BLANCO = '#f2f2f5';
const AZUL = '#a8b7fd';
const AMARILLO = '#fdde34';
const FUENTE = '"Barlow Condensed", system-ui, sans-serif';

/* Qué hace una fila al pulsarla: 'valor' tiene flechas a los lados; 'cambia'
 * pasa a la siguiente opción; 'puerta' hace lo suyo; '' no hace nada. */
function clase(row) {
  if (!row || !row.classList.contains('row')) {
    return '';
  }
  if (row.classList.contains('row-info') || row.classList.contains('row-grey')) {
    return '';
  }
  if (row.querySelector('.row-switch')) {
    return 'cambia';
  }
  return row.querySelector('.row-control') ? 'valor' : 'puerta';
}

/* tecla(codigo): la misma entrada que las teclas y las palancas. */
export function createGafasMenu({ ui, tecla }) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  const logo = new Image();
  logo.src = new URL('./mdc-logo-h.svg', import.meta.url).href;
  for (const f of ['italic 800 60px', '500 38px', '700 38px', '400 28px']) {
    document.fonts?.load(`${f} ${FUENTE}`).catch(() => {});
  }
  let ultima = null;
  let pantalla = null;
  let desde = 0;                       // la primera fila a la vista
  let filas = [];
  let mira = null;                     // la zona a la que apunta el mando
  let miraX = 0;
  let miraY = 0;
  let nota = '';
  let notaDe = '';

  const tope = () => Math.max(0, filas.length - FILAS);

  function zona(x, y) {
    if (x < X0 || x > X1) {
      return null;
    }
    if (tope() > 0) {
      if (y > CIMA - 52 && y < CIMA - 4 && desde > 0) {
        return { sube: -1 };
      }
      if (y > CIMA + FILAS * PASO && y < CIMA + FILAS * PASO + 44 && desde < tope()) {
        return { sube: 1 };
      }
    }
    const k = desde + Math.floor((y - CIMA) / PASO);
    if (y < CIMA || k >= Math.min(filas.length, desde + FILAS) || filas[k].section) {
      return null;
    }
    const menos = filas[k].clase === 'valor' && x > X1 - VALOR && x < X1 - VALOR + FLECHA * 1.4;
    return { k, menos };
  }

  /* Dónde apunta el mando, en fracciones de la hoja desde arriba a la
   * izquierda, o null. Elige la fila solo si el mando se ha movido: si no, la
   * lista que corre con la palanca se pelearía con él. */
  function apunta(u, v) {
    if (u === null) {
      mira = null;
      return;
    }
    const x = u * W;
    const y = v * H;
    mira = zona(x, y);
    if (Math.hypot(x - miraX, y - miraY) > 6) {
      miraX = x;
      miraY = y;
      if (mira && mira.k !== undefined && filas[mira.k].clase) {
        ui.setCursor(mira.k + ui.rowOffset, true);
      }
    }
  }

  function hazla(f, menos) {
    if (f && f.clase === 'valor') {
      tecla(menos ? 'ArrowLeft' : 'ArrowRight');
    } else if (f && f.clase) {
      tecla('Enter');
    }
  }

  function pulsa() {
    if (!mira) {
      return;
    }
    if (mira.sube) {
      desde = Math.max(0, Math.min(tope(), desde + mira.sube * (FILAS - 2)));
      return;
    }
    const f = filas[mira.k];
    if (f && f.clase) {
      ui.setCursor(mira.k + ui.rowOffset, true);
      hazla(f, mira.menos);
    }
  }

  function lee(said) {
    filas = said.rows.map((r, k) => ({
      ...r,
      clase: r.section ? '' : clase(ui.menuRows[k]),
      gris: Boolean(ui.menuRows[k]) && ui.menuRows[k].classList.contains('row-grey'),
      sale: Boolean(ui.menuRows[k]) && ui.menuRows[k].dataset.rowId === 'host-back',
      vuela: Boolean(ui.menuRows[k]) && ui.menuRows[k].classList.contains('row-primary'),
    }));
    const at = filas.findIndex((r) => r.on);
    if (said.screen !== pantalla) {
      pantalla = said.screen;
      desde = 0;
      ultima = null;
      notaDe = '';
      miraX = -999;                    // otra pantalla: el mando vuelve a elegir
    }
    const elegida = at < 0 ? '' : `${at}|${filas[at].label}|${filas[at].value}`;
    if (elegida !== notaDe) {
      /* La lista entera se rehace al preguntarla: solo cuando cambia algo. */
      const it = ui.items()[ui.cursor];
      nota = it && it.note ? tr(it.note) : '';
      if (at >= 0 && notaDe.split('|')[0] !== String(at)) {
        desde = Math.max(at - FILAS + 1, Math.min(at, desde));
      }
      notaDe = elegida;
    }
    desde = Math.max(0, Math.min(tope(), desde));
  }

  function hoja(x, y, w, h, r) {
    c.beginPath();
    c.roundRect(x, y, w, h, [r, 0, r, 0]);
  }

  function texto(s, x, y, ancho, letra, color, lado = 'left') {
    c.font = `${letra} ${FUENTE}`;
    c.textAlign = lado;
    c.fillStyle = color;
    c.fillText(s, x, y, ancho);
  }

  /* La nota, en tres líneas como mucho. */
  function parrafo(s, y) {
    c.font = `400 28px ${FUENTE}`;
    const lineas = [];
    let ahora = '';
    for (const p of s.split(/\s+/)) {
      const mas = ahora ? `${ahora} ${p}` : p;
      if (c.measureText(mas).width > X1 - X0 && ahora) {
        lineas.push(ahora);
        ahora = p;
      } else {
        ahora = mas;
      }
    }
    lineas.push(ahora);
    if (lineas.length > 3) {
      lineas.length = 3;
      lineas[2] = `${lineas[2].replace(/[\s.,:;]+$/, '')}…`;
    }
    lineas.forEach((l, i) => texto(l, X0, y + i * 34, X1 - X0, '400 28px', 'rgba(242,242,245,.72)'));
  }

  function flecha(x, y, dir, color) {
    c.strokeStyle = color;
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    if (dir === 'arriba' || dir === 'abajo') {
      const s = dir === 'arriba' ? 1 : -1;
      c.moveTo(x - 20, y + 8 * s);
      c.lineTo(x, y - 8 * s);
      c.lineTo(x + 20, y + 8 * s);
    } else {
      const s = dir === 'izquierda' ? 1 : -1;
      c.moveTo(x + 7 * s, y - 14);
      c.lineTo(x - 7 * s, y);
      c.lineTo(x + 7 * s, y + 14);
    }
    c.stroke();
  }

  function pinta(said) {
    c.clearRect(0, 0, W, H);
    hoja(4, 4, W - 8, H - 8, 44);
    c.fillStyle = 'rgba(9,9,15,.93)';
    c.fill();
    c.strokeStyle = LED;
    c.lineWidth = 4;
    c.stroke();
    c.textBaseline = 'middle';
    if (said.screen === 'title' && logo.complete && logo.naturalWidth) {
      const h = 104;
      const w = Math.min(X1 - X0, (h * logo.naturalWidth) / logo.naturalHeight);
      c.drawImage(logo, X0, 48, w, (w * logo.naturalHeight) / logo.naturalWidth);
    } else {
      texto((said.title || '').toUpperCase(), X0, 98, X1 - X0 - 160, 'italic 800 68px', BLANCO);
    }
    if (said.fps) {
      texto(said.fps, X1, 60, 160, '500 26px', AZUL, 'right');
    }
    if (said.note) {
      texto(said.note, X0, 158, X1 - X0, ui.mdcPregunta?.() ? '600 38px' : '500 26px', AMARILLO);
    }
    if (tope() > 0) {
      const cual = mira && mira.sube;
      if (desde > 0) {
        flecha(W / 2, CIMA - 26, 'arriba', cual === -1 ? AMARILLO : LED);
      }
      if (desde < tope()) {
        flecha(W / 2, CIMA + FILAS * PASO + 14, 'abajo', cual === 1 ? AMARILLO : LED);
      }
    }
    filas.slice(desde, desde + FILAS).forEach((f, n) => {
      const y = CIMA + n * PASO;
      const m = y + PASO / 2;
      if (f.section) {
        texto(f.label.toUpperCase(), X0 + 6, m + 8, X1 - X0, '700 26px', LED);
        return;
      }
      if (f.on) {
        hoja(X0, y + 3, X1 - X0, PASO - 6, 16);
        c.fillStyle = f.vuela ? LED : 'rgba(0,255,179,.2)';
        c.fill();
        c.fillStyle = LED;
        c.fillRect(X0, y + 19, 6, PASO - 22);
      }
      const tinta = f.on && f.vuela ? '#06120d'
        : f.gris ? 'rgba(242,242,245,.4)' : f.sale ? AZUL : f.vuela ? LED : BLANCO;
      const peso = f.on || f.vuela ? '700 38px' : '500 38px';
      texto(f.label.toUpperCase(), X0 + 28, m, (f.value ? X1 - X0 - VALOR - 50 : X1 - X0 - 60), peso, tinta);
      if (!f.value) {
        return;
      }
      if (f.clase === 'valor') {
        const dentro = f.on && mira && mira.k === desde + n;
        flecha(X1 - VALOR + FLECHA / 2, m, 'izquierda', dentro && mira.menos ? AMARILLO : LED);
        flecha(X1 - FLECHA / 2, m, 'derecha', dentro && !mira.menos ? AMARILLO : LED);
        texto(f.value, X1 - VALOR / 2, m, VALOR - FLECHA * 2, '500 34px', BLANCO, 'center');
      } else if (f.clase === 'cambia') {
        texto(f.value, X1 - VALOR / 2, m, VALOR - 30, '700 34px', AMARILLO, 'center');
      } else {
        texto(f.value, X1 - 24, m, VALOR - 30, '500 34px', AZUL, 'right');
      }
    });
    if (nota) {
      c.fillStyle = 'rgba(0,255,179,.35)';
      c.fillRect(X0, PIE + 26, X1 - X0, 2);
      parrafo(nota, PIE + 56);
    }
  }

  return {
    canvas,
    /* Metros: el ancho de la hoja y a qué distancia se cuelga. */
    width: 1.5,
    distance: 1.6,
    point: apunta,
    press: pulsa,
    /* La fila elegida con la palanca: el botón A o el gatillo sin apuntar. */
    enter: () => hazla(filas.find((f) => f.on), false),
    reset() {
      ultima = null;
    },
    /* true si ha cambiado y hay que volver a subirla. */
    draw(said) {
      lee(said);
      const clave = JSON.stringify([said.title, said.note, said.fps, desde, mira, filas, nota, logo.complete]);
      if (clave === ultima) {
        return false;
      }
      ultima = clave;
      pinta(said);
      return true;
    },
  };
}
