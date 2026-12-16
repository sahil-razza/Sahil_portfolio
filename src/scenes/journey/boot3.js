/**
 * Scene 03 — MY JOURNEY lifecycle.
 * Connects the WebGL clock & timeline arc to crisp, accessible milestone cards
 * and portrait mobile controls.
 */

import { createGL } from '../../gl/renderer.js';
import { Chrono, T3 } from './chrono.js';
import { timeAt } from './layout3.js';
import { JOURNEY_NODES } from '../../data/milestones.js';

export async function initJourney() {
  const section = document.getElementById('journey');
  const canvas = document.getElementById('chronoStage');
  const deck = document.getElementById('chronoDeck');
  const detailBox = document.getElementById('chronoDetail');
  if (!section || !canvas || !deck) return null;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarseMQ = matchMedia('(pointer: coarse)');

  const gl = createGL(canvas);
  let chrono = null;
  if (gl) {
    chrono = new Chrono(canvas, gl);
    await chrono.load();
  } else {
    section.classList.add('is-fallback', 'is-live');
  }

  let currentActive = 1;
  function updateDetail(idx) {
    const item = JOURNEY_NODES[idx];
    if (!detailBox || !item) return;
    detailBox.innerHTML =
      `<span class="chrono__detailBadge is-${item.phaseKind}">${item.phase}</span>`
      + `<strong class="chrono__detailTitle">${item.year} — ${item.title}</strong>`
      + `<p class="chrono__detailSub">${item.subtitle}</p>`
      + `<p class="chrono__detailDesc">${item.summary}</p>`;
  }

  function setTarget(u) {
    const clamped = Math.max(0, Math.min(JOURNEY_NODES.length - 1, u));
    if (chrono) chrono.targetU = clamped;
    const rounded = Math.round(clamped);
    if (!chrono && rounded !== currentActive) {
      currentActive = rounded;
      syncClasses(rounded);
    }
  }

  const cards = JOURNEY_NODES.map((item, i) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = `yr yr--${item.phaseKind}`;
    el.dataset.i = String(i);
    el.setAttribute('aria-label', `${item.year} — ${item.title} (${item.phase})`);
    el.innerHTML =
      `<span class="yr__frame">`
      + `<span class="yr__phase yr__phase--${item.phaseKind}">${item.phase}</span>`
      + `<span class="yr__year">${item.year}</span>`
      + `<span class="yr__key">${item.title}</span>`
      + `<span class="yr__sub">${item.subtitle}</span>`
      + `<span class="yr__lines">${item.lines.map((l) => `<i>${l}</i>`).join('')}</span>`
      + `</span>`;
    deck.appendChild(el);
    return el;
  });

  const labels = JOURNEY_NODES.map((item, i) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'yr-tag';
    el.textContent = item.shortLabel;
    el.tabIndex = -1;
    el.setAttribute('aria-label', `Select ${item.year}`);
    el.addEventListener('click', () => setTarget(i));
    el.addEventListener('pointerenter', () => { if (!coarseMQ.matches) setTarget(i); });
    deck.appendChild(el);
    return el;
  });

  function syncClasses(activeIdx) {
    cards.forEach((el, i) => el.classList.toggle('is-active', i === activeIdx));
    labels.forEach((el, i) => el.classList.toggle('is-active', i === activeIdx));
    section.dataset.year = JOURNEY_NODES[activeIdx].year;
    updateDetail(activeIdx);
  }
  syncClasses(1);

  function place() {
    const pin = section.querySelector('.chrono__pin');
    const w = pin?.clientWidth || window.innerWidth;
    const h = pin?.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!chrono) return;
    const L = chrono.resize(w, h, dpr);
    const portrait = L.portrait;

    for (let i = 0; i < cards.length; i++) {
      const c = L.cards[i];
      const el = cards[i];
      el.style.width = `${c.w}px`;
      el.style.left = `${c.x}px`;
      el.style.top = `${c.y}px`;
      const tilt = portrait ? 0 : (L.angles[i] - L.angles[2]) * 11;
      el.style.setProperty('--tilt', `${tilt.toFixed(2)}deg`);
      el.style.setProperty('--depth', String(i));

      const n = L.nodes[i];
      labels[i].style.left = `${n[0]}px`;
      labels[i].style.top = `${n[1]}px`;
      labels[i].style.fontSize = `${Math.max(13, Math.min(18, c.w * 0.085))}px`;
    }
    section.classList.toggle('is-portrait', portrait);
  }
  place();

  let resizeId;
  window.addEventListener('resize', () => {
    clearTimeout(resizeId);
    resizeId = setTimeout(place, 140);
  });

  section.addEventListener('pointermove', (e) => {
    if (coarseMQ.matches || !chrono) return;
    const r = canvas.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    chrono.pointer.tx = (px / r.width) * 2 - 1;
    chrono.pointer.ty = (py / r.height) * 2 - 1;
    chrono.pointer.inside = true;
    const { u, dist } = timeAt(chrono.layout, px, py);
    if (dist < r.height * 0.45) setTarget(u);
  }, { passive: true });

  section.addEventListener('pointerleave', () => {
    if (chrono) chrono.pointer.inside = false;
  });

  cards.forEach((el, i) => {
    el.addEventListener('pointerenter', () => { if (!coarseMQ.matches) setTarget(i); });
    el.addEventListener('click', () => setTarget(i));
    el.addEventListener('focus', () => setTarget(i));
  });

  const state = { started: 0, running: false, visible: false, raf: 0, last: 0 };
  let lastActive = -1;

  const frame = (now) => {
    if (!state.running || !chrono) return;
    const dt = Math.min(0.05, (now - state.last) / 1000 || 0.016);
    state.last = now;
    const t = reduced ? T3.live + 2 : (now - state.started) / 1000;
    const s = chrono.render(t, dt);

    if (s) {
      if (s.live) section.classList.add('is-live');
      for (let i = 0; i < cards.length; i++) {
        const near = 1 - Math.min(1, Math.abs(i - chrono.u));
        cards[i].style.setProperty('--in', s.cards[i].toFixed(3));
        cards[i].style.setProperty('--near', near.toFixed(3));
        labels[i].style.setProperty('--in', s.nodes[i].toFixed(3));
        labels[i].style.setProperty('--near', near.toFixed(3));
      }
      if (chrono.active !== lastActive) {
        lastActive = chrono.active;
        syncClasses(chrono.active);
      }
    }
    state.raf = requestAnimationFrame(frame);
  };

  const start = () => {
    if (state.running) return;
    state.running = true;
    state.last = performance.now();
    if (!state.started) state.started = performance.now();
    if (chrono) state.raf = requestAnimationFrame(frame);
    else {
      section.classList.add('is-live');
      cards.forEach((c, i) => {
        c.style.setProperty('--in', '1');
        c.style.setProperty('--near', i === 1 ? '1' : '0.35');
      });
    }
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
  }, { threshold: 0.14 }).observe(section);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') stop();
    else if (state.visible) start();
  });

  return { chrono, section, setTarget };
}
