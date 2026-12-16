/**
 * Geometry & cursor->timeline projection for Scene 03 — MY JOURNEY.
 */

import { clamp } from '../../lib/ease.js';
import { JOURNEY_NODES } from '../../data/milestones.js';

export function fitScene(w, h) {
  const portrait = h / w > 1.02;
  const aspect = w / h;

  const pivot = [w * (portrait ? 0.5 : 0.5), h * (portrait ? 0.05 : 0.03)];
  const dial = {
    cx: w * 0.5,
    cy: h * (portrait ? -0.34 : -0.44),
    r: h * (portrait ? 0.46 : 0.62),
  };
  const floor = [w * 0.5, h * 0.84];

  if (portrait) {
    // Portrait vertical rail on left, active card staged beside it
    const railX = Math.max(52, w * 0.16);
    const startY = h * 0.23;
    const endY = h * 0.69;
    const nodes = JOURNEY_NODES.map((_, i) => [
      railX,
      startY + (i / (JOURNEY_NODES.length - 1)) * (endY - startY),
    ]);
    const cardW = Math.min(w * 0.60, 320);
    const cardX = Math.min(w - cardW * 0.5 - 14, Math.max(railX + cardW * 0.5 + 24, w * 0.59));
    const cardY = h * 0.46;
    const cards = nodes.map(() => ({ x: cardX, y: cardY, w: cardW }));
    const handAngles = nodes.map(([nx, ny]) =>
      Math.atan2(ny - pivot[1], (nx - pivot[0]) * aspect));
    return {
      portrait: true,
      pivot,
      dial,
      floor,
      arc: { cx: railX - h * 1.4, cy: h * 0.5, r: h * 1.4 },
      angles: [-0.25, 0.25],
      nodes,
      cards,
      handAngles,
    };
  }

  // Landscape sweeping arc across the viewport
  const arc = {
    cx: w * 0.52,
    cy: h * -0.45,
    r: h * 0.90,
  };

  // Sweep from lower-left (2024-2025) to lower-right (2029)
  const aStart = 2.18;
  const aEnd = 0.96;
  const angles = JOURNEY_NODES.map((_, i) => {
    const t = i / (JOURNEY_NODES.length - 1);
    return aStart + (aEnd - aStart) * t;
  });

  const nodes = angles.map((a) => [
    arc.cx + Math.cos(a) * arc.r,
    arc.cy + Math.sin(a) * arc.r,
  ]);

  const cardW = clamp(w * 0.142, 152, 220);
  const cards = nodes.map(([nx, ny], i) => ({
    x: nx,
    y: ny + Math.min(106, h * 0.13) + (i === 2 ? -6 : 0),
    w: cardW,
  }));

  // Hand angles in shader aspect-corrected space
  const handAngles = nodes.map(([nx, ny]) => {
    const dx = ((nx - pivot[0]) / w) * aspect;
    const dy = (ny - pivot[1]) / h;
    return Math.atan2(dy, dx);
  });

  return {
    portrait: false,
    pivot,
    dial,
    floor,
    arc,
    angles,
    nodes,
    cards,
    handAngles,
  };
}

export function angleAt(handAngles, u) {
  const last = handAngles.length - 1;
  const cu = clamp(u, 0, last);
  const i0 = Math.min(last - 1, Math.floor(cu));
  const f = cu - i0;
  return handAngles[i0] + (handAngles[i0 + 1] - handAngles[i0]) * f;
}

/**
 * Project cursor (px, py) onto the polyline through the milestone nodes,
 * yielding continuous parameter u in [0, nodes.length - 1].
 */
export function timeAt(layout, px, py) {
  const pts = layout.nodes;
  let bestDist = Infinity;
  let bestU = 0;

  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    const abx = bx - ax;
    const aby = by - ay;
    const len2 = abx * abx + aby * aby || 1;
    const t = clamp(((px - ax) * abx + (py - ay) * aby) / len2, 0, 1);
    const cx = ax + abx * t;
    const cy = ay + aby * t;
    const d = Math.hypot(px - cx, py - cy);
    if (d < bestDist) {
      bestDist = d;
      bestU = i + t;
    }
  }
  return { u: bestU, dist: bestDist };
}
