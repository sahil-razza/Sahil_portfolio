/**
 * DOM HUD furniture layered over the WebGL hero stage:
 * welcome strip, identity chips, edge arrows, dot grid, and chamfered header rule.
 */

import { REF } from './layout.js';

const DOT_COLS = 8;
const DOT_ROWS = 2;

export class Furniture {
  constructor(root = document) {
    this.root = document.documentElement;
    this.chipLeft = root.getElementById('chipLeft');
    this.chipRight = root.getElementById('chipRight');
    this.arrowsL = root.getElementById('arrowsL');
    this.arrowsR = root.getElementById('arrowsR');
    this.dotsBR = root.getElementById('dotsBR');
    this.rule = root.getElementById('hdrRule');
    this.rulePath = root.getElementById('hdrRulePath');
    this.hdr = root.getElementById('hdr');
    this._build();
  }

  _build() {
    for (const [box, n] of [[this.arrowsL, REF.arrows.count], [this.arrowsR, REF.arrows.count]]) {
      if (!box) continue;
      box.innerHTML = '';
      for (let i = 0; i < n; i++) {
        const el = document.createElement('i');
        el.style.setProperty('--i', String(i));
        box.appendChild(el);
      }
    }
    if (this.dotsBR) {
      this.dotsBR.innerHTML = '';
      for (let i = 0; i < DOT_COLS * DOT_ROWS; i++) {
        const el = document.createElement('i');
        const col = i % DOT_COLS;
        const row = (i / DOT_COLS) | 0;
        el.style.setProperty('--i', String(col + row * 2));
        this.dotsBR.appendChild(el);
      }
    }
    this.hdr?.querySelectorAll('.hdr__nav li').forEach((li, i) => {
      li.style.setProperty('--i', String(i));
    });
  }

  apply(L) {
    const s = this.root.style;
    const { w, h, word, portrait } = L;

    s.setProperty('--welcome-y', `${L.welcomeY}px`);
    s.setProperty('--welcome-size', `${clampPx(word.capH * (portrait ? 0.14 : 0.085), 11, 22)}px`);

    const chip = clampPx(word.capH * (portrait ? 0.105 : 0.068), 9.5, 14);
    s.setProperty('--chip-size', `${chip}px`);
    s.setProperty('--chip-left-x', `${L.chipLeft.x}px`);
    s.setProperty('--chip-left-y', `${L.chipLeft.y}px`);
    s.setProperty('--chip-right-y', `${L.chipRight.y}px`);

    const rightW = this.chipRight ? (this.chipRight.getBoundingClientRect().width || 160) : 160;
    s.setProperty('--chip-right-x', `${Math.max(12, L.chipRight.x - rightW)}px`);
    this.root.classList.toggle('is-portrait', !!portrait);

    s.setProperty('--arrow-l', `${w * REF.arrows.left}px`);
    s.setProperty('--arrow-r', `${w * REF.arrows.right}px`);
    s.setProperty('--arrow-top', `${h * REF.arrows.top}px`);
    s.setProperty('--arrow-span', `${h * (REF.arrows.bottom - REF.arrows.top)}px`);
    const ah = clampPx(h * 0.0115, 5, 10);
    s.setProperty('--arrow-h', `${ah}px`);
    s.setProperty('--arrow-w', `${ah * 1.55}px`);

    const dot = clampPx(w * 0.0075, 4.5, 11);
    s.setProperty('--dot-size', `${dot}px`);
    s.setProperty('--dot-gap', `${dot * 0.62}px`);
    s.setProperty('--dots-br-x', `${w * REF.dotsBR.x}px`);
    s.setProperty('--dots-br-y', `${h * REF.dotsBR.y}px`);

    this._rule(L);
  }

  _rule(L) {
    if (!this.hdr || !this.rule || !this.rulePath) return;
    const { w } = L;
    const hdrH = this.hdr.getBoundingClientRect().height || 68;
    const y = Math.round(hdrH) - 0.5;
    const c = Math.min(26, Math.max(12, w * 0.016));
    const rise = Math.min(14, c * 0.55);
    const pts = [
      [0, y - rise],
      [c, y],
      [w - c, y],
      [w, y - rise],
    ];
    this.rule.setAttribute('viewBox', `0 0 ${w} ${Math.ceil(hdrH) + 2}`);
    this.rulePath.setAttribute('points', pts.map((p) => p.join(',')).join(' '));
    const len = this.rulePath.getTotalLength ? this.rulePath.getTotalLength() : w + 80;
    this.rule.style.setProperty('--len', `${Math.ceil(len)}`);
  }
}

function clampPx(v, lo, hi) {
  return Math.round(Math.min(hi, Math.max(lo, v)) * 100) / 100;
}
