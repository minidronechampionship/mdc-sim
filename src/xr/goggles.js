/*
 * goggles.js: the flight on a flat screen inside a VR headset, held still in
 * front of the eyes, the way a pair of FPV goggles shows it.
 *
 * There is no head tracking here on purpose. FPV goggles are a screen
 * strapped to a face: the camera is on the quad and the head does nothing.
 * So the shell draws exactly the frame it always draws, into its own canvas,
 * at its own resolution and with its own post chain, and this file copies
 * that picture onto a rectangle that moves with the head. No map, shader or
 * camera knows it is happening.
 *
 * WHAT HAS TO CHANGE FOR IT is the clock. While a headset session is up the
 * browser may stop the page's requestAnimationFrame, so the session's own
 * callback drives the loop (onFrame). It hands over no time of its own to the
 * physics: main.js caps and accumulates as it does under any other loop.
 *
 * THE PAGE IS NOT VISIBLE IN THERE. A headset shows WebGL and nothing else,
 * and the OSD and the menus are HTML. panel.js draws the few lines a pilot
 * needs onto a canvas of its own, laid over the picture.
 *
 * THREE WAYS TO SHOW IT (VR_MODES):
 *   fpv     the same frame for both eyes, on a rectangle that stands DISTANCE
 *           metres away with the headset's own eye offsets, so the eyes
 *           converge on it comfortably, but the picture on it is flat.
 *   fpv3d   a frame for each eye, taken from where that eye is. The rectangle
 *           stands infinitely far, as in real 3D goggles, so what is far in
 *           the picture is far to the eyes and all the rest comes nearer.
 *   vr      a frame for each eye through that eye's own lens, all around the
 *           pilot. Each is laid where the head pointed when it was drawn, so
 *           a frame the shell skipped, or a menu it draws slowly, stays put
 *           in the room while the head turns.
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

import { createPanel } from './panel.js';
import { createXrSticks } from './xrsticks.js';

/* Far enough that the eyes are nearly parallel, near enough that the
 * compositor's own idea of a screen is still a screen. The apparent size is
 * SCREEN_FOV and does not depend on it. */
const DISTANCE = 2.5;

const FOV_MIN = 40;
const FOV_MAX = 100;
const FOV_STEP = 5;
const FOV_KEY = 'webfpv.goggles.across';

/* A session comes up behind the headset's own fade or question, and says it
 * is not visible while it does. That is not the pilot leaving. */
const OPENING_MS = 3000;
/* The longest the world waits for the headset to settle. */
const SETTLE_MS = 3000;
/* How long with no frame asked for is too long, and how often to try again.
 * One GPU stall of 3.5 s was seen to pass by itself. */
const QUIET_MS = 2000;
const WAKES = 3;

/*
 * The screens there are: the picture's own shape in CSS pixels, and how wide
 * it looks in degrees across. Not the window's shape: a headset's browser is
 * a wide low strip. Real goggles sit near 50 degrees, which in a headset that
 * sees twice that looks small: flown on a Quest 3. The grips change the
 * width, and each screen keeps its own: see onSize.
 */
export const GOGGLES_SCREENS = {
  '16:9': { id: '16:9', w: 1280, h: 720, fov: 65 },
  '4:3': { id: '4:3', w: 1200, h: 900, fov: 58 },
  large: { id: 'large', w: 1280, h: 720, fov: 80 },
};
/* The view modes, the page itself first. */
export const VR_MODES = ['web', 'fpv', 'fpv3d', 'vr'];

/* Two frames cost twice, so in 3D each has half of the pixels: the budget of
 * one. */
const HALF = Math.SQRT1_2;
/*
 * Around the pilot the picture covers all that an eye sees, so it takes many
 * more: how many is the pilot's to say, a side of each eye's square. Flown on
 * a Quest 3 at 900 it lacked them; that headset asks for 1680 by 1760.
 * `exact`: these are pixels, and no preset's budget, which was measured for
 * one screen, takes any away. Render scale still does.
 */
export const VR_SHARP = {
  normal: { w: 1200, h: 1200, exact: true },
  high: { w: 1600, h: 1600, exact: true },
  max: { w: 2000, h: 2000, exact: true },
};

const VERT = `#version 300 es
in vec2 p;
uniform mat4 proj;
uniform mat4 eye;
uniform vec3 size;
uniform vec2 off;
out vec2 uv;
void main() {
  uv = p * 0.5 + 0.5;
  gl_Position = proj * eye * vec4(p * size.xy + off, -size.z, 1.0);
}`;

/* The canvas holds sRGB bytes and so does an XRWebGLLayer, so the picture is
 * passed through as it is. */
const FRAG = `#version 300 es
precision mediump float;
in vec2 uv;
uniform sampler2D tex;
out vec4 c;
void main() { c = texture(tex, uv); }`;

/* The turn of a column major 4 by 4, as 3 rows of 3, and what is done to it. */
const turnOf = (m) => [[m[0], m[4], m[8]], [m[1], m[5], m[9]], [m[2], m[6], m[10]]];
const turnFrom = ({ x, y, z, w }) => [
  [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
  [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
  [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)],
];
/* Two column major 4 by 4. */
const mul4 = (a, b) => {
  const o = new Float32Array(16);
  for (let i = 0; i < 16; i += 1) {
    const r = i % 4;
    const k = i - r;
    o[i] = a[r] * b[k] + a[r + 4] * b[k + 1] + a[r + 8] * b[k + 2] + a[r + 12] * b[k + 3];
  }
  return o;
};
const back = (a) => a[0].map((_, i) => a.map((row) => row[i]));
const times = (a, b) => a.map((row) => b[0].map((_, j) => row.reduce((s, v, k) => s + v * b[k][j], 0)));
const toGl = (a) => new Float32Array([
  a[0][0], a[1][0], a[2][0], 0, a[0][1], a[1][1], a[2][1], 0, a[0][2], a[1][2], a[2][2], 0, 0, 0, 0, 1,
]);

function readFov(screen) {
  try {
    const v = Number(localStorage.getItem(`${FOV_KEY}.${screen.id}`));
    return v >= FOV_MIN && v <= FOV_MAX ? v : screen.fov;
  } catch (e) {
    return screen.fov;
  }
}

function buildProgram(gl) {
  const make = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const vs = make(gl.VERTEX_SHADER, VERT);
  const fs = make(gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.bindAttribLocation(prog, 0, 'p');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(`goggles shader: ${gl.getShaderInfoLog(vs)} ${gl.getShaderInfoLog(fs)}`);
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return prog;
}

/*
 * deps:
 *   renderer   the shell's THREE.WebGLRenderer
 *   onFrame()  run one frame of the shell
 *   read(out)  fill `out` with what the panel says: see Ui.gogglesRead
 *   onStart(sticks), onEnd()
 *   onBlur()   the pilot opened the headset's own menu or took it off
 *   onButton(name, repeat)   see xrsticks.js for the names
 *   warm()       optional: a promise for when the page has drawn at the size
 *                it will be drawn at in there, waited for before asking
 *   light        optional: (live) => { rgb, tapa, menu } or null, a colour the
 *                world fades in from and how far the menu is lit
 *   settle       optional: how many frames in a row the headset has to be
 *                visible for before the first onFrame(). None if left out
 *   onLost()     optional: the headset stopped asking for frames and would not
 *                be woken, so the session is being ended
 *   menu         optional: a menu to point at with the controllers, hung in
 *                the room in place of the panel's own list of rows. Its
 *                canvas, its width and distance in metres, draw(said),
 *                point(u, v) or point(null), press(), enter() and reset()
 *   note(step)   optional: each step of the way in, for whoever is looking
 *                for the one it stopped at
 */
export function createGoggles(deps) {
  const { renderer } = deps;
  const note = deps.note || (() => {});
  /* Frames the headset asked for, those it gave no pose with, those shown. */
  const counted = { asked: 0, blind: 0, shown: 0 };
  /* Frames still to be seen before the world runs, and until when at most. */
  let settling = 0;
  let settleBy = 0;
  /* The callback the headset owes, and what mind() last saw. */
  let owed = 0;
  const minded = { asked: -1, state: '', at: 0, woken: 0 };
  const xr = typeof navigator !== 'undefined' ? navigator.xr : null;

  let session = null;
  let starting = false;
  let layer = null;
  let viewer = null;
  /* The room, to say where the head points: null where it cannot be had. */
  let room = null;
  /* The head as it was read last and where straight ahead is, radians. */
  let head = null;
  let ahead = null;
  /* The same as the headset gave it, and as it was for the frame on show. */
  let turned = null;
  let drawn = null;
  let mode = 'fpv';
  let sharp = 'high';
  /* This frame's pose and what the shell draws from: see eyes(). */
  let pose = null;
  let seen = null;
  /* Frames drawn, for the pilot who wants to know: see rate(). */
  let rateAt = 0;
  let rateN = 0;
  let rateSaid = 0;
  /* Until when it is opening, by the first frame's clock, and whether that
   * is over. */
  let openUntil = 0;
  let opened = false;
  let res = null;
  let screen = GOGGLES_SCREENS['16:9'];
  let fov = readFov(screen);
  const sticks = createXrSticks();
  const panel = createPanel();
  const said = {};
  /* The menu hung in the room: where, the eyes in the room, and the rays of
   * the controllers, with where on the menu each lands. */
  const { menu } = deps;
  let hung = null;
  let lit = null;
  let inRoom = null;
  let rays = [];
  let lead = 'right';

  /* Whether this browser can put a page in a headset at all. False on a
   * desktop with none attached, and on any page that is not secure. */
  async function supported() {
    if (!xr || typeof xr.isSessionSupported !== 'function' || typeof XRWebGLLayer === 'undefined') {
      return false;
    }
    try {
      return Boolean(await xr.isSessionSupported('immersive-vr'));
    } catch (e) {
      return false;
    }
  }

  function buildResources(gl) {
    const program = buildProgram(gl);
    const vao = gl.createVertexArray();
    const vbo = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return {
      gl,
      program,
      vao,
      vbo,
      proj: gl.getUniformLocation(program, 'proj'),
      eye: gl.getUniformLocation(program, 'eye'),
      size: gl.getUniformLocation(program, 'size'),
      off: gl.getUniformLocation(program, 'off'),
      pictures: [null, null],
      w: 0,
      h: 0,
      mips: true,
      panelTex: null,
      menuTex: null,
      beamTex: null,
      dotTex: null,
      lightTex: null,
    };
  }

  function freeResources() {
    const { gl } = res;
    res.pictures.filter(Boolean).forEach((t) => gl.deleteTexture(t));
    [res.panelTex, res.menuTex, res.beamTex, res.dotTex, res.lightTex].forEach((t) => gl.deleteTexture(t));
    gl.deleteBuffer(res.vbo);
    gl.deleteVertexArray(res.vao);
    gl.deleteProgram(res.program);
    res = null;
  }

  function makeTexture(gl, format, w, h, levels) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, levels, format, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  /* Raw GL ran behind three.js's back, so its record of what is bound is
   * dropped. resetState also zeroes the clear colour without telling the
   * renderer, so that one is said again. */
  function giveBack() {
    const { gl } = res;
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    renderer.resetState();
    renderer.setClearAlpha(renderer.getClearAlpha());
  }

  /*
   * The frame the shell just drew, kept. Called in the same task as the draw,
   * because the canvas has no preserved buffer. A frame the shell skipped (a
   * cap, the GPU guard) leaves the last one up. Once for each eye where the
   * shell drew two.
   */
  function grab(k = 0) {
    if (!session) {
      return;
    }
    const { gl } = res;
    const w = gl.drawingBufferWidth;
    const h = gl.drawingBufferHeight;
    gl.activeTexture(gl.TEXTURE0);
    /* Around the pilot the picture is as fine as the glass, near enough: the
     * smaller copies would be work for nothing, and softer. */
    const mips = mode !== 'vr';
    if (w !== res.w || h !== res.h || mips !== res.mips) {
      res.pictures.filter(Boolean).forEach((t) => gl.deleteTexture(t));
      res.pictures = [null, null];
      res.w = w;
      res.h = h;
      res.mips = mips;
    }
    if (!res.pictures[k]) {
      /* Mipmaps because the screen usually covers fewer of the headset's
       * pixels than the picture has, and a shimmer there is a gate's edge. */
      res.pictures[k] = makeTexture(gl, gl.RGB8, w, h, mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1);
    }
    if (k === 0) {
      drawn = turned;
      rateN += 1;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, res.pictures[k]);
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);
    if (mips) {
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    giveBack();
  }

  /* Where each eye stands from the head and how it looks out, for the shell
   * to draw a frame from each, or null where one frame does for both. No
   * lens of its own in 3D: the picture there is the FPV camera's. */
  function eyes() {
    if (!session || mode === 'fpv' || !seen) {
      return null;
    }
    return seen.map((view) => (mode === 'vr'
      ? view
      : { matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, view.matrix[12], 0, 0, 1], projection: null }));
  }

  /* The picture on its rectangle, for one eye. */
  function place(gl, view, halfW, aspect) {
    const p = view.projectionMatrix;
    if (mode === 'fpv') {
      gl.uniform3f(res.size, halfW, halfW / aspect, DISTANCE);
      gl.uniform2f(res.off, 0, 0);
      gl.uniformMatrix4fv(res.eye, false, view.transform.inverse.matrix);
      return;
    }
    const eye = turnOf(view.transform.matrix);
    if (mode === 'fpv3d') {
      /* Turned as the eye is and not moved: infinitely far. */
      gl.uniform3f(res.size, halfW, halfW / aspect, DISTANCE);
      gl.uniform2f(res.off, 0, 0);
      gl.uniformMatrix4fv(res.eye, false, toGl(back(eye)));
      return;
    }
    /* All that this eye's lens takes in, turned back by what the head has
     * turned since it was drawn. */
    gl.uniform3f(res.size, DISTANCE / p[0], DISTANCE / p[5], DISTANCE);
    gl.uniform2f(res.off, (DISTANCE * p[8]) / p[0], (DISTANCE * p[9]) / p[5]);
    const since = drawn && turned ? times(back(turnFrom(turned)), turnFrom(drawn)) : null;
    gl.uniformMatrix4fv(res.eye, false, toGl(since
      ? times(back(eye), times(since, eye)) : [[1, 0, 0], [0, 1, 0], [0, 0, 1]]));
  }

  /* Whether what is up is a menu to point at. */
  const menuUp = () => Boolean(menu && said.rows && inRoom && settling === 0);

  /* Hung in front of the head, level, and again if the pilot has turned or
   * walked away from it. */
  function hang() {
    const m = inRoom.transform.matrix;
    const [x, y, z] = [m[12], m[13], m[14]];
    const yaw = Math.atan2(m[8], m[10]);
    if (hung) {
      const off = Math.atan2(Math.sin(yaw - hung.yaw), Math.cos(yaw - hung.yaw));
      if (Math.abs(off) < 1.2 && Math.hypot(x - hung.from.x, y - hung.from.y, z - hung.from.z) < 0.8) {
        return;
      }
    }
    const s = Math.sin(yaw);
    const co = Math.cos(yaw);
    const at = { x: x - s * menu.distance, y: y - 0.05, z: z - co * menu.distance };
    hung = {
      yaw, from: { x, y, z }, at, s, co, matrix: new Float32Array([co, 0, -s, 0, 0, 1, 0, 0, s, 0, co, 0, at.x, at.y, at.z, 1]),
    };
  }

  /* Where the controllers point, on the menu as it hangs. */
  function readRays(frame) {
    rays = [];
    const h = (menu.width * menu.canvas.height) / menu.canvas.width;
    for (const src of session.inputSources) {
      const at = src.targetRayMode === 'tracked-pointer' && frame.getPose(src.targetRaySpace, room);
      if (!at) {
        continue;
      }
      const m = at.transform.matrix;
      const ray = { side: src.handedness, from: [m[12], m[13], m[14]], dir: [-m[8], -m[9], -m[10]], far: 1.2, hit: null };
      const [dx, , dz] = ray.dir;
      const ox = m[12] - hung.at.x;
      const oz = m[14] - hung.at.z;
      const t = -(ox * hung.s + oz * hung.co) / (dx * hung.s + dz * hung.co);
      if (t > 0 && t < 10) {
        const u = ((ox + dx * t) * hung.co - (oz + dz * t) * hung.s) / menu.width + 0.5;
        const v = 0.5 - (m[13] + ray.dir[1] * t - hung.at.y) / h;
        if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
          ray.hit = { u, v };
          ray.far = t;
        }
      }
      rays.push(ray);
    }
    const best = rays.find((r) => r.hit && r.side === lead) || rays.find((r) => r.hit);
    if (best) {
      menu.point(best.hit.u, best.hit.v);
    } else {
      menu.point(null);
    }
  }

  /* The trigger with a menu up. Pressed away from it, it comes to the front. */
  function pressMenu(side) {
    const ray = rays.find((r) => r.side === side);
    if (!ray) {
      menu.enter();
      return;
    }
    lead = side;
    if (ray.hit) {
      menu.point(ray.hit.u, ray.hit.v);
      menu.press();
    } else {
      hung = null;
    }
  }

  /* One flat colour or a round dot, to draw the rays with. */
  function smallTexture(gl, round, colour = 'rgba(255, 255, 255, 0.55)') {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const g = c.getContext('2d');
    g.fillStyle = round ? '#fdde34' : colour;
    if (round) {
      g.beginPath();
      g.arc(16, 16, 14, 0, Math.PI * 2);
      g.fill();
    } else {
      g.fillRect(0, 0, 32, 32);
    }
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    upload(gl, c);
    return t;
  }

  /* The menu and the rays, for one eye. */
  function placeMenu(gl, k) {
    const view = inRoom.views[k];
    if (!view) {
      return;
    }
    const world = view.transform.inverse.matrix;
    const quad = (tex, model, w, h) => {
      gl.uniform3f(res.size, w, h, 0);
      gl.uniform2f(res.off, 0, 0);
      gl.uniformMatrix4fv(res.eye, false, mul4(world, model));
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const half = menu.width / 2;
    quad(res.menuTex, hung.matrix, half, ((half * menu.canvas.height) / menu.canvas.width) * (lit ? lit.menu : 1));
    if (lit && lit.menu < 1) {
      return;
    }
    const e = view.transform.matrix;
    for (const { from, dir, far, hit } of rays) {
      const mid = from.map((v, i) => v + (dir[i] * far) / 2);
      const to = [e[12] - mid[0], e[13] - mid[1], e[14] - mid[2]];
      const side = [dir[1] * to[2] - dir[2] * to[1], dir[2] * to[0] - dir[0] * to[2], dir[0] * to[1] - dir[1] * to[0]];
      const n = Math.hypot(...side) || 1;
      quad(res.beamTex, [side[0] / n, side[1] / n, side[2] / n, 0, ...dir, 0, 0, 0, 0, 0, ...mid, 1], 0.0015, far / 2);
      if (hit) {
        const dot = Float32Array.from(hung.matrix);
        from.forEach((v, i) => {
          dot[12 + i] = v + dir[i] * far;
        });
        quad(res.dotTex, dot, 0.011, 0.011);
      }
    }
  }

  function upload(gl, canvas) {
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  function present() {
    if (!pose) {
      return;
    }
    const { gl } = res;
    const aspect = mode !== 'vr' && res.w > 0 ? res.w / res.h : screen.w / screen.h;
    deps.read(said);
    gl.activeTexture(gl.TEXTURE0);
    lit = deps.light ? deps.light(settling === 0 && session.visibilityState === 'visible') : null;
    const pointing = menuUp();
    hung = said.rows ? hung : null;
    if (pointing) {
      hang();
      if (menu.draw(said) || !res.menuTex) {
        res.menuTex = res.menuTex || gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, res.menuTex);
        upload(gl, menu.canvas);
      }
      res.beamTex = res.beamTex || smallTexture(gl, false);
      res.dotTex = res.dotTex || smallTexture(gl, true);
    } else if (panel.draw(said, aspect)) {
      if (!res.panelTex) {
        res.panelTex = gl.createTexture();
      }
      gl.bindTexture(gl.TEXTURE_2D, res.panelTex);
      upload(gl, panel.canvas);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.STENCIL_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.BLEND);
    gl.colorMask(true, true, true, true);
    gl.clearColor(...(lit && settling > 0 ? lit.rgb : [0, 0, 0]), 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (lit && !res.lightTex) {
      res.lightTex = smallTexture(gl, false, `rgb(${lit.rgb.map((v) => Math.round(v * 255)).join(',')})`);
    }
    gl.useProgram(res.program);
    gl.bindVertexArray(res.vao);
    const halfW = DISTANCE * Math.tan((fov * Math.PI) / 360);
    counted.shown += 1;
    if (counted.shown === 1) {
      note('shown');
    }
    let k = -1;
    for (const view of pose.views) {
      k += 1;
      const vp = layer.getViewport(view);
      if (!vp) {
        continue;
      }
      gl.viewport(vp.x, vp.y, vp.width, vp.height);
      gl.uniformMatrix4fv(res.proj, false, view.projectionMatrix);
      const picture = (mode !== 'fpv' && res.pictures[k]) || res.pictures[0];
      if (picture) {
        place(gl, view, halfW, aspect);
        gl.bindTexture(gl.TEXTURE_2D, picture);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (lit && lit.tapa > 0 && settling === 0) {
        /* All of the eye, and a little more. */
        gl.uniform3f(res.size, DISTANCE * 4, DISTANCE * 4, DISTANCE);
        gl.uniform2f(res.off, 0, 0);
        gl.uniformMatrix4fv(res.eye, false, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendColor(0, 0, 0, lit.tapa);
        gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
        gl.bindTexture(gl.TEXTURE_2D, res.lightTex);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.disable(gl.BLEND);
      }
      if (pointing && !(lit && lit.menu === 0)) {
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        placeMenu(gl, k);
        gl.disable(gl.BLEND);
      } else if (!pointing && res.panelTex && !(menu && said.rows)) {
        /* The words stand at DISTANCE in every mode. */
        gl.uniform3f(res.size, halfW, halfW / aspect, DISTANCE);
        gl.uniform2f(res.off, 0, 0);
        gl.uniformMatrix4fv(res.eye, false, view.transform.inverse.matrix);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindTexture(gl.TEXTURE_2D, res.panelTex);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.disable(gl.BLEND);
      }
    }
    giveBack();
  }

  /* Pan, tilt and roll out of the pose, as a head tracker's three channels.
   * A frame with no pose (the headset lost the room) keeps the last one. */
  function readHead(xrFrame) {
    const at = room && xrFrame.getPose(viewer, room);
    if (!at) {
      return;
    }
    const { x, y, z, w } = at.transform.orientation;
    turned = { x, y, z, w };
    head = {
      yaw: Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)),
      pitch: Math.asin(Math.max(-1, Math.min(1, 2 * (w * x - y * z)))),
      roll: Math.atan2(2 * (x * y + w * z), 1 - 2 * (x * x + z * z)),
    };
    ahead = ahead || head;
  }

  /* Where the head points from straight ahead, or null when it is not known.
   * Roll is from level and not from how the head was held, and around the
   * pilot so is tilt: there the head has to turn the world by what it turned. */
  function look() {
    return head && {
      yaw: head.yaw - ahead.yaw,
      pitch: head.pitch - (mode === 'vr' ? 0 : ahead.pitch),
      roll: head.roll,
    };
  }

  /* The grips: left for a smaller screen, right for a larger one. */
  function onSize(dir) {
    fov = Math.max(FOV_MIN, Math.min(FOV_MAX, fov + dir * FOV_STEP));
    try {
      localStorage.setItem(`${FOV_KEY}.${screen.id}`, String(fov));
    } catch (e) {
      /* Private browsing: the size lasts as long as the page. */
    }
  }

  function xrFrame(now, frame) {
    if (!session || frame.session !== session) {
      return;
    }
    /* First, as the shell's own loops do, so a thrown body stops nothing. */
    owed = session.requestAnimationFrame(xrFrame);
    counted.asked += 1;
    if (openUntil === 0) {
      openUntil = now + OPENING_MS;
    } else if (!opened && settling === 0 && now >= openUntil) {
      opened = true;
      if (session.visibilityState !== 'visible') {
        deps.onBlur();
      }
    }
    readHead(frame);
    pose = frame.getViewerPose(viewer);
    if (!pose) {
      counted.blind += 1;
    }
    if (pose && mode !== 'fpv') {
      seen = Array.from(pose.views, (v) => ({ matrix: v.transform.matrix, projection: v.projectionMatrix }));
    }
    inRoom = menu && room ? frame.getViewerPose(room) : null;
    if (menuUp() && hung) {
      readRays(frame);
    }
    if (now - rateAt >= 1000) {
      rateSaid = Math.round((rateN * 1000) / (now - rateAt));
      rateAt = now;
      rateN = 0;
    }
    sticks.update(session.inputSources, now, (name, repeat, side) => {
      if (lit && lit.menu < 1) {
        return;
      }
      if (menuUp() && hung && (name === 'select' || name === 'lower')) {
        if (name === 'select') {
          pressMenu(side);
        } else {
          menu.enter();
        }
      } else if (name === 'smaller' || name === 'larger') {
        onSize(name === 'larger' ? 1 : -1);
      } else {
        deps.onButton(name, repeat);
      }
    });
    /*
     * THE WORLD WAITS FOR THE HEADSET. A Quest 3 fades the page out and the
     * session in over its first seconds, visible, then hidden, then visible.
     * With a heavy frame in the middle of that it stopped asking for frames,
     * for good, in most of the flights flown. So the first frames are only the
     * glass, and the world starts once it has stayed visible.
     */
    if (settling > 0) {
      if (session.visibilityState === 'visible') {
        settleBy = settleBy || now + SETTLE_MS;
        settling = now >= settleBy ? 0 : settling - 1;
      } else {
        settleBy = 0;
        settling = deps.settle;
      }
      if (settling > 0) {
        present();
        return;
      }
      note('settled');
      /* The first poses are of a headset still finding the room. */
      ahead = head;
      hung = null;
    }
    deps.onFrame();
    /* A button in that frame may have ended the session. */
    if (session) {
      present();
    }
  }

  function glass(s) {
    /* The glass is less than the headset's own pixels unless it is asked
     * for, which only the sharpest picture has anything to put in. */
    const own = mode === 'vr' && sharp === 'max' && XRWebGLLayer.getNativeFramebufferScaleFactor
      ? { framebufferScaleFactor: XRWebGLLayer.getNativeFramebufferScaleFactor(s) } : {};
    const l = new XRWebGLLayer(s, renderer.getContext(), {
      antialias: false, alpha: false, depth: false, stencil: false, ...own,
    });
    /* The screen is the middle and the edge both, so no blurring of the
     * edges to save the GPU: what is drawn here is two triangles. */
    if (l.fixedFoveation != null) {
      l.fixedFoveation = 0;
    }
    s.updateRenderState({ baseLayer: l });
    return l;
  }

  /*
   * Called on a timer while a session is up, because a headset that stops
   * asking for frames stops everything that runs in them. Hidden is its own
   * business. Otherwise it is asked again, on new glass, and a session that
   * will not start is ended: a paused page beats a world that stands still.
   */
  function mind(now) {
    if (!session) {
      return;
    }
    const state = session.visibilityState;
    if (counted.asked !== minded.asked || state !== minded.state || state === 'hidden') {
      if (counted.asked > minded.asked + 5) {
        minded.woken = 0;
      }
      Object.assign(minded, { asked: counted.asked, state, at: now });
      return;
    }
    if (now - minded.at < QUIET_MS) {
      return;
    }
    minded.at = now;
    if (minded.woken < WAKES) {
      minded.woken += 1;
      note(`wake ${minded.woken}`);
      if (session.cancelAnimationFrame) {
        session.cancelAnimationFrame(owed);
      }
      layer = glass(session);
      owed = session.requestAnimationFrame(xrFrame);
    } else if (state === 'visible' || counted.asked < 60) {
      note('lost');
      if (deps.onLost) {
        deps.onLost();
      }
      stop();
    }
  }

  function ended() {
    note('end');
    session = null;
    layer = null;
    viewer = null;
    sticks.clear();
    freeResources();
    deps.onEnd();
  }

  /*
   * Into the headset. Called straight from a click or a key: the browser
   * wants the gesture, so nothing is awaited before requestSession. Throws
   * what the browser throws.
   */
  async function start() {
    if (session || starting || !xr) {
      return;
    }
    starting = true;
    let s = null;
    let over = false;
    try {
      if (deps.warm) {
        note('warm');
        await deps.warm();
      }
      note('ask');
      s = (deps.lent && deps.lent()) || await xr.requestSession('immersive-vr');
      note('session');
      /* From here and not from the end of this: the pilot can leave while the
       * rest is still being set up, and a session nobody hears the end of
       * holds the page's own loop parked for good. */
      s.addEventListener('end', () => {
        over = true;
        if (s === session) {
          ended();
        }
      }, { once: true });
      const gl = renderer.getContext();
      await gl.makeXRCompatible();
      note('compatible');
      const l = glass(s);
      note('layer');
      viewer = await s.requestReferenceSpace('viewer');
      if (over) {
        return;
      }
      /* The screen does without it, head tracking does not. */
      room = await s.requestReferenceSpace('local').catch(() => null);
      if (over) {
        return;
      }
      note('spaces');
      Object.assign(counted, { asked: 0, blind: 0, shown: 0 });
      rateSaid = 0;
      rateN = 0;
      head = null;
      ahead = null;
      turned = null;
      drawn = null;
      seen = null;
      res = buildResources(gl);
      giveBack();
      layer = l;
      openUntil = 0;
      opened = false;
      settling = deps.settle || 0;
      settleBy = 0;
      Object.assign(minded, { asked: -1, state: '', woken: 0 });
      panel.reset();
      if (menu) {
        menu.reset();
      }
      hung = null;
      inRoom = null;
      rays = [];
      said.rows = null;
      s.addEventListener('visibilitychange', () => {
        note(`visibility ${s.visibilityState}`);
        /* At once, because a headset taken off gives no more frames. */
        if (s === session && opened && s.visibilityState !== 'visible') {
          deps.onBlur();
        }
      });
      session = s;
      note('start');
      deps.onStart(sticks);
      owed = s.requestAnimationFrame(xrFrame);
      note('started');
    } catch (e) {
      note(`failed ${e && e.message}`);
      if (over) {
        /* Left while it was starting, which is an answer and not a fault. */
        return;
      }
      if (s) {
        s.end().catch(() => {});
      }
      throw e;
    } finally {
      starting = false;
    }
  }

  function stop() {
    if (session) {
      session.end().catch(() => {});
    }
  }

  /* A lent session goes back to whoever opened it, still up. */
  function release() {
    if (session) {
      session.cancelAnimationFrame(owed);
      ended();
    }
  }

  return {
    supported,
    start,
    stop,
    release,
    mind,
    grab,
    presenting: () => session !== null,
    look,
    /* Where the head points now is straight ahead from here on. */
    recentre: () => { ahead = head; },
    /* Asked for and not up yet: the page is already covered. */
    starting: () => starting,
    /* One of GOGGLES_SCREENS. The shell draws the picture in its shape. */
    setScreen(next) {
      if (next !== screen) {
        screen = next;
        fov = readFov(next);
      }
    },
    screen: () => screen,
    /* One of VR_MODES. The page itself has nothing to show in here. */
    setMode(next) {
      mode = next === 'web' ? 'fpv' : next;
    },
    /* One of VR_SHARP. */
    setSharp(next) {
      sharp = next;
    },
    /* The size the shell draws at, one eye at a time. */
    canvas() {
      if (mode === 'vr') {
        return VR_SHARP[sharp];
      }
      return mode === 'fpv' ? screen : { w: Math.round(screen.w * HALF), h: Math.round(screen.h * HALF) };
    },
    eyes,
    counted,
    visibility: () => (session ? session.visibilityState : ''),
    /* Open, on the pilot's face, and the world running in it. */
    calm: () => Boolean(session) && settling === 0 && session.visibilityState === 'visible',
    /* Frames of the world drawn in the last second. */
    rate: () => rateSaid,
    fov: () => fov,
  };
}
