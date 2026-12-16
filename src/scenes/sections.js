/**
 * Hydrates and wires Scenes 05–10 (Skills, Education, Interests, Milestones,
 * Resume, Contact Form) plus profile media & scroll-reveal observers.
 */

import { ASSETS, CONTACT_CONFIG } from '../config/assets.js';
import { PROFILE } from '../data/profile.js';
import { SKILL_CATEGORIES } from '../data/skills.js';
import { MILESTONE_CATEGORIES, VERIFIED_MILESTONES } from '../data/milestones.js';

export function initSections() {
  initProfileMedia();
  initSkills();
  initEducation();
  initInterests();
  initMilestones();
  initResume();
  initContactForm();
  initScrollReveals();
}

function initProfileMedia() {
  const profileImg = document.getElementById('profilePortraitImg');
  if (profileImg) {
    profileImg.src = ASSETS.PROFILE_IMAGE;
    profileImg.addEventListener('error', () => {
      if (profileImg.src.indexOf(ASSETS.PROFILE_FALLBACK) === -1) {
        profileImg.src = ASSETS.PROFILE_FALLBACK;
      }
    });
  }
  const aboutImg = document.getElementById('aboutPortraitImg');
  if (aboutImg) {
    aboutImg.src = ASSETS.ABOUT_IMAGE;
    aboutImg.addEventListener('error', () => {
      if (aboutImg.src.indexOf(ASSETS.PROFILE_FALLBACK) === -1) {
        aboutImg.src = ASSETS.PROFILE_FALLBACK;
      }
    });
  }
}

function initSkills() {
  const tabsWrap = document.getElementById('skillsTabs');
  const grid = document.getElementById('skillsGrid');
  const canvas = document.getElementById('skillsRadar');
  if (!tabsWrap || !grid) return;

  let activeCat = 'all';

  function renderTabs() {
    const allBtn = `<button type="button" class="sk-tab ${activeCat === 'all' ? 'is-active' : ''}" data-cat="all">All Domains</button>`;
    const catBtns = SKILL_CATEGORIES.map((c) =>
      `<button type="button" class="sk-tab ${activeCat === c.id ? 'is-active' : ''}" data-cat="${c.id}">${c.index} // ${c.title}</button>`).join('');
    tabsWrap.innerHTML = allBtn + catBtns;

    tabsWrap.querySelectorAll('.sk-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.cat;
        renderTabs();
        renderGrid();
        drawConstellation(canvas, activeCat);
      });
    });
  }

  function renderGrid() {
    const list = activeCat === 'all'
      ? SKILL_CATEGORIES
      : SKILL_CATEGORIES.filter((c) => c.id === activeCat);

    grid.innerHTML = list.map((cat) =>
      `<section class="sk-group" aria-label="${cat.title}">`
      + `<header class="sk-group__head">`
      + `<span class="sk-group__idx">${cat.index}</span>`
      + `<div><h3 class="sk-group__title">${cat.title}</h3>`
      + `<p class="sk-group__sum">${cat.summary}</p></div>`
      + `</header>`
      + `<ul class="sk-list">`
      + cat.items.map((item) =>
        `<li class="sk-item">`
        + `<span class="sk-item__name">${item.name}</span>`
        + `<span class="sk-item__badge is-${item.level.toLowerCase()}">${item.level}</span>`
        + `</li>`).join('')
      + `</ul>`
      + `</section>`).join('');
  }

  renderTabs();
  renderGrid();
  drawConstellation(canvas, activeCat);
  window.addEventListener('resize', () => drawConstellation(canvas, activeCat));
}

function drawConstellation(canvas, activeCat) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 320;
  const h = canvas.clientHeight || 320;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const R = Math.min(w, h) * 0.36;

  ctx.clearRect(0, 0, w, h);

  // Concentric technical rings (representing Developing / Familiar / Learning tiers, never percentages)
  [0.38, 0.68, 1.0].forEach((mul, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, R * mul, 0, Math.PI * 2);
    ctx.strokeStyle = idx === 2 ? 'rgba(196, 30, 34, 0.35)' : 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  const axes = SKILL_CATEGORIES;
  axes.forEach((cat, i) => {
    const ang = (i / axes.length) * Math.PI * 2 - Math.PI / 2;
    const ex = cx + Math.cos(ang) * R;
    const ey = cy + Math.sin(ang) * R;
    const hot = activeCat === 'all' || activeCat === cat.id;

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(ex, ey);
    ctx.strokeStyle = hot ? 'rgba(196, 30, 34, 0.55)' : 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = hot ? 1.5 : 1;
    ctx.stroke();

    // Plot individual skill nodes honestly along the axis
    cat.items.forEach((item, j) => {
      const tier = item.level === 'Developing' ? 0.86 : item.level === 'Familiar' ? 0.68 : 0.48;
      const spread = (j - (cat.items.length - 1) / 2) * 0.09;
      const px = cx + Math.cos(ang + spread) * (R * tier);
      const py = cy + Math.sin(ang + spread) * (R * tier);

      ctx.beginPath();
      ctx.arc(px, py, hot ? 3.5 : 2.2, 0, Math.PI * 2);
      ctx.fillStyle = hot
        ? (item.level === 'Developing' ? '#de1b1c' : item.level === 'Familiar' ? '#f5f5f5' : '#a0a0a0')
        : 'rgba(160, 160, 160, 0.25)';
      ctx.fill();
    });

    // Axis label
    const lx = cx + Math.cos(ang) * (R + 22);
    const ly = cy + Math.sin(ang) * (R + 22);
    ctx.font = '600 10px Oswald, system-ui, sans-serif';
    ctx.fillStyle = hot ? '#f5f5f5' : '#666666';
    ctx.textAlign = Math.cos(ang) > 0.25 ? 'left' : Math.cos(ang) < -0.25 ? 'right' : 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cat.index, lx, ly);
  });

  // Core dot
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#de1b1c';
  ctx.fill();
}

function initEducation() {
  const focusList = document.getElementById('eduFocusList');
  const goalsList = document.getElementById('eduGoalsList');
  if (focusList) {
    focusList.innerHTML = PROFILE.learningFocus.map((f) => `<li>${f}</li>`).join('');
  }
  if (goalsList) {
    goalsList.innerHTML = PROFILE.futureGoals.map((g) => `<li>${g}</li>`).join('');
  }
}

function initInterests() {
  const wrap = document.getElementById('interestsGrid');
  if (!wrap) return;
  wrap.innerHTML = PROFILE.interests.map((item, i) =>
    `<div class="int-row" data-reveal>`
    + `<span class="int-row__idx">0${i + 1}</span>`
    + `<div class="int-row__main">`
    + `<h3 class="int-row__title">${item.title}</h3>`
    + `<p class="int-row__desc">${item.summary}</p>`
    + `</div>`
    + `<span class="int-row__tag">${item.tag}</span>`
    + `</div>`).join('');
}

function initMilestones() {
  const catsWrap = document.getElementById('milestoneCategories');
  const stage = document.getElementById('milestoneStage');
  if (!catsWrap || !stage) return;

  catsWrap.innerHTML = MILESTONE_CATEGORIES
    .map((c) => `<span class="ms-pill">${c}</span>`)
    .join('');

  if (VERIFIED_MILESTONES.length === 0) {
    stage.innerHTML =
      `<div class="ms-empty">`
      + `<p class="ms-empty__code">VERIFIED RECORD // 00 ENTRIES</p>`
      + `<h3>Verified Credentials &amp; Milestones</h3>`
      + `<p>This archive is reserved exclusively for completed, verifiable certifications, `
      + `coursework credentials, hackathon records, and academic achievements. Entries are `
      + `published only upon completion and verification.</p>`
      + `<p class="ms-empty__meta">Current Focus: B.Tech Artificial Intelligence &amp; Machine Learning · `
      + `${PROFILE.university}</p>`
      + `</div>`;
  } else {
    stage.innerHTML = VERIFIED_MILESTONES.map((m) =>
      `<article class="ms-entry">`
      + `<span>${m.category} · ${m.date}</span>`
      + `<h4>${m.title}</h4>`
      + `<p>${m.issuer}</p>`
      + `</article>`).join('');
  }
}

async function initResume() {
  const downloadBtn = document.getElementById('resumeDownloadBtn');
  const openBtn = document.getElementById('resumeOpenBtn');
  const previewToggle = document.getElementById('resumePreviewToggle');
  const previewPanel = document.getElementById('resumePreviewPanel');
  const statusEl = document.getElementById('resumeStatusNote');
  const heroResumeBtn = document.getElementById('heroResumeBtn');

  const pdfUrl = ASSETS.RESUME_PDF;
  const filename = ASSETS.RESUME_FILENAME || 'Sahil-Razza-Resume.pdf';

  let available = Boolean(ASSETS.RESUME_AVAILABLE);
  if (location.protocol.startsWith('http')) {
    try {
      const res = await fetch(pdfUrl, { method: 'HEAD' });
      const ct = res.headers.get('content-type') || '';
      available = res.ok && (ct.includes('pdf') || ct === '');
    } catch {
      available = Boolean(ASSETS.RESUME_AVAILABLE);
    }
  }

  if (!available) {
    if (statusEl) {
      statusEl.textContent = 'Resume PDF could not be located at assets/documents/Sahil-Razza-Resume.pdf.';
      statusEl.classList.remove('is-ready');
    }
    [downloadBtn, openBtn, heroResumeBtn].forEach((el) => {
      if (!el) return;
      el.setAttribute('aria-disabled', 'true');
      el.classList.add('is-disabled');
      el.addEventListener('click', (e) => e.preventDefault());
    });
    if (previewToggle) previewToggle.disabled = true;
    return;
  }

  if (downloadBtn) {
    downloadBtn.href = pdfUrl;
    downloadBtn.setAttribute('download', filename);
    downloadBtn.setAttribute('aria-disabled', 'false');
    downloadBtn.addEventListener('click', (e) => handlePdfDownload(e, pdfUrl, filename));
  }
  if (openBtn) {
    openBtn.href = pdfUrl;
    openBtn.target = '_blank';
    openBtn.rel = 'noopener noreferrer';
  }
  if (heroResumeBtn) {
    heroResumeBtn.href = pdfUrl;
    heroResumeBtn.setAttribute('download', filename);
    heroResumeBtn.addEventListener('click', (e) => handlePdfDownload(e, pdfUrl, filename));
  }
  if (statusEl) {
    statusEl.textContent = 'Official PDF document ready — download, open in a new tab, or toggle inline preview.';
    statusEl.classList.add('is-ready');
  }

  // Mount the PDF viewer strictly on explicit user click so it never steals focus at boot
  if (previewToggle && previewPanel) {
    previewToggle.addEventListener('click', () => {
      const opening = previewPanel.hidden;
      previewPanel.hidden = !opening;
      previewToggle.setAttribute('aria-expanded', String(opening));
      previewToggle.textContent = opening ? 'Hide Inline Preview' : 'Preview Resume Inline';
      if (opening && !previewPanel.firstElementChild) {
        const obj = document.createElement('object');
        obj.className = 'resume-viewer__frame';
        obj.data = `${pdfUrl}#view=FitH`;
        obj.type = 'application/pdf';
        obj.setAttribute('aria-label', 'Sahil Razza Resume PDF');
        obj.innerHTML =
          `<div class="resume-viewer__fallback">`
          + `<p>Inline PDF preview is not available in this browser view.</p>`
          + `<a class="btn btn--primary" href="${pdfUrl}" target="_blank" rel="noopener noreferrer">Open ${filename}</a>`
          + `</div>`;
        previewPanel.appendChild(obj);
      } else if (!opening) {
        previewPanel.innerHTML = '';
      }
    });
  }
}

async function handlePdfDownload(e, pdfUrl, filename) {
  if (!location.protocol.startsWith('http')) return;
  e.preventDefault();
  try {
    const res = await fetch(pdfUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  } catch {
    window.open(pdfUrl, '_blank', 'noopener,noreferrer');
  }
}

function initContactForm() {
  const form = document.getElementById('contactForm');
  const status = document.getElementById('contactStatus');
  const submitBtn = document.getElementById('contactSubmit');
  if (!form || !status || !submitBtn) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const payload = {
      name: String(data.get('name') || '').trim(),
      email: String(data.get('email') || '').trim(),
      subject: String(data.get('subject') || '').trim(),
      message: String(data.get('message') || '').trim(),
    };

    if (!payload.name || !payload.email || !payload.subject || !payload.message) {
      showStatus('Please complete all required fields before submitting.', 'error');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
      showStatus('Please enter a valid email address.', 'error');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending...';
    showStatus('Transmitting message...', 'pending');

    try {
      const res = await fetch(CONTACT_CONFIG.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        form.reset();
        showStatus('Message received. Thank you for reaching out — Sahil will respond soon.', 'success');
        return;
      }

      // Honest handling if static host has no backend route (404 / 405 / 501)
      if (res.status === 404 || res.status === 405 || res.status === 501) {
        offerMailtoFallback(payload);
      } else {
        const err = await res.json().catch(() => ({}));
        showStatus(err.error || `Unable to deliver via endpoint (HTTP ${res.status}).`, 'error');
      }
    } catch {
      offerMailtoFallback(payload);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send Message';
    }
  });

  function offerMailtoFallback(payload) {
    const mailto =
      `mailto:${CONTACT_CONFIG.email}`
      + `?subject=${encodeURIComponent(payload.subject)}`
      + `&body=${encodeURIComponent(`From: ${payload.name} (${payload.email})\n\n${payload.message}`)}`;

    status.className = 'contact-status is-info';
    status.textContent = '';
    status.append('Static server mode detected (backend API unavailable here). ');
    const link = document.createElement('a');
    link.href = mailto;
    link.className = 'contact-status__link';
    link.textContent = 'Click here to send directly via your email client';
    status.append(link, ` to ${CONTACT_CONFIG.email}.`);
  }

  function showStatus(msg, tone) {
    status.className = `contact-status is-${tone}`;
    status.textContent = msg;
  }
}

function initScrollReveals() {
  const els = document.querySelectorAll('[data-reveal]');
  if (!els.length || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-revealed'));
    return;
  }
  const obs = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('is-revealed');
        obs.unobserve(e.target);
      }
    }
  }, { threshold: 0.12 });
  els.forEach((el) => obs.observe(el));
}
