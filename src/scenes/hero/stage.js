/**
 * WebGL2 Hero Stage Compositor.
 * Renders back-to-front:
 *   1. Atmospheric #080808 plate + red ember
 *   2. Distressed SAHIL RAZZA wordmark letters
 *   3. Contact shadow cast onto the wordmark behind Sahil
 *   4. Sahil's transparent VP9 WebM walking video (or poster image fallback)
 *   5. Optical film grain, vignette, and reveal pulse
 */

import {
  createGL, program, unitQuad, texture, upload, bind, loadImage,
} from '../../gl/renderer.js';
import {
  VERT, FRAG_BG, FRAG_LETTER, FRAG_FIGURE, FRAG_SHADOW, FRAG_POST,
} from './shaders.js';

const INK = [0.843, 0.114, 0.125];

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = createGL(canvas);
    this.ok = !!this.gl;
    if (!this.ok) return;

    const gl = this.gl;
    this.quad = unitQuad(gl);
    this.progs = {
      bg: program(gl, VERT, FRAG_BG, 'hero-bg'),
      letter: program(gl, VERT, FRAG_LETTER, 'hero-letter'),
      figure: program(gl, VERT, FRAG_FIGURE, 'hero-figure'),
      shadow: program(gl, VERT, FRAG_SHADOW, 'hero-shadow'),
      post: program(gl, VERT, FRAG_POST, 'hero-post'),
    };
    this.tex = {
      glyph: texture(gl),
      grunge: texture(gl, { wrap: 'repeat' }),
      grain: texture(gl, { wrap: 'repeat' }),
      hero: texture(gl),
      poster: texture(gl),
    };
    this.posterReady = false;
    this.posterAspect = 1080 / 1920;
    this.maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    this.res = [1, 1];
    this.word = null;
    this.layout = null;
    this.parallax = { x: 0, y: 0 };
    this.wear = 0.42;
    this.wearGain = 2.0;
    this.wearScale = 5.4;
  }

  async loadTextures({ grunge, grain, poster }) {
    const tasks = [loadImage(grunge), loadImage(grain)];
    if (poster) tasks.push(loadImage(poster).catch(() => null));
    const [a, b, pImg] = await Promise.all(tasks);
    upload(this.gl, this.tex.grunge, a);
    upload(this.gl, this.tex.grain, b);
    if (pImg) {
      upload(this.gl, this.tex.poster, pImg);
      this.posterReady = true;
      this.posterAspect = pImg.naturalWidth / Math.max(pImg.naturalHeight, 1);
    }
  }

  setWord(word) {
    this.word = word;
    upload(this.gl, this.tex.glyph, word.canvas);
  }

  resize(layout) {
    this.layout = layout;
    const { w, h, dpr } = layout;
    const W = Math.round(w * dpr);
    const H = Math.round(h * dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
    }
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.res = [W, H];
    this.gl.viewport(0, 0, W, H);
  }

  _quad(prog, rect, uv = [0, 0, 1, 1], skew = [0, 0]) {
    const gl = this.gl;
    gl.uniform4f(prog.u.uRect, rect[0], rect[1], rect[2], rect[3]);
    gl.uniform2f(prog.u.uRes, this.res[0], this.res[1]);
    if (prog.u.uUV) gl.uniform4f(prog.u.uUV, uv[0], uv[1], uv[2], uv[3]);
    if (prog.u.uSkew) gl.uniform2f(prog.u.uSkew, skew[0], skew[1]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  letterRect(i) {
    const { word, dpr } = this.layout;
    const W = this.word;
    const s = (word.w * dpr) / W.ink.w;
    const L = W.letters[i];
    return [
      word.x * dpr + (L.x - W.ink.x) * s,
      word.y * dpr + (L.y - W.ink.y) * s,
      L.w * s,
      L.h * s,
    ];
  }

  render(state, time, clip = null) {
    if (!this.ok || !this.word || !this.layout) return;
    const gl = this.gl;
    const [W, H] = this.res;
    const dpr = this.layout.dpr;
    const aspect = W / H;
    gl.bindVertexArray(this.quad);

    gl.clearColor(0.031, 0.031, 0.031, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const px = this.parallax.x;
    const py = this.parallax.y;

    // 1. Atmospheric plate
    {
      const p = this.progs.bg;
      gl.useProgram(p.p);
      gl.uniform1i(p.u.uGrain, bind(gl, this.tex.grain, 0));
      gl.uniform1f(p.u.uTime, time);
      gl.uniform1f(p.u.uEmber, state.ember);
      gl.uniform1f(p.u.uAspect, aspect);
      gl.uniform2f(p.u.uEmberAt, this.layout.ember.x, this.layout.ember.y);
      this._quad(p, [0, 0, W, H]);
    }

    const heroSkew = [px * 26 * dpr, py * 14 * dpr];
    const useVideo = Boolean(clip && clip.ready && clip.el.readyState >= 2);
    const geo = this._heroGeometry(useVideo ? clip : null, state.hero);

    // 2. Distressed SAHIL RAZZA letters
    {
      const p = this.progs.letter;
      gl.useProgram(p.p);
      gl.uniform1i(p.u.uGlyph, bind(gl, this.tex.glyph, 0));
      gl.uniform1i(p.u.uGrunge, bind(gl, this.tex.grunge, 1));
      gl.uniform3f(p.u.uInk, INK[0], INK[1], INK[2]);
      gl.uniform2f(p.u.uGrungeScale, aspect * this.wearScale, this.wearScale);
      gl.uniform2f(p.u.uGrungeOffset, 0.14, 0.28);
      gl.uniform1f(p.u.uWear, this.wear);
      gl.uniform1f(p.u.uWearGain, this.wearGain);

      for (let i = 0; i < this.word.letters.length; i++) {
        const L = this.word.letters[i];
        const s = state.letters[i];
        if (!s || s.opacity <= 0.001) continue;
        const r = this.letterRect(i);
        const lift = s.dy * r[3];
        gl.uniform1f(p.u.uOpacity, s.opacity);
        gl.uniform1f(p.u.uReveal, s.reveal);
        gl.uniform1f(p.u.uSoften, s.soften * 0.026 * (L.v1 - L.v0));
        gl.uniform1f(p.u.uEdgeLight, s.edge);
        this._quad(p, r, [L.u0, L.v0, L.u1 - L.u0, L.v1 - L.v0],
          [px * 12 * dpr, lift + py * 8 * dpr]);
      }
    }

    // 3 + 4. Contact shadow + Transparent walking video (or poster fallback)
    if (geo) {
      this._heroShadow(geo, state.hero, heroSkew);
      if (useVideo) {
        this._heroFigure(clip, geo, state.hero, heroSkew, true);
      } else if (this.posterReady) {
        this._heroFigure(null, geo, state.hero, heroSkew, false);
      }
    }

    // 5. Post-process grain + vignette
    {
      const p = this.progs.post;
      gl.useProgram(p.p);
      gl.uniform1i(p.u.uGrain, bind(gl, this.tex.grain, 0));
      gl.uniform1f(p.u.uTime, time);
      gl.uniform1f(p.u.uAmount, state.grain);
      gl.uniform1f(p.u.uAspect, aspect);
      gl.uniform1f(p.u.uFlash, state.flash);
      this._quad(p, [0, 0, W, H]);
    }
    gl.bindVertexArray(null);
  }

  _heroGeometry(clip, st) {
    if (st.opacity <= 0.001) return null;
    const dpr = this.layout.dpr;
    const { hero } = this.layout;
    const wantH = hero.h * dpr * st.scale;

    if (clip) {
      const box = clip.box();
      const subH = Math.max(box[3] - box[1], 1e-3);
      const subCX = (box[0] + box[2]) * 0.5;
      const quadH = wantH / subH;
      const quadW = quadH * (clip.w / clip.h);
      return {
        wantH,
        rect: [
          hero.cx * dpr - quadW * subCX,
          (hero.feet * dpr + st.dy * wantH) - quadH * box[3],
          quadW,
          quadH,
        ],
      };
    }

    if (!this.posterReady) return null;
    // Poster box matches frame 160 subject framing [0.27, 0.09, 0.73, 0.98]
    const box = [0.27, 0.09, 0.73, 0.98];
    const subH = box[3] - box[1];
    const subCX = (box[0] + box[2]) * 0.5;
    const quadH = wantH / subH;
    const quadW = quadH * this.posterAspect;
    return {
      wantH,
      rect: [
        hero.cx * dpr - quadW * subCX,
        (hero.feet * dpr + st.dy * wantH) - quadH * box[3],
        quadW,
        quadH,
      ],
    };
  }

  _heroShadow(geo, st, skew) {
    const gl = this.gl;
    const dpr = this.layout.dpr;
    const { hero } = this.layout;
    const p = this.progs.shadow;
    gl.useProgram(p.p);
    gl.uniform1f(p.u.uOpacity, 0.54 * st.shadow);
    gl.uniform2f(p.u.uFalloff, 0.30, 0.46);
    const sw = geo.wantH * 0.48;
    const sh = geo.wantH * 0.60;
    this._quad(p, [
      hero.cx * dpr - sw / 2 + skew[0] * 0.55,
      hero.feet * dpr - sh,
      sw,
      sh,
    ]);
  }

  _heroFigure(clip, geo, st, skew, isVideo) {
    const gl = this.gl;
    const tex = isVideo ? this.tex.hero : this.tex.poster;
    if (isVideo && clip.poll()) upload(gl, this.tex.hero, clip.el);

    const p = this.progs.figure;
    gl.useProgram(p.p);
    gl.uniform1i(p.u.uClip, bind(gl, tex, 0));
    gl.uniform1i(p.u.uGrunge, bind(gl, this.tex.grunge, 1));
    gl.uniform1f(p.u.uHasAlpha, isVideo ? 1.0 : 0.0);
    gl.uniform1f(p.u.uOpacity, isVideo ? st.opacity * clip.seamFade() : st.opacity);
    gl.uniform1f(p.u.uReveal, st.reveal);
    gl.uniform1f(p.u.uFeetFade, 0.035);
    gl.uniform1f(p.u.uTopFade, 0.01);
    gl.uniform1f(p.u.uRimRed, 0.34);
    const { word, h } = this.layout;
    gl.uniform2f(p.u.uBand, word.y / h, (word.y + word.h) / h);
    this._quad(p, geo.rect, [0, 0, 1, 1], skew);
  }
}
