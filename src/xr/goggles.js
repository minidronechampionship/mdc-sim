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
 * SAME FRAME FOR BOTH EYES. The rectangle stands DISTANCE metres away with
 * the headset's own eye offsets, so the eyes converge on it comfortably, but
 * the picture on it is flat.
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
export const VR_MODES = ['web', 'fpv'];

const VERT = `#version 300 es
in vec2 p;
uniform mat4 proj;
uniform mat4 eye;
uniform vec3 size;
out vec2 uv;
void main() {
  uv = p * 0.5 + 0.5;
  gl_Position = proj * eye * vec4(p.x * size.x, p.y * size.y, -size.z, 1.0);
}`;

/* The canvas holds sRGB bytes and so does an XRWebGLLayer, so the picture is
 * passed through as it is. */
const FRAG = `#version 300 es
precision mediump float;
in vec2 uv;
uniform sampler2D tex;
out vec4 c;
void main() { c = texture(tex, uv); }`;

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
 */
export function createGoggles(deps) {
  const { renderer } = deps;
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
      picture: null,
      w: 0,
      h: 0,
      panelTex: null,
    };
  }

  function freeResources() {
    const { gl } = res;
    gl.deleteTexture(res.picture);
    gl.deleteTexture(res.panelTex);
    gl.deleteBuffer(res.vbo);
    gl.deleteVertexArray(res.vao);
    gl.deleteProgram(res.program);
    res = null;
  }

  function makeTexture(gl, format, w, h, levels) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, levels, format, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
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
   * cap, the GPU guard) leaves the last one up.
   */
  function grab() {
    if (!session) {
      return;
    }
    const { gl } = res;
    const w = gl.drawingBufferWidth;
    const h = gl.drawingBufferHeight;
    gl.activeTexture(gl.TEXTURE0);
    if (w !== res.w || h !== res.h) {
      gl.deleteTexture(res.picture);
      /* Mipmaps because the screen usually covers fewer of the headset's
       * pixels than the picture has, and a shimmer there is a gate's edge. */
      res.picture = makeTexture(gl, gl.RGB8, w, h, Math.floor(Math.log2(Math.max(w, h))) + 1);
      res.w = w;
      res.h = h;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, res.picture);
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);
    gl.generateMipmap(gl.TEXTURE_2D);
    giveBack();
  }

  function present(xrFrame) {
    const pose = xrFrame.getViewerPose(viewer);
    if (!pose) {
      return;
    }
    const { gl } = res;
    const aspect = res.w > 0 ? res.w / res.h : 16 / 9;
    deps.read(said);
    gl.activeTexture(gl.TEXTURE0);
    if (panel.draw(said, aspect)) {
      if (!res.panelTex) {
        res.panelTex = gl.createTexture();
      }
      gl.bindTexture(gl.TEXTURE_2D, res.panelTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, panel.canvas);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.STENCIL_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.BLEND);
    gl.colorMask(true, true, true, true);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(res.program);
    gl.bindVertexArray(res.vao);
    const halfW = DISTANCE * Math.tan((fov * Math.PI) / 360);
    gl.uniform3f(res.size, halfW, halfW / aspect, DISTANCE);
    for (const view of pose.views) {
      const vp = layer.getViewport(view);
      if (!vp) {
        continue;
      }
      gl.viewport(vp.x, vp.y, vp.width, vp.height);
      gl.uniformMatrix4fv(res.proj, false, view.projectionMatrix);
      gl.uniformMatrix4fv(res.eye, false, view.transform.inverse.matrix);
      if (res.picture) {
        gl.bindTexture(gl.TEXTURE_2D, res.picture);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (res.panelTex) {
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
    const pose = room && xrFrame.getPose(viewer, room);
    if (!pose) {
      return;
    }
    const { x, y, z, w } = pose.transform.orientation;
    head = {
      yaw: Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)),
      pitch: Math.asin(Math.max(-1, Math.min(1, 2 * (w * x - y * z)))),
      roll: Math.atan2(2 * (x * y + w * z), 1 - 2 * (x * x + z * z)),
    };
    ahead = ahead || head;
  }

  /* Where the head points from straight ahead, or null when it is not known.
   * Roll is from level and not from how the head was held. */
  function look() {
    return head && {
      yaw: head.yaw - ahead.yaw,
      pitch: head.pitch - ahead.pitch,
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
    session.requestAnimationFrame(xrFrame);
    if (openUntil === 0) {
      openUntil = now + OPENING_MS;
    } else if (!opened && now >= openUntil) {
      opened = true;
      if (session.visibilityState !== 'visible') {
        deps.onBlur();
      }
    }
    readHead(frame);
    sticks.update(session.inputSources, now, (name, repeat) => {
      if (name === 'smaller' || name === 'larger') {
        onSize(name === 'larger' ? 1 : -1);
      } else {
        deps.onButton(name, repeat);
      }
    });
    deps.onFrame();
    /* A button in that frame may have ended the session. */
    if (session) {
      present(frame);
    }
  }

  function ended() {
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
      s = await xr.requestSession('immersive-vr');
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
      const l = new XRWebGLLayer(s, gl, { antialias: false, alpha: false, depth: false, stencil: false });
      /* The screen is the middle and the edge both, so no blurring of the
       * edges to save the GPU: what is drawn here is two triangles. */
      if (l.fixedFoveation != null) {
        l.fixedFoveation = 0;
      }
      s.updateRenderState({ baseLayer: l });
      viewer = await s.requestReferenceSpace('viewer');
      if (over) {
        return;
      }
      /* The screen does without it, head tracking does not. */
      room = await s.requestReferenceSpace('local').catch(() => null);
      if (over) {
        return;
      }
      head = null;
      ahead = null;
      res = buildResources(gl);
      giveBack();
      layer = l;
      openUntil = 0;
      opened = false;
      panel.reset();
      s.addEventListener('visibilitychange', () => {
        /* At once, because a headset taken off gives no more frames. */
        if (s === session && opened && s.visibilityState !== 'visible') {
          deps.onBlur();
        }
      });
      session = s;
      deps.onStart(sticks);
      s.requestAnimationFrame(xrFrame);
    } catch (e) {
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

  return {
    supported,
    start,
    stop,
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
    fov: () => fov,
  };
}
