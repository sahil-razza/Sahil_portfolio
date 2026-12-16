/**
 * GLSL shaders for Scene 03 — MY JOURNEY (Interactive Clock & Timeline Arc).
 */

export const V3 = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = vec2(aPos.x, 1.0 - aPos.y);
  gl_Position = vec4(aPos * 2.0 - 1.0, 0.0, 1.0);
}`;

export const F3_ROOM = `#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uGrain;
uniform vec2 uRes;
uniform float uTime;
uniform float uAspect;
uniform float uWake;
uniform float uRings;
uniform vec2 uFloor;
uniform vec2 uPivot;
uniform float uHeat;
uniform vec2 uActive;
out vec4 frag;

const vec3 AMBER = vec3(0.95, 0.48, 0.22);
const vec3 EMBER = vec3(0.92, 0.16, 0.12);

vec2 floorSpace(vec2 p, vec2 c) {
  vec2 d = (p - c) * vec2(uAspect, 1.0);
  d.y /= 0.30;
  return d;
}

void main() {
  vec2 p = vUV;
  vec3 col = vec3(0.031, 0.028, 0.029);

  // Subtle crimson/amber bloom under clock pivot
  vec2 dp = (p - uPivot) * vec2(uAspect, 1.0);
  col += mix(EMBER, AMBER, 0.45) * 0.055 * exp(-dot(dp, dp) * 1.15) * uWake;

  float horizon = 0.56;
  float onFloor = smoothstep(horizon - 0.05, horizon + 0.06, p.y);
  float depth = clamp((p.y - horizon) / (1.0 - horizon), 0.0, 1.0);

  vec2 fp = floorSpace(p, uFloor);
  float r = length(fp);
  float a = atan(fp.y, fp.x);

  float rings = 0.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float R = 0.16 + fi * 0.135;
    float spin = uTime * (0.045 + fi * 0.022) * (mod(fi, 2.0) < 0.5 ? 1.0 : -1.35);
    float band = smoothstep(0.0095, 0.0, abs(r - R));
    float sweep = 0.55 + 0.45 * sin(a * (1.0 + fi) + spin * 5.8);
    rings += band * sweep * (1.0 - fi * 0.14);
  }
  col += mix(AMBER, EMBER, 0.35) * rings * 0.46 * uRings * (1.0 - depth * 0.35) * onFloor;

  // Floor streak under active node
  float streak = exp(-abs(p.x - uFloor.x) * uAspect * 2.2);
  col += AMBER * streak * 0.12 * (1.0 - depth) * uWake * onFloor;
  float hx = exp(-abs(p.x - uActive.x) * uAspect * 3.2);
  col += EMBER * hx * 0.22 * (1.0 - depth) * uHeat * onFloor;

  col *= mix(1.0, 0.38, depth * onFloor);

  float g = texture(uGrain, p * (uRes / 512.0) * 0.5 + vec2(uTime * 0.002, 0.0)).r;
  col += (g - 0.5) * 0.022;
  vec2 v = (p - 0.5) * vec2(uAspect, 1.0);
  col *= 1.0 - smoothstep(0.44, 1.18, length(v)) * 0.88;

  frag = vec4(col, 1.0);
}`;

export const F3_TRACK = `#version 300 es
precision highp float;
in vec2 vUV;
uniform float uTime;
uniform float uAspect;
uniform vec3 uArc;
uniform vec2 uSpan;
uniform float uReveal;
uniform float uActiveU;
uniform float uHeat;
uniform vec2 uNodes[5];
uniform float uNodeIn[5];
out vec4 frag;

const vec3 AMBER = vec3(0.95, 0.56, 0.28);
const vec3 EMBER = vec3(0.94, 0.18, 0.13);

void main() {
  vec2 p = vUV;
  vec2 d = (p - uArc.xy) * vec2(uAspect, 1.0);
  float r = length(d);
  float a = atan(d.y, d.x);
  vec3 col = vec3(0.0);

  float u = clamp((a - uSpan.x) / (uSpan.y - uSpan.x), 0.0, 1.0);
  float within = step(min(uSpan.x, uSpan.y) - 0.02, a)
               * step(a, max(uSpan.x, uSpan.y) + 0.02);
  float drawn = smoothstep(uReveal + 0.02, uReveal - 0.06, u);

  float line = smoothstep(0.0017, 0.0, abs(r - (uArc.z - 0.0035)));
  float line2 = smoothstep(0.0014, 0.0, abs(r - (uArc.z + 0.0035)));
  float glow = exp(-pow((r - uArc.z) / 0.011, 2.0));
  col += AMBER * (line * 0.82 + line2 * 0.52 + glow * 0.24) * within * drawn;

  // Fine radial ticks along rail
  float tn = a * 240.0 / 3.14159;
  float tf = smoothstep(0.40, 0.47, abs(fract(tn) - 0.5));
  float band2 = smoothstep(0.0, 0.004, r - (uArc.z + 0.006))
              * smoothstep(0.017, 0.009, r - (uArc.z + 0.006));
  col += AMBER * tf * band2 * 0.30 * within * drawn;

  float head = uActiveU / 4.0;
  float chase = fract(u * 2.4 - uTime * 0.28);
  float pulse = pow(max(0.0, 1.0 - abs(u - head) * 5.2), 2.0);
  col += EMBER * (line + line2 * 0.6) * (0.55 * pulse + 0.22 * pow(chase, 8.0))
       * within * drawn * (0.6 + 0.4 * uHeat);

  col += EMBER * line * smoothstep(head + 0.04, head - 0.10, u) * 0.32 * within * drawn;

  for (int i = 0; i < 5; i++) {
    vec2 nd = (p - uNodes[i]) * vec2(uAspect, 1.0);
    float ndr = length(nd);
    float near = 1.0 - clamp(abs(float(i) - uActiveU), 0.0, 1.0);
    float k = uNodeIn[i];
    col += vec3(1.0, 0.88, 0.76) * smoothstep(0.0055, 0.0015, ndr) * k;
    col += mix(AMBER, EMBER, near) * exp(-ndr * ndr * 2500.0) * (0.52 + 0.92 * near) * k;
    col += EMBER * exp(-ndr * ndr * 420.0) * 0.45 * near * k * uHeat;
  }

  frag = vec4(col, 1.0);
}`;

export const F3_CLOCK = `#version 300 es
precision highp float;
in vec2 vUV;
uniform float uTime;
uniform float uAspect;
uniform vec2 uPivot;
uniform vec2 uDialC;
uniform float uDial;
uniform float uReveal;
uniform float uHand;
uniform float uHand2;
uniform vec2 uTarget;
uniform float uBeam;
out vec4 frag;

const vec3 AMBER = vec3(0.95, 0.54, 0.24);
const vec3 EMBER = vec3(0.96, 0.16, 0.11);

float handShape(vec2 d, float ang, float len, float w0, float w1) {
  vec2 hv = vec2(cos(ang), sin(ang));
  float along = dot(d, hv);
  float across = abs(d.x * hv.y - d.y * hv.x);
  if (along < 0.0 || along > len) return 0.0;
  float wid = mix(w0, w1, along / len);
  return smoothstep(wid, wid * 0.25, across);
}

void main() {
  vec2 p = vUV;
  vec2 d = (p - uPivot) * vec2(uAspect, 1.0);
  float r = length(d);
  float a = atan(d.y, d.x);
  vec3 col = vec3(0.0);
  float draw = smoothstep(0.0, 1.0, uReveal);

  // Monumental dial rim and ticks
  vec2 dd = (p - uDialC) * vec2(uAspect, 1.0);
  float dr = length(dd);
  float da2 = atan(dd.y, dd.x);
  float onScreen = smoothstep(0.05, 0.45, da2) * smoothstep(3.10, 2.70, da2);

  float rim = smoothstep(0.0035, 0.0, abs(dr - uDial));
  col += AMBER * rim * 0.58 * onScreen * draw;
  float rim2 = smoothstep(0.0024, 0.0, abs(dr - uDial * 0.945));
  col += AMBER * rim2 * 0.30 * onScreen * draw;
  float rim3 = smoothstep(0.0028, 0.0, abs(dr - uDial * 1.07));
  col += AMBER * rim3 * 0.14 * onScreen * draw;

  float n = da2 * 180.0 / 3.14159;
  float f = abs(fract(n) - 0.5);
  float major = step(0.5, abs(fract(n / 5.0) - 0.5) * 2.0 - 0.4);
  float tick = smoothstep(0.42, 0.48, f);
  float len = mix(0.010, 0.020, major);
  float inBand = smoothstep(len, 0.0, abs(dr - uDial * 0.972));
  col += AMBER * tick * inBand * (0.45 + 0.55 * major) * onScreen * draw;

  // Light beam projected toward active timeline milestone
  float da = a - uHand;
  da = atan(sin(da), cos(da));
  float reach = smoothstep(1.30, 0.05, r);
  float wedge = exp(-da * da * 72.0);
  col += EMBER * wedge * reach * 0.48 * uBeam * (0.86 + 0.14 * sin(uTime * 2.2));
  col += mix(EMBER, vec3(1.0, 0.62, 0.34), 0.45)
       * exp(-da * da * 820.0) * reach * 0.78 * uBeam;

  vec2 td = (p - uTarget) * vec2(uAspect, 1.0);
  col += vec3(0.96, 0.18, 0.10) * exp(-dot(td, td) * 160.0) * 1.05 * uBeam;
  col += vec3(1.0, 0.50, 0.24) * exp(-dot(td, td) * 900.0) * 1.25 * uBeam;

  // Primary hand
  float h1 = handShape(d, uHand, 0.34, 0.0050, 0.0010);
  col += vec3(1.0, 0.90, 0.78) * h1 * 1.05 * draw;

  // Ornate secondary companion hand with pierced ornament
  float h2 = handShape(d, uHand2, 0.29, 0.0054, 0.0008);
  col += vec3(0.96, 0.84, 0.68) * h2 * 0.92 * draw;
  vec2 hv2 = vec2(cos(uHand2), sin(uHand2));
  vec2 orn = hv2 * 0.132;
  vec2 ov = d - orn;
  float od = length(ov);
  float oa = atan(ov.y, ov.x);
  float orad = 0.0108 * (0.72 + 0.28 * cos(4.0 * (oa - uHand2)));
  float rose = smoothstep(orad, orad * 0.70, od)
             * smoothstep(0.0034, 0.0050, od);
  col += vec3(0.98, 0.86, 0.70) * rose * draw;
  float h2c = handShape(d, uHand2, 0.29, 0.0016, 0.0004);
  float outer = smoothstep(0.15, 0.19, dot(d, hv2));
  col += vec3(1.0, 0.96, 0.90) * h2c * outer * 0.9 * draw;

  // Shaded pivot sphere
  float ball = smoothstep(0.016, 0.013, r);
  vec2 hi = d - vec2(-0.005, -0.005);
  float sheen = exp(-dot(hi, hi) * 9000.0);
  col += (vec3(0.92, 0.80, 0.66) * 0.85 + vec3(1.0, 0.98, 0.94) * sheen) * ball * draw;
  col += AMBER * exp(-r * r * 900.0) * 0.5 * draw;

  frag = vec4(col, 1.0);
}`;

export const F3_POST = `#version 300 es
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
  frag = vec4(vec3(g * uAmount), smoothstep(0.48, 1.2, length(v)) * 0.45);
}`;
