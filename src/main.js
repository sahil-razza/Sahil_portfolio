/**
 * Main orchestration & boot sequence for SAHIL RAZZA — Cinematic Digital Identity.
 */

import { ASSETS } from './config/assets.js';
import { Stage } from './scenes/hero/stage.js';
import { Clip } from './scenes/hero/clip.js';
import { computeLayout } from './scenes/hero/layout.js';
import { buildWord, fontsReady } from './scenes/hero/type.js';
import { Furniture } from './scenes/hero/furniture.js';
import { sample, letterOrder, CUES, T } from './scenes/hero/timeline.js';
import { damp, clamp } from './lib/ease.js';
import { initUniverse } from './scenes/universe/boot2.js';
import { initJourney } from './scenes/journey/boot3.js';
import { initProjects } from './scenes/projects/boot4.js';
import { initFinale } from './scenes/finale/boot6.js';
import { initSections } from './scenes/sections.js';

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

// Always land at top Home/Hero unless the visitor intentionally opened a deep hash link
if (!window.location.hash) {
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
}

const MIN_BLACK = 320;
const root = document.documentElement;
const boot = document.getElementById('boot');
const bootFill = document.getElementById('bootFill');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const app = {
  stage: null,
  furniture: null,
  clip: null,
  layout: null,
  word: null,
  order: [],
  t0: 0,
  fired: new Set(),
  pointer: { x: 0, y: 0, tx: 0, ty: 0 },
  running: false,
  heroOnScreen: true,
};

async function main() {
  const canvas = document.getElementById('stage');
  app.stage = new Stage(canvas);
  app.furniture = new Furniture(document);

  // Hydrate content sections and navigation immediately so controls never wait on media
  initSections();
  initNavigation();

  if (!app.stage.ok) {
    degrade('WebGL2 unavailable');
    return;
  }

  let done = 0;
  const total = 2;
  const tick = () => {
    if (bootFill) bootFill.style.width = `${Math.min(100, (++done / total) * 100)}%`;
  };

  const startedAt = performance.now();

  await Promise.all([
    fontsReady().then(tick),
    app.stage.loadTextures({
      grunge: ASSETS.TEXTURES.grunge,
      grain: ASSETS.TEXTURES.grain,
      poster: ASSETS.HERO_POSTER,
    }).then(tick),
  ]);

  layout();
  window.addEventListener('resize', debounce(layout, 140));
  window.addEventListener('orientationchange', () => setTimeout(layout, 220));

  // Load transparent walking WebM asynchronously without blocking the opening boot
  if (ASSETS.HERO_VIDEO.enabled && ASSETS.HERO_VIDEO.webm) {
    app.clip = new Clip({
      webm: ASSETS.HERO_VIDEO.webm,
      poster: ASSETS.HERO_POSTER,
      trackUrl: ASSETS.HERO_VIDEO.track,
      loopFade: ASSETS.HERO_VIDEO.loopFade,
    });
    app.clip.whenReady(6000).then(async (ok) => {
      if (ok && app.heroOnScreen && !reduced) {
        const playing = await app.clip.play();
        if (!playing) {
          window.addEventListener('pointerdown', () => app.clip?.play(), { once: true });
        }
      }
    }).catch(() => {});
  }

  const held = performance.now() - startedAt;
  if (held < MIN_BLACK) await wait(MIN_BLACK - held);

  initUniverse().catch((e) => console.warn('[portfolio] universe:', e.message));
  initJourney().catch((e) => console.warn('[portfolio] journey:', e.message));
  initProjects().catch((e) => console.warn('[portfolio] projects:', e.message));
  initFinale().catch((e) => console.warn('[portfolio] finale:', e.message));

  begin();
}

function begin() {
  boot?.classList.add('is-done');
  root.classList.remove('is-booting');
  app.t0 = performance.now();
  app.running = true;
  bindPointer();

  const q = new URLSearchParams(location.search).get('t');
  if (q !== null) {
    const at = q === 'end' ? T.settled : parseFloat(q);
    if (Number.isFinite(at)) {
      app.t0 = performance.now() - at * 1000;
      for (const [when, name] of CUES) {
        if (at >= when) {
          app.fired.add(name);
          root.classList.add(`is-${name}`);
        }
      }
    }
  }

  if (reduced) {
    app.t0 = performance.now() - T.settled * 1000;
    for (const [, name] of CUES) root.classList.add(`is-${name}`);
    renderStill();
    window.addEventListener('resize', debounce(renderStill, 160));
    return;
  }

  requestAnimationFrame(frame);
}

function layout() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const L = computeLayout(w, h);
  app.layout = L;
  app.stage.resize(L);

  const capPx = Math.round(L.word.capH * L.dpr);
  const stacked = L.portrait;
  if (!app.word || Math.abs(app.word.capPx - capPx) > 2 || app.word.stacked !== stacked) {
    const word = buildWord(capPx, app.stage.maxTexture, stacked);
    word.capPx = capPx;
    app.word = word;
    app.stage.setWord(word);
    app.order = letterOrder(word.letters);
  }
  app.furniture.apply(L);
}

function bindPointer() {
  if (reduced || matchMedia('(pointer: coarse)').matches) return;
  window.addEventListener('pointermove', (e) => {
    app.pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    app.pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
  window.addEventListener('pointerleave', () => {
    app.pointer.tx = 0;
    app.pointer.ty = 0;
  });
}

let last = 0;
function frame(now) {
  if (!app.running || !app.heroOnScreen) return;
  const t = (now - app.t0) / 1000;
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;

  for (const [at, name] of CUES) {
    if (t >= at && !app.fired.has(name)) {
      app.fired.add(name);
      root.classList.add(`is-${name}`);
    }
  }

  const p = app.pointer;
  p.x = damp(p.x, p.tx, 3.1, dt);
  p.y = damp(p.y, p.ty, 3.1, dt);
  const gate = clamp((t - T.settled + 0.9) / 1.2);
  app.stage.parallax.x = p.x * gate;
  app.stage.parallax.y = p.y * gate;

  const state = sample(t, app.word.letters.length, app.order);
  if (state.settled) {
    const b = Math.sin(t * 0.42) * 0.5 + Math.sin(t * 0.27 + 1.3) * 0.5;
    for (const l of state.letters) l.dy = b * 0.003;
  }

  app.stage.render(state, t, app.clip);
  requestAnimationFrame(frame);
}

function renderStill() {
  layout();
  const state = sample(T.settled + 1, app.word.letters.length, app.order);
  app.stage.render(state, T.settled + 1, app.clip);
}

function degrade(reason) {
  console.warn('[portfolio] WebGL fallback:', reason);
  root.classList.remove('is-booting');
  root.classList.add('is-fallback');
  boot?.classList.add('is-done');
  for (const [, name] of CUES) root.classList.add(`is-${name}`);
  initUniverse().catch(() => {});
  initJourney().catch(() => {});
  initProjects().catch(() => {});
  initFinale().catch(() => {});
}

function initNavigation() {
  const burger = document.getElementById('burger');
  const menu = document.getElementById('menu');
  const navLinks = [...document.querySelectorAll('[data-nav]')];
  const hdr = document.getElementById('hdr');
  const heroWrap = document.getElementById('hero');
  const spacer = document.querySelector('.hero-spacer');
  const backToTop = document.getElementById('backToTop');

  menu?.querySelectorAll('a').forEach((a, i) => a.style.setProperty('--i', String(i)));

  function setMenu(open) {
    if (!burger || !menu) return;
    burger.setAttribute('aria-expanded', String(open));
    root.classList.toggle('is-menu', open);
    if (open) {
      menu.hidden = false;
    } else {
      setTimeout(() => {
        if (!root.classList.contains('is-menu')) menu.hidden = true;
      }, 380);
    }
  }

  burger?.addEventListener('click', () => {
    setMenu(burger.getAttribute('aria-expanded') !== 'true');
  });

  function setActiveNav(id) {
    navLinks.forEach((a) => {
      const match = a.getAttribute('href') === `#${id}`;
      a.classList.toggle('is-active', match);
    });
  }

  function scrollToSection(hash, push = false) {
    if (hash === '#hero' || hash === '#top') {
      window.scrollTo({ top: 0, left: 0, behavior: reduced ? 'auto' : 'smooth' });
      setActiveNav('hero');
      if (push && window.location.hash) {
        history.pushState({ section: '#hero' }, '', window.location.pathname + window.location.search);
      }
      return;
    }
    const target = document.querySelector(hash);
    if (!target) return;
    const hdrOffset = (hdr?.getBoundingClientRect().height || 68) - 2;
    const top = Math.max(0, window.scrollY + target.getBoundingClientRect().top - hdrOffset);
    window.scrollTo({ top, left: 0, behavior: reduced ? 'auto' : 'smooth' });
    setActiveNav(target.id);
    if (push && window.location.hash !== hash) {
      history.pushState({ section: hash }, '', hash);
    }
  }

  navLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      e.preventDefault();
      setMenu(false);
      scrollToSection(href, true);
    });
  });

  backToTop?.addEventListener('click', () => {
    scrollToSection('#hero', true);
  });

  window.addEventListener('popstate', () => {
    const hash = window.location.hash || '#hero';
    scrollToSection(hash, false);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.classList.contains('is-menu')) setMenu(false);
  });

  // Scroll-linked Hero cinematic dissolve + active section tracking + back-to-top
  const trackedIds = ['about', 'journey', 'projects', 'skills', 'education', 'interests', 'milestones', 'resume', 'contact'];
  const navMap = {
    about: 'about',
    journey: 'journey',
    projects: 'projects',
    skills: 'skills',
    education: 'skills',
    interests: 'skills',
    milestones: 'journey',
    resume: 'resume',
    contact: 'contact',
  };
  const sections = trackedIds.map((id) => document.getElementById(id)).filter(Boolean);

  function onScroll() {
    const y = window.scrollY;
    const vh = window.innerHeight || 900;
    const heroFade = clamp(y / (vh * 0.85));
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    document.documentElement.style.setProperty('--scroll-progress', clamp(y / maxScroll).toFixed(4));

    hdr?.classList.toggle('is-scrolled', y > 36);
    backToTop?.classList.toggle('is-visible', y > vh * 0.65);

    if (heroWrap && !reduced) {
      heroWrap.style.opacity = String(1 - heroFade * 0.72);
      heroWrap.style.transform = `scale(${(1 + heroFade * 0.035).toFixed(4)})`;
    }

    // Active section indicator based on viewport midpoint
    const probe = y + vh * 0.35;
    if (y < vh * 0.55) {
      setActiveNav('hero');
      return;
    }
    let current = 'about';
    for (const sec of sections) {
      if (sec.offsetTop <= probe) current = navMap[sec.id] || sec.id;
    }
    setActiveNav(current);
  }

  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(() => {
        scrollTicking = false;
        onScroll();
      });
    }
  }, { passive: true });
  onScroll();

  // Pause hero video & WebGL loop when spacer scrolls completely out of view
  if (heroWrap && spacer && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      app.heroOnScreen = e.isIntersecting;
      heroWrap.classList.toggle('is-offscreen', !e.isIntersecting);
      if (e.isIntersecting) {
        app.clip?.play();
        if (app.running && !reduced) requestAnimationFrame(frame);
      } else {
        app.clip?.pause();
      }
    }, { threshold: 0.01 }).observe(spacer);
  }

  // Deep-link on initial load only if hash was intentionally provided
  if (window.location.hash && window.location.hash !== '#hero') {
    requestAnimationFrame(() => scrollToSection(window.location.hash, false));
  } else {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    setActiveNav('hero');
  }
}

document.addEventListener('visibilitychange', () => {
  const hidden = document.visibilityState === 'hidden';
  if (!app.clip) return;
  if (hidden) app.clip.pause();
  else if (app.heroOnScreen) app.clip.play();
});

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function debounce(fn, ms) {
  let id;
  return (...a) => {
    clearTimeout(id);
    id = setTimeout(() => fn(...a), ms);
  };
}

main().catch((e) => degrade(e.message));
