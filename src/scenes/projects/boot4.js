/**
 * Scene 04 — Project Universe ("THINGS I'M BUILDING").
 * Combines a procedural WebGL2 spotlight & wet-floor room with 3D
 * depth-layered project panels and an accessible project inspection modal.
 */

import {
  createGL, program, unitQuad, texture, upload, bind, loadImage,
} from '../../gl/renderer.js';
import { PROJECTS } from '../../data/projects.js';
import { ASSETS } from '../../config/assets.js';
import { damp, clamp } from '../../lib/ease.js';

const V4 = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = vec2(aPos.x, 1.0 - aPos.y);
  gl_Position = vec4(aPos * 2.0 - 1.0, 0.0, 1.0);
}`;

const F4_ROOM = `#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uGrain;
uniform vec2 uRes;
uniform float uTime;
uniform float uAspect;
uniform vec2 uPar;
uniform float uDolly;
out vec4 frag;

void main() {
  vec2 p = vUV;
  vec2 center = vec2(0.5 - uPar.x * 0.025, 0.44 - uPar.y * 0.015);
  vec2 d = (p - center) * vec2(uAspect, 1.0);
  float r = length(d);

  vec3 col = vec3(0.031, 0.031, 0.034);
  // Overhead red/crimson spotlight bloom
  col += vec3(0.11, 0.016, 0.018) * exp(-r * r * (4.8 - uDolly * 1.1));

  // Wet studio floor reflection below horizon
  float horizon = 0.62;
  if (p.y > horizon) {
    float depth = (p.y - horizon) / (1.0 - horizon);
    float ring = smoothstep(0.015, 0.0, abs(length(vec2((p.x - 0.5) * uAspect, (p.y - 0.78) / 0.24)) - 0.42));
    col += vec3(0.75, 0.14, 0.14) * ring * 0.18 * (1.0 - depth * 0.4);
    float streak = exp(-abs(p.x - center.x) * uAspect * 3.0) * (1.0 - depth);
    col += vec3(0.14, 0.02, 0.022) * streak * 0.42;
    col *= mix(1.0, 0.45, depth);
  }

  float g = texture(uGrain, p * (uRes / 512.0) * 0.5 + vec2(uTime * 0.002, 0.0)).r;
  col += (g - 0.5) * 0.024;
  vec2 v = (p - 0.5) * vec2(uAspect, 1.0);
  col *= 1.0 - smoothstep(0.45, 1.22, length(v)) * 0.85;

  frag = vec4(col, 1.0);
}`;

export async function initProjects() {
  const section = document.getElementById('projects');
  const canvas = document.getElementById('galleryStage');
  const deck = document.getElementById('galleryDeck');
  const modal = document.getElementById('projectModal');
  const modalBody = document.getElementById('projectModalBody');
  const modalClose = document.getElementById('projectModalClose');
  if (!section || !deck) return null;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = canvas ? createGL(canvas) : null;
  let prog = null;
  let quad = null;
  let grainTex = null;

  if (gl) {
    prog = program(gl, V4, F4_ROOM, 'proj-room');
    quad = unitQuad(gl);
    grainTex = texture(gl, { wrap: 'repeat' });
    const img = await loadImage(ASSETS.TEXTURES.grain);
    upload(gl, grainTex, img);
  }

  // Render reusable project panels from PROJECTS registry
  deck.innerHTML = '';
  const panelEls = PROJECTS.map((proj, i) => {
    const card = document.createElement('article');
    card.className = `proj-panel proj-panel--${proj.statusTone}`;
    card.style.setProperty('--depth', String(proj.depth));
    card.style.setProperty('--i', String(i));

    const stackPreview = proj.technologies.slice(0, 6)
      .map((t) => `<span>${t}</span>`).join('');

    card.innerHTML =
      `<button type="button" class="proj-panel__btn" aria-label="Inspect project ${proj.title}">`
      + `<div class="proj-panel__media">`
      + `<img src="${proj.screenshot}" alt="${proj.screenshotAlt}" loading="lazy" decoding="async">`
      + `<span class="proj-panel__index">${proj.index}</span>`
      + `<span class="proj-panel__status is-${proj.statusTone}">${proj.status}</span>`
      + `</div>`
      + `<div class="proj-panel__body">`
      + `<p class="proj-panel__cat">${proj.category}</p>`
      + `<h3 class="proj-panel__title">${proj.title}</h3>`
      + `<p class="proj-panel__sub">${proj.subtitle}</p>`
      + `<p class="proj-panel__desc">${proj.description}</p>`
      + `<div class="proj-panel__stack">${stackPreview}</div>`
      + `<span class="proj-panel__cta">Inspect Architecture <span aria-hidden="true">→</span></span>`
      + `</div>`
      + `</button>`;

    const btn = card.querySelector('.proj-panel__btn');
    btn.addEventListener('click', () => openModal(proj, btn));
    deck.appendChild(card);
    return card;
  });

  // Hover depth focus
  deck.addEventListener('pointerover', (e) => {
    if (e.target.closest('.proj-panel')) deck.classList.add('is-hot');
  });
  deck.addEventListener('pointerout', (e) => {
    if (!e.relatedTarget || !e.relatedTarget.closest('.proj-panel')) {
      deck.classList.remove('is-hot');
    }
  });

  // Modal inspection view
  let lastTrigger = null;
  function openModal(proj, triggerEl) {
    if (!modal || !modalBody) return;
    lastTrigger = triggerEl || document.activeElement;
    const linksHtml = [
      proj.githubUrl
        ? `<a class="btn btn--ghost" href="${proj.githubUrl}" target="_blank" rel="noopener noreferrer">GitHub Repository</a>`
        : '',
      proj.liveUrl
        ? `<a class="btn btn--primary" href="${proj.liveUrl}"${proj.liveUrl.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : ''}>Live Preview</a>`
        : '<span class="proj-modal__nolive">Live deployment pending completion</span>',
    ].join('');

    modalBody.innerHTML =
      `<div class="proj-modal__top">`
      + `<span class="proj-panel__status is-${proj.statusTone}">${proj.status}</span>`
      + `<span class="proj-modal__cat">${proj.index} // ${proj.category}</span>`
      + `</div>`
      + `<h3 class="proj-modal__title" id="projectModalTitle">${proj.title}</h3>`
      + `<p class="proj-modal__sub">${proj.subtitle}</p>`
      + `<div class="proj-modal__img"><img src="${proj.screenshot}" alt="${proj.screenshotAlt}"></div>`
      + `<div class="proj-modal__grid">`
      + `<div><h4>Problem Statement</h4><p>${proj.problemStatement}</p>`
      + `<h4>Overview</h4><p>${proj.description}</p></div>`
      + `<div><h4>Key Architecture &amp; Scope</h4>`
      + `<ul class="proj-modal__list">${proj.features.map((f) => `<li>${f}</li>`).join('')}</ul>`
      + `<h4>Technologies</h4>`
      + `<div class="proj-panel__stack">${proj.technologies.map((t) => `<span>${t}</span>`).join('')}</div>`
      + `</div></div>`
      + `<div class="proj-modal__actions">${linksHtml}</div>`;

    modalBody.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const href = a.getAttribute('href');
        e.preventDefault();
        closeModal();
        if (href === '#hero') {
          window.scrollTo({ top: 0, left: 0, behavior: reduced ? 'auto' : 'smooth' });
        } else {
          document.querySelector(href)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        }
      });
    });

    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add('is-open'));
    document.documentElement.classList.add('is-modal');
    modalClose?.focus();
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.classList.remove('is-open');
    document.documentElement.classList.remove('is-modal');
    setTimeout(() => {
      if (!modal.classList.contains('is-open')) modal.hidden = true;
    }, 260);
    if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
  }

  modalClose?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  window.addEventListener('keydown', (e) => {
    if (!modal || modal.hidden) return;
    if (e.key === 'Escape') {
      closeModal();
      return;
    }
    if (e.key === 'Tab') {
      const focusables = [...modal.querySelectorAll('a[href], button:not(:disabled), [tabindex]:not([tabindex="-1"])')];
      if (!focusables.length) return;
      const first = focusables[0];
      const lastEl = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // WebGL backdrop resize & loop
  function resize() {
    if (!gl || !canvas) return;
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
    const t = reduced ? 2 : (now - state.t0) / 1000;

    ptr.x = damp(ptr.x, ptr.inside ? ptr.tx : 0, 3.0, dt);
    ptr.y = damp(ptr.y, ptr.inside ? ptr.ty : 0, 3.0, dt);

    const r = section.getBoundingClientRect();
    const dolly = clamp(1 - Math.abs(r.top) / Math.max(window.innerHeight, 1), 0, 1);

    if (gl && prog) {
      gl.clearColor(0.031, 0.031, 0.034, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog.p);
      gl.bindVertexArray(quad);
      gl.uniform1i(prog.u.uGrain, bind(gl, grainTex, 0));
      gl.uniform2f(prog.u.uRes, canvas.width, canvas.height);
      gl.uniform1f(prog.u.uTime, t);
      gl.uniform1f(prog.u.uAspect, canvas.width / Math.max(canvas.height, 1));
      gl.uniform2f(prog.u.uPar, ptr.x, ptr.y);
      gl.uniform1f(prog.u.uDolly, dolly);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindVertexArray(null);
    }

    if (!reduced && window.innerWidth >= 960 && !document.documentElement.classList.contains('is-modal')) {
      deck.style.transform =
        `rotateY(${(ptr.x * 1.8).toFixed(2)}deg) rotateX(${(-ptr.y * 1.2).toFixed(2)}deg)`;
      panelEls.forEach((el, idx) => {
        const d = PROJECTS[idx].depth;
        const ox = ptr.x * (8 + (1 - d) * 14);
        const oy = ptr.y * (5 + (1 - d) * 8);
        el.style.transform = `translate3d(${ox.toFixed(1)}px, ${oy.toFixed(1)}px, 0)`;
      });
    } else {
      deck.style.transform = '';
      panelEls.forEach((el) => { el.style.transform = ''; });
    }

    state.raf = requestAnimationFrame(frame);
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
  }, { threshold: 0.1 }).observe(section);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') stop();
    else if (state.visible) start();
  });

  return { section, openModal, closeModal };
}
