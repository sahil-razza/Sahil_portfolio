/**
 * Builds the SAHIL RAZZA glyph atlas onto an offscreen 2D canvas and reports
 * exact ink UV coordinates for every individual letter so each glyph can
 * animate independently in WebGL while sharing one seamless distressed texture.
 */

const LINES_SINGLE = ['SAHIL RAZZA'];
const LINES_STACKED = ['SAHIL', 'RAZZA'];

function ctx2d(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c.getContext('2d', { willReadFrequently: false });
}

function metricsFor(ctx, ch) {
  const m = ctx.measureText(ch);
  return {
    advance: m.width,
    left: m.actualBoundingBoxLeft,
    right: m.actualBoundingBoxRight,
    ascent: m.actualBoundingBoxAscent,
    descent: m.actualBoundingBoxDescent,
  };
}

/**
 * @param {number} capHeightPx desired per-line cap height in device pixels
 * @param {number} maxTexture gl.MAX_TEXTURE_SIZE
 * @param {boolean} stacked true on portrait screens to stack SAHIL over RAZZA
 */
export function buildWord(capHeightPx, maxTexture = 4096, stacked = false) {
  const lines = stacked ? LINES_STACKED : LINES_SINGLE;
  const probe = 400;
  const probeCtx = ctx2d(8, 8);
  probeCtx.font = `${probe}px Anton, "Arial Narrow", Impact, sans-serif`;
  probeCtx.textBaseline = 'alphabetic';

  const capAt = metricsFor(probeCtx, 'H').ascent || probe * 0.72;
  let size = (capHeightPx / capAt) * probe;

  probeCtx.font = `${size}px Anton, "Arial Narrow", Impact, sans-serif`;
  const tracking = -0.014 * capHeightPx;
  const lineGap = stacked ? capHeightPx * 0.14 : 0;

  // Measure each line
  const measuredLines = lines.map((text) => {
    const per = [...text].map((ch) => metricsFor(probeCtx, ch));
    let pen = 0;
    let natL = Infinity;
    let natR = -Infinity;
    const walk = per.map((m, i) => {
      const ch = text[i];
      const at = pen;
      if (ch !== ' ') {
        natL = Math.min(natL, at - m.left);
        natR = Math.max(natR, at + m.right);
      }
      pen += (ch === ' ' ? m.advance * 0.72 : m.advance) + tracking;
      return { char: ch, pen: at, m };
    });
    return { text, walk, natL, natR, width: natR - natL };
  });

  const maxLineW = Math.max(...measuredLines.map((l) => l.width));
  // Subtle horizontal compression for dramatic cinematic poster proportions
  const scaleX = stacked ? 0.88 : 0.86;
  const pad = Math.ceil(capHeightPx * 0.08);
  const totalInkW = maxLineW * scaleX;
  const totalInkH = capHeightPx * lines.length + lineGap * (lines.length - 1);

  let W = Math.ceil(totalInkW) + pad * 2;
  let H = Math.ceil(totalInkH) + pad * 2;

  let fit = 1;
  if (W > maxTexture) fit = maxTexture / W;
  if (H * fit > maxTexture) fit = maxTexture / H;
  if (fit < 1) {
    size *= fit;
    W = Math.floor(W * fit);
    H = Math.floor(H * fit);
  }

  const g = ctx2d(W, H);
  g.font = `${size}px Anton, "Arial Narrow", Impact, sans-serif`;
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#fff';

  const letters = [];
  measuredLines.forEach((line, rowIdx) => {
    const lineW = line.width * scaleX;
    const lineLeft = (totalInkW - lineW) * 0.5;
    const baselineY = pad + (capHeightPx * (rowIdx + 1) + lineGap * rowIdx) * fit;
    const originX = pad + (lineLeft - line.natL * scaleX) * fit;

    g.setTransform(scaleX * fit, 0, 0, fit, originX, baselineY);
    for (const r of line.walk) {
      if (r.char === ' ') continue;
      g.fillText(r.char, r.pen, 0);
      const x = pad + (lineLeft + (r.pen - r.m.left - line.natL) * scaleX) * fit;
      const w = (r.m.left + r.m.right) * scaleX * fit;
      const h = r.m.ascent * fit;
      const y = baselineY - h;
      letters.push({
        char: r.char,
        x,
        y,
        w,
        h,
      });
    }
  });
  g.setTransform(1, 0, 0, 1, 0, 0);

  return {
    canvas: g.canvas,
    width: W,
    height: H,
    pad,
    fit,
    stacked,
    ink: { x: pad, y: pad, w: totalInkW * fit, h: totalInkH * fit },
    letters: letters.map((l) => ({
      ...l,
      u0: l.x / W,
      v0: l.y / H,
      u1: (l.x + l.w) / W,
      v1: (l.y + l.h) / H,
    })),
  };
}

export async function fontsReady() {
  if (!document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load('400 200px Anton'),
      document.fonts.load('700 40px Oswald'),
      document.fonts.load('500 24px Oswald'),
      document.fonts.load('400 28px "Bodoni Moda"'),
    ]);
    await document.fonts.ready;
  } catch {
    /* fallback fonts in CSS stack handle edge failures */
  }
}
