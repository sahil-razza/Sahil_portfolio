/**
 * Overlapping cinematic opening timeline for Scene 01.
 * Fast, responsive choreography (~1.9s to settled) so Hero controls and
 * navigation are usable almost immediately.
 */

import {
  clamp, span, lerp, easeOutCubic, easeOutExpo, easeOutQuint, smoothstep,
} from '../../lib/ease.js';

export const T = {
  heroIn: 0.05,
  heroInDur: 0.95,
  letters: 0.35,
  letterStagger: 0.045,
  letterDur: 0.85,
  ember: 0.10,
  welcome: 0.85,
  chips: 1.00,
  arrows: 1.10,
  dots: 1.20,
  intro: 1.15,
  header: 1.10,
  settled: 2.10,
};

/** Reveal order: center outward so typography expands around the central figure. */
export function letterOrder(letters) {
  return letters
    .map((l, i) => ({ i, d: Math.abs((l.u0 + l.u1) / 2 - 0.5) }))
    .sort((a, b) => a.d - b.d)
    .map((x, rank) => ({ i: x.i, rank }))
    .reduce((acc, x) => { acc[x.i] = x.rank; return acc; }, []);
}

export function sample(t, nLetters, order) {
  const hp = span(t, T.heroIn, T.heroIn + T.heroInDur);
  const heroEase = easeOutQuint(hp);
  const hero = {
    reveal: hp,
    opacity: smoothstep(0, 0.35, hp),
    scale: lerp(0.92, 1, heroEase),
    dy: lerp(0.035, 0, heroEase),
    shadow: smoothstep(0.20, 0.85, hp),
  };

  const letters = [];
  for (let i = 0; i < nLetters; i++) {
    const rank = order[i] ?? i;
    const t0 = T.letters + rank * T.letterStagger;
    const p = span(t, t0, t0 + T.letterDur);
    const e = easeOutExpo(p);
    letters.push({
      reveal: span(t, t0, t0 + T.letterDur * 0.82),
      opacity: smoothstep(0, 0.18, p),
      dy: lerp(0.28, 0, e),
      soften: lerp(1, 0, easeOutCubic(clamp(p * 1.15))),
      edge: smoothstep(0.35, 1, p),
    });
  }

  const ember = smoothstep(0, 1, span(t, T.ember, T.ember + 1.4));
  const flash = Math.max(
    0.14 * bell(span(t, T.letters + 0.1, T.letters + 0.75)),
    0.08 * bell(span(t, T.welcome, T.welcome + 0.4)),
  );
  const grain = lerp(0.058, 0.032, smoothstep(0, 1, span(t, 0.1, 1.8)));

  return {
    hero,
    letters,
    ember,
    flash,
    grain,
    settled: t >= T.settled,
    progress: clamp(t / T.settled),
  };
}

function bell(p) {
  if (p <= 0 || p >= 1) return 0;
  return Math.sin(p * Math.PI) ** 2;
}

export const CUES = [
  [T.welcome, 'welcome'],
  [T.chips, 'chips'],
  [T.arrows, 'arrows'],
  [T.dots, 'dots'],
  [T.intro, 'intro'],
  [T.header, 'header'],
  [T.settled, 'settled'],
];
