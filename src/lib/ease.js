/**
 * Easing, interpolation, and damping utilities for frame-rate independent motion.
 */

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

export const lerp = (a, b, t) => a + (b - a) * t;

/** Normalized progress of `t` across [a, b]. */
export const span = (t, a, b) => clamp((t - a) / (b - a));

export const easeOutCubic = (t) => 1 - (1 - t) ** 3;
export const easeInCubic = (t) => t * t * t;
export const easeInOutCubic = (t) =>
  (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Strong deceleration for elements settling into place. */
export const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));

export const easeOutQuint = (t) => 1 - (1 - t) ** 5;

export function easeOutBack(t, k = 1.42) {
  const c = k + 1;
  return 1 + c * (t - 1) ** 3 + k * (t - 1) ** 2;
}

export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const smootherstep = (v) => v * v * v * (v * (v * 6 - 15) + 10);

/** Frame-rate independent exponential damping. */
export const damp = (cur, target, lambda, dt) =>
  lerp(cur, target, 1 - Math.exp(-lambda * dt));
