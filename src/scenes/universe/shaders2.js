/**
 * GLSL shaders for Scene 02 — My Digital Universe.
 * Procedural dark room (#080808), rotating crimson core rings,
 * 3D parametric light-painting ribbon, depth-of-field embers, and post pass.
 */

export const V2_FULL = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = vec2(aPos.x, 1.0 - aPos.y);
  gl_Position = vec4(aPos * 2.0 - 1.0, 0.0, 1.0);
}`;

export const F2_ENV = `#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uGrain;
uniform vec2 uRes;
uniform float uTime;
uniform float uAspect;
uniform float uWake;
uniform vec2 uCore;
uniform vec3 uStroke;
out vec4 frag;

void main() {
  vec2 p = vUV;
  vec2 d = (p - uCore) * vec2(uAspect, 1.0);
  float r = length(d);

  vec3 col = vec3(0.031, 0.030, 0.034);

  // Tight crimson core bloom
  float bloom = exp(-r * r * 6.5);
  col += vec3(0.11, 0.014, 0.018) * bloom * (0.25 + 0.75 * uWake);

  // Light-painting head illumination on wall and floor
  vec2 hd = (p - uStroke.xy) * vec2(uAspect, 1.0);
  col += vec3(0.28, 0.045, 0.040) * exp(-dot(hd, hd) * 16.0) * uStroke.z;
  col += vec3(0.15, 0.025, 0.022) * exp(-abs(p.x - uStroke.x) * uAspect * 4.5)
       * smoothstep(0.66, 1.0, p.y) * 0.30 * uStroke.z;

  // Reflective studio floor
  float horizon = uCore.y + 0.28;
  if (p.y > horizon) {
    float f = (p.y - horizon) / max(1.0 - horizon, 1e-3);
    float sheen = exp(-abs(p.x - uCore.x) * uAspect * 3.4) * (1.0 - f);
    col += vec3(0.12, 0.016, 0.020) * sheen * 0.42 * (0.3 + 0.7 * uWake);
    float grid = smoothstep(0.968, 1.0, abs(sin((p.x - uCore.x) * 32.0)));
    col += vec3(0.045, 0.012, 0.014) * grid * (1.0 - f) * 0.24 * uWake;
    col *= mix(1.0, 0.52, f);
  }

  float g = texture(uGrain, p * (uRes / 512.0) * 0.55 + vec2(uTime * 0.003, 0.0)).r;
  col += (g - 0.5) * 0.024;

  vec2 v = (p - 0.5) * vec2(uAspect, 1.0);
  col *= 1.0 - smoothstep(0.42, 1.18, length(v)) * 0.88;

  frag = vec4(col, 1.0);
}`;

export const F2_RING = `#version 300 es
precision highp float;
in vec2 vUV;
uniform float uTime;
uniform float uAspect;
uniform float uLife;
uniform vec2 uCore;
uniform float uScale;
out vec4 frag;

float arc(vec2 d, float R, float w, float spin, float coverage) {
  float r = length(d);
  float band = smoothstep(w, 0.0, abs(r - R));
  float a = atan(d.y, d.x) + spin;
  float s = 0.5 + 0.5 * sin(a);
  float gate = smoothstep(1.0 - coverage - 0.12, 1.0 - coverage + 0.12, s);
  return band * mix(0.24, 1.0, gate);
}

void main() {
  vec2 d = (vUV - uCore) * vec2(uAspect, 1.0) / max(uScale, 1e-3);
  float t = uTime;
  float pulse = 0.84 + 0.16 * sin(t * 0.9);

  float e = 0.0;
  e += arc(d, 0.145, 0.0028,  t * 0.28, 0.62) * 0.64;
  e += arc(d, 0.200, 0.0020, -t * 0.19, 0.52) * 0.42;
  e += arc(d, 0.262, 0.0017,  t * 0.13, 0.42) * 0.30;
  e += arc(d, 0.324, 0.0013, -t * 0.09, 0.32) * 0.18;

  float r = length(d);
  e += exp(-r * r * 40.0) * 0.15;
  e *= pulse * uLife;

  vec3 col = vec3(0.95, 0.14, 0.14) * e;
  col += vec3(1.0, 0.72, 0.66) * pow(max(e - 0.75, 0.0), 2.0) * 1.25;
  frag = vec4(col, 1.0);
}`;

export const V2_RIBBON = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec2 aSide;
uniform mat4 uMVP;
out float vAcross;
out float vAge;
out float vDepth;
void main() {
  vAcross = aSide.x;
  vAge = aSide.y;
  vec4 clip = uMVP * vec4(aPos, 1.0);
  vDepth = clip.w;
  gl_Position = clip;
}`;

export const F2_RIBBON = `#version 300 es
precision highp float;
in float vAcross;
in float vAge;
in float vDepth;
uniform float uIntensity;
uniform float uTime;
out vec4 frag;

void main() {
  float x = abs(vAcross);
  float core = exp(-x * x * 40.0);
  float glow = exp(-x * x * 3.6);
  float bloom = exp(-x * x * 1.1);

  float heat = 1.0 - vAge;
  float fade = 0.36 + 0.64 * pow(heat, 1.35);
  fade *= smoothstep(1.0, 0.93, vAge);

  vec3 body = mix(vec3(0.58, 0.05, 0.04), vec3(0.96, 0.16, 0.12), fade);
  vec3 hot  = mix(vec3(1.0, 0.45, 0.30), vec3(1.0, 0.88, 0.78), smoothstep(0.25, 0.0, vAge));
  float flow = 0.82 + 0.18 * sin(vAge * 44.0 + uTime * 3.2);

  vec3 col = body * (glow * 1.05 + bloom * 0.32) + hot * core * 1.8;
  float a = (glow * 0.65 + core * 1.25 + bloom * 0.20) * fade * uIntensity * flow;
  float headness = smoothstep(0.045, 0.0, vAge);
  a += core * headness * 1.45 * uIntensity;
  a += exp(-x * x * 1.6) * headness * 0.50 * uIntensity;
  a *= clamp(1.25 - vDepth * 0.035, 0.3, 1.0);
  frag = vec4(col * a, a);
}`;

export const V2_SPARK = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aSeed;
uniform mat4 uMVP;
uniform float uTime;
uniform float uLife;
uniform vec2 uPointer;
uniform vec3 uHead;
uniform float uRes;
out float vGlow;
out float vBlur;
void main() {
  vec3 p = aPos;
  float ph = aSeed.x * 6.283;
  p.x += sin(uTime * aSeed.z * 0.55 + ph) * 0.34 + uPointer.x * 0.25;
  p.y += cos(uTime * aSeed.z * 0.42 + ph * 1.7) * 0.28 - uPointer.y * 0.16;
  p.z += sin(uTime * aSeed.z * 0.31 + ph * 2.3) * 0.30;

  vec4 clip = uMVP * vec4(p, 1.0);
  gl_Position = clip;
  float near = clamp(3.0 / max(clip.w, 0.4), 0.15, 3.0);
  gl_PointSize = (2.2 + aSeed.y * 26.0) * near * (uRes / 900.0);
  vBlur = clamp(near * 0.42, 0.12, 1.0);

  float wave = 0.5 + 0.5 * sin(p.x * 0.42 + p.z * 0.30 - uTime * 0.42 + ph * 0.3);
  float boost = 0.28 + 1.45 * wave * wave * wave;
  float d = length(p - uHead);
  boost += 1.5 * exp(-d * d * 0.55);

  vGlow = uLife * (0.22 + aSeed.y * 0.85) * clamp(near, 0.2, 1.5) * boost;
}`;

export const F2_SPARK = `#version 300 es
precision highp float;
in float vGlow;
in float vBlur;
out vec4 frag;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c) * 2.0;
  float core = exp(-r * r / max(vBlur * 0.55, 0.05));
  float halo = exp(-r * r * 2.1);
  float a = (core * 0.88 + halo * 0.32) * vGlow;
  if (a <= 0.003) discard;
  vec3 col = mix(vec3(0.95, 0.24, 0.18), vec3(1.0, 0.82, 0.70), core);
  frag = vec4(col * a, a);
}`;

export const F2_POST = `#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uGrain;
uniform vec2 uRes;
uniform float uTime;
uniform float uAmount;
uniform float uAspect;
out vec4 frag;
void main() {
  vec2 j = vec2(fract(sin(uTime * 12.9898) * 43758.5453),
                fract(sin(uTime * 78.233) * 12345.6789));
  float g = texture(uGrain, vUV * (uRes / 512.0) + j).r - 0.5;
  vec2 v = (vUV - 0.5) * vec2(uAspect, 1.0);
  float vig = smoothstep(0.46, 1.20, length(v));
  frag = vec4(vec3(g * uAmount), vig * 0.48);
}`;
