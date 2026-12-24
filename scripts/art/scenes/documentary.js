import { random } from '../engine/board.js';
import { FIGURES } from '../engine/shapes.js';

/** Fog, scale and restraint: mostly cinematic frames with little or no type. */
export const documentary = {
  'documentary/ghost-ship': {
    cam: { pos: [9.4, 0.75, 8.4], at: [1.15, 2.45, 0], fov: 38, aperture: 0, shift: [-0.2, 0.05] },
    fog: 0.042,
    fogColor: [0.93, 0.96, 0.97],
    lights: [
      { p: [-7, 9, -15], at: [0, 1.5, 0], w: 16, h: 9, e: [7.4, 8.4, 8.6] },
      { p: [12, 9, 9], at: [0, 1, 0], w: 6, h: 6, e: [2.6, 2.9, 3.2] },
    ],
    look: { exposure: 1.2, sat: 1.05, contrast: 0.14 },
    glsl: `
      #define STEPK .8
      float sheer(float x) { return 1.7 + 1.15 * smoothstep(1.5, 6., x) + .25 * smoothstep(-4., -6., x); }
      float beam(vec3 p) {
        float x = p.x, bow = max(1. - pow(max(x + .5, 0.) / 6.5, 2.6), 0.);
        float flare = mix(.5 + .5 * smoothstep(3., -1., x), 1., smoothstep(-1., 2., p.y));
        return 1.55 * pow(bow, .8) * flare * (1. - .2 * smoothstep(-4.5, -6.2, x));
      }
      vec2 ship(vec3 p) {
        p.xy = rot(-.035) * p.xy; p.yz = rot(.05) * p.yz;
        float z = abs(p.z), w = beam(p), s = sheer(p.x);
        float hull = max(max((z - w) * .8, p.y - s), max(abs(p.x) - 6., -p.y - 1.2));
        hull = max(hull, -max(max(z - w + .1, s - .28 - p.y), abs(p.x) - 5.9));
        vec2 d = vec2(hull, 2.);
        vec3 q = p - vec3(-3.4, 2.1, 0);
        float house = box(q, vec3(1.35, .62, 1.05));
        house = min(house, box(q - vec3(.25, 1.05, 0), vec3(.95, .46, .9)));
        house = min(house, box(q - vec3(.3, 1.55, 0), vec3(1.15, .04, 1.12)));
        d = U(d, vec2(house, 3.));
        d = U(d, vec2(rcyl(q - vec3(-.75, 1.7, 0), .3, .72, .04), 4.));
        float rig = seg(p, vec3(-2.9, 3.4, 0), vec3(-2.9, 5.6, 0), .045);
        rig = min(rig, seg(p, vec3(-2.9, 4.9, -.7), vec3(-2.9, 4.9, .7), .025));
        rig = min(rig, seg(p, vec3(1.2, 1.4, 0), vec3(1.2, 4.7, 0), .07));
        rig = min(rig, seg(p, vec3(1.2, 1.9, 0), vec3(3.6, 4.1, 0), .05));
        rig = min(rig, seg(p, vec3(1.2, 4.65, 0), vec3(3.6, 4.1, 0), .013));
        rig = min(rig, seg(p, vec3(1.2, 4.65, 0), vec3(5.7, 2.85, 0), .013));
        rig = min(rig, seg(p, vec3(-2.9, 5.5, 0), vec3(1.2, 4.65, 0), .013));
        float r = max(abs(z - w + .07) - .012, abs(p.x) - 5.7);
        float post = abs(fract(p.x * 1.7) - .5) / 1.7, y = p.y - s;
        rig = min(rig, max(r, min(min(abs(y - .36), abs(y - .2)) - .012, max(post - .014, abs(y - .18) - .19))));
        d = U(d, vec2(rig, 4.));
        return U(d, vec2(box(p - vec3(2.4, 1.72, 0), vec3(.8, .14, .6)), 4.));
      }
      vec2 map(vec3 p) {
        float waves = .05 * sin(p.x * 1.7 + 1.4 * vnoise(p * .9)) + .06 * vnoise(p * vec3(1.6, 1, 2.7)) + .02 * vnoise(p * vec3(6, 1, 9));
        vec2 d = vec2((p.y - waves) * .85, 1.);
        float b = box(p - vec3(0, 2.2, 0), vec3(6.4, 3.7, 1.9));
        return U(d, b > .6 ? vec2(b, 2.) : ship(p));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return M(vec3(.008, .022, .026), .07, 0., .9, vec3(0), 1.);
        float streak = fbm(vec3(p.x * 2.6, p.y * .5, p.z * 2.6)), patch_ = fbm(p * 1.5 + 4.);
        vec3 rust = mix(vec3(.17, .05, .018), vec3(.36, .14, .05), vnoise(p * 7.));
        if (id < 2.5) {
          vec3 c = p.y < .55 ? vec3(.2, .045, .03) : vec3(.045, .075, .085);
          return mk(mix(c, rust, smoothstep(.42, .62, streak * .7 + patch_ * .45)), .85);
        }
        if (id < 3.5) {
          vec3 c = vec3(.42, .43, .4);
          vec3 q = p - vec3(-3.4, 2.1, 0);
          bool upper = q.y > .72 && q.y < 1.32 && fract(p.x * 1.9 + p.z * 1.9) > .22 && q.y > .92;
          bool port = abs(q.y - .15) < .11 && abs(fract((p.x + p.z) * 1.4) - .5) < .14;
          if (upper || port) return M(vec3(.01), .15, 0., .6, vec3(0), 1.);
          return mk(mix(c, rust, smoothstep(.5, .66, streak * .8 + patch_ * .35)), .85);
        }
        return mk(mix(vec3(.08), rust, .5), .8);
      }
      vec3 sky(vec3 rd) { return mix(vec3(.4, .46, .48), vec3(.2, .26, .29), smoothstep(0., .5, rd.y)); }
    `,
    post(b) {
      b.scrim('left', 0.32, 0.6, '6,16,20');
      b.text('FOUND', 30, 74, {
        font: 'archivo',
        size: 50,
        weight: 800,
        stretch: 'expanded',
        color: '#eef3f2',
      });
      b.text('EMPTY', 30, 124, {
        font: 'archivo',
        size: 50,
        weight: 800,
        stretch: 'expanded',
        color: '#eef3f2',
      });
      b.grade({ contrast: 1.06, shadows: [-0.02, 0.006, 0.016], lights: [0.02, 0.008, -0.02] });
      b.vignette(0.35);
      b.grain(0.03);
    },
  },

  'documentary/last-keeper': {
    cam: { pos: [-3.2, 0.95, 10.5], at: [0.4, 3.1, 0], fov: 40, aperture: 0 },
    fog: 0.012,
    fogColor: [0.92, 0.95, 1],
    lights: [
      { p: [-9, 7, 6], at: [1, 2, 0], w: 5, h: 5, e: [2.6, 3.4, 5] },
      { p: [9, 5, 7], at: [1.5, 2, 0], w: 2, h: 5, e: [4.4, 3.2, 1.8] },
    ],
    look: { exposure: 1.45, sat: 1.1, contrast: 0.2 },
    glsl: `
      #define STEPK .75
      float rock(vec3 p) {
        vec3 q = p - vec3(1.4, -.4, 0);
        float d = ell(q, vec3(3.1, 1.75, 2.3));
        if (d < 1.) d += (fbm(p * 1.1) - .5) * 1.1 + (abs(vnoise(p * 3.1) - .5) - .25) * .35;
        return d * .7;
      }
      vec2 map(vec3 p) {
        float a = p.x * .55 + p.z * .8;
        float sea = .2 * sin(a + 1.6 * vnoise(p * .5)) + .22 * vnoise(p * vec3(.9, 1, 1.4)) + .07 * vnoise(p * vec3(3.4, 1, 4.6));
        vec2 d = vec2((p.y - sea + .1) * .7, 1.);
        d = U(d, vec2(rock(p), 2.));
        vec3 q = p - vec3(1.55, 0, .2);
        float r = length(q.xz);
        float tower = max(r - (.62 - .062 * (q.y - 1.)), abs(q.y - 3.05) - 2.1) * .98;
        d = U(d, vec2(tower, 3.));
        d = U(d, vec2(rcyl(q - vec3(0, 5.2, 0), .56, .06, .02), 4.));
        float rail = max(abs(r - .52) - .012, min(abs(q.y - 5.48), abs(q.y - 5.38)) - .012);
        d = U(d, vec2(rail, 4.));
        d = U(d, vec2(rcyl(q - vec3(0, 5.6, 0), .19, .24, .02), 5.));
        float id;
        vec3 m = polar(q, 8., id);
        d = U(d, vec2(box(m - vec3(.33, 5.6, 0), vec3(.012, .36, .014)), 4.));
        d = U(d, vec2(cone(q - vec3(0, 6.14, 0), .19, .43, .03), 6.));
        d = U(d, vec2(length(q - vec3(0, 6.4, 0)) - .065, 6.));
        vec3 h = p - vec3(3., 1.42, .35);
        d = U(d, vec2(max(box(h, vec3(.62, .52, .42)), dot(vec2(abs(h.z), h.y - .5), normalize(vec2(.62, .8)))), 7.));
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) {
          float foam = smoothstep(.62, .78, vnoise(p * vec3(1.7, 1, 2.6)) + .35 * smoothstep(1.4, .1, rock(p)));
          return M(mix(vec3(.006, .02, .032), vec3(.55, .6, .64), foam), mix(.08, .8, foam), 0., .9 * (1. - foam), vec3(0), 1.);
        }
        if (id < 2.5) return M(vec3(.045, .042, .04) * (.5 + fbm(p * 3.)), .45, 0., .15, vec3(0), 1.);
        if (id < 3.5) return mk(mod(floor((p.y - 1.) / .84), 2.) < .5 ? vec3(.72, .7, .66) : vec3(.5, .035, .03), .7);
        if (id < 4.5) return mk(vec3(.02), .5);
        if (id < 5.5) return glow(vec3(26, 19, 10));
        if (id < 6.5) return mk(vec3(.35, .03, .025), .5);
        vec3 h = p - vec3(3., 1.42, .35);
        if (h.z > .3 && abs(abs(h.x) - .28) < .1 && abs(h.y - .02) < .14) return glow(vec3(5, 2.9, 1.));
        return mk(h.y > .42 ? vec3(.09, .035, .03) : vec3(.5, .48, .45), .8);
      }
      vec3 sky(vec3 rd) {
        float c = fbm(vec3(rd.xz / (abs(rd.y) + .22) * 1.3, 2.));
        vec3 base = mix(vec3(.3, .25, .28), vec3(.035, .07, .14), smoothstep(-.02, .42, rd.y));
        return base * (.45 + 1.1 * smoothstep(.3, .75, c));
      }
    `,
    post(b) {
      const [x, y] = [441, 80];
      const shaft = (points, reach, alpha) =>
        b.layer(
          (l) =>
            l.poly(
              [[x, y], ...points],
              l.radial(x, y, reach, [
                [0, `rgba(255,232,184,${alpha})`],
                [0.35, `rgba(255,226,176,${alpha * 0.5})`],
                [1, 'rgba(255,220,170,0)'],
              ]),
            ),
          { blend: 'screen', blur: 5 },
        );
      shaft(
        [
          [800, 40],
          [800, 178],
        ],
        420,
        0.95,
      );
      shaft(
        [
          [-30, 52],
          [-30, -64],
        ],
        500,
        0.8,
      );
      b.layer((l) => l.circle(x, y, 26, 'rgba(255,240,205,.95)'), { blend: 'screen', blur: 14 });
      b.bloom(20, 0.45, 0.65);
      b.vignette(0.35);
      b.grain(0.022);
    },
  },

  'documentary/town-for-a-dollar': {
    cam: { pos: [-3.2, 1.2, 9.8], at: [0.35, 2.42, 0], fov: 37, aperture: 0 },
    tex: [
      Object.assign(
        (ctx, w, h) => {
          ctx.fillStyle = '#e9dcc0';
          ctx.fillRect(0, 0, w, h);
          ctx.textAlign = 'center';
          ctx.fillStyle = '#a92a1c';
          ctx.fillRect(0, 0, w, 210);
          ctx.fillStyle = '#f3e8cf';
          ctx.font = '400 132px Anton';
          ctx.fillText('TOWN FOR SALE', w / 2, 156);
          ctx.fillStyle = '#251a14';
          ctx.font = '400 500px Anton';
          ctx.fillText('$1', w / 2, 700);
          const next = random(6);
          for (let i = 0; i < 1500; i++) {
            const s = next() ** 3 * 9 + 1;
            ctx.fillStyle = `rgba(${next() > 0.35 ? '130,78,42' : '240,228,200'},${0.25 + next() * 0.5})`;
            ctx.beginPath();
            ctx.ellipse(next() * w, next() * h, s, s * (0.5 + next() * 2), 0, 0, 7);
            ctx.fill();
          }
        },
        { size: [1024, 768] },
      ),
    ],
    sun: { dir: [-0.72, 0.24, 0.5], size: 0.012, e: [5.2, 3.3, 1.75] },
    look: { exposure: 1.05, sat: 1.1, contrast: 0.12 },
    glsl: `
      #define TMAX 120.
      vec2 map(vec3 p) {
        float ground = p.y - .1 * fbm(p * .6) - .03 * vnoise(p * 6.) * step(1.3, abs(p.z - 4.6));
        vec2 d = vec2(ground * .9, 1.);
        if (p.z < -20.) d = U(d, vec2((p.y - 9. * fbm(vec3(p.x * .035, 1., p.z * .05)) * smoothstep(-34., -62., p.z)) * .5, 2.));
        vec3 s = p - vec3(-2.35, 0, 1.5);
        s.xz = rot(.12) * s.xz; s.xy = rot(-.03) * s.xy;
        d = U(d, vec2(box(s - vec3(0, 3.35, 0), vec3(1.5, 1.12, .07)), 3.));
        d = U(d, vec2(box(vec3(abs(s.x) - 1.05, s.y - 1.4, s.z + .12), vec3(.07, 1.6, .07)), 4.));
        vec3 b = p - vec3(3.6, 0, -2.6);
        float house = box(b - vec3(0, 1.1, 0), vec3(1.9, 1.15, 1.4));
        house = min(house, box(b - vec3(0, 2.05, 1.5), vec3(2.05, .55, .06)));
        house = max(house, -box(b - vec3(.75, 1.15, 1.4), vec3(.62, .42, .3)));
        house = max(house, -box(b - vec3(-.95, .85, 1.4), vec3(.36, .86, .3)));
        d = U(d, vec2(house, 5.));
        d = U(d, vec2(box(b - vec3(0, 2.02, 2.35), vec3(2.1, .06, 1.)), 6.));
        d = U(d, vec2(box(vec3(abs(b.x) - 1.9, b.y - 1., b.z - 3.2), vec3(.05, 1., .05)), 4.));
        vec3 u = p - vec3(1.05, 0, 1.0);
        d = U(d, vec2(min(rbox(u - vec3(0, .62, 0), vec3(.2, .62, .14), .04), rcyl((u - vec3(0, 1.42, 0)).xzy, .19, .07, .02)), 7.));
        for (int i = 0; i < 5; i++) {
          vec3 q = p - vec3(8.5 - float(i) * 1.4, 0, -4. - float(i) * 6.5);
          float arms = min(box(q - vec3(0, 4.86, 0), vec3(.86, .05, .05)), box(q - vec3(0, 4.4, 0), vec3(.66, .05, .05)));
          float pegs = cyl(vec3(abs(abs(q.x) - .52) - .26, q.y - 4.97, q.z), .035, .07);
          d = U(d, vec2(min(box(q - vec3(0, 2.6, 0), vec3(.07, 2.6, .07)), min(arms, pegs)), 4.));
        }
        // Wires sag from pole to pole, so these read as a telephone line.
        float t = (p.z + 4.) / -6.5, hang = fract(t) * (1. - fract(t)) * 1.5;
        float along = p.x - 8.5 + 1.4 * t;
        d = U(d, vec2(length(vec2(abs(abs(along) - .52) - .26, p.y - 5.04 + hang)) * .9 - .013, 4.));
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(mix(vec3(.4, .24, .13), vec3(.6, .4, .24), fbm(p * 1.4)) * (.85 + .3 * step(.72, vnoise(p * 11.))), .95);
        if (id < 2.5) return mk(vec3(.42, .25, .24), 1.);
        if (id < 3.5) {
          vec3 s = p - vec3(-2.35, 0, 1.5);
          s.xz = rot(.12) * s.xz; s.xy = rot(-.03) * s.xy;
          vec2 uv = (s.xy - vec2(0, 3.35)) / vec2(3., 2.24) + .5;
          return mk(s.z > 0. ? tex0(uv) : vec3(.3, .2, .14), .8);
        }
        if (id < 4.5) return mk(vec3(.16, .1, .065), .9);
        if (id < 5.5) {
          float boards = .85 + .15 * step(.12, fract(p.y * 5.));
          vec3 c = mix(vec3(.62, .57, .47), vec3(.32, .2, .13), smoothstep(.45, .7, fbm(p * vec3(2., .8, 2.))));
          return mk(c * boards * (p.z > -1.35 ? 1. : .25), .9);
        }
        if (id < 6.5) return mk(vec3(.35, .17, .1), .8);
        return mk(p.y > 1.2 ? vec3(.75, .7, .6) : vec3(.55, .07, .05), .6);
      }
      vec3 sky(vec3 rd) {
        vec3 c = mix(vec3(1.02, .66, .42), vec3(.2, .42, .6), smoothstep(-.02, .42, rd.y));
        float w = smoothstep(.5, .72, fbm(vec3(rd.x / (rd.y + .12) * .9, rd.z / (rd.y + .12) * 2.6, 1.)));
        return mix(c, vec3(1.15, .86, .68), w * .5 * smoothstep(.02, .2, rd.y));
      }
    `,
    post(b) {
      b.grade({ contrast: 1.04, shadows: [0.02, 0.0, 0.02], lights: [0.02, 0.01, -0.03] });
      b.vignette(0.3);
      b.grain(0.022);
    },
  },

  'documentary/ten-thousand-meters': {
    cam: { pos: [0.3, 0.9, 7.6], at: [0.95, 1.36, 0], fov: 38, aperture: 0.02 },
    fog: 0.06,
    fogColor: [0.66, 0.9, 0.95],
    lights: [
      {
        p: [2.72, 1.62, 0.9],
        at: [-3.2, -0.6, 1.4],
        w: 0.12,
        h: 0.12,
        e: [16000, 17500, 17000],
        cone: 21,
        soft: 0.4,
      },
      {
        p: [2.72, 1.62, 0.3],
        at: [-2.0, -0.8, -1.2],
        w: 0.12,
        h: 0.12,
        e: [16000, 17500, 17000],
        cone: 21,
        soft: 0.4,
      },
      { p: [1.6, 4.6, 4.2], at: [3.4, 1.9, 0.5], w: 1.4, h: 1.4, e: [95, 88, 74], cone: 26 },
    ],
    look: { exposure: 1.25, sat: 1.08, contrast: 0.12 },
    glsl: `
      #define STEPK .85
      vec2 sub_(vec3 p) {
        vec3 q = p - vec3(3.35, 1.95, .5);
        q.xy = rot(-.06) * q.xy; q.xz = rot(-.16) * q.xz;
        float z = abs(q.z);
        float body = rbox(q - vec3(.42, .26, 0), vec3(.98, .34, .52), .2);
        body = smin(body, rbox(q - vec3(.42, .66, 0), vec3(.4, .14, .22), .08), .1);
        vec2 d = vec2(body, 2.);
        d = U(d, vec2(length(q - vec3(-.42, -.12, 0)) - .46, 3.));
        d = U(d, vec2(max(abs(length(q.yz + vec2(.12, 0)) - .45) - .035, abs(q.x + .3) - .05), 4.));
        d = U(d, vec2(seg(vec3(q.x, q.y, z), vec3(-.62, -.66, .42), vec3(1.1, -.66, .42), .05), 4.));
        d = U(d, vec2(seg(vec3(q.x, q.y, z), vec3(0., -.66, .42), vec3(.1, -.05, .34), .035), 4.));
        d = U(d, vec2(seg(vec3(q.x, q.y, z), vec3(.8, -.66, .42), vec3(.8, -.05, .34), .035), 4.));
        d = U(d, vec2(rcyl(vec3(q.y - .2, q.x - 1.46, z - .3), .17, .14, .03), 4.));
        d = U(d, vec2(rcyl(vec3(q.y + .3, q.x + .62, z - .3), .075, .06, .02), 5.));
        return d;
      }
      vec2 map(vec3 p) {
        float bed = p.y + .55 - .5 * fbm(p * .55) - .14 * fbm(p * 2.3) - .5 * smoothstep(1.5, 4., abs(p.x + 1.)) * vnoise(p * .8);
        vec2 d = vec2(bed * .7, 1.);
        float b = length(p - vec3(3.5, 1.9, .5)) - 1.8;
        return U(d, b > .4 ? vec2(b, 2.) : sub_(p));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(vec3(.34, .33, .28) * (.55 + .7 * fbm(p * 4.)), .95);
        if (id < 2.5) return M(vec3(.95, .5, .02), .4, 0., .15, vec3(0), 1.);
        if (id < 3.5) return M(vec3(.01), .04, 0., 1., vec3(.35, .28, .16), 1.);
        if (id < 4.5) return metal(vec3(.35), .4);
        return glow(vec3(26, 30, 30));
      }
      vec3 sky(vec3 rd) { return vec3(.0015, .006, .012); }
    `,
    post(b) {
      b.bloom(20, 0.55, 0.6);
      const { ctx } = b;
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      for (let i = 0; i < 28; i++) ctx.fillRect(0, 8 + i * 16, i % 5 === 2 ? 26 : 13, 2.5);
      b.text('10,935 m', 40, 106, {
        font: 'archivo',
        size: 82,
        weight: 800,
        stretch: 'condensed',
        color: '#fff',
        shadow: { blur: 18, color: 'rgba(0,10,20,.8)' },
      });
      b.vignette(0.4);
      b.grain(0.024);
    },
  },

  'documentary/seventeen-years': {
    cam: { pos: [-1.5, 1.35, 9.4], at: [0.15, 2.75, 0], fov: 41, aperture: 0 },
    fog: 0.012,
    fogColor: [0.95, 0.93, 0.9],
    lights: [
      { p: [-2.4, 5.3, 4.4], at: [0.2, 2.6, 0], w: 0.7, h: 1.6, e: [84, 72, 53] },
      { p: [2.4, 5.3, 4.4], at: [0.2, 2.6, 0], w: 0.7, h: 1.6, e: [84, 72, 53] },
      { p: [0, 5.6, 8.5], at: [0, 1.4, 2], w: 2.4, h: 0.6, e: [15, 19, 26] },
    ],
    look: { exposure: 1.15, sat: 1.1, contrast: 0.14 },
    glsl: `
      ${FIGURES}
      const float R = 3.6;
      vec3 F(vec3 p) { return p - vec3(0, 3.1, 0); }
      vec2 head_(vec3 p) {
        vec3 q = F(p);
        float r = length(q.xy);
        float d = ext(r - R + .12, q.z + .35, .5) - .06;
        float id;
        vec3 s = polar(vec3(q.x, q.z, q.y), 8., id);
        float slot = max(rbox2(vec2(s.x - 2.15, s.z - .33), vec2(1.12, .17), .06), abs(s.y - .3) - .32);
        d = max(d, -slot);
        float spoke = rbox(s - vec3(1.75, .2, -.12), vec3(1.72, .16, .24), .05);
        vec2 res = U(vec2(d, 2.), vec2(spoke, 3.));
        float k = clamp(floor((s.x - .55) / .42 + .5), 0., 6.) * .42 + .55;
        vec3 c = vec3(s.x - k, s.y - .42, s.z + .12);
        res = U(res, vec2(rcyl(c.yxz, .15, .05, .02), 4.));
        res = U(res, vec2(rcyl(vec3(q.x, q.z - .22, q.y), .55, .22, .05), 3.));
        float rim = max(abs(r - R + .2) - .14, abs(q.z - .1) - .22) - .03;
        return U(res, vec2(rim, 3.));
      }
      vec2 map(vec3 p) {
        vec3 q = F(p);
        float r = length(q.xy);
        float seam = .05 * smoothstep(.05, .0, abs(fract(p.z / 1.5) - .5) * 1.5) + .04 * smoothstep(.02, .0, abs(fract(atan(q.y, q.x) / PI * 3.5 + .5 * step(.5, fract(p.z / 3.))) - .5));
        vec2 d = vec2(R + .25 - r + seam, 1.);
        d = U(d, vec2(p.y - .28 - .04 * fbm(p * 2.), 5.));
        d = U(d, head_(p));
        d = U(d, vec2(rcyl(vec3(abs(q.x) - 3.35, p.z, q.y + .9), .1, 14., .02), 6.));
        vec3 m = p - vec3(-1.35, .3, 2.9);
        m.xz = rot(PI) * m.xz;
        if (length(m - vec3(0, .9, 0)) < 1.5) {
          d = U(d, vec2(standing(m, .05), 7.));
          d = U(d, vec2(max(length(m - vec3(0, 1.72, .0)) - .155, 1.7 - m.y), 8.));
        } else d = U(d, vec2(length(m - vec3(0, .9, 0)) - 1.3, 7.));
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        float grime = fbm(p * 1.7);
        if (id < 1.5) return mk(vec3(.36, .35, .33) * (.5 + .8 * grime), .9);
        if (id < 2.5) return mk(vec3(.62, .6, .55) * (.55 + .7 * grime), .6);
        if (id < 3.5) return M(mix(vec3(.86, .28, .02), vec3(.3, .16, .08), smoothstep(.5, .72, fbm(p * 3.4))), .45, 0., .12, vec3(0), 1.);
        if (id < 4.5) return metal(vec3(.6), .32);
        if (id < 5.5) return M(vec3(.12, .1, .085) * (.6 + grime), mix(.6, .08, smoothstep(.48, .6, fbm(p * .9))), 0., .3, vec3(0), 1.);
        if (id < 6.5) return mk(vec3(.05), .6);
        if (id > 7.5) return mk(vec3(.9, .88, .8), .4);
        float y = p.y - .3;
        if (y > .86 && y < 1.42) return mk(abs(y - 1.12) < .045 ? vec3(.95) : vec3(.95, .3, .02), .7);
        return mk(vec3(.03, .04, .07), .9);
      }
      vec3 sky(vec3 rd) { return vec3(0); }
    `,
    post(b) {
      b.bloom(18, 0.4, 0.7);
      b.vignette(0.4);
      b.grain(0.022);
    },
  },

  'documentary/tape-four': {
    cam: {
      pos: [-1.0, 3.3, 3.5],
      at: [0.12, 0.05, 0.12],
      fov: 32,
      aperture: 0.07,
      focus: 4.7,
      roll: 0.06,
    },
    tex: [
      Object.assign(
        (ctx, w, h) => {
          ctx.fillStyle = '#efe6cf';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#c7362b';
          ctx.fillRect(0, h - 26, w, 26);
          ctx.fillRect(0, h - 40, w, 7);
          ctx.strokeStyle = 'rgba(40,60,110,.35)';
          ctx.lineWidth = 3;
          ctx.strokeRect(130, 128, w - 190, 0);
          ctx.fillStyle = '#1c2340';
          ctx.font = '400 122px "Permanent Marker"';
          ctx.save();
          ctx.translate(250, 126);
          ctx.rotate(-0.02);
          ctx.fillText('TAPE 4', 0, 0);
          ctx.restore();
          ctx.font = '800 96px Archivo';
          ctx.fillText('A', 36, 104);
        },
        { size: [1024, 188] },
      ),
    ],
    lights: [
      { p: [-2.8, 3.4, -1.8], at: [0, 0, 0], w: 1.1, h: 1.1, e: [62, 44, 25] },
      { p: [3.8, 2.8, -2.6], at: [0, 0, 0], w: 2.6, h: 0.8, e: [6, 9, 14] },
    ],
    look: { exposure: 1.15, sat: 1.08, contrast: 0.14 },
    glsl: `
      vec3 T(vec3 p) { p -= vec3(.1, .13, .1); p.xz = rot(.2) * p.xz; return p; }
      float hub(vec3 q) {
        float d = rcyl(q, .27, .07, .015), id;
        d = max(d, .175 - length(q.xz));
        vec3 t = polar(q, 6., id);
        return min(d, box(t - vec3(.155, 0, 0), vec3(.04, .065, .022)));
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        vec3 q = T(p);
        float body = rbox(q, vec3(1.55, .125, .98), .05);
        vec3 h = vec3(abs(q.x) - .64, q.y, q.z - .02);
        body = max(body, .3 - length(h.xz));
        body = max(body, -rbox(q - vec3(0, .1, .02), vec3(.3, .06, .17), .03));
        float lip = rbox(q - vec3(0, .13, .8), vec3(1.05 + .12 * (q.z - .8), .035, .2), .02);
        body = min(body, lip);
        vec3 s = vec3(abs(q.x) - 1.42, q.y - .125, abs(q.z) - .86);
        d = U(d, vec2(max(body, .06 - length(s.xz)), 2.));
        d = U(d, vec2(rbox(q - vec3(0, .122, -.62), vec3(1.36, .012, .25), .01), 3.));
        d = U(d, vec2(max(rbox(q - vec3(0, .122, .02), vec3(1.36, .011, .34), .01), max(.32 - length(h.xz), -box2(q.xz - vec2(0, .02), vec2(.34, .21)))), 6.));
        d = U(d, vec2(hub(h), 4.));
        d = U(d, vec2(max(rcyl(q - vec3(-.64, -.02, .02), .52, .04, .01), .3 - length(q.xz - vec2(-.64, .02))), 5.));
        d = U(d, vec2(rcyl(s, .05, .012, .01), 7.));
        for (int i = 0; i < 3; i++) {
          vec3 g = p - vec3(-1.9 + float(i) * .16, .02 + .03 * float(i), -1.9);
          g.xz = rot(.1 + .14 * float(i)) * g.xz;
          d = U(d, vec2(box(g, vec3(1.5, .01, 1.)), 8.));
        }
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        vec3 q = T(p);
        if (id < 1.5) return M(wood(p, vec3(.022, .012, .007), vec3(.11, .055, .026)), .42, 0., .1, vec3(0), 1.);
        if (id < 2.5) return M(vec3(.03, .031, .035), .42, 0., .12, vec3(0), 1.);
        if (id < 3.5) return mk(tex0(vec2(q.x / 2.72 + .5, .5 - (q.z + .62) / .5)), .8);
        if (id < 4.5) return M(vec3(.82, .8, .75), .4, 0., .1, vec3(0), 1.);
        if (id < 5.5) return M(vec3(.05, .025, .015), .3, 0., .3, vec3(0), 1.);
        if (id < 6.5) return mk(vec3(.86, .8, .68), .8);
        if (id < 7.5) return metal(vec3(.6), .3);
        return mk(vec3(.7, .64, .52), .9);
      }
      vec3 sky(vec3 rd) { return vec3(.01, .012, .016); }
    `,
    post(b) {
      b.bloom(14, 0.3, 0.75);
      b.vignette(0.5);
      b.grain(0.024);
    },
  },

  'documentary/winter-crew': {
    cam: { pos: [-1.8, 0.9, 10.5], at: [0.2, 2.6, 0], fov: 42, aperture: 0 },
    lights: [{ p: [-12, 8, 9], at: [0, 0, 0], w: 6, h: 6, e: [1.5, 2.2, 3.2] }],
    look: { exposure: 1.35, sat: 1.1, contrast: 0.06 },
    glsl: `
      #define STEPK .85
      vec2 hut(vec3 p, vec3 o, vec3 s, float id) {
        p -= o;
        float d = rbox(p - vec3(0, .55 + s.y, 0), s, .1);
        vec3 l = vec3(abs(p.x) - s.x * .75, p.y - .3, abs(p.z) - s.z * .7);
        return U(vec2(d, id), vec2(box(l, vec3(.05, .42, .05)), 4.));
      }
      vec2 map(vec3 p) {
        float snow = p.y - .5 * fbm(p * vec3(.22, 1, .3)) - .06 * fbm(p * vec3(1.6, 1, .7)) + .1;
        snow -= 1.8 * smoothstep(-18., -40., p.z) * fbm(p * .09);
        vec2 d = vec2(snow * .85, 1.);
        d = U(d, hut(p, vec3(1.7, .1, -.4), vec3(1.55, .5, .62), 2.));
        d = U(d, hut(p, vec3(-1.55, .1, -.9), vec3(.85, .42, .55), 3.));
        d = U(d, vec2(seg(p, vec3(-.62, 1.05, -.7), vec3(.3, 1.05, -.55), .24), 4.));
        vec3 a = p - vec3(3.9, .1, -1.);
        d = U(d, vec2(seg(a, vec3(0), vec3(0, 3.4, 0), .035), 4.));
        d = U(d, vec2(min(seg(a, vec3(-.4, 3., 0), vec3(.4, 3., 0), .018), seg(a, vec3(-.28, 2.6, 0), vec3(.28, 2.6, 0), .018)), 4.));
        d = U(d, vec2(length(a - vec3(0, 3.45, 0)) - .06, 5.));
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return M(vec3(.8, .86, .95), .65, 0., 0., vec3(0), 1.);
        if (id > 4.5) return glow(vec3(16, 1.2, .8));
        if (id > 3.5) return mk(vec3(.1), .6);
        if (n.y > .7) return mk(vec3(.82, .87, .95), .8);
        vec3 q = p - (id < 2.5 ? vec3(1.7, 1.15, -.4) : vec3(-1.55, 1.07, -.9));
        float k = abs(fract(q.x / .62) - .5) * .62;
        if (n.z > .5 && k < .15 && abs(q.y) < .16 && abs(q.x) < (id < 2.5 ? 1.4 : .62)) return glow(vec3(9, 5.2, 1.9));
        return mk(vec3(.52, .035, .025) * (.9 + .1 * step(.1, fract(p.x * 4.))), .6);
      }
      vec3 sky(vec3 rd) {
        vec3 c = mix(vec3(.03, .07, .1), vec3(.006, .012, .03), smoothstep(0., .5, rd.y));
        vec3 g = rd * 150.;
        c += step(.985, hash3(floor(g))) * smoothstep(.45, 0., length(fract(g) - .5)) * vec3(.55, .6, .7);
        if (rd.y > .02) {
          for (int i = 0; i < 3; i++) {
            float f = float(i), h = rd.y + .05;
            vec2 q = rd.xz / h;
            float fold = q.x * .32 + .9 * fbm(vec3(q.y * .5 + f * 3., q.x * .22, f * 7.)) - .62 + f * .34;
            float band = exp(-abs(fold) * 15.) * smoothstep(.03, .14, rd.y) * smoothstep(.95, .25, rd.y);
            float rays = .45 + .75 * vnoise(vec3(q.x * 3.4, q.y * 1.1, f));
            c += band * rays * mix(vec3(.08, 1.05, .42), vec3(.42, .2, .8), smoothstep(.16, .6, rd.y)) * (1.3 - f * .3);
          }
        }
        return c;
      }
    `,
    post(b) {
      b.bloom(18, 0.45, 0.6);
      b.vignette(0.3);
      b.grain(0.018);
    },
  },

  'documentary/phantom-island': {
    post(b) {
      const { ctx } = b;
      const next = random(21);
      const grid = Float32Array.from({ length: 41 * 41 }, next);
      const lattice = (x, y) => {
        const [i, j] = [Math.floor(x), Math.floor(y)];
        const [u, v] = [x - i, y - j].map((t) => t * t * (3 - 2 * t));
        const at = (a, c) => grid[(((c % 41) + 41) % 41) * 41 + (((a % 41) + 41) % 41)];
        return (
          (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
          (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
        );
      };
      const noise = (x, y) =>
        lattice(x, y) * 0.6 + lattice(x * 2.3, y * 2.3) * 0.26 + lattice(x * 5.1, y * 5.1) * 0.14;
      const [w, h] = [b.canvas.width, b.canvas.height];
      const image = ctx.createImageData(w, h);
      const land = (x, y) => {
        const west = 1.15 - x / 210 + (y - 250) / 900;
        const east = (x - 640) / 170 + (240 - y) / 620;
        const far = 1 - Math.hypot((x - 470) / 62, (y - 206) / 40);
        return Math.max(west, east, far * 0.62) + (noise(x / 58, y / 58) - 0.5) * 1.25;
      };
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const [u, v] = [x / b.k, y / b.k];
          const l = land(u, v);
          const paper = 0.9 + 0.12 * noise(u / 90, v / 90) + 0.05 * noise(u / 4, v / 4);
          let c = l > 0.3 ? [214, 184, 124] : [232, 212, 168];
          if (Math.abs(l - 0.3) < 0.035) c = [84, 52, 26];
          else if (l < 0.3 && l > -0.02 && (l * 22) % 1 < 0.22) c = [176, 146, 100];
          image.data.set([c[0] * paper, c[1] * paper, c[2] * paper, 255], (y * w + x) * 4);
        }
      }
      ctx.putImageData(image, 0, 0);
      ctx.strokeStyle = 'rgba(120,70,35,.34)';
      ctx.lineWidth = 1.2;
      const [ox, oy] = [262, 336];
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + Math.cos(a) * 900, oy + Math.sin(a) * 900);
        ctx.stroke();
      }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const r = i % 4 === 0 ? 62 : i % 2 === 0 ? 44 : 28;
        const tip = [ox + Math.cos(a) * r, oy + Math.sin(a) * r];
        const side = (s) => [ox + Math.cos(a + s) * r * 0.22, oy + Math.sin(a + s) * r * 0.22];
        b.poly([[ox, oy], side(0.5), tip], '#5a2f16');
        b.poly([[ox, oy], side(-0.5), tip], '#ead6a8', '#5a2f16', 1);
      }
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#d3201a';
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(428, 158);
      ctx.lineTo(516, 254);
      ctx.moveTo(520, 156);
      ctx.lineTo(424, 252);
      ctx.stroke();
      ctx.restore();
      b.text('NOT THERE', 384, 112, { size: 104, align: 'center', color: '#3a1c0c' });
      b.fill(
        b.radial(384, 216, 470, [
          [0, 'rgba(90,45,10,0)'],
          [0.6, 'rgba(90,45,10,.1)'],
          [1, 'rgba(70,30,5,.62)'],
        ]),
      );
      b.grain(0.045);
    },
  },
};
