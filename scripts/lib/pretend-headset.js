/*
 * pretend-headset.js: a headset made of JavaScript, for goggles-check.js. The
 * function is sent to the page as text and run before the app.
 *
 * This file is part of WebFPVSimulator.
 *
 * WebFPVSimulator is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or (at
 * your option) any later version.
 *
 * WebFPVSimulator is distributed in the hope that it will be useful, but
 * WITHOUT ANY WARRANTY, without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU
 * General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with WebFPVSimulator. If not, see <https://www.gnu.org/licenses/>.
 */

/* Runs in the page, before the app. */
export function pretendHeadset() {
  const EYE = 640;
  const xr = {
    session: null, frames: 0, parked: [], refuse: false, error: 0, loops: 0, loopT: -1, loopN: 0,
  };
  window.__xr = xr;
  const pad = () => ({
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 6 }, () => ({ pressed: false, value: 0 })),
  });
  /* Where the head points in the room. */
  xr.head = { x: 0, y: 0, z: 0, w: 1 };
  xr.left = pad();
  xr.right = pad();
  xr.sources = [
    { handedness: 'left', gamepad: xr.left },
    { handedness: 'right', gamepad: xr.right },
  ];

  /* The page's rAF, stopped for as long as a session is up. */
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf((t) => {
    if (xr.session) {
      xr.parked.push(cb);
    } else {
      /* The shell's loop, counted: two of them running is the fault a pilot
       * feels as a game at twice the work and never sees named. */
      if (cb.name === 'frame') {
        xr.loopN = t === xr.loopT ? xr.loopN + 1 : 1;
        xr.loopT = t;
        xr.loops = Math.max(xr.loops, xr.loopN);
      }
      cb(t);
    }
  });

  /* What the page itself drew, read as it is copied, to hold the glass to. */
  const copy = WebGL2RenderingContext.prototype.copyTexSubImage2D;
  WebGL2RenderingContext.prototype.copyTexSubImage2D = function copied(...a) {
    if (xr.wantPage) {
      const w = this.drawingBufferWidth;
      const h = this.drawingBufferHeight;
      const px = new Uint8Array(w * h * 4);
      this.readPixels(0, 0, w, h, this.RGBA, this.UNSIGNED_BYTE, px);
      xr.page = { w, h, px };
    }
    return copy.apply(this, a);
  };
  WebGL2RenderingContext.prototype.makeXRCompatible = async function ok() {};
  window.XRWebGLLayer = class {
    constructor(session, gl) {
      this.gl = gl;
      this.tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, EYE * 2, EYE);
      this.framebuffer = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.fixedFoveation = 1;
      xr.layer = this;
    }

    getViewport(view) {
      return { x: view.eye === 'left' ? 0 : EYE, y: 0, width: EYE, height: EYE };
    }
  };

  /* Tangents of a headset's half angles, wider outward than toward the nose. */
  const proj = (l, r, d, u) => new Float32Array([
    2 / (r + l), 0, 0, 0,
    0, 2 / (u + d), 0, 0,
    (r - l) / (r + l), (u - d) / (u + d), -1, -1,
    0, 0, -0.2, 0,
  ]);
  const moved = (x) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, 0, 1]);
  const view = (eye, x, p) => ({
    eye, projectionMatrix: p, transform: { matrix: moved(x), inverse: { matrix: moved(-x) } },
  });
  const views = [
    view('left', -0.032, proj(1.2, 0.9, 1.1, 1.0)),
    view('right', 0.032, proj(0.9, 1.2, 1.1, 1.0)),
  ];

  class Session extends EventTarget {
    constructor() {
      super();
      this.visibilityState = 'visible';
      this.inputSources = xr.sources;
      this.cbs = [];
      this.timer = setInterval(() => this.tick(), 14);
    }

    /* New glass is what wakes one that went quiet, unless it is gone for good. */
    updateRenderState() {
      this.quiet = xr.quietFor === 'good' && this.quiet;
    }

    async requestReferenceSpace(kind) { xr.space = xr.space || kind; return { kind }; }

    requestAnimationFrame(cb) {
      this.cbs.push(cb);
      this.ids = (this.ids || 0) + 1;
      cb.id = this.ids;
      return this.ids;
    }

    cancelAnimationFrame(id) { this.cbs = this.cbs.filter((cb) => cb.id !== id); }

    tick() {
      /* As a Quest 3 did: visible, and no more frames asked for. */
      if (xr.quietAt && xr.frames >= xr.quietAt) {
        xr.quietAt = 0;
        this.quiet = true;
      }
      if (this.quiet) {
        return;
      }
      const cbs = this.cbs;
      this.cbs = [];
      for (const cb of cbs) {
        cb(performance.now(), { session: this, getViewerPose: () => ({ views, transform: { matrix: moved(0) } }),
          /* A controller's own space carries where it points. */
          getPose: (space) => ({ transform: space && space.ray ? { matrix: space.ray } : { orientation: xr.head } }) });
        xr.frames += 1;
      }
      if (xr.layer) {
        xr.error = xr.error || xr.layer.gl.getError();
      }
    }

    async end() {
      clearInterval(this.timer);
      xr.session = null;
      this.dispatchEvent(new Event('end'));
      const parked = xr.parked;
      xr.parked = [];
      parked.forEach((cb) => raf(cb));
    }
  }

  Object.defineProperty(navigator, 'xr', {
    value: {
      isSessionSupported: async (mode) => mode === 'immersive-vr' && !window.__noHeadset,
      requestSession: async () => {
        if (xr.refuse) {
          throw new DOMException('no headset', 'NotSupportedError');
        }
        /* As a real one comes up: the page is covered first, and the session
         * is behind the headset's own fade for a moment. */
        Object.defineProperty(document, 'hidden', { value: true, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
        await new Promise((done) => { setTimeout(done, 50); });
        delete document.hidden;
        document.dispatchEvent(new Event('visibilitychange'));
        const page = document.getElementById('view');
        xr.askedAt = page && [page.width, page.height];
        const s = new Session();
        xr.session = s;
        setTimeout(() => { s.visibilityState = 'visible-blurred'; s.dispatchEvent(new Event('visibilitychange')); }, 100);
        setTimeout(() => { s.visibilityState = 'visible'; s.dispatchEvent(new Event('visibilitychange')); }, 400);
        return s;
      },
    },
  });

  /* The left eye's screen against the page's own frame, in 12 by 8 patches:
   * how far apart they are as they stand, and with either one turned over. The
   * page's comes from the headset frame that was just presented. */
  xr.compare = async () => {
    xr.page = null;
    xr.wantPage = true;
    await new Promise((done) => {
      const wait = setInterval(() => {
        if (xr.page) { clearInterval(wait); done(); }
      }, 0);
    });
    xr.wantPage = false;
    const { gl } = xr.layer;
    const b = xr.look().left;
    const glass = new Uint8Array(EYE * 2 * EYE * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, xr.layer.framebuffer);
    gl.readPixels(0, 0, EYE * 2, EYE, gl.RGBA, gl.UNSIGNED_BYTE, glass);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const patches = (px, stride, x0, y0, w, h) => {
      const out = [];
      for (let j = 0; j < 8; j += 1) {
        for (let i = 0; i < 12; i += 1) {
          const sum = [0, 0, 0];
          let n = 0;
          for (let y = Math.ceil(y0 + (j * h) / 8); y < y0 + ((j + 1) * h) / 8; y += 1) {
            for (let x = Math.ceil(x0 + (i * w) / 12); x < x0 + ((i + 1) * w) / 12; x += 1) {
              for (let k = 0; k < 3; k += 1) { sum[k] += px[(y * stride + x) * 4 + k]; }
              n += 1;
            }
          }
          out.push(sum.map((v) => v / n));
        }
      }
      return out;
    };
    const mine = patches(glass, EYE * 2, b.l, b.b, b.r - b.l + 1, b.t - b.b + 1);
    const page = patches(xr.page.px, xr.page.w, 0, 0, xr.page.w, xr.page.h);
    const apart = (at) => {
      let s = 0;
      for (let j = 0; j < 8; j += 1) {
        for (let i = 0; i < 12; i += 1) {
          for (let k = 0; k < 3; k += 1) { s += Math.abs(mine[j * 12 + i][k] - page[at(i, j)][k]); }
        }
      }
      return Math.round((s / 288) * 10) / 10;
    };
    return {
      asIs: apart((i, j) => j * 12 + i), upsideDown: apart((i, j) => (7 - j) * 12 + i), mirrored: apart((i, j) => j * 12 + 11 - i), corner: [...glass.slice(0, 4)],
    };
  };

  /* The middle of the menu's amber bar, as a part of the screen from its
   * bottom left. */
  xr.bar = () => {
    const { gl } = xr.layer;
    const b = xr.look().left;
    const px = new Uint8Array(EYE * EYE * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, xr.layer.framebuffer);
    gl.readPixels(0, 0, EYE, EYE, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    let n = 0;
    let sx = 0;
    let sy = 0;
    for (let i = 0; i < EYE * EYE; i += 1) {
      if (Math.abs(px[i * 4] - 255) < 12 && Math.abs(px[i * 4 + 1] - 180) < 12 && Math.abs(px[i * 4 + 2] - 84) < 12) {
        n += 1;
        sx += i % EYE;
        sy += Math.floor(i / EYE);
      }
    }
    return { n, x: (sx / n - b.l) / (b.r - b.l), y: (sy / n - b.b) / (b.t - b.b) };
  };

  /* What is on the glass: a picture of it, and how each eye's part reads. */
  xr.look = (withPicture) => {
    const { gl } = xr.layer;
    const px = new Uint8Array(EYE * 2 * EYE * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, xr.layer.framebuffer);
    gl.readPixels(0, 0, EYE * 2, EYE, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const lit = (x, y) => {
      const i = (y * EYE * 2 + x) * 4;
      return px[i] + px[i + 1] + px[i + 2] > 24;
    };
    const box = (x0) => {
      let l = EYE;
      let r = -1;
      let b = EYE;
      let t = -1;
      for (let y = 0; y < EYE; y += 1) {
        for (let x = 0; x < EYE; x += 1) {
          if (lit(x0 + x, y)) {
            l = Math.min(l, x);
            r = Math.max(r, x);
            b = Math.min(b, y);
            t = Math.max(t, y);
          }
        }
      }
      return { l, r, b, t };
    };
    let sum = 0;
    for (let i = 0; i < px.length; i += 1) {
      sum = (sum * 31 + px[i]) % 1000000007;
    }
    const out = { left: box(0), right: box(EYE), sum, eye: EYE };
    if (withPicture) {
      const c = document.createElement('canvas');
      c.width = EYE * 2;
      c.height = EYE;
      const flip = new Uint8ClampedArray(px.length);
      for (let y = 0; y < EYE; y += 1) {
        flip.set(px.subarray(y * EYE * 8, (y + 1) * EYE * 8), (EYE - 1 - y) * EYE * 8);
      }
      c.getContext('2d').putImageData(new ImageData(flip, EYE * 2, EYE), 0, 0);
      out.picture = c.toDataURL('image/png');
    }
    return out;
  };
}
