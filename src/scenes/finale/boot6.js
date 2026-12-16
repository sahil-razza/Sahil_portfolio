/**
 * Scene 10 — Contact & Cinematic Finale WebGL Atmospheric Plate.
 * Crimson ember, drifting volumetric fog, and grain behind the closing
 * SAHIL RAZZA wordmark and contact experience.
 */

import {
  createGL, program, unitQuad, texture, upload, bind, loadImage,
} from '../../gl/renderer.js';
import { ASSETS } from '../../config/assets.js';
import { damp } from '../../lib/ease.js';

const V6 = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = vec2(aPos.x, 1.0 - aPos.y);
  gl_Position = vec4(aPos * 2.0 - 1.0, 0.0, 1.0);
}`;

const F6_FINALE = `#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uGrain;
uniform sampler2D uGrunge;
uniform vec2 uRes;
uniform float uTime;
uniform float uAspect;
uniform vec2 uPar;
out vec4 frag;

void main() {
  vec2 p = vUV;
  vec2 c = vec2(0.5 - uPar.x * 0.02, 0.62 - uPar.y * 0.015);
  vec2 d = (p - c) * vec2(uAspect, 1.0);
  float r = length(d);

  vec3 col = vec3(0.031, 0.031, 0.034);

  // Drifting red fog clouds
  float fog1 = texture(uGrunge, p * vec2(1.2, 0.8) + vec2(uTime * 0.008, -uTime * 0.004)).r;
  float fog2 = texture(uGrunge, p * vec2(2.1, 1.4) + vec2(-uTime * 0.006, uTime * 0.005)).r;
  float fog = mix(fog1, fog2, 0.45);

  float ember = exp(-r * r * 2.4);
  float breathe = 0.88 + 0.12 * sin(uTime * 0.65);
  col += vec3(0.18, 0.018, 0.022) * ember * breathe;
  col += vec3(0.14, 0.015, 0.018) * fog * ember * 1.15;

  float g = texture(uGrain, p * (uRes / 512.0) + vec2(uTime * 0.003, 0.0)).r;
  col += (g - 0.5) * 0.026;

  vec2 v = (p - 0.5) * vec2(uAspect, 1.0);
  col *= 1.0 - smoothstep(0.40, 1.20, length(v)) * 0.88;

  frag = vec4(col, 1.0);
}`;

export async function initFinale() {
  const section = document.getElementById('contact');
  const canvas = document.getElementById('finStage');
  if (!section || !canvas) return null;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = createGL(canvas);
  if (!gl) {
    section.classList.add('is-fallback', 'is-live');
    return null;
  }

  const prog = program(gl, V6, F6_FINALE, 'finale');
  const quad = unitQuad(gl);
  const grainTex = texture(gl, { wrap: 'repeat' });
  const grungeTex = texture(gl, { wrap: 'repeat' });

  const [grainImg, grungeImg] = await Promise.all([
    loadImage(ASSETS.TEXTURES.grain),
    loadImage(ASSETS.TEXTURES.grunge),
  ]);
  upload(gl, grainTex, grainImg);
  upload(gl, grungeTex, grungeImg);

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = section.clientWidth || window.innerWidth;
    const h = section.clientHeight || window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  resize();
  window.addEventListener('resize', resize);

  const ptr = { x: 0, y: 0, tx: 0, ty: 0, inside: false };
  section.addEventListener('pointermove', (e) => {
    const r = section.getBoundingClientRect();
    ptr.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    ptr.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
    ptr.inside = true;
  }, { passive: true });
  section.addEventListener('pointerleave', () => { ptr.inside = false; });

  const state = { running: false, visible: false, raf: 0, last: 0, t0: 0 };

  const frame = (now) => {
    if (!state.running) return;
    const dt = Math.min(0.05, (now - state.last) / 1000 || 0.016);
    state.last = now;
    const t = reduced ? 1.5 : (now - state.t0) / 1000;

    ptr.x = damp(ptr.x, ptr.inside ? ptr.tx : 0, 2.5, dt);
    ptr.y = damp(ptr.y, ptr.inside ? ptr.ty : 0, 2.5, dt);

    gl.clearColor(0.031, 0.031, 0.034, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog.p);
    gl.bindVertexArray(quad);
    gl.uniform1i(prog.u.uGrain, bind(gl, grainTex, 0));
    gl.uniform1i(prog.u.uGrunge, bind(gl, grungeTex, 1));
    gl.uniform2f(prog.u.uRes, canvas.width, canvas.height);
    gl.uniform1f(prog.u.uTime, t);
    gl.uniform1f(prog.u.uAspect, canvas.width / Math.max(canvas.height, 1));
    gl.uniform2f(prog.u.uPar, ptr.x, ptr.y);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);

    if (!reduced) state.raf = requestAnimationFrame(frame);
  };

  const start = () => {
    if (state.running) return;
    state.running = true;
    state.last = performance.now();
    if (!state.t0) state.t0 = performance.now();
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
  }, { threshold: 0.08 }).observe(section);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') stop();
    else if (state.visible) start();
  });

  return { section };
}
