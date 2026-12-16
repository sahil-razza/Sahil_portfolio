/**
 * Scene 02 — My Digital Universe WebGL renderer + boot lifecycle.
 * Pairs the procedural WebGL2 room (core ring, light-painting ribbon,
 * depth-of-field embers) with interactive 3D-projected domain nodes and
 * Sahil Razza's authentic introduction & designed portrait placeholder.
 */

import {
  createGL, program, unitQuad, texture, upload, bind, loadImage,
} from '../../gl/renderer.js';
import {
  V2_FULL, F2_ENV, F2_RING, V2_RIBBON, F2_RIBBON, V2_SPARK, F2_SPARK, F2_POST,
} from './shaders2.js';
import { Ribbon } from './ribbon.js';
import { Sparks } from './particles.js';
import { perspective, multiply, projectPoint } from '../../lib/mat4.js';
import { damp, clamp, smoothstep, span } from '../../lib/ease.js';
import { ASSETS } from '../../config/assets.js';
import { PROFILE } from '../../data/profile.js';

const CAM_Z = 8.4;
const FOV = 0.85;

// Orbital coordinates for the 7 domain nodes in 3D space around the crimson core
const ORBIT_SLOTS = [
  [-2.6, 1.55, 1.1],
  [2.55, 1.45, 0.9],
  [-3.1, 0.05, 1.6],
  [3.05, -0.05, 1.4],
  [-2.2, -1.45, 1.2],
  [2.3, -1.5, 1.0],
  [0.0, 2.1, 0.7],
];

class UniverseGL {
  constructor(canvas, gl) {
    this.canvas = canvas;
    this.gl = gl;
    this.progs = {
      env: program(gl, V2_FULL, F2_ENV, 'uni-env'),
      ring: program(gl, V2_FULL, F2_RING, 'uni-ring'),
      ribbon: program(gl, V2_RIBBON, F2_RIBBON, 'uni-ribbon'),
      spark: program(gl, V2_SPARK, F2_SPARK, 'uni-spark'),
      post: program(gl, V2_FULL, F2_POST, 'uni-post'),
    };
    this.quad = unitQuad(gl);
    this.ribbon = new Ribbon(gl, 1.4);
    this.sparks = new Sparks(gl, 650);
    this.tex = { grain: texture(gl, { wrap: 'repeat' }) };
    this.proj = new Float32Array(16);
    this.mvp = new Float32Array(16);
    this.pointer = { x: 0, y: 0, tx: 0, ty: 0, inside: false };
    this.res = [1, 1];
    this.dolly = 0;
  }

  async load() {
    const grain = await loadImage(ASSETS.TEXTURES.grain);
    upload(this.gl, this.tex.grain, grain);
  }

  resize(w, h, dpr) {
    const W = Math.round(w * dpr);
    const H = Math.round(h * dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
    }
    this.res = [W, H];
    this.cssW = w;
    this.cssH = h;
    const aspect = W / H;
    perspective(FOV, aspect, 0.1, 100, this.proj);
    this.ringScale = aspect < 1 ? 0.56 : 0.96;
    this.core = aspect < 1 ? [0.5, 0.34] : [0.64, 0.50];
  }

  render(t, dt, scroll) {
    const gl = this.gl;
    const [W, H] = this.res;
    const aspect = W / H;

    const wake = smoothstep(0, 1, span(t, 0.1, 1.6));
    const ringLife = smoothstep(0, 1, span(t, 0.4, 2.0));
    const ribbonDraw = smoothstep(0, 1, span(t, 0.8, 3.2));

    const p = this.pointer;
    p.x = damp(p.x, p.inside ? p.tx : 0, 3.0, dt);
    p.y = damp(p.y, p.inside ? p.ty : 0, 3.0, dt);
    this.dolly = damp(this.dolly, scroll * 1.35, 4.0, dt);

    const view = new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      -p.x * 0.25, -p.y * 0.16, -(CAM_Z + this.dolly), 1,
    ]);
    multiply(this.proj, view, this.mvp);

    gl.viewport(0, 0, W, H);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0.031, 0.031, 0.031, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindVertexArray(this.quad);

    this.ribbon.update(t, 0.095 + 0.025 * Math.sin(t * 0.9),
      Math.max(ribbonDraw, 0.001), Math.min(1, ribbonDraw * 2.1));
    const hp3 = this.ribbon.headPos;
    const hndc = projectPoint(this.mvp, hp3[0], hp3[1], hp3[2]);
    const headScr = [(hndc[0] + 1) * 0.5, (1 - hndc[1]) * 0.5, wake * 0.85];

    // 1. Environment
    {
      const pr = this.progs.env;
      gl.useProgram(pr.p);
      gl.uniform1i(pr.u.uGrain, bind(gl, this.tex.grain, 0));
      gl.uniform2f(pr.u.uRes, W, H);
      gl.uniform1f(pr.u.uTime, t);
      gl.uniform1f(pr.u.uAspect, aspect);
      gl.uniform1f(pr.u.uWake, wake);
      gl.uniform2f(pr.u.uCore, this.core[0], this.core[1]);
      gl.uniform3f(pr.u.uStroke, headScr[0], headScr[1], headScr[2]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // 2. Core rings
    gl.blendFunc(gl.ONE, gl.ONE);
    {
      const pr = this.progs.ring;
      gl.useProgram(pr.p);
      gl.uniform1f(pr.u.uTime, t);
      gl.uniform1f(pr.u.uAspect, aspect);
      gl.uniform1f(pr.u.uLife, ringLife);
      gl.uniform2f(pr.u.uCore, this.core[0], this.core[1]);
      gl.uniform1f(pr.u.uScale, this.ringScale);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.bindVertexArray(null);

    // 3. Light-painting ribbon
    {
      const pr = this.progs.ribbon;
      gl.useProgram(pr.p);
      gl.uniformMatrix4fv(pr.u.uMVP, false, this.mvp);
      gl.uniform1f(pr.u.uIntensity, 0.48 + 0.65 * wake);
      gl.uniform1f(pr.u.uTime, t);
      this.ribbon.draw();
    }

    // 4. Embers
    {
      const pr = this.progs.spark;
      gl.useProgram(pr.p);
      gl.uniformMatrix4fv(pr.u.uMVP, false, this.mvp);
      gl.uniform1f(pr.u.uTime, t);
      gl.uniform1f(pr.u.uLife, 0.3 + 0.7 * wake);
      gl.uniform2f(pr.u.uPointer, p.x, p.y);
      gl.uniform3f(pr.u.uHead, hp3[0], hp3[1], hp3[2]);
      gl.uniform1f(pr.u.uRes, H);
      this.sparks.draw();
    }

    // 5. Post grain
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.quad);
    {
      const pr = this.progs.post;
      gl.useProgram(pr.p);
      gl.uniform1i(pr.u.uGrain, bind(gl, this.tex.grain, 0));
      gl.uniform2f(pr.u.uRes, W, H);
      gl.uniform1f(pr.u.uTime, t);
      gl.uniform1f(pr.u.uAmount, 0.032);
      gl.uniform1f(pr.u.uAspect, aspect);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.bindVertexArray(null);
    return { pointer: p };
  }
}

export async function initUniverse() {
  const section = document.getElementById('about');
  const canvas = document.getElementById('universeStage');
  const nodesWrap = document.getElementById('universeNodes');
  const focusCode = document.getElementById('universeFocusCode');
  const focusTitle = document.getElementById('universeFocusTitle');
  const focusNote = document.getElementById('universeFocusNote');
  if (!section || !canvas || !nodesWrap) return null;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = createGL(canvas);
  let uni = null;

  if (gl) {
    uni = new UniverseGL(canvas, gl);
    await uni.load();
  } else {
    section.classList.add('is-fallback');
  }

  // Build interactive 3D-tracked domain nodes
  let activeIdx = 0;
  const nodeEls = PROFILE.universeDomains.map((dom, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'uni-node' + (i === 0 ? ' is-active' : '');
    btn.dataset.index = String(i);
    btn.innerHTML =
      `<span class="uni-node__dot" aria-hidden="true"></span>`
      + `<span class="uni-node__code">${dom.code}</span>`
      + `<span class="uni-node__label">${dom.label}</span>`;
    const select = () => {
      activeIdx = i;
      nodeEls.forEach((el, k) => el.classList.toggle('is-active', k === i));
      if (focusCode) focusCode.textContent = dom.code;
      if (focusTitle) focusTitle.textContent = dom.label;
      if (focusNote) focusNote.textContent = dom.note;
    };
    btn.addEventListener('click', select);
    btn.addEventListener('pointerenter', select);
    btn.addEventListener('focus', select);
    nodesWrap.appendChild(btn);
    return btn;
  });

  function place() {
    if (!uni) return;
    const r = section.getBoundingClientRect();
    const w = r.width || window.innerWidth;
    const h = Math.min(window.innerHeight, section.querySelector('.universe__pin')?.clientHeight || window.innerHeight);
    uni.resize(w, h, Math.min(window.devicePixelRatio || 1, 2));
  }
  place();
  window.addEventListener('resize', place);

  section.addEventListener('pointermove', (e) => {
    if (!uni) return;
    const r = section.getBoundingClientRect();
    uni.pointer.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    uni.pointer.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
    uni.pointer.inside = true;
  }, { passive: true });
  section.addEventListener('pointerleave', () => {
    if (uni) uni.pointer.inside = false;
  });

  const state = { started: 0, running: false, visible: false, raf: 0, last: 0 };

  const frame = (now) => {
    if (!state.running) return;
    const dt = Math.min(0.05, (now - state.last) / 1000 || 0.016);
    state.last = now;
    const t = reduced ? 3.5 : (now - state.started) / 1000;

    const r = section.getBoundingClientRect();
    const sp = clamp(1 - Math.abs(r.top) / Math.max(window.innerHeight, 1), 0, 1);

    if (uni) {
      const res = uni.render(t, dt, sp);
      // Gentle orbital drift on desktop domain nodes
      const px = res?.pointer?.x || 0;
      const py = res?.pointer?.y || 0;
      const isDesktop = window.innerWidth >= 900;
      nodeEls.forEach((el, i) => {
        if (!isDesktop || reduced) {
          el.style.transform = '';
          return;
        }
        const slot = ORBIT_SLOTS[i] || [0, 0, 1];
        const driftX = Math.sin(t * 0.45 + i * 1.1) * 7 + px * slot[2] * 10;
        const driftY = Math.cos(t * 0.38 + i * 0.9) * 6 + py * slot[2] * 7;
        el.style.transform = `translate3d(${driftX.toFixed(1)}px, ${driftY.toFixed(1)}px, 0)`;
      });
    }

    state.raf = requestAnimationFrame(frame);
  };

  const start = () => {
    if (state.running) return;
    state.running = true;
    state.last = performance.now();
    if (!state.started) state.started = performance.now();
    section.classList.add('is-live');
    state.raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    state.running = false;
    cancelAnimationFrame(state.raf);
  };

  new IntersectionObserver((entries) => {
    for (const e of entries) {
      state.visible = e.isIntersecting;
      if (e.isIntersecting) start();
      else stop();
    }
  }, { threshold: 0.12 }).observe(section);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') stop();
    else if (state.visible) start();
  });

  return { section, uni, getActive: () => activeIdx };
}
