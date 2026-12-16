/**
 * WebGL2 Renderer for Scene 03 — MY JOURNEY.
 */

import { program, unitQuad, texture, upload, bind, loadImage } from '../../gl/renderer.js';
import { V3, F3_ROOM, F3_CLOCK, F3_TRACK, F3_POST } from './shaders3.js';
import { fitScene, angleAt } from './layout3.js';
import { JOURNEY_NODES } from '../../data/milestones.js';
import { ASSETS } from '../../config/assets.js';
import { damp, clamp, lerp, span, smoothstep, easeOutExpo } from '../../lib/ease.js';

export const T3 = { live: 2.35 };

function sample3(t, nNodes) {
  const wake = smoothstep(0, 1, span(t, 0.0, 0.9));
  const rings = smoothstep(0, 1, span(t, 0.25, 1.4));
  const rail = easeOutExpo(span(t, 0.35, 1.65));
  const clock = smoothstep(0, 1, span(t, 0.45, 1.6));
  const nodes = Array.from({ length: nNodes }, (_, i) =>
    smoothstep(0, 1, span(t, 0.65 + i * 0.14, 1.35 + i * 0.14)));
  const cards = Array.from({ length: nNodes }, (_, i) =>
    smoothstep(0, 1, span(t, 0.85 + i * 0.14, 1.55 + i * 0.14)));
  const energy = smoothstep(0, 1, span(t, 1.1, 2.1));
  const handAuthority = 1 - smoothstep(0, 1, span(t, 1.5, 2.35));
  // Sweep smoothly onto node 1 (2025-Present AKTU B.Tech AIML) as intro completes
  const introU = lerp(0, 1.0, smoothstep(0, 1, span(t, 0.6, 2.1)));
  return {
    wake,
    rings,
    rail,
    clock,
    nodes,
    cards,
    energy,
    handAuthority,
    introU,
    live: t >= T3.live,
    grain: 0.028,
  };
}

export class Chrono {
  constructor(canvas, gl) {
    this.canvas = canvas;
    this.gl = gl;
    this.progs = {
      room: program(gl, V3, F3_ROOM, 'j-room'),
      track: program(gl, V3, F3_TRACK, 'j-track'),
      clock: program(gl, V3, F3_CLOCK, 'j-clock'),
      post: program(gl, V3, F3_POST, 'j-post'),
    };
    this.quad = unitQuad(gl);
    this.tex = { grain: texture(gl, { wrap: 'repeat' }) };
    this.layout = null;
    this.res = [1, 1];
    this.u = 1;
    this.targetU = 1; // Default active milestone: 2025-Present (B.Tech AIML at AKTU)
    this.heat = 0;
    this.pointer = { x: 0, y: 0, tx: 0, ty: 0, inside: false };
    this.active = 1;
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
    this.dpr = dpr;
    this.layout = fitScene(w, h);
    this.gl.viewport(0, 0, W, H);
    return this.layout;
  }

  _n(x, y) {
    return [x / this.cssW, y / this.cssH];
  }

  render(t, dt) {
    const gl = this.gl;
    const L = this.layout;
    if (!L) return null;
    const [W, H] = this.res;
    const aspect = W / H;
    const nNodes = JOURNEY_NODES.length;
    const s = sample3(t, nNodes);

    const wanted = lerp(this.targetU, s.introU, s.handAuthority);
    this.u = clamp(damp(this.u, wanted, 4.4, dt), 0, nNodes - 1);
    this.active = Math.max(0, Math.min(nNodes - 1, Math.round(this.u)));
    this.heat = damp(this.heat, s.energy, 3.0, dt);

    const p = this.pointer;
    p.x = damp(p.x, p.inside ? p.tx : 0, 2.6, dt);
    p.y = damp(p.y, p.inside ? p.ty : 0, 2.6, dt);
    const par = s.live ? 1 : 0;
    const camX = -p.x * 0.009 * par;
    const camY = -p.y * 0.005 * par;

    const hand = angleAt(L.handAngles, this.u);
    const last = nNodes - 1;
    const i0 = Math.max(0, Math.min(last, Math.floor(this.u) || 0));
    const i1 = Math.min(last, i0 + 1);
    const fu = clamp(this.u - i0, 0, 1);

    const activePos = this._n(
      lerp(L.cards[i0].x, L.cards[i1].x, fu),
      L.cards[this.active].y,
    );
    const nodeScr = this._n(
      lerp(L.nodes[i0][0], L.nodes[i1][0], fu),
      lerp(L.nodes[i0][1], L.nodes[i1][1], fu),
    );

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0.031, 0.028, 0.029, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindVertexArray(this.quad);

    const pivotN = this._n(L.pivot[0], L.pivot[1]);
    const floorN = this._n(L.floor[0], L.floor[1]);

    // 1. Room
    {
      const pr = this.progs.room;
      gl.useProgram(pr.p);
      gl.uniform1i(pr.u.uGrain, bind(gl, this.tex.grain, 0));
      gl.uniform2f(pr.u.uRes, W, H);
      gl.uniform1f(pr.u.uTime, t);
      gl.uniform1f(pr.u.uAspect, aspect);
      gl.uniform1f(pr.u.uWake, s.wake);
      gl.uniform1f(pr.u.uRings, s.rings);
      gl.uniform2f(pr.u.uFloor, floorN[0] + camX, floorN[1] + camY);
      gl.uniform2f(pr.u.uPivot, pivotN[0] + camX, pivotN[1] + camY);
      gl.uniform1f(pr.u.uHeat, this.heat);
      gl.uniform2f(pr.u.uActive, activePos[0], activePos[1]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // 2. Track (only in landscape; portrait uses clean CSS vertical rail)
    if (!L.portrait) {
      gl.blendFunc(gl.ONE, gl.ONE);
      const pr = this.progs.track;
      gl.useProgram(pr.p);
      gl.uniform1f(pr.u.uTime, t);
      gl.uniform1f(pr.u.uAspect, aspect);
      const cN = this._n(L.arc.cx, L.arc.cy);
      gl.uniform3f(pr.u.uArc, cN[0] + camX * 0.6, cN[1] + camY * 0.6, L.arc.r / this.cssH);
      gl.uniform2f(pr.u.uSpan, L.angles[0], L.angles[L.angles.length - 1]);
      gl.uniform1f(pr.u.uReveal, s.rail);
      gl.uniform1f(pr.u.uActiveU, this.u);
      gl.uniform1f(pr.u.uHeat, this.heat);
      for (let i = 0; i < L.nodes.length; i++) {
        const n = this._n(L.nodes[i][0], L.nodes[i][1]);
        gl.uniform2f(pr.u[`uNodes[${i}]`], n[0] + camX * 0.6, n[1] + camY * 0.6);
        gl.uniform1f(pr.u[`uNodeIn[${i}]`], s.nodes[i]);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // 3. Monumental Clock & Beam
    gl.blendFunc(gl.ONE, gl.ONE);
    {
      const pr = this.progs.clock;
      gl.useProgram(pr.p);
      gl.uniform1f(pr.u.uTime, t);
      gl.uniform1f(pr.u.uAspect, aspect);
      gl.uniform2f(pr.u.uPivot, pivotN[0] + camX, pivotN[1] + camY);
      const dc = this._n(L.dial.cx, L.dial.cy);
      gl.uniform2f(pr.u.uDialC, dc[0] + camX, dc[1] + camY);
      gl.uniform1f(pr.u.uDial, L.dial.r / this.cssH);
      gl.uniform1f(pr.u.uReveal, s.clock);
      gl.uniform1f(pr.u.uHand, hand);
      gl.uniform1f(pr.u.uHand2, hand + 1.24);
      gl.uniform2f(pr.u.uTarget, nodeScr[0], nodeScr[1]);
      gl.uniform1f(pr.u.uBeam, L.portrait ? s.energy * 0.4 : s.energy);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // 4. Post
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    {
      const pr = this.progs.post;
      gl.useProgram(pr.p);
      gl.uniform1i(pr.u.uGrain, bind(gl, this.tex.grain, 0));
      gl.uniform2f(pr.u.uRes, W, H);
      gl.uniform1f(pr.u.uTime, t);
      gl.uniform1f(pr.u.uAmount, s.grain);
      gl.uniform1f(pr.u.uAspect, aspect);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.bindVertexArray(null);
    return s;
  }
}
