/**
 * GLSL shared by every 3D scene: random numbers, noise, signed distance shapes and a compact
 * path tracer with area lights, a sun, clear coat, metal, glass, fog and a thin-lens camera.
 *
 * A scene supplies three functions:
 *   vec2 map(vec3 p)                                 distance and material id
 *   M mat(float id, vec3 p, inout vec3 n, vec3 rd)   surface description
 *   vec3 sky(vec3 rd)                                light arriving from outside the scene
 * and, when it defines HAS_GLASS, `float glass(vec3 p)` for refractive shapes.
 */
export const PRELUDE = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
#define PI 3.14159265359
#define ZERO min(uFrame, 0)
uniform vec2 uRes, uShift;
uniform int uFrame, uSeed, uNL;
uniform vec3 uCam, uAt;
uniform float uFov, uAperture, uFocus, uFog, uClamp, uRoll;
uniform vec3 uFogCol, uSunDir, uSunCol;
uniform float uSunSize;
uniform vec4 uLP[8];
uniform vec3 uLU[8], uLV[8], uLE[8];
uniform vec2 uLC[8];
uniform sampler2D uPrev, uTex0, uTex1, uTex2;
out vec4 outColor;

struct M { vec3 col; float rough; float metal; float coat; vec3 emit; float spec; };
M mk(vec3 c, float r) { return M(c, r, 0., 0., vec3(0), 1.); }
M metal(vec3 c, float r) { return M(c, r, 1., 0., vec3(0), 1.); }
M paint(vec3 c, float r) { return M(c, r, 0., 1., vec3(0), 1.); }
M glow(vec3 e) { return M(vec3(.02), .5, 0., 0., e, 0.); }

uint gS;
uint pcg(uint v) {
  uint s = v * 747796405u + 2891336453u;
  uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}
float rnd() { gS = pcg(gS); return float(gS >> 8) * (1. / 16777216.); }

float hash3(vec3 p) {
  uvec3 q = uvec3(ivec3(floor(p)) + 32768);
  return float(pcg(q.x + pcg(q.y + pcg(q.z))) >> 8) * (1. / 16777216.);
}
float hash2(vec2 p) { return hash3(vec3(p, 7.)); }
float hash1(float p) { return hash3(vec3(p, 3., 9.)); }
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
float fbm(vec3 p) {
  float a = .5, s = 0.;
  for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p.yzx * 2.03 + 11.7; a *= .5; }
  return s;
}

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
vec2 U(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
float max3(vec3 v) { return max(v.x, max(v.y, v.z)); }

float box2(vec2 p, vec2 b) { vec2 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, q.y), 0.); }
float rbox2(vec2 p, vec2 b, float r) { return box2(p, b - r) - r; }
float box(vec3 p, vec3 b) { vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max3(q), 0.); }
float rbox(vec3 p, vec3 b, float r) { return box(p, b - r) - r; }
float ext(float d, float z, float h) { vec2 w = vec2(d, abs(z) - h); return min(max(w.x, w.y), 0.) + length(max(w, 0.)); }
float cyl(vec3 p, float r, float h) { return ext(length(p.xz) - r, p.y, h); }
float rcyl(vec3 p, float r, float h, float k) { return ext(length(p.xz) - r + k, p.y, h - k) - k; }
float torus(vec3 p, float R, float r) { return length(vec2(length(p.xz) - R, p.y)) - r; }
float seg(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r; }
float seg2(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
float ell(vec3 p, vec3 r) { float k = length(p / r); return k * (k - 1.) / max(length(p / (r * r)), 1e-4); }
float cone(vec3 p, float h, float r1, float r2) {
  vec2 q = vec2(length(p.xz), p.y), k1 = vec2(r2, h), k2 = vec2(r2 - r1, 2. * h);
  vec2 ca = vec2(q.x - min(q.x, q.y < 0. ? r1 : r2), abs(q.y) - h);
  vec2 cb = q - k1 + k2 * clamp(dot(k1 - q, k2) / dot(k2, k2), 0., 1.);
  float s = (cb.x < 0. && ca.y < 0.) ? -1. : 1.;
  return s * sqrt(min(dot(ca, ca), dot(cb, cb)));
}
float hex2(vec2 p, float r) {
  const vec3 k = vec3(-.866025404, .5, .577350269);
  p = abs(p); p -= 2. * min(dot(k.xy, p), 0.) * k.xy;
  p -= vec2(clamp(p.x, -k.z * r, k.z * r), r);
  return length(p) * sign(p.y);
}
float tri2(vec2 p, vec2 a, vec2 b, vec2 c) {
  vec2 e0 = b - a, e1 = c - b, e2 = a - c, v0 = p - a, v1 = p - b, v2 = p - c;
  vec2 q0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0., 1.);
  vec2 q1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0., 1.);
  vec2 q2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0., 1.);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(min(vec2(dot(q0, q0), s * (v0.x * e0.y - v0.y * e0.x)), vec2(dot(q1, q1), s * (v1.x * e1.y - v1.y * e1.x))), vec2(dot(q2, q2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * sign(d.y);
}
/* Repeats around the y axis: returns the rotated point and writes the sector index. */
vec3 polar(vec3 p, float n, out float id) {
  float a = 2. * PI / n, t = atan(p.z, p.x) + a * .5;
  id = floor(t / a);
  t = mod(t, a) - a * .5;
  return vec3(cos(t) * length(p.xz), p.y, sin(t) * length(p.xz));
}
vec3 wood(vec3 p, vec3 dark, vec3 light) {
  vec3 q = p * vec3(.55, 4., 4.);
  float w = vnoise(q * 1.3) * 3.;
  float g = .5 + .5 * sin((q.y + q.z * .6 + w) * 5.);
  float f = fbm(p * vec3(3., 46., 46.));
  return mix(dark, light, clamp(g * .55 + f * .75 - .12, 0., 1.));
}
vec3 tex0(vec2 uv) { return pow(textureLod(uTex0, uv, 0.).rgb, vec3(2.2)); }
vec3 tex1(vec2 uv) { return pow(textureLod(uTex1, uv, 0.).rgb, vec3(2.2)); }
vec3 tex2(vec2 uv) { return pow(textureLod(uTex2, uv, 0.).rgb, vec3(2.2)); }
bool in01(vec2 uv) { return all(greaterThan(uv, vec2(0))) && all(lessThan(uv, vec2(1))); }
`;

export const TRACER = /* glsl */ `
#ifndef STEPS
#define STEPS 150
#endif
#ifndef STEPK
#define STEPK 1.
#endif
#ifndef TMAX
#define TMAX 60.
#endif
#ifndef BOUNCES
#define BOUNCES 6
#endif
#ifndef SPF
#define SPF 2
#endif
#ifndef EPS
#define EPS 3e-4
#endif
#ifndef IOR
#define IOR 1.5
#endif
#ifndef GLASS_TINT
#define GLASS_TINT vec3(1)
#endif
#ifndef GLASS_REFL
#define GLASS_REFL(p, n) vec3(1)
#endif
#ifndef GLASS_DUST
#define GLASS_DUST(p) 0.
#endif
#ifndef DUST_COL
#define DUST_COL vec3(.45, .4, .32)
#endif

float march(vec3 ro, vec3 rd, float tmax, bool useGlass, out float id) {
  float t = 0.;
  id = -1.;
  for (int i = ZERO; i < STEPS; i++) {
    vec3 p = ro + rd * t;
    vec2 h = map(p);
#ifdef HAS_GLASS
    if (useGlass) { float g = abs(glass(p)); if (g < h.x) h = vec2(g, -2.); }
#endif
    if (h.x < EPS + t * EPS) { id = h.y; return t; }
    t += h.x * STEPK;
    if (t > tmax) break;
  }
  return -1.;
}
vec3 normalOf(vec3 p, bool ofGlass, float e) {
  vec3 n = vec3(0);
  for (int i = ZERO; i < 4; i++) {
    vec3 k = .5773 * (2. * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.);
#ifdef HAS_GLASS
    n += k * (ofGlass ? glass(p + k * e) : map(p + k * e).x);
#else
    n += k * map(p + k * e).x;
#endif
  }
  return normalize(n);
}
mat3 basis(vec3 n) {
  float s = n.z >= 0. ? 1. : -1., a = -1. / (s + n.z), b = n.x * n.y * a;
  return mat3(vec3(1. + s * n.x * n.x * a, s * b, -s * n.x), vec3(b, s + n.y * n.y * a, -n.y), n);
}
vec3 cosDir(vec3 n) {
  float r = sqrt(rnd()), a = 2. * PI * rnd();
  return normalize(basis(n) * vec3(r * cos(a), r * sin(a), sqrt(max(0., 1. - r * r))));
}
vec3 ggx(vec3 n, vec3 v, float rough) {
  float a = rough * rough;
  mat3 b = basis(n);
  vec3 ve = v * b;
  vec3 vh = normalize(vec3(a * ve.xy, ve.z));
  float l = dot(vh.xy, vh.xy);
  vec3 t1 = l > 0. ? vec3(-vh.y, vh.x, 0) / sqrt(l) : vec3(1, 0, 0), t2 = cross(vh, t1);
  float r = sqrt(rnd()), ph = 2. * PI * rnd(), x = r * cos(ph), y = r * sin(ph), s = .5 * (1. + vh.z);
  y = (1. - s) * sqrt(max(0., 1. - x * x)) + s * y;
  vec3 h = x * t1 + y * t2 + sqrt(max(0., 1. - x * x - y * y)) * vh;
  return b * normalize(vec3(a * h.xy, max(0., h.z)));
}
bool visible(vec3 p, vec3 d, float r) { float id; return march(p, d, r, false, id) < 0.; }

vec3 direct(vec3 p, vec3 n, bool vol) {
  vec3 L = vec3(0);
  float phase = vol ? .25 / PI : 1. / PI;
  if (uNL > 0) {
    int i = min(int(rnd() * float(uNL)), uNL - 1);
    vec3 q = uLP[i].xyz + uLU[i] * (rnd() * 2. - 1.) + uLV[i] * (rnd() * 2. - 1.);
    vec3 d = q - p;
    float r2 = dot(d, d), r = sqrt(r2);
    d /= r;
    vec3 c = cross(uLU[i], uLV[i]);
    float area = 4. * length(c), cl = -dot(normalize(c), d), cs = vol ? 1. : dot(n, d);
    float spot = uLC[i].x > 0. ? smoothstep(uLC[i].x, uLC[i].y, cl) : 1.;
    if (cs > 0. && cl > 0. && spot > 0. && visible(p + n * 2e-3, d, r - 4e-3))
      L += uLE[i] * spot * cs * cl * area / max(r2, 1e-3) * float(uNL) * phase;
  }
  if (uSunSize > 0.) {
    float a = 6.2831853 * rnd(), r = sqrt(rnd()) * uSunSize;
    mat3 f = basis(uSunDir);
    vec3 d = normalize(uSunDir + f[0] * cos(a) * r + f[1] * sin(a) * r);
    float cs = vol ? 1. : dot(n, d);
    if (cs > 0. && visible(p + n * 2e-3, d, TMAX)) L += uSunCol * cs * (vol ? phase * PI : 1.);
  }
  return L;
}

vec3 trace(vec3 ro, vec3 rd) {
  vec3 L = vec3(0), T = vec3(1);
  bool spec = true, inside = false;
  for (int b = ZERO; b < BOUNCES; b++) {
    float id;
    float t = march(ro, rd, TMAX, true, id);
    if (!inside) {
      float tl = 1e9; int li = -1;
      for (int i = ZERO; i < uNL; i++) {
        if (b == 0 && uLP[i].w < .5) continue;
        vec3 c = cross(uLU[i], uLV[i]), nn = normalize(c);
        float dn = dot(rd, nn);
        if (dn >= 0.) continue;
        float h = dot(uLP[i].xyz - ro, nn) / dn;
        if (h < 1e-3 || h > tl) continue;
        vec3 q = ro + rd * h - uLP[i].xyz;
        if (abs(dot(q, uLU[i])) < dot(uLU[i], uLU[i]) && abs(dot(q, uLV[i])) < dot(uLV[i], uLV[i])) { tl = h; li = i; }
      }
      if (li >= 0 && (t < 0. || tl < t)) {
        if (uFog > 0. && -log(1. - rnd()) / uFog < tl) t = tl;
        else { if (spec) L += T * uLE[li]; break; }
      }
      if (uFog > 0.) {
        float ts = -log(1. - rnd()) / uFog;
        if (ts < (t < 0. ? TMAX : t)) {
          ro += rd * ts;
          T *= uFogCol;
          L += T * direct(ro, vec3(0), true);
          float z = rnd() * 2. - 1., a = 6.2831853 * rnd(), s = sqrt(1. - z * z);
          rd = vec3(s * cos(a), s * sin(a), z);
          spec = false;
          if (b > 2) { float q = clamp(max3(T), .1, .95); if (rnd() > q) break; T /= q; }
          continue;
        }
      }
    }
    if (t < 0.) { L += T * sky(rd); break; }
    vec3 p = ro + rd * t;
    bool isGlass = id < -1.5;
    vec3 n = normalOf(p, isGlass, max(3e-4, t * 3e-4));
    bool dusty = false;
#ifdef HAS_GLASS
    dusty = isGlass && !inside && rnd() < GLASS_DUST(p);
    if (isGlass && !dusty) {
      if (inside) { n = -n; T *= pow(GLASS_TINT, vec3(t)); }
      float eta = inside ? IOR : 1. / IOR, c = clamp(-dot(rd, n), 0., 1.), r0 = (1. - IOR) / (1. + IOR);
      r0 *= r0;
      float k = 1. - eta * eta * (1. - c * c), cc = inside ? sqrt(max(k, 0.)) : c;
      float F = k < 0. ? 1. : r0 + (1. - r0) * pow(1. - cc, 5.);
      if (rnd() < max(F, inside ? 0. : .08)) {
        if (!inside) T *= F / max(F, .08) * GLASS_REFL(p, n);
        rd = reflect(rd, n); ro = p + n * 2e-3;
      } else {
        if (!inside) T *= (1. - F) / (1. - max(F, .08));
        rd = refract(rd, n, eta); ro = p - n * 2e-3; inside = !inside;
      }
      spec = true;
      continue;
    }
#endif
    M m;
    if (dusty) m = mk(DUST_COL, .95);
    else m = mat(id, p, n, rd);
    L += T * m.emit;
    if (dot(n, rd) > 0.) n = normalize(n - 1.02 * dot(n, rd) * rd);
    float nv = max(dot(n, -rd), 1e-3), fr = pow(1. - nv, 5.);
    if (m.coat > 0. && rnd() < m.coat * (.045 + .955 * fr)) {
      rd = reflect(rd, n); ro = p + n * 2e-3; spec = true;
      continue;
    }
    vec3 F = mix(vec3(.04 * m.spec), m.col, m.metal);
    F += (1. - F) * fr * (1. - m.rough) * step(.001, m.spec + m.metal);
    float ps = m.metal > .5 ? 1. : clamp(max3(F), .02, .98);
    if (rnd() < ps) {
      vec3 h = ggx(n, -rd, max(m.rough, .02));
      rd = reflect(rd, h);
      if (dot(rd, n) <= 0.) break;
      float a = m.rough * m.rough, nl = dot(n, rd);
      T *= F / ps * (2. * nl / (nl + sqrt(a * a + (1. - a * a) * nl * nl)));
      ro = p + n * 2e-3;
      spec = true;
    } else {
      T *= m.col * (1. - m.metal) * (1. - F) / (1. - ps);
      ro = p + n * 2e-3;
      L += T * direct(p, n, false);
      rd = cosDir(n);
      spec = false;
    }
    if (b > 2) { float q = clamp(max3(T), .05, .97); if (rnd() > q) break; T /= q; }
  }
  return L;
}

void main() {
  ivec2 px = ivec2(gl_FragCoord.xy);
  gS = pcg(uint(px.x) + pcg(uint(px.y) + pcg(uint(uFrame) + pcg(uint(uSeed)))));
  vec3 sum = uFrame > 0 ? texelFetch(uPrev, px, 0).rgb : vec3(0);
  vec3 w = normalize(uAt - uCam);
  vec3 cx = normalize(cross(w, vec3(sin(uRoll), cos(uRoll), 0))), cy = cross(cx, w);
  float k = tan(uFov * PI / 360.);
  for (int s = ZERO; s < SPF; s++) {
    vec2 j = vec2(rnd() + rnd(), rnd() + rnd()) - .5;
    vec2 uv = ((vec2(px) + j) * 2. - uRes) / uRes.y + uShift;
    vec3 d = normalize(cx * uv.x * k + cy * uv.y * k + w);
    vec3 fp = uCam + d * (uFocus / dot(d, w));
    float r = sqrt(rnd()) * uAperture, a = 6.2831853 * rnd();
    vec3 o = uCam + (cx * cos(a) + cy * sin(a)) * r;
    vec3 c = trace(o, normalize(fp - o));
    if (any(isnan(c)) || any(isinf(c))) c = vec3(0);
    float m = max3(c);
    if (m > uClamp) c *= uClamp / m;
    sum += c;
  }
  outColor = vec4(sum, 1);
}
`;

/** Averages the accumulated samples and applies a filmic response. */
export const RESOLVE = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uAcc;
uniform float uScale, uSat, uContrast;
uniform vec3 uTint;
out vec4 outColor;
vec3 film(vec3 c) {
  const mat3 a = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777);
  const mat3 b = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602);
  c = a * c;
  c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .432951) + .238081);
  return clamp(b * c, 0., 1.);
}
void main() {
  vec3 c = texelFetch(uAcc, ivec2(gl_FragCoord.xy), 0).rgb * uScale * uTint;
  c = pow(film(c), vec3(1. / 2.2));
  c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, uSat);
  c = mix(c, c * c * (3. - 2. * c), uContrast);
  outColor = vec4(clamp(c, 0., 1.), 1);
}
`;
