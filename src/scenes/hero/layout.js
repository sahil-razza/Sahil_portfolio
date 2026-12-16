/**
 * Responsive hero layout geometry for Scene 01.
 * Positions the SAHIL RAZZA wordmark, Sahil's full-body transparent walking
 * video, HUD furniture, and lower introduction + CTA band with proper proportions.
 */

export const REF = {
  dotsBR: { x: 0.982, y: 0.955 },
  arrows: { left: 0.018, right: 0.976, top: 0.24, bottom: 0.55, count: 5 },
};

export function computeLayout(w, h) {
  const portrait = h / w > 1.05;
  const narrow = w < 760;
  const compactH = h < 700;

  const wordAspect = portrait ? 2.15 : 4.28;
  const maxWordW = portrait ? w * 0.88 : w * 0.90;
  const maxCapH = portrait ? h * (compactH ? 0.135 : 0.15) : h * 0.31;

  const capH = Math.min(maxWordW / wordAspect, maxCapH);
  const wordW = capH * wordAspect;
  const totalWordH = portrait ? capH * 2.14 : capH;

  const cx = w * 0.5;
  const vCentre = portrait ? h * (compactH ? 0.31 : 0.33) : h * 0.37;
  const capTop = vCentre - totalWordH * 0.5;
  const baseline = vCentre + totalWordH * 0.5;

  const word = {
    x: cx - wordW * 0.5,
    y: capTop,
    w: wordW,
    h: totalWordH,
    capH,
    baseline,
  };

  // Full-body figure clears capTop above and settles cleanly above the bottom HUD
  const heroH = portrait ? Math.min(h * 0.40, totalWordH * 1.42) : Math.min(h * 0.55, totalWordH * 1.64);
  const feet = portrait ? h * (compactH ? 0.56 : 0.59) : Math.min(h * 0.70, baseline + heroH * 0.30);

  return {
    w,
    h,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    portrait,
    narrow,
    word,
    hero: { h: heroH, cx, feet },
    welcomeY: Math.max(portrait ? 78 : 88, capTop - (portrait ? 20 : 30)),
    chipLeft: {
      x: portrait ? w * 0.04 : w * 0.022,
      y: portrait ? baseline + 16 : baseline - totalWordH * 0.18,
    },
    chipRight: {
      x: portrait ? w * 0.96 : w * 0.978,
      y: portrait ? baseline + 16 : capTop + totalWordH * 0.04,
    },
    ember: { x: 0.5, y: vCentre / h },
  };
}
