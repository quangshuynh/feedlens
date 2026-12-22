import { random } from '../engine/board.js';
import { FIGURES } from '../engine/shapes.js';

/** Daylight, soft color and small spaces. */
export const lifestyle = {
  'lifestyle/slow-morning': {
    cam: { pos: [0.1, 1.55, 6.2], at: [0, 1.5, 0], fov: 33, aperture: 0.04, focus: 5.6 },
    sun: { dir: [-0.74, 0.42, 0.52], size: 0.02, e: [6.4, 4.5, 2.6] },
    look: { exposure: 1.05, sat: 1.08, contrast: 0.12 },
    glsl: `
      #define LEAF_X 1.35
      vec2 map(vec3 p) {
        vec2 d = vec2(p.z + .9, 1.);
        d = U(d, vec2(rbox(p - vec3(0, .3, 1.), vec3(5., .1, 1.35), .03), 2.));
        vec3 w = p - vec3(-5.35, 5., 3.1);
        w.xz = rot(-.96) * w.xz;
        // A tall window off to the left. Its glazing bars and a houseplant shade the wall.
        vec2 g = abs(mod(w.xy + vec2(.6, .55), vec2(1.2, 1.1)) - vec2(.6, .55));
        float panes = max(box2(g, vec2(.53, .48)), box2(w.xy, vec2(1.8, 2.75)));
        d = U(d, vec2(max(max(abs(w.z) - .05, -panes), box2(w.xy, vec2(9., 8.))), 3.));
        for (int i = 0; i < 8; i++) {
          float t = float(i);
          vec3 a = w - vec3(LEAF_X + .2 * sin(t * 2.4), -1.5 + .34 * t, -.4);
          a.xy = rot(.9 * sin(t * 3.) + .4) * a.xy;
          d = U(d, vec2(ell(a - vec3(0, .3, 0), vec3(.12, .36, .02)) * .6, 3.));
        }
        vec3 m = p - vec3(-.62, .4, 1.15);
        float r = length(m.xz);
        float cup = max(abs(r - .3 + .02 * smoothstep(.0, .5, m.y)) - .022, abs(m.y - .3) - .28) - .012;
        cup = min(cup, rcyl(m - vec3(0, .04, 0), .29, .035, .02));
        vec3 h = m - vec3(-.36, .3, .02);
        cup = min(cup, max(torus(h.xzy, .15, .035), h.x - .06));
        d = U(d, vec2(cup, 4.));
        d = U(d, vec2(rcyl(m - vec3(0, .47, 0), .275, .008, .004), 5.));
        d = U(d, vec2(rcyl(m - vec3(.03, .008, 0), .5, .014, .012) , 4.));
        vec3 b = p - vec3(1.02, .47, 1.1);
        b.xz = rot(.22) * b.xz;
        d = U(d, vec2(rbox(b, vec3(.62, .07, .44), .015), 6.));
        vec3 c = b - vec3(-.05, .125, .02);
        c.xz = rot(-.35) * c.xz;
        d = U(d, vec2(rbox(c, vec3(.52, .05, .36), .015), 7.));
        vec3 v = p - vec3(2.05, .4, .72);
        float vr = .24 + .1 * sin(clamp(v.y, 0., .9) * 3.6 + .3) - .1 * smoothstep(.55, .85, v.y);
        d = U(d, vec2(max(length(v.xz) - vr, abs(v.y - .45) - .45) * .8 - .01, 8.));
        for (int i = 0; i < 7; i++) {
          float t = float(i);
          vec3 tip = v - vec3(-.62 + .2 * t + .07 * sin(t * 5.), 1.75 + .3 * sin(t * 2.7), .1 * sin(t * 1.9));
          d = U(d, vec2(seg(v, vec3(0, .7, 0), v - tip, .008), 9.));
          for (int k = 0; k < 3; k++) {
            vec3 q = tip + vec3(.06 * sin(float(k) * 2.1 + t), .13 * float(k), .05 * cos(float(k) * 2.4));
            d = U(d, vec2(ell(q, vec3(.045, .085, .045)), 9.));
          }
        }
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(vec3(.76, .66, .55) * (.95 + .08 * fbm(p * 2.)), .95);
        if (id < 2.5) return M(wood(p * .8, vec3(.2, .11, .055), vec3(.42, .26, .14)), .5, 0., .08, vec3(0), 1.);
        if (id < 3.5) return mk(vec3(.35), .9);
        if (id < 4.5) return M(vec3(.62, .3, .2) * (.92 + .1 * step(.7, vnoise(p * 60.))), .45, 0., .15, vec3(0), 1.);
        if (id < 5.5) return M(vec3(.05, .022, .01), .08, 0., .7, vec3(0), 1.);
        if (id < 6.5) return mk(abs(p.y - .47) < .052 ? vec3(.8, .75, .65) : vec3(.08, .17, .17), .8);
        if (id < 7.5) return mk(abs(p.y - .595) < .034 ? vec3(.82, .77, .67) : vec3(.72, .42, .16), .8);
        if (id < 8.5) return mk(vec3(.8, .76, .68), .75);
        return mk(vec3(.62, .45, .26), .9);
      }
      vec3 sky(vec3 rd) { return vec3(.36, .37, .4); }
    `,
    post(b) {
      b.grade({ shadows: [0.02, 0.008, 0.0], lights: [0.012, 0.0, -0.02] });
      b.vignette(0.2);
      b.grain(0.02);
    },
  },

  'lifestyle/twenty-eight-metres': {
    cam: {
      pos: [15, 13.5, 17],
      at: [-0.12, 0.72, 0.05],
      fov: 13.6,
      aperture: 0.08,
      shift: [-0.12, 0],
    },
    sun: { dir: [0.3, 0.72, 0.62], size: 0.07, e: [2.3, 2, 1.65] },
    look: { exposure: 0.92, sat: 1.15, contrast: 0.14 },
    glsl: `
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y + .28, 1.);
        float bound = box(p - vec3(0, 1., 0), vec3(3.4, 1.6, 2.8));
        if (bound > .5) return U(d, vec2(bound, 2.));
        d = U(d, vec2(box(p - vec3(0, -.14, 0), vec3(3.1, .14, 2.5)), 2.));
        vec3 q = p - vec3(0, 1.15, -2.45);
        float wall = box(q, vec3(3.1, 1.2, .07));
        wall = max(wall, -box(q - vec3(1.35, .2, 0), vec3(.85, .62, .3)));
        wall = min(wall, box(p - vec3(-3.05, 1.15, 0), vec3(.07, 1.2, 2.5)));
        d = U(d, vec2(wall, 3.));
        vec3 g = q - vec3(1.35, .2, 0);
        d = U(d, vec2(min(max(abs(box2(g.xy, vec2(.85, .62))) - .035, abs(g.z) - .1), box(g, vec3(.02, .62, .04))), 4.));
        d = U(d, vec2(rbox(p - vec3(-2.05, 1.2, -1.45), vec3(.92, .06, .92), .03), 4.));
        d = U(d, vec2(rbox(p - vec3(-2.05, 1.36, -1.4), vec3(.86, .13, .86), .09), 5.));
        d = U(d, vec2(rbox(p - vec3(-2.05, 1.52, -2.), vec3(.6, .1, .22), .09), 6.));
        d = U(d, vec2(rbox(p - vec3(-2.05, 1.45, -1.02), vec3(.88, .1, .5), .09), 7.));
        vec3 c = vec3(p.x + 1.19, p.y - .6, p.z + .6);
        d = U(d, vec2(box(c, vec3(.045, .6, .045)), 4.));
        vec3 l = p - vec3(-1.05, .6, -1.45);
        l.xy = rot(.2) * l.xy;
        d = U(d, vec2(min(box(vec3(l.x, l.y, abs(l.z) - .22), vec3(.03, .72, .03)), box(vec3(l.x, mod(l.y + .12, .24) - .12, l.z), vec3(.03, .025, .22)) + step(.7, abs(l.y))), 4.));
        d = U(d, vec2(rbox(p - vec3(-2.3, .38, -1.7), vec3(.62, .38, .55), .02), 8.));
        d = U(d, vec2(rbox(p - vec3(-2.45, .22, 1.05), vec3(.48, .22, 1.08), .1), 9.));
        d = U(d, vec2(rbox(p - vec3(-2.82, .52, 1.05), vec3(.14, .4, 1.08), .1), 9.));
        d = U(d, vec2(rbox(vec3(p.x + 2.45, p.y - .42, abs(p.z - 1.05) - 1.02), vec3(.48, .24, .12), .08), 9.));
        d = U(d, vec2(rbox(p - vec3(-2.5, .6, .4), vec3(.1, .2, .22), .08), 7.));
        d = U(d, vec2(rcyl(p - vec3(-.95, .012, 1.05), 1.0, .014, .01), 10.));
        d = U(d, vec2(rcyl(p - vec3(-1.0, .36, 1.0), .42, .03, .015), 4.));
        d = U(d, vec2(rcyl(p - vec3(-1.0, .18, 1.0), .05, .18, .01), 4.));
        d = U(d, vec2(rcyl(p - vec3(-1.1, .43, .95), .07, .05, .02), 6.));
        d = U(d, vec2(rbox(p - vec3(1.75, .42, -2.02), vec3(1.25, .42, .36), .02), 11.));
        d = U(d, vec2(rbox(p - vec3(1.75, .87, -2.02), vec3(1.28, .03, .39), .01), 6.));
        d = U(d, vec2(rcyl(p - vec3(1.1, .92, -2.), .13, .035, .01), 12.));
        d = U(d, vec2(rcyl(p - vec3(1.5, .92, -2.), .13, .035, .01), 12.));
        d = U(d, vec2(rcyl(p - vec3(1.1, 1.02, -2.), .12, .09, .03), 13.));
        d = U(d, vec2(rbox(p - vec3(2.68, .85, -1.1), vec3(.36, .85, .38), .06), 6.));
        d = U(d, vec2(rbox(p - vec3(1.5, .62, .75), vec3(.72, .035, .5), .02), 4.));
        d = U(d, vec2(box(vec3(abs(p.x - 1.5) - .62, p.y - .3, abs(p.z - .75) - .4), vec3(.03, .3, .03)), 4.));
        for (int i = 0; i < 2; i++) {
          vec3 s = p - vec3(1.5, 0, i == 0 ? 1.55 : -.02);
          d = U(d, vec2(rbox(s - vec3(0, .36, 0), vec3(.24, .03, .22), .02), 13.));
          d = U(d, vec2(box(vec3(abs(s.x) - .19, s.y - .17, abs(s.z) - .17), vec3(.022, .18, .022)), 13.));
        }
        d = U(d, vec2(rcyl(p - vec3(1.35, .72, .7), .1, .08, .03), 9.));
        for (int i = 0; i < 6; i++) {
          float a = float(i) * 1.05;
          vec3 t = p - vec3(2.55, .62, 1.9) - vec3(cos(a) * .22, .3 + .12 * sin(a * 2.), sin(a) * .22);
          t.xz = rot(-a) * t.xz; t.xy = rot(.8) * t.xy;
          d = U(d, vec2(ell(t, vec3(.3, .03, .12)) * .7, 14.));
        }
        d = U(d, vec2(cone(p - vec3(2.55, .22, 1.9), .22, .16, .24), 15.));
        d = U(d, vec2(rbox(p - vec3(-2.96, 1.55, 1.1), vec3(.03, .34, .46), .01), 15.));
        d = U(d, vec2(seg(p, vec3(.0, 0, -2.1), vec3(.0, 1.5, -2.1), .02), 12.));
        return U(d, vec2(cone(p - vec3(0, 1.55, -2.1), .16, .27, .16), 16.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(vec3(.95, .74, .36), .95);
        if (id < 2.5) return mk(p.y > -.01 ? wood(vec3(p.x, p.y, p.z) * vec3(.6, 1, 1), vec3(.42, .26, .14), vec3(.62, .42, .25)) * (.86 + .14 * step(.04, fract(p.z * 2.6))) : vec3(.86, .8, .7), .7);
        if (id < 3.5) return mk(vec3(.9, .86, .78), .95);
        if (id < 4.5) return mk(vec3(.62, .4, .22), .7);
        if (id < 5.5) return mk(vec3(.9, .88, .84), .9);
        if (id < 6.5) return mk(vec3(.93, .91, .87), .6);
        if (id < 7.5) return mk(vec3(.86, .36, .2), .9);
        if (id < 8.5) return mk(vec3(.26, .36, .34) * (.75 + .25 * step(.06, abs(fract(p.z * 1.8) - .5))), .8);
        if (id < 9.5) return mk(vec3(.1, .3, .32), .95);
        if (id < 10.5) return mk(mix(vec3(.88, .8, .68), vec3(.8, .45, .3), step(.5, fract(length(p.xz - vec2(-.95, 1.05)) * 5.))), .95);
        if (id < 11.5) return mk(vec3(.3, .44, .36) * (.8 + .2 * step(.03, abs(fract((p.x - .5) * 1.6) - .5))), .7);
        if (id < 12.5) return mk(vec3(.04), .4);
        if (id < 13.5) return mk(vec3(.9, .6, .14), .6);
        if (id < 14.5) return mk(vec3(.1, .3, .09), .7);
        if (id < 15.5) return mk(vec3(.8, .42, .27), .8);
        return glow(vec3(3.4, 2.5, 1.4));
      }
      vec3 sky(vec3 rd) { return vec3(.74, .74, .78); }
    `,
    post(b) {
      b.text('28 m²', 30, 104, {
        font: 'archivo',
        size: 84,
        weight: 900,
        stretch: 'condensed',
        color: '#3a2410',
      });
      b.vignette(0.12);
    },
  },

  'lifestyle/first-loaf': {
    cam: { pos: [-1.0, 2.25, 4.1], at: [0.05, 0.62, 0], fov: 31, aperture: 0.09, focus: 3.95 },
    lights: [
      { p: [-4, 3, -1.4], at: [0, 0.5, 0], w: 2.4, h: 2.6, e: [30, 26, 21] },
      { p: [3.8, 3, 3], at: [0, 0.5, 0], w: 3, h: 3, e: [2.4, 2.2, 2] },
    ],
    look: { exposure: 1.1, sat: 1.12, contrast: 0.1 },
    glsl: `
      #define STEPK .7
      vec3 B(vec3 p) { p -= vec3(.05, .56, 0); p.xz = rot(.35) * p.xz; return p; }
      float cut(vec3 q, out float open) {
        float c = q.z - .16 * sin(q.x * 1.9 + .5) + .02;
        float w = .24 * smoothstep(1.25, .2, abs(q.x));
        open = smoothstep(w, w * .55, abs(c)) * step(0., q.y);
        return c;
      }
      float loaf(vec3 q) {
        float d = ell(q, vec3(1.5, .72, .98));
        if (d > .3) return d;
        float open, c = cut(q, open);
        d += .11 * open;
        d -= .1 * smoothstep(.12, .0, abs(c + .22 * smoothstep(1.25, .2, abs(q.x)))) * smoothstep(1.2, .5, abs(q.x)) * step(0., q.y);
        float leaf = 0.;
        for (int i = 0; i < 4; i++) {
          vec2 a = vec2(q.x + .8 - float(i) * .5, abs(q.z + .02) - .56);
          a = rot(q.z > 0. ? .7 : .7) * a;
          leaf += smoothstep(.025, .0, abs(a.y)) * smoothstep(.17, .1, abs(a.x));
        }
        d += .022 * leaf * step(.1, q.y);
        d += .035 * (fbm(q * 3.4) - .5) + .012 * (vnoise(q * 26.) - .5);
        d += open * .05 * (vnoise(q * vec3(9, 9, 16)) - .5);
        return max(d, -q.y - .52);
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y + .1, 1.);
        vec3 b = p - vec3(.1, -.02, .05);
        b.xz = rot(.2) * b.xz;
        d = U(d, vec2(rbox(b, vec3(2.1, .07, 1.32), .05), 2.));
        return U(d, vec2(loaf(B(p)), 3.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) {
          float weave = .5 + .5 * sin(p.x * 130.) * sin(p.z * 130.);
          return mk(vec3(.2, .23, .24) * (.7 + .5 * weave), .95);
        }
        float dust = step(.7, vnoise(p * 46.)) * smoothstep(.42, .7, fbm(p * 2.2));
        if (id < 2.5) return mk(mix(wood(p, vec3(.22, .11, .05), vec3(.5, .29, .14)), vec3(.85, .8, .72), dust * .7), .7);
        vec3 q = B(p);
        float open;
        cut(q, open);
        vec3 crust = mix(vec3(.2, .068, .018), vec3(.62, .3, .09), smoothstep(.3, .7, fbm(q * 2.8) + .22 * (1. - n.y)));
        float flour = smoothstep(.48, .62, fbm(q * vec3(3.2, 3.2, 9.)) + .12 * n.y) * (1. - open) * (.5 + .5 * vnoise(q * 70.));
        vec3 crumb = mix(vec3(.66, .4, .17), vec3(.86, .66, .4), vnoise(q * 14.));
        vec3 c = mix(mix(crust, vec3(.86, .8, .7), flour * .85), crumb, open);
        return M(c, .62, 0., .06 * (1. - flour), vec3(0), 1.);
      }
      vec3 sky(vec3 rd) { return vec3(.05, .052, .06); }
    `,
    post(b) {
      b.bloom(14, 0.2, 0.8);
      b.vignette(0.35);
      b.grain(0.016);
    },
  },

  'lifestyle/thirty-three-pieces': {
    cam: { pos: [0.4, 1.7, 7.4], at: [0.1, 1.55, 0], fov: 30, aperture: 0.02 },
    lights: [
      { p: [-4.6, 4, 4], at: [0, 1.4, 0], w: 3, h: 3.6, e: [13, 12.6, 12] },
      { p: [5, 3, 1], at: [0, 1.4, 0], w: 1.6, h: 3, e: [5, 4.8, 4.6] },
    ],
    look: { exposure: 1.05, sat: 1.05 },
    glsl: `
      #define STEPK .7
      float cloth(vec3 p, float len, float seed, float kind) {
        float y = -p.y, side = abs(p.x);
        float w = .11 + .5 * smoothstep(.0, .2, y) - .04 * smoothstep(.3, .6, y) + .05 * y;
        float folds = .03 * sin(p.x * 15. + seed * 9. + y) * smoothstep(.2, 1.1, y) + .008 * sin(p.x * 39. + seed * 4.) * smoothstep(.3, 1.2, y);
        float body = max(max(side - w * .74, abs(p.z + folds) - .07 - .03 * smoothstep(.2, 1., y)), max(y - len + .03 * sin(p.x * 9. + seed), -y - .02));
        vec3 s = p - vec3(sign(p.x) * .47, -.62, .03);
        s.xy = rot(sign(p.x) * .13) * s.xy;
        float arm = max(ell(s, vec3(.13, .62 + .1 * kind, .1)), s.y - .5) + .005 * sin(s.y * 17. + s.z * 30. + seed);
        float neck = length(vec2(p.x, y - .02) / vec2(1., .8)) - .13;
        return max(smin(body, arm, .08), -neck) - .02;
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        d = U(d, vec2(p.z + 1.5, 2.));
        d = U(d, vec2(seg(p, vec3(-2.55, 2.86, 0), vec3(2.55, 2.86, 0), .032), 3.));
        vec3 l = vec3(abs(p.x) - 2.5, p.y, abs(p.z));
        d = U(d, vec2(seg(l, vec3(0, 2.86, 0), vec3(0, .03, .46), .028), 3.));
        for (int i = 0; i < 9; i++) {
          float f = float(i), h = hash1(f + 4.);
          vec3 q = p - vec3(-2.02 + f * .505, 2.62, 0);
          q.xz = rot(.86 + .12 * sin(f * 2.7)) * q.xz;
          float len = i == 2 || i == 6 ? 1.9 : 1.22 + .3 * h;
          d = U(d, vec2(cloth(q, len, f, h), 10. + f));
          float hook = max(torus((q - vec3(0, .2, 0)).xzy, .06, .01), -max(-q.x, .2 - q.y));
          d = U(d, vec2(min(hook, seg(q, vec3(0, .02, 0), vec3(0, .15, 0), .01)), 3.));
        }
        vec3 s = p - vec3(1.35, .1, .25);
        s.x = abs(s.x) - .17;
        d = U(d, vec2(smax(smin(ell(s - vec3(0, 0, .12), vec3(.13, .12, .33)), ell(s - vec3(0, .1, -.12), vec3(.115, .16, .16)), .1), -s.y - .06, .02), 4.));
        vec3 b = p - vec3(-1.3, .3, .1);
        return U(d, vec2(max(rbox(b, vec3(.52, .3, .34), .06), -rbox(b - vec3(0, .2, 0), vec3(.46, .3, .28), .05)), 5.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(wood(p * vec3(.8, 1, 1), vec3(.45, .32, .2), vec3(.62, .47, .32)), .7);
        if (id < 2.5) return mk(vec3(.84, .81, .76), .95);
        if (id < 3.5) return metal(vec3(.12), .35);
        if (id < 4.5) return mk(p.y < .07 ? vec3(.85) : vec3(.8, .78, .74), .7);
        if (id < 5.5) return mk(vec3(.6, .42, .24) * (.75 + .25 * step(.3, fract(p.y * 16.))), .9);
        const vec3 C[9] = vec3[9](vec3(.86, .82, .74), vec3(.05, .07, .14), vec3(.6, .4, .22), vec3(.8), vec3(.17, .21, .13), vec3(.42, .43, .45), vec3(.04), vec3(.7, .32, .18), vec3(.86, .8, .66));
        vec3 c = C[int(id - 9.5)];
        return mk(c * (.9 + .16 * vnoise(p * vec3(90., 90., 90.))), .95);
      }
      vec3 sky(vec3 rd) { return vec3(.5, .49, .47); }
    `,
    post(b) {
      b.text('33 PIECES', 384, 404, {
        font: 'archivo',
        size: 86,
        weight: 900,
        stretch: 'condensed',
        align: 'center',
        color: '#fff',
        shadow: { blur: 20, color: 'rgba(50,30,10,.65)' },
      });
      b.vignette(0.14);
    },
  },

  'lifestyle/stop-watering': {
    cam: { pos: [0.5, 1.7, 6.6], at: [0, 1.32, 0], fov: 29, aperture: 0.02, shift: [-0.62, 0] },
    sun: { dir: [-0.6, 0.6, 0.55], size: 0.035, e: [3.1, 2.9, 2.6] },
    look: { exposure: 1.02, sat: 1.12 },
    glsl: `
      float ribbed(vec3 p, float r, float h, float ribs) {
        float a = atan(p.z, p.x);
        float body = seg(p, vec3(0, 0, 0), vec3(0, h, 0), r);
        return (body + .045 * (1. - pow(abs(cos(a * ribs * .5)), .7)) * smoothstep(-.1, .2, p.y)) * .8;
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(smin(p.y, p.z + 2.6, 2.), 1.);
        vec3 q = p - vec3(.1, 0, 0);
        float r = length(q.xz);
        float pot = max(abs(r - (.5 + .16 * q.y)) - .045, abs(q.y - .48) - .48) - .015;
        pot = min(pot, max(abs(r - .66) - .07, abs(q.y - .9) - .11) - .015);
        d = U(d, vec2(pot, 2.));
        d = U(d, vec2(max(r - .58, abs(q.y - .78) - .06) - .02 * vnoise(p * 20.), 3.));
        vec3 c = q - vec3(0, .86, 0);
        float cactus = ribbed(c, .37, 1.35, 14.);
        vec3 l = c - vec3(.36, .55, 0);
        float arm = smin(seg(l, vec3(0), vec3(.36, .06, 0), .17), ribbed(l - vec3(.38, .08, 0), .18, .5, 10.), .1);
        l = c - vec3(-.34, .86, 0);
        arm = min(arm, smin(seg(l, vec3(0), vec3(-.3, .04, 0), .14), ribbed(l - vec3(-.32, .06, 0), .15, .32, 10.), .08));
        d = U(d, vec2(smin(cactus, arm, .06), 4.));
        for (int i = 0; i < 5; i++) {
          float a = float(i) * 1.256;
          vec3 f = c - vec3(.1, 1.74, .08);
          f.xz = rot(a) * f.xz;
          f.xy = rot(-.75) * f.xy;
          d = U(d, vec2(ell(f - vec3(.0, .12, 0), vec3(.05, .13, .06)), 5.));
        }
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(vec3(.38, .78, .72), .95);
        if (id < 2.5) return mk(vec3(.78, .3, .15) * (.88 + .2 * fbm(p * 5.)), .85);
        if (id < 3.5) return mk(vec3(.32, .24, .17), .95);
        if (id < 4.5) {
          vec3 q = p - vec3(.1, .86, 0);
          float a = atan(q.z, q.x) * 7. / PI, ridge = smoothstep(.12, .0, abs(fract(a) - .5));
          float dots = ridge * smoothstep(.3, .1, abs(fract(q.y * 6.) - .5));
          return mk(mix(mix(vec3(.04, .2, .08), vec3(.12, .38, .14), ridge), vec3(.9, .86, .7), dots * step(abs(q.x), .4)), .6);
        }
        return mk(vec3(.95, .2, .42), .6);
      }
      vec3 sky(vec3 rd) { return vec3(.62, .72, .74); }
    `,
    post(b) {
      b.lines(['STOP', 'WATER-', 'ING IT'], 32, 138, {
        size: 122,
        leading: 0.98,
        color: '#0a3f36',
      });
      b.vignette(0.12);
    },
  },

  'lifestyle/one-bag': {
    cam: { pos: [0, 9.2, 0.6], at: [0, 0, 0.02], fov: 30, aperture: 0.02 },
    sun: { dir: [-0.5, 0.78, -0.36], size: 0.05, e: [2.5, 2.35, 2.1] },
    look: { exposure: 1.02, sat: 1.1 },
    glsl: `
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        vec3 b = p - vec3(-2.35, .28, 0);
        float bag = rbox(b, vec3(1.05, .3, 1.72), .26) - .02 * vnoise(p * 4.);
        d = U(d, vec2(bag, 2.));
        d = U(d, vec2(rbox(b - vec3(0, .26, .72), vec3(.78, .12, .72), .1) - .012 * vnoise(p * 5.), 3.));
        d = U(d, vec2(rbox(b - vec3(0, .375, .2), vec3(.66, .022, .022), .012), 4.));
        d = U(d, vec2(torus((b - vec3(0, .1, -1.82)), .17, .04), 4.));
        d = U(d, vec2(rbox(b - vec3(0, .29, -.62), vec3(.62, .05, .04), .025), 4.));
        d = U(d, vec2(rbox(b - vec3(0, .3, -1.12), vec3(.2, .05, .13), .03), 14.));
        for (int i = 0; i < 4; i++) {
          vec3 r = p - vec3(-.62 + float(i) * .52, .19, -1.22);
          float s = rcyl(r.xzy, .22, .5, .05);
          s += .016 * smoothstep(.43, .47, abs(r.z)) * sin(atan(r.y, r.x) + length(r.xy) * 70.) + .006 * sin(r.z * 9. + float(i));
          d = U(d, vec2(s, 20. + float(i)));
        }
        vec3 c = p - vec3(2.05, .2, -1.15);
        d = U(d, vec2(rbox(c, vec3(.52, .18, .34), .06), 5.));
        d = U(d, vec2(min(rcyl(c - vec3(0, .24, 0), .25, .14, .03), rcyl(c - vec3(-.36, .2, -.18), .07, .06, .02)), 6.));
        d = U(d, vec2(rcyl(c - vec3(0, .37, 0), .18, .01, .005), 7.));
        vec3 h = p - vec3(3.15, .1, -.85);
        d = U(d, vec2(max(torus(h, .42, .05), h.z - .1), 6.));
        d = U(d, vec2(rcyl(vec3(abs(h.x) - .4, h.y, h.z - .14), .19, .1, .06), 5.));
        vec3 s = p - vec3(-.45, .12, .72);
        s.x = abs(s.x) - .29;
        d = U(d, vec2(smin(ell(s - vec3(0, 0, .22), vec3(.2, .16, .4)), ell(s - vec3(0, .05, -.36), vec3(.18, .19, .3)), .12), 8.));
        d = U(d, vec2(max(ell(s - vec3(0, .1, -.32), vec3(.11, .16, .2)), .08 - s.y), 6.));
        vec3 w = p - vec3(.72, .2, .72);
        d = U(d, vec2(rcyl(w.xzy, .2, .72, .06), 9.));
        d = U(d, vec2(rcyl((w - vec3(0, 0, -.84)).xzy, .13, .12, .03), 6.));
        vec3 q = p - vec3(1.62, .045, .42);
        d = U(d, vec2(rbox(q, vec3(.3, .035, .42), .02), 10.));
        q = p - vec3(1.66, .05, 1.28);
        q.xz = rot(.08) * q.xz;
        d = U(d, vec2(rbox(q, vec3(.46, .045, .24), .04), 11.));
        q = p - vec3(2.55, .06, .52);
        d = U(d, vec2(rbox(q, vec3(.27, .05, .54), .045), 6.));
        d = U(d, vec2(rbox(q - vec3(0, .05, 0), vec3(.245, .004, .51), .003), 12.));
        q = p - vec3(3.25, .06, .72);
        d = U(d, vec2(seg(q, vec3(0, 0, -.55), vec3(0, 0, .55), .035), 13.));
        d = U(d, vec2(rbox(q - vec3(0, .03, -.5), vec3(.05, .05, .13), .02), 14.));
        q = p - vec3(2.75, .06, 1.42);
        d = U(d, vec2(max(abs(rbox2(vec2(abs(q.x) - .25, q.z), vec2(.2, .13), .1)) - .02, abs(q.y) - .03), 6.));
        return U(d, vec2(rbox(vec3(abs(q.x) - .25, q.y, q.z), vec3(.18, .008, .11), .005), 7.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        float knit = .9 + .16 * vnoise(p * 70.);
        if (id < 1.5) return mk(vec3(.93, .62, .3), .95);
        if (id < 2.5) return mk(vec3(.06, .15, .17) * knit, .85);
        if (id < 3.5) return mk(vec3(.075, .2, .22) * knit, .85);
        if (id < 4.5) return mk(vec3(.02), .5);
        if (id < 5.5) return M(vec3(.78, .75, .68), .4, 0., .1, vec3(0), 1.);
        if (id < 6.5) return M(vec3(.022), .4, 0., .12, vec3(0), 1.);
        if (id < 7.5) return M(vec3(.02, .03, .06), .04, 0., 1., vec3(0), 1.);
        if (id < 8.5) return mk(p.y < .06 ? vec3(.9) : vec3(.86, .3, .16) * knit, .8);
        if (id < 9.5) return metal(vec3(.3, .5, .48), .35);
        if (id < 10.5) {
          vec3 q = p - vec3(1.62, 0, .42);
          float crest = step(abs(length(q.xz - vec2(0, -.02)) - .1), .012) + step(max(abs(q.x) - .16, abs(q.z + .26) - .016), 0.) + step(max(abs(q.x) - .12, abs(q.z - .24) - .012), 0.);
          return mk(mix(vec3(.36, .035, .05), vec3(.85, .65, .25), min(crest, 1.)), .7);
        }
        if (id < 11.5) return mk(vec3(.94, .92, .86), .6);
        if (id < 12.5) return M(vec3(.01), .05, 0., 1., vec3(.05, .12, .2), 1.);
        if (id < 13.5) return mk(vec3(.25, .6, .58), .5);
        if (id < 14.5) return mk(vec3(.95), .7);
        const vec3 C[4] = vec3[4](vec3(.86, .84, .8), vec3(.08, .12, .24), vec3(.42, .46, .38), vec3(.5, .5, .52));
        return mk(C[int(id - 19.5)] * knit, .95);
      }
      vec3 sky(vec3 rd) { return vec3(.66, .66, .7); }
    `,
    post(b) {
      b.vignette(0.1);
    },
  },

  'lifestyle/every-day': {
    cam: { pos: [0.55, 10.6, 2.6], at: [0.55, 0, 0], fov: 22, aperture: 0 },
    sun: { dir: [-0.72, 0.36, 0.2], size: 0.012, e: [4.6, 3.5, 2.5] },
    look: { exposure: 1.02, sat: 1.12, contrast: 0.12 },
    glsl: `
      ${FIGURES}
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        vec3 q = p - vec3(.95, 0, .35);
        q.xz = rot(-PI * .5) * q.xz;
        q.y -= .08;
        float b = length(q - vec3(0, .95, 0));
        return U(d, b > 1.5 ? vec2(b - 1.3, 2.) : vec2(running(q) * .85, 2.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id > 1.5) {
          vec3 q = p - vec3(.95, .08, .35);
          if (q.y > 1.72) return mk(vec3(.05, .03, .02), .9);
          if (q.y > 1.02) return mk(vec3(.95, .85, .1), .7);
          if (q.y > .62) return mk(vec3(.03, .04, .09), .8);
          return mk(vec3(.5, .3, .2), .7);
        }
        float lane = abs(fract(p.z / 1.42 + .02) - .5) * 1.42;
        float line = smoothstep(.052, .04, .71 - lane);
        vec3 c = vec3(.66, .13, .07) * (.82 + .36 * vnoise(p * 34.)) * (.9 + .2 * fbm(p * .7));
        float worn = step(.16, vnoise(p * 22.));
        return mk(mix(c, vec3(.93, .9, .86), line * worn), .9);
      }
      vec3 sky(vec3 rd) { return vec3(.42, .5, .66); }
    `,
    post(b) {
      // Lettered like lane numbers: the count fills one lane, the rest sits in the next.
      b.text('365', 30, 196, {
        font: 'archivo',
        size: 150,
        weight: 900,
        stretch: 'normal',
        color: '#fff',
      });
      b.text('DAYS IN A ROW', 34, 268, {
        font: 'archivo',
        size: 45,
        weight: 900,
        stretch: 'condensed',
        color: '#fff',
      });
      b.vignette(0.25);
      b.grain(0.02);
    },
  },

  'lifestyle/sunday-reset': {
    post(b) {
      const { ctx } = b;
      const next = random(8);
      b.fill('#6f8f7b');
      b.layer(
        (l) => {
          for (let i = 0; i < 9; i++)
            l.poly(
              [
                [80 + i * 108, -40],
                [128 + i * 108, -40],
                [-60 + i * 108, 480],
                [-120 + i * 108, 480],
              ],
              'rgba(255,246,214,.2)',
            );
        },
        { blur: 9 },
      );
      const sheet = (x, y, w, h, angle, color, draw) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.shadowColor = 'rgba(20,40,28,.45)';
        ctx.shadowBlur = 26 * b.k;
        ctx.shadowOffsetY = 12 * b.k;
        b.rect(-w / 2, -h / 2, w, h, color, 3);
        ctx.shadowColor = 'transparent';
        draw?.();
        ctx.restore();
      };
      sheet(214, 268, 330, 420, -0.13, '#ffd166');
      sheet(392, 236, 420, 470, 0.045, '#fffaf0', () => {
        ctx.strokeStyle = 'rgba(80,130,190,.28)';
        ctx.lineWidth = 1.5;
        for (let y = -120; y < 230; y += 62) ctx.strokeRect(-210, y, 420, 0);
        b.text('SUNDAY', -176, -142, { font: 'marker', size: 78, color: '#e4572e' });
        const rows = [
          ['laundry', 1],
          ['groceries', 1],
          ['inbox zero', 1],
          ['call mum', 1],
          ['do nothing', 0],
        ];
        rows.forEach(([label, done], i) => {
          const y = -72 + i * 62;
          ctx.strokeStyle = '#26323a';
          ctx.lineWidth = 4.5;
          ctx.lineJoin = 'round';
          ctx.strokeRect(-174, y - 28, 34, 34);
          b.text(label, -118, y, { font: 'marker', size: 41, color: '#26323a' });
          if (done) {
            ctx.strokeStyle = '#e4572e';
            ctx.lineWidth = 8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-170, y - 14 + next() * 3);
            ctx.lineTo(-157, y + 1);
            ctx.lineTo(-128, y - 40 + next() * 4);
            ctx.stroke();
          }
        });
      });
      ctx.save();
      ctx.translate(656, 214);
      ctx.rotate(0.42);
      ctx.shadowColor = 'rgba(20,40,28,.45)';
      ctx.shadowBlur = 18 * b.k;
      ctx.shadowOffsetY = 12 * b.k;
      b.rect(-15, -170, 30, 300, '#26323a', 13);
      ctx.shadowColor = 'transparent';
      b.rect(-15, -170, 10, 300, 'rgba(255,255,255,.16)', 8);
      b.rect(-15, -96, 30, 12, '#e4572e');
      b.poly(
        [
          [-11, 130],
          [11, 130],
          [5, 160],
          [-5, 160],
        ],
        '#e4572e',
      );
      ctx.restore();
      b.vignette(0.18);
      b.grain(0.02);
    },
  },
};
