/**
 * Fullscreen GLSL scenes for the page backdrops.
 *
 * Each is one fragment shader drawn over a single triangle: no models to
 * load, nothing but the shader to compile, and it scales with the render
 * resolution. Each is driven by a three-colour palette.
 *
 *   monolith  a lit slab over a wet reflective floor, revealed by the pointer
 *   orb       a single lacquered ring with pointer inertia
 *   ridges    layered ranges in atmospheric haze at sunrise
 *   contours  flowing engraved lines, a slowly warping topographic map
 *   globe     a dotted globe with routes drawn across it
 *   field     a dotted wave field, rippling under the pointer
 *
 * Colours arrive as sRGB values and are written out unconverted, so a
 * background colour lands on screen exactly as the page's CSS has it.
 */

export const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const COMMON = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uScroll;
uniform float uReveal;
uniform float uLight;
uniform float uCompact;
uniform vec2 uFocus;
uniform vec2 uSpin;
uniform vec3 uBg;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;
varying vec2 vUv;

const float PI = 3.14159265;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
float vnoise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  float a = mix(hash13(i), hash13(i + vec3(1.0, 0.0, 0.0)), u.x);
  float b = mix(hash13(i + vec3(0.0, 1.0, 0.0)), hash13(i + vec3(1.0, 1.0, 0.0)), u.x);
  float c = mix(hash13(i + vec3(0.0, 0.0, 1.0)), hash13(i + vec3(1.0, 0.0, 1.0)), u.x);
  float d = mix(hash13(i + vec3(0.0, 1.0, 1.0)), hash13(i + vec3(1.0, 1.0, 1.0)), u.x);
  return mix(mix(a, b, u.y), mix(c, d, u.y), u.z);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) {
    v += a * vnoise(p);
    p = m * p;
    a *= 0.5;
  }
  return v;
}
float fbm3(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 3; i++) {
    v += a * vnoise(p);
    p = m * p;
    a *= 0.5;
  }
  return v;
}
float easeOut(float x) {
  x = clamp(x, 0.0, 1.0);
  return 1.0 - pow(1.0 - x, 3.0);
}
vec2 screenPoint() {
  return (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;
}
/** The pointer in the same units as screenPoint(). */
vec2 pointerPoint() {
  return vec2(uPointer.x * 0.5 * uResolution.x / uResolution.y, uPointer.y * 0.5);
}
mat3 lookAt(vec3 ro, vec3 ta) {
  vec3 w = normalize(ta - ro);
  vec3 u = normalize(cross(w, vec3(0.0, 1.0, 0.0)));
  vec3 v = cross(u, w);
  return mat3(u, v, w);
}
mat3 rotX(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c);
}
mat3 rotY(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
}
/** Dither against banding, then melt the bottom and top edges into the page colour. */
vec3 finish(vec3 col) {
  col += (hash12(gl_FragCoord.xy + fract(uTime) * 91.7) - 0.5) * (2.0 / 255.0);
  float edge = smoothstep(0.0, 0.16, vUv.y) * smoothstep(0.0, 0.05, 1.0 - vUv.y);
  return clamp(mix(uBg, col, edge), 0.0, 1.0);
}
`;

const MONOLITH = /* glsl */ `
const vec3 BOX = vec3(0.62, 2.1, 0.16);
vec3 gM;
float gRot;
float gRise;
vec2 gPF;
float gPL;

float sdRoundBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}
vec3 toLocal(vec3 p) {
  p -= gM;
  float c = cos(gRot);
  float s = sin(gRot);
  return vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z);
}
float map(vec3 p) {
  return sdRoundBox(toLocal(p), BOX, 0.05);
}
vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.0015, 0.0);
  return normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx)));
}
float march(vec3 ro, vec3 rd, float maxT, int steps, inout float dmin) {
  float t = 0.0;
  for (int i = 0; i < 96; i++) {
    if (i >= steps) break;
    float d = map(ro + rd * t);
    dmin = min(dmin, d);
    if (d < 0.0015) return t;
    t += d;
    if (t > maxT) break;
  }
  return -1.0;
}
float softShadow(vec3 ro, vec3 rd) {
  float res = 1.0;
  float t = 0.05;
  for (int i = 0; i < 40; i++) {
    float h = map(ro + rd * t);
    res = min(res, 7.0 * h / t);
    t += clamp(h, 0.03, 0.45);
    if (res < 0.002 || t > 14.0) break;
  }
  return clamp(res, 0.0, 1.0);
}
vec3 sky(vec3 rd) {
  float h = max(rd.y, 0.0);
  vec3 haze = mix(uBg, mix(uA, uB, 0.35), mix(0.45, 0.22, uLight));
  return mix(uBg, haze, exp(-h * 7.0));
}
vec3 shadeMono(vec3 p, vec3 rd) {
  vec3 n = normalAt(p);
  vec3 lp = toLocal(p);
  vec3 q = abs(lp) / BOX;
  float h = clamp(p.y / (2.0 * BOX.y), 0.0, 1.0);
  float fres = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
  float edge = max(smoothstep(0.9, 0.995, q.x), smoothstep(0.978, 0.998, q.y));
  float onFace = smoothstep(BOX.z - 0.03, BOX.z - 0.004, abs(lp.z));
  float seam = exp(-abs(lp.x) * 18.0) * smoothstep(0.02, 0.22, h) * smoothstep(1.0, 0.86, h) * onFace;
  vec3 glow = mix(uA, uB, h);
  vec3 dark = uBg * 0.55 + glow * (0.04 + 0.07 * h) + glow * (edge * 0.85 + fres * 0.45) + mix(glow, vec3(1.0), 0.45) * seam * 1.35;
  dark += glow * gPL * 0.22;
  vec3 sunDir = normalize(vec3(-0.6, 0.55, -0.45));
  float dif = max(dot(n, sunDir), 0.0);
  vec3 stone = uA * (0.52 + 0.55 * dif) + vec3(fres * 0.12);
  stone = mix(stone * 0.8, stone, smoothstep(0.0, 0.3, h));
  stone += mix(uB, vec3(1.0), 0.5) * seam * 0.2;
  return mix(dark, stone, uLight);
}
vec3 floorAt(vec3 hp, vec3 rd, float t) {
  vec2 q = hp.xz * 1.1 + vec2(0.0, uTime * 0.12);
  float e = 0.08;
  float n0 = fbm3(q);
  float nx = fbm3(q + vec2(e, 0.0));
  float nz = fbm3(q + vec2(0.0, e));
  float rough = mix(0.07, 0.025, uLight);
  vec3 n = normalize(vec3(-(nx - n0) / e * rough, 1.0, -(nz - n0) / e * rough));
  vec3 rr = reflect(rd, n);
  float dm = 1e5;
  float tr = march(hp + n * 0.01, rr, 14.0, 56, dm);
  vec3 g = mix(uA, uB, 0.3);
  vec3 refl = tr > 0.0 ? shadeMono(hp + rr * tr, rr) : sky(rr);
  refl += g * 0.45 * exp(-dm * 5.0) * gRise * (1.0 - uLight);
  float fres = 0.2 + 0.8 * pow(1.0 - max(dot(n, -rd), 0.0), 4.0);
  vec3 base = mix(uBg * 0.55, uBg * 0.94, uLight);
  float d = length(hp.xz - gM.xz);
  base += g * 0.22 * exp(-d * 0.65) * gRise * (1.0 - uLight);
  float pd = length(hp.xz - gPF);
  float reveal = exp(-pd * pd * 0.18);
  base += g * 0.12 * reveal * (1.0 - uLight * 0.6);
  vec2 cellUv = hp.xz * 0.5;
  vec2 cell = abs(fract(cellUv) - 0.5) / fwidth(cellUv);
  float line = 1.0 - min(min(cell.x, cell.y), 1.0);
  vec3 col = mix(base, refl, fres * mix(0.85, 0.35, uLight));
  col += mix(uB, uA, 0.5) * line * 0.18 * reveal * exp(-t * 0.08);
  if (uLight > 0.5) {
    vec3 sunDir = normalize(vec3(-0.6, 0.55, -0.45));
    col *= 0.74 + 0.26 * softShadow(hp + vec3(0.0, 0.01, 0.0), sunDir);
  }
  return col;
}

void main() {
  vec2 p = screenPoint();
  vec2 sp = p - uFocus;
  gRise = easeOut(uReveal);
  gM = vec3(0.0, BOX.y - 0.01 - (1.0 - gRise) * (2.0 * BOX.y + 0.4), 0.0);
  gRot = 0.5 + sin(uTime * 0.11) * 0.07 + uPointer.x * 0.1;
  vec3 ro0 = vec3(0.0, 1.45, -13.5 - uCompact * 4.0 + uScroll * 3.0);
  vec3 ta = vec3(0.0, 2.05, 0.0);
  mat3 cam0 = lookAt(ro0, ta);
  vec3 ro = ro0 + cam0[0] * uPointer.x * 0.55 + vec3(0.0, uPointer.y * 0.25, 0.0);
  mat3 cam = lookAt(ro, ta);
  float fl = 2.0;
  vec3 rd = normalize(cam * vec3(sp, fl));

  vec2 pp = pointerPoint() - uFocus;
  vec3 prd = normalize(cam * vec3(pp, fl));
  gPF = prd.y < -0.01 ? (ro + prd * (-ro.y / prd.y)).xz : vec2(0.0, 40.0);
  gPL = exp(-length(sp - pp) * 2.5);

  float dmin = 1e5;
  float tm = march(ro, rd, 30.0, 96, dmin);
  float tf = rd.y < 0.0 ? -ro.y / rd.y : -1.0;
  vec3 col;
  float t;
  bool hitMono = tm > 0.0 && (tf < 0.0 || tm < tf);
  if (hitMono) {
    t = tm;
    col = shadeMono(ro + rd * tm, rd);
  } else if (tf > 0.0) {
    t = tf;
    col = floorAt(ro + rd * tf, rd, tf);
  } else {
    t = 60.0;
    col = sky(rd);
  }
  vec3 g = mix(uA, uB, 0.3);
  if (!hitMono) col += g * (0.5 * exp(-dmin * 6.0) + 0.12 * exp(-dmin * 1.2)) * gRise * (1.0 - uLight);
  col = mix(col, sky(rd), 1.0 - exp(-t * 0.022));
  gl_FragColor = vec4(finish(col), 1.0);
}
`;

const ORB = /* glsl */ `
mat3 gR;
vec3 gC;
float gS;

float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}
float map(vec3 p) {
  vec3 q = gR * (p - gC) / gS;
  float d = sdTorus(q, vec2(1.0, 0.4));
  d += 0.012 * sin(q.x * 4.0 + uTime * 0.7) * sin(q.y * 4.0 + uTime * 0.5) * sin(q.z * 4.0 - uTime * 0.3);
  return d * gS;
}
vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.0015, 0.0);
  return normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx)));
}
vec3 env(vec3 r) {
  vec3 col = mix(uBg * mix(0.5, 0.82, uLight), mix(uBg, vec3(1.0), 0.18), smoothstep(-0.5, 0.8, r.y));
  float box1 = smoothstep(0.78, 0.96, dot(r, normalize(vec3(-0.6, 0.62, -0.5))));
  float box2 = smoothstep(0.86, 0.98, dot(r, normalize(vec3(0.85, 0.25, -0.2))));
  float strip = smoothstep(0.035, 0.0, abs(r.y - 0.32)) * smoothstep(-0.3, 0.6, -r.z);
  col += vec3(1.0) * box1 * 1.3 + mix(uB, vec3(1.0), 0.45) * box2 * 0.9 + vec3(0.9) * strip * 0.45;
  return col;
}

void main() {
  vec2 p = screenPoint();
  vec2 sp = p - uFocus;
  float rise = easeOut(uReveal);
  gS = mix(0.55, 1.0, rise);
  gC = vec3(0.0, 0.08 * sin(uTime * 0.6) - (1.0 - rise) * 0.6, 0.0);
  // Wobble rather than turn: a ring seen edge-on reads as a pill.
  float sw = sin(uSpin.x);
  float cz = cos(sw * 0.55);
  float sz = sin(sw * 0.55);
  mat3 rz = mat3(cz, sz, 0.0, -sz, cz, 0.0, 0.0, 0.0, 1.0);
  gR = rotY(uSpin.x * 1.7) * rotX(0.95 + uSpin.y * 0.6 + 0.12 * cos(uSpin.x * 0.8)) * rz;
  vec3 ro = vec3(0.0, 0.35, -7.4 - uCompact * 2.4 - uScroll * 2.0);
  mat3 cam = lookAt(ro, vec3(0.0, -0.05, 0.0));
  float fl = 1.6;
  vec3 rd = normalize(cam * vec3(sp, fl));

  float halo = exp(-length(sp) * 1.6);
  vec3 col = mix(uBg, mix(uBg, uA, mix(0.16, 0.1, uLight)), halo);
  // a soft contact shadow, or a pool of light on dark pages, on an unseen floor
  if (rd.y < 0.0) {
    vec3 hp = ro + rd * ((-1.55 - ro.y) / rd.y);
    float s = exp(-dot(hp.xz - gC.xz, hp.xz - gC.xz) * 0.9) * rise;
    col = mix(col, col * 0.78, s * uLight);
    col += uA * 0.07 * s * (1.0 - uLight);
  }

  float t = 0.0;
  bool hit = false;
  for (int i = 0; i < 90; i++) {
    float d = map(ro + rd * t);
    if (d < 0.0012) {
      hit = true;
      break;
    }
    t += d * 0.85;
    if (t > 14.0) break;
  }
  if (hit) {
    vec3 pos = ro + rd * t;
    vec3 n = normalAt(pos);
    vec3 v = -rd;
    vec3 r = reflect(rd, n);
    float fres = 0.05 + 0.95 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
    vec3 l = normalize(vec3(-0.6, 0.62, -0.5));
    float dif = max(dot(n, l), 0.0) * 0.75 + 0.25;
    float ao = clamp(map(pos + n * 0.18) / 0.18, 0.0, 1.0);
    vec3 base = mix(uA * mix(0.55, 0.85, uLight), uA, dif);
    base = mix(base, mix(base, uB, 0.55), pow(1.0 - max(dot(n, v), 0.0), 2.0) * 0.6);
    col = base * dif * (0.45 + 0.55 * ao) + env(r) * (0.08 + 0.92 * fres) * (0.55 + 0.45 * ao);
  }
  col = mix(uBg, col, rise);
  gl_FragColor = vec4(finish(col), 1.0);
}
`;

const RIDGES = /* glsl */ `
float ridge(float x, float k, float seed) {
  float freq = mix(1.1, 2.6, k);
  float n = fbm(vec2(x * freq + seed, seed * 1.7));
  float sharp = 1.0 - abs(vnoise(vec2(x * freq * 1.6 + seed * 3.1, 2.0)) * 2.0 - 1.0);
  return (n - 0.5) * 2.0 * mix(0.2, 0.08, k) + sharp * mix(0.06, 0.02, k);
}

void main() {
  // focus y lifts or lowers the whole horizon
  vec2 p = screenPoint() - vec2(0.0, uFocus.y);
  float rise = easeOut(uReveal);
  float px = 1.5 / uResolution.y;
  vec2 sun = vec2(uFocus.x, -0.02 + 0.17 * rise - uScroll * 0.25);

  vec3 horizon = mix(uBg, uA, mix(0.5, 0.42, uLight));
  vec3 top = mix(uBg, mix(uBg, uB, 0.2), uLight);
  vec3 col = mix(horizon, top, smoothstep(-0.15, 0.55, p.y));
  float stars = step(0.9965, hash12(floor(gl_FragCoord.xy / 1.5))) * smoothstep(0.08, 0.45, p.y) * (1.0 - uLight);
  col += vec3(stars) * 0.55 * (0.6 + 0.4 * sin(uTime * 2.0 + hash12(floor(gl_FragCoord.xy)) * 6.28));

  vec3 sunCol = mix(uA, vec3(1.0, 0.97, 0.9), 0.55);
  float sd = length(p - sun);
  col += sunCol * (0.45 * exp(-sd * 5.0) + 0.25 * exp(-sd * 1.6)) * rise;
  col = mix(col, sunCol * 1.1, smoothstep(0.072, 0.066, sd) * rise);

  vec3 near = mix(uBg * 0.55, mix(uA, vec3(0.0), 0.45), uLight);
  for (int i = 0; i < 6; i++) {
    float k = float(i) / 5.0;
    float seed = float(i) * 7.31 + 1.7;
    float base = 0.02 - k * 0.3 - (1.0 - rise) * (0.35 + k * 0.25) + uScroll * k * 0.1;
    float x = p.x + uPointer.x * 0.05 * (k + 0.15) + uTime * 0.004 * (k + 0.3);
    float y = base + ridge(x, k, seed);
    vec3 layer = mix(horizon, near, pow(k, 1.1) * 0.92 + 0.08);
    // sunlit crests and valley mist
    float crest = exp(-(y - p.y) * 70.0) * exp(-abs(p.x - sun.x) * 1.5) * (1.0 - k);
    layer += sunCol * 0.3 * crest * rise;
    float mist = smoothstep(base - 0.06, base - 0.22, p.y) * (0.25 + 0.5 * fbm3(vec2(p.x * 2.2 - uTime * 0.02 * (k + 1.0), p.y * 6.0)));
    layer = mix(layer, horizon, mist * (1.0 - k) * 0.7);
    col = mix(col, layer, smoothstep(px, -px, p.y - y));
  }
  col = mix(uBg, col, smoothstep(0.0, 0.6, uReveal) * 0.15 + 0.85);
  gl_FragColor = vec4(finish(col), 1.0);
}
`;

const CONTOURS = /* glsl */ `
float field(vec2 p) {
  float t = uTime * 0.05;
  vec2 w = vec2(fbm(p * 0.7 + vec2(t, -t * 0.7)), fbm(p * 0.7 + vec2(5.2 - t * 0.6, 1.3 + t)));
  return fbm(p * 0.55 + w * 1.6 + vec2(0.0, t * 0.5));
}

void main() {
  vec2 p = screenPoint();
  float rise = easeOut(uReveal);
  vec2 pp = pointerPoint();
  vec2 dp = p - pp;
  // the pointer presses the lines apart, like a finger on a map
  vec2 q = (p - dp * 0.35 * exp(-dot(dp, dp) * 7.0)) * 1.25 + vec2(0.0, uScroll * 0.5);
  float f = field(q);
  float v = f * 26.0;
  float w = fwidth(v);
  float d = abs(fract(v) - 0.5);
  float line = 1.0 - smoothstep(0.0, w * 1.4, d - w * 0.2);
  float major = step(fract(floor(v) / 5.0), 0.05);
  float thick = 1.0 - smoothstep(0.0, w * 1.4, d - w * 1.1);
  float ink = mix(line * 0.55, thick, major);

  vec3 lineCol = mix(uA, uB, smoothstep(0.3, 0.75, f));
  lineCol = mix(lineCol, mix(lineCol, vec3(1.0), 0.35), (1.0 - uLight) * exp(-dot(dp, dp) * 4.0));
  vec3 ground = mix(uBg, mix(uBg, uA, mix(0.08, 0.06, uLight)), smoothstep(0.35, 0.7, f));
  // the lines gather around the focus and thin out towards the type
  float pool = smoothstep(1.2, 0.05, length((p - uFocus) * vec2(0.62, 1.0)));
  float draw = smoothstep(0.0, 1.0, rise * 1.6 - (1.0 - f) * 0.6);
  vec3 col = mix(uBg, mix(ground, lineCol, ink * mix(0.85, 0.75, uLight)), pool * draw);
  gl_FragColor = vec4(finish(col), 1.0);
}
`;

const GLOBE = /* glsl */ `
float land(vec3 n) {
  float v = vnoise3(n * 1.7 + 3.1) * 0.6 + vnoise3(n * 3.6 + 7.7) * 0.28 + vnoise3(n * 7.5) * 0.12;
  return smoothstep(0.555, 0.585, v);
}
vec3 arcPoint(vec3 a, vec3 b, float s) {
  vec3 m = normalize(mix(a, b, s));
  return m * (1.0 + sin(PI * s) * 0.2 * length(a - b));
}
vec3 randomDir(float seed) {
  return normalize(vec3(hash12(vec2(seed, 1.3)) - 0.5, (hash12(vec2(seed, 7.1)) - 0.5) * 1.1, hash12(vec2(seed, 4.7)) - 0.5));
}

void main() {
  vec2 p = screenPoint();
  vec2 sp = p - uFocus;
  float rise = easeOut(uReveal);
  float dist = 5.4 + uCompact * 1.8 - uScroll * 1.0 + (1.0 - rise) * 1.6;
  vec3 ro = vec3(0.0, 0.0, -dist);
  mat3 cam = lookAt(ro, vec3(0.0));
  float fl = 1.9;
  vec3 rd = normalize(cam * vec3(sp, fl));
  float tilt = 0.4 + uSpin.y * 0.4;
  mat3 R = rotX(tilt) * rotY(uSpin.x);
  mat3 Rinv = rotY(-uSpin.x) * rotX(-tilt);
  vec3 glowCol = mix(uA, uB, 0.5);
  vec3 col = uBg;

  float b = dot(ro, rd);
  float c = dot(ro, ro) - 1.0;
  float h = b * b - c;
  float closest = sqrt(max(dot(ro, ro) - b * b, 0.0));
  col += glowCol * exp(-max(closest - 1.0, 0.0) * 6.0) * smoothstep(0.8, 1.0, closest) * mix(0.4, 0.18, uLight);

  if (h > 0.0) {
    float t = -b - sqrt(h);
    vec3 n = normalize(ro + rd * t);
    vec3 q = R * n;
    float rows = 96.0;
    float lat = asin(clamp(q.y, -1.0, 1.0));
    float row = floor((lat / PI + 0.5) * rows);
    float latC = ((row + 0.5) / rows - 0.5) * PI;
    float cols = max(1.0, floor(rows * 2.0 * cos(latC)));
    float lon = atan(q.z, q.x);
    float ci = floor((lon / (2.0 * PI) + 0.5) * cols);
    float lonC = ((ci + 0.5) / cols - 0.5) * 2.0 * PI;
    vec3 cpos = vec3(cos(latC) * cos(lonC), sin(latC), cos(latC) * sin(lonC));
    float dd = length(q - cpos);
    float rad = 0.34 * PI / rows;
    float aa = fwidth(dd) * 1.2;
    float dotMask = 1.0 - smoothstep(rad - aa, rad + aa, dd);
    float isLand = land(cpos);
    float facing = max(dot(n, -rd), 0.0);
    vec3 body = mix(uBg, glowCol, mix(0.07, 0.05, uLight));
    vec3 dotCol = mix(mix(body, uA, 0.3), uA, isLand);
    vec3 sphere = mix(body, dotCol, dotMask * mix(0.3, 0.95, isLand));
    sphere = mix(sphere, mix(uBg, glowCol, 0.45), pow(1.0 - facing, 3.0) * 0.55);
    col = sphere;
  }

  // routes: arcs between points on the globe, drawn as travelling trails
  float arc = 0.0;
  float heads = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    vec3 a = randomDir(fi * 2.0 + 0.5);
    vec3 bb = randomDir(fi * 2.0 + 11.5);
    float head = fract(uTime * 0.1 + fi * 0.173) * 1.7;
    vec2 prev = vec2(0.0);
    for (int j = 0; j <= 18; j++) {
      float s = float(j) / 18.0;
      vec3 w = Rinv * arcPoint(a, bb, s);
      vec3 v = w - ro;
      vec3 cs = vec3(dot(v, cam[0]), dot(v, cam[1]), dot(v, cam[2]));
      vec2 ss = cs.xy / cs.z * fl;
      float vis = smoothstep(-0.3, 0.05, dot(normalize(w), normalize(-ro)));
      if (j > 0) {
        vec2 pa = sp - prev;
        vec2 ba = ss - prev;
        float hh = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
        float d = length(pa - ba * hh);
        float sm = (float(j) - 0.5) / 18.0;
        float trail = smoothstep(head - 0.75, head, sm) * step(sm, head) * step(head - 1.0, sm);
        arc = max(arc, trail * vis * (1.0 - smoothstep(0.0014, 0.0042, d)));
      }
      if (abs(s - clamp(head, 0.0, 1.0)) < 0.03 && head < 1.0) {
        heads = max(heads, vis * (1.0 - smoothstep(0.004, 0.009, length(sp - ss))));
      }
      prev = ss;
    }
  }
  vec3 arcCol = mix(uB, vec3(1.0), 0.2 * (1.0 - uLight));
  col = mix(col, arcCol, arc * 0.9);
  col = mix(col, mix(uB, vec3(1.0), 0.5 * (1.0 - uLight)), heads);
  col = mix(uBg, col, rise);
  gl_FragColor = vec4(finish(col), 1.0);
}
`;

const FIELD = /* glsl */ `
vec2 gPF;
float gRise;

float height(vec2 x) {
  float t = uTime * 0.45;
  float h = sin(x.x * 0.35 + t) * 0.42 + sin(x.y * 0.27 - t * 0.8 + x.x * 0.12) * 0.5 + sin((x.x + x.y) * 0.18 + t * 0.6) * 0.32;
  float d = length(x - gPF);
  h += sin(d * 1.5 - uTime * 2.6) * exp(-d * 0.32) * 0.35;
  return h * 1.5 * gRise;
}

void main() {
  vec2 p = screenPoint();
  // focus x leans the view sideways; focus y lifts or lowers the horizon
  vec2 lean = vec2(uFocus.x * 0.5, uFocus.y);
  vec2 sp = p - lean;
  gRise = easeOut(uReveal);
  vec3 ro = vec3(uPointer.x * 0.6, 3.1 + uPointer.y * 0.2 + uCompact * 0.8 - uScroll * 0.8, 0.0);
  mat3 cam = lookAt(ro, ro + vec3(0.0, -0.95, 4.0));
  float fl = 1.6;
  vec3 rd = normalize(cam * vec3(sp, fl));
  vec2 drift = vec2(0.0, uTime * 0.5);

  vec3 prd = normalize(cam * vec3(pointerPoint() - lean, fl));
  gPF = prd.y < -0.02 ? (ro + prd * (-ro.y / prd.y)).xz + drift : vec2(0.0, -50.0);

  vec3 col = uBg;
  vec3 glowCol = mix(uA, uB, 0.5);
  col += glowCol * 0.1 * exp(-abs(rd.y + 0.04) * 22.0) * (1.0 - uLight * 0.6);
  if (rd.y < 0.08) {
    float t = 0.0;
    bool hit = false;
    vec3 pos = ro;
    for (int i = 0; i < 90; i++) {
      pos = ro + rd * t;
      float d = pos.y - height(pos.xz + drift);
      if (d < 0.01) {
        hit = true;
        break;
      }
      t += max(d * 0.5, 0.03);
      if (t > 70.0) break;
    }
    if (hit) {
      vec2 g = (pos.xz + drift) * 2.3;
      vec2 cell = fract(g) - 0.5;
      float w = t * 4.6 / (fl * uResolution.y) / max(abs(rd.y), 0.06);
      float r = 0.13;
      float a = 1.0 - smoothstep(r - w, r + w, length(cell));
      a = mix(a, PI * r * r * 1.3, smoothstep(0.12, 0.45, w));
      float lift = clamp(pos.y / max(gRise, 0.001) * 0.36 + 0.5, 0.0, 1.0);
      vec3 dc = mix(uA, uB, smoothstep(0.25, 0.85, lift));
      dc = mix(dc, mix(dc, vec3(1.0), 0.45), pow(lift, 4.0) * (1.0 - uLight));
      float fog = exp(-t * 0.05);
      col = mix(col, dc, clamp(a * fog * (0.45 + 0.75 * lift), 0.0, 1.0));
    }
  }
  gl_FragColor = vec4(finish(col), 1.0);
}
`;

export const SCENES = {
  monolith: COMMON + MONOLITH,
  orb: COMMON + ORB,
  ridges: COMMON + RIDGES,
  contours: COMMON + CONTOURS,
  globe: COMMON + GLOBE,
  field: COMMON + FIELD,
};
