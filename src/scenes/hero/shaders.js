/**
 * GLSL shaders for Scene 01 — Cinematic Hero Compositor.
 */

export const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;
uniform vec4 uRect;
uniform vec2 uRes;
uniform vec4 uUV;
uniform vec2 uSkew;
out vec2 vUV;
out vec2 vLocal;
out vec2 vScreen;
void main() {
  vLocal = aPos;
  vUV = uUV.xy + aPos * uUV.zw;
  vec2 px = uRect.xy + aPos * uRect.zw + uSkew;
  vScreen = px / uRes;
  vec2 clip = vec2(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
}`;

export const FRAG_BG = `#version 300 es
precision highp float;
in vec2 vScreen;
uniform sampler2D uGrain;
uniform vec2 uRes;
uniform float uTime;
uniform float uEmber;
uniform vec2 uEmberAt;
uniform float uAspect;
out vec4 frag;

void main() {
  vec2 p = vScreen;
  float g = texture(uGrain, p * (uRes / 512.0) * 0.55 + vec2(uTime * 0.004, 0.0)).r;
  float fogWave = 0.5 + 0.5 * sin(p.x * 4.2 + uTime * 0.22 + sin(p.y * 3.1 - uTime * 0.14));

  vec3 col = vec3(0.031, 0.031, 0.034);
  col += (g - 0.5) * 0.026;
  col += vec3(0.016, 0.004, 0.005) * fogWave * uEmber;

  vec2 d = (p - uEmberAt) * vec2(uAspect, 1.0);
  float ember = exp(-dot(d, d) * 2.6);
  col += vec3(0.165, 0.018, 0.022) * ember * uEmber;

  vec2 v = (p - 0.5) * vec2(uAspect, 1.0);
  float vig = 1.0 - smoothstep(0.36, 1.18, length(v));
  col *= mix(0.28, 1.0, vig);

  frag = vec4(col, 1.0);
}`;

export const FRAG_LETTER = `#version 300 es
precision highp float;
in vec2 vUV;
in vec2 vLocal;
in vec2 vScreen;
uniform sampler2D uGlyph;
uniform sampler2D uGrunge;
uniform vec2 uGrungeScale;
uniform vec2 uGrungeOffset;
uniform vec3 uInk;
uniform float uOpacity;
uniform float uReveal;
uniform float uSoften;
uniform float uEdgeLight;
uniform float uWear;
uniform float uWearGain;
out vec4 frag;

float glyph(vec2 uv, float r) {
  if (r < 0.0002) return texture(uGlyph, uv).r;
  float a = texture(uGlyph, uv).r * 0.30;
  a += texture(uGlyph, uv + vec2(0.0,  r      )).r * 0.20;
  a += texture(uGlyph, uv + vec2(0.0, -r      )).r * 0.20;
  a += texture(uGlyph, uv + vec2(0.0,  r * 2.1)).r * 0.15;
  a += texture(uGlyph, uv + vec2(0.0, -r * 2.1)).r * 0.15;
  return a;
}

void main() {
  float cov = glyph(vUV, uSoften);
  if (cov <= 0.001) discard;

  vec2 gu = vScreen * uGrungeScale + uGrungeOffset;
  float tex = texture(uGrunge, gu).r;
  float tex2 = texture(uGrunge, gu * 3.1 + vec2(0.37, 0.11)).r;
  float wear = mix(tex, tex2, 0.42);
  wear = clamp((wear - 0.5) * uWearGain + 0.5, 0.0, 1.0);

  vec3 col = uInk * mix(1.0 - uWear, 1.0 + uWear * 0.28, wear);
  col = mix(col, uInk * vec3(0.42, 0.28, 0.28),
            smoothstep(0.30, 0.02, wear) * uWear * 1.15);

  float lift = smoothstep(0.0, 0.22, 1.0 - vLocal.y);
  col += uInk * lift * uEdgeLight * 0.30;

  float n = wear * 0.55 + vLocal.y * 0.45;
  float m = clamp((uReveal * 1.4 - n) / 0.4, 0.0, 1.0);
  float a = cov * uOpacity * m;

  frag = vec4(col * a, a);
}`;

export const FRAG_SHADOW = `#version 300 es
precision highp float;
in vec2 vLocal;
uniform float uOpacity;
uniform vec2 uFalloff;
out vec4 frag;
void main() {
  vec2 d = (vLocal - vec2(0.5, 0.88)) / uFalloff;
  float a = exp(-dot(d, d) * 3.0) * uOpacity;
  frag = vec4(0.0, 0.0, 0.0, clamp(a, 0.0, 1.0));
}`;

/**
 * Composites Sahil's real transparent VP9 WebM walking video (uHasAlpha = 1.0)
 * OR the dark-composited poster fallback (uHasAlpha = 0.0) into the WebGL
 * hero scene with crimson rim light gated to the wordmark band.
 */
export const FRAG_FIGURE = `#version 300 es
precision highp float;
in vec2 vUV;
in vec2 vLocal;
in vec2 vScreen;
uniform sampler2D uClip;
uniform sampler2D uGrunge;
uniform float uHasAlpha;
uniform float uOpacity;
uniform float uReveal;
uniform float uFeetFade;
uniform float uTopFade;
uniform float uRimRed;
uniform vec2 uBand;
out vec4 frag;

void main() {
  if (vUV.x < 0.0 || vUV.x > 1.0 || vUV.y < 0.0 || vUV.y > 1.0) discard;
  vec4 s = texture(uClip, vUV);

  float a = 1.0;
  vec3 col = s.rgb;

  if (uHasAlpha > 0.5) {
    if (s.a <= 0.008) discard;
    // Keep anti-aliased edge feathering while ensuring interior suit/body pixels remain 100% solid
    a = mix(s.a, 1.0, smoothstep(0.48, 0.78, s.a));
  } else {
    // Opaque dark-studio poster fallback: softly feather edges into #080808
    float ex = smoothstep(0.0, 0.14, vUV.x) * smoothstep(1.0, 0.86, vUV.x);
    float ey = smoothstep(0.0, 0.08, vUV.y) * smoothstep(1.0, 0.90, vUV.y);
    a = ex * ey;
    if (a <= 0.008) discard;
  }

  // Subtle cinematic grade preserving natural skin & black suit tones
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, 0.92);
  col = (col - 0.5) * 1.05 + 0.5;
  col *= 1.03;

  // Physically motivated crimson rim bounce from the SAHIL RAZZA wordmark behind him
  float edge = uHasAlpha > 0.5 ? (1.0 - smoothstep(0.18, 0.88, a)) : 0.0;
  float behindType = smoothstep(uBand.x - 0.04, uBand.x + 0.03, vScreen.y)
                   * (1.0 - smoothstep(uBand.y - 0.02, uBand.y + 0.05, vScreen.y));
  col += vec3(0.84, 0.12, 0.13) * uRimRed * edge * mix(0.15, 0.95, behindType);

  col = max(col, vec3(0.0));
  a *= smoothstep(0.0, uFeetFade, 1.0 - vLocal.y);
  a *= smoothstep(0.0, uTopFade, vLocal.y);

  float n = texture(uGrunge, vLocal * vec2(1.6, 0.9) + vec2(0.13, 0.41)).r;
  float field = n * 0.45 + (1.0 - vLocal.y) * 0.55;
  a *= clamp((uReveal * 1.4 - field) / 0.4, 0.0, 1.0) * uOpacity;

  frag = vec4(col * a, a);
}`;

export const FRAG_POST = `#version 300 es
precision highp float;
in vec2 vScreen;
uniform sampler2D uGrain;
uniform vec2 uRes;
uniform float uTime;
uniform float uAmount;
uniform float uAspect;
uniform float uFlash;
out vec4 frag;
void main() {
  vec2 p = vScreen;
  vec2 jitter = vec2(fract(sin(uTime * 12.9898) * 43758.5453),
                     fract(sin(uTime * 78.233) * 12345.6789));
  float g = texture(uGrain, p * (uRes / 512.0) + jitter).r - 0.5;
  vec2 v = (p - 0.5) * vec2(uAspect, 1.0);
  float vig = smoothstep(0.42, 1.22, length(v));
  vec3 col = vec3(g * uAmount);
  col += vec3(0.085, 0.008, 0.011) * uFlash;
  frag = vec4(col, vig * 0.52 + uFlash * 0.08);
}`;
