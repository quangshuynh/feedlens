import { random } from '../engine/board.js';

/** Single images that hold a whole argument: empty rooms, odd ones out, one big letter. */
export const essays = {
  'essays/empty-pool': {
    cam: { pos: [1.5, 1.55, 6.6], at: [-0.5, 0.95, -4], fov: 46, aperture: 0 },
    spp: 1200,
    lights: [
      { p: [-1.6, 3.58, 2.4], at: [-1.6, 0, 2.4], w: 1.5, h: 1.5, e: [6.4, 6.9, 6.2], show: true },
      {
        p: [-1.6, 3.58, -2.6],
        at: [-1.6, 0, -2.6],
        w: 1.5,
        h: 1.5,
        e: [6.4, 6.9, 6.2],
        show: true,
      },
      {
        p: [-1.6, 3.58, -7.6],
        at: [-1.6, 0, -7.6],
        w: 1.5,
        h: 1.5,
        e: [6.4, 6.9, 6.2],
        show: true,
      },
      { p: [5.6, 1.4, -6], at: [2, 1, -6], w: 1.8, h: 2.2, e: [5, 3.3, 1.7] },
    ],
    look: { exposure: 1.4, sat: 1.08, contrast: 0.08 },
    glsl: `
      #define HAS_GLASS
      #define IOR 1.33
      #define GLASS_TINT vec3(.62, .95, .92)
      #define BOUNCES 9
      float poolBox(vec3 p) { return box(p - vec3(-1.6, -1., -2.6), vec3(2.6, 1.2, 7.4)); }
      vec2 map(vec3 p) {
        float room = -box(p - vec3(0, 1.8, -3.), vec3(5., 1.8, 10.5));
        room = max(room, -(box(p - vec3(5.2, 1.15, -6.), vec3(1., 1.15, .8))));
        float arch = max(length(vec2(p.x + 1.6, p.y - 1.7)) - 1.1, abs(p.z + 14.) - 1.2);
        arch = min(arch, box(p - vec3(-1.6, .85, -14.), vec3(1.1, .85, 1.2)));
        room = max(room, -arch);
        room = max(room, -poolBox(p));
        vec2 d = vec2(room, 1.);
        vec3 c = p - vec3(2.1, 1.8, -2.5);
        c.z = c.z - 4. * clamp(floor(c.z / 4. + .5), -1., 1.);
        d = U(d, vec2(rbox(c, vec3(.32, 1.9, .32), .05), 1.));
        float st = 1e3;
        for (int i = 0; i < 4; i++) st = min(st, box(p - vec3(.86, -.24 - .28 * float(i), 1.6), vec3(.16 + .18 * float(i), .14, 1.)));
        d = U(d, vec2(st, 1.));
        vec3 l = p - vec3(.98, .1, -4.4);
        vec3 side = vec3(l.x, l.y, abs(l.z) - .28);
        float hoop = max(length(vec2(length(side.xy - vec2(0, .32)) - .34, side.z)) - .026, .32 - l.y);
        float rail = min(hoop, seg(side, vec3(-.34, .32, 0), vec3(-.34, -1., 0), .026));
        rail = min(rail, seg(side, vec3(.34, .32, 0), vec3(.34, -.1, 0), .026));
        d = U(d, vec2(rail, 2.));
        return d;
      }
      float glass(vec3 p) {
        float w = .012 * sin(p.x * 2.6 + 1.7 * vnoise(p * .9)) + .01 * sin(p.z * 3.3 + p.x) + .01 * vnoise(p * 2.7);
        return box(p - vec3(-1.6, -1.16 + w, -2.6), vec3(2.62, 1.0, 7.42)) * .9;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id > 1.5) return metal(vec3(.8), .15);
        vec3 a = abs(n);
        vec2 uv = a.y > .5 ? p.xz : a.x > .5 ? p.zy : p.xy;
        float s = p.y < .02 && a.y < .5 ? .16 : .24;
        vec2 f = abs(fract(uv / s) - .5) * s;
        float grout = smoothstep(.012, .006, s * .5 - max(f.x, f.y));
        vec2 k = floor(uv / s);
        vec3 c = vec3(.8, .82, .74) * (.94 + .08 * hash2(k));
        if (a.y < .5 && p.y > .96 && p.y < 1.2 && p.x < 4.9) c = vec3(.12, .42, .42);
        if (p.y < .02 && poolBox(p) < .02) c = vec3(.42, .72, .7) * (.92 + .12 * hash2(k));
        if (p.y > 3.5) { c = vec3(.72, .73, .66); grout *= .3; }
        n = normalize(n + (vec3(hash2(k), hash2(k + 5.), hash2(k + 9.)) - .5) * .02);
        return M(mix(c, vec3(.4, .41, .37), grout), mix(.16, .8, grout), 0., .35 * (1. - grout), vec3(0), 1.);
      }
      vec3 sky(vec3 rd) { return vec3(.004, .006, .006); }
    `,
    post(b) {
      b.bloom(18, 0.3, 0.8);
      b.grade({ contrast: 1.03, shadows: [-0.01, 0.012, 0.0], lights: [0.01, 0.014, -0.03] });
      b.vignette(0.32);
      b.grain(0.03);
    },
  },

  'essays/empty-chair': {
    cam: { pos: [0.3, 1.0, 6.2], at: [0, 1.12, 0], fov: 31, aperture: 0.02, shift: [-0.72, 0] },
    fog: 0.035,
    fogColor: [0.96, 0.93, 0.9],
    lights: [
      {
        p: [-1.5, 6.2, 1.4],
        at: [0, 0.3, 0],
        w: 0.4,
        h: 0.4,
        e: [1500, 1240, 900],
        cone: 13,
        soft: 0.6,
      },
      { p: [5, 4, -2.2], at: [0, 1, -2.6], w: 2, h: 2, e: [1.2, 0.35, 0.3] },
    ],
    look: { exposure: 1.2, sat: 1.1, contrast: 0.12 },
    glsl: `
      vec2 map(vec3 p) {
        float plank = abs(fract(p.x * 2.1) - .5) / 2.1;
        vec2 d = vec2(p.y + .006 * smoothstep(.01, .0, plank), 1.);
        float fold = .16 * sin(p.x * 5.2 + .5 * sin(p.x * 1.3)) + .05 * sin(p.x * 13.);
        d = U(d, vec2((p.z + 2.9 + fold) * .6, 2.));
        vec3 q = p;
        q.xz = rot(-.42) * q.xz;
        d = U(d, vec2(rbox(q - vec3(0, .62, .02), vec3(.42, .11, .4), .09), 3.));
        vec3 b = q - vec3(0, 1.22, -.4);
        b.yz = rot(.13) * b.yz;
        float back = ext(rbox2(b.xy - vec2(0, .05), vec2(.4, .5), .26), b.z, .05) - .05;
        vec2 t = abs(mod(b.xy + vec2(.0, .02), .24) - .12);
        back += .022 * smoothstep(.07, .0, length(t)) * step(length(b.xy / vec2(.32, .4)), 1.);
        d = U(d, vec2(back, 3.));
        float frame = max(abs(rbox2(b.xy - vec2(0, .05), vec2(.44, .54), .28)) - .035, abs(b.z) - .055) - .015;
        vec3 l = vec3(abs(q.x) - .36, q.y, abs(q.z) - .33);
        frame = min(frame, seg(l, vec3(0, .52, 0), vec3(.05, .02, .04), .035));
        frame = min(frame, rbox(q - vec3(0, .5, .02), vec3(.42, .04, .4), .03));
        return U(d, vec2(frame, 4.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return M(wood(p.zyx, vec3(.05, .024, .012), vec3(.2, .1, .05)), .34, 0., .12, vec3(0), 1.);
        if (id < 2.5) return mk(vec3(.22, .012, .016), .95);
        if (id < 3.5) return mk(vec3(.66, .018, .025), .85);
        return M(vec3(.34, .2, .06), .3, .6, .2, vec3(0), 1.);
      }
      vec3 sky(vec3 rd) { return vec3(0); }
    `,
    post(b) {
      b.bloom(18, 0.4, 0.65);
      b.lines(['who’s', 'missing?'], 36, 206, {
        font: 'playfair',
        size: 92,
        weight: 500,
        italic: true,
        leading: 0.94,
        color: '#f6e9d8',
      });
      b.vignette(0.42);
      b.grain(0.026);
    },
  },

  'essays/bad-screens': {
    cam: { pos: [-1.0, 1.35, 5.1], at: [0.05, 0.98, 0], fov: 32, aperture: 0.04 },
    tex: [
      Object.assign(
        (ctx, w, h) => {
          const low = new OffscreenCanvas(160, 120);
          const p = low.getContext('2d');
          const g = p.createLinearGradient(0, 0, 0, 78);
          [
            [0, '#2a1a6e'],
            [0.45, '#d8437e'],
            [0.8, '#ff9a4a'],
            [1, '#ffe08a'],
          ].forEach((s) => g.addColorStop(...s));
          p.fillStyle = g;
          p.fillRect(0, 0, 160, 78);
          p.fillStyle = '#fff3b8';
          p.beginPath();
          p.arc(92, 66, 17, 0, 7);
          p.fill();
          p.fillStyle = '#3a1550';
          p.fillRect(0, 78, 160, 42);
          p.fillStyle = '#ff9e6a';
          for (let i = 0; i < 13; i++)
            p.fillRect(
              92 - 15 + ((i * 7) % 5) - i * 0.7,
              80 + i * 3,
              30 + i * 1.4 - ((i * 5) % 9),
              1,
            );
          p.fillStyle = '#12061f';
          p.beginPath();
          p.moveTo(0, 84);
          for (let x = 0; x <= 64; x += 4)
            p.lineTo(x, 84 - 20 * Math.sin((x / 64) * 2.6) - (x % 8));
          p.lineTo(66, 88);
          p.lineTo(0, 92);
          p.fill();
          p.font = '700 13px Archivo';
          p.fillStyle = '#fff';
          p.fillText('PLAY', 24, 26);
          p.fillText('SP 0:14', 25, 104);
          p.beginPath();
          p.moveTo(61, 16);
          p.lineTo(70, 21);
          p.lineTo(61, 26);
          p.fill();
          ctx.filter = 'blur(3px)';
          ctx.drawImage(low, 0, 0, w, h);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.35;
          ctx.drawImage(low, 9, 0, w, h);
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'multiply';
          ctx.filter = 'none';
          for (let y = 0; y < h; y += 6) {
            ctx.fillStyle = 'rgba(20,0,30,.42)';
            ctx.fillRect(0, y, w, 2.4);
          }
        },
        { size: [1024, 768] },
      ),
    ],
    lights: [
      { p: [-3.8, 3.4, -0.6], at: [0, 0.8, 0], w: 0.8, h: 2.2, e: [5, 8, 13] },
      { p: [3.6, 2.2, 2.2], at: [0.6, 0.8, 0], w: 0.8, h: 0.8, e: [9, 5, 2.4] },
    ],
    look: { exposure: 1.2, sat: 1.12, contrast: 0.1 },
    glsl: `
      float face(vec3 q) { return length(vec3(q.x, q.y, q.z + 3.05)) - 3.62; }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        d = U(d, vec2(p.z + 2., 5.));
        vec3 q = p - vec3(.12, 1.02, 0);
        q.xz = rot(.14) * q.xz;
        float shell = rbox(q - vec3(0, 0, -.1), vec3(1.42, .98, .66), .1);
        shell = max(shell, -rbox(q - vec3(-.24, .02, .6), vec3(1.0, .77, .16), .14));
        d = U(d, vec2(shell, 2.));
        float scr = max(face(q - vec3(-.24, .02, 0)), rbox(q - vec3(-.24, .02, .3), vec3(1.02, .79, .5), .16));
        d = U(d, vec2(scr, 3.));
        for (int i = 0; i < 2; i++) d = U(d, vec2(rcyl((q - vec3(1.1, .56 - .44 * float(i), .6)).xzy, .15, .07, .03), 4.));
        d = U(d, vec2(max(box(q - vec3(1.1, -.46, .57), vec3(.17, .3, .02)), .5 - fract(q.y * 14.)) * .5, 6.));
        d = U(d, vec2(seg(q, vec3(-.2, 1., -.1), vec3(-.95, 2.1, -.3), .014), 4.));
        d = U(d, vec2(seg(q, vec3(.0, 1., -.1), vec3(.62, 2.15, -.3), .014), 4.));
        d = U(d, vec2(rbox(q - vec3(-.1, 1.02, -.1), vec3(.2, .06, .12), .04), 6.));
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return M(wood(p, vec3(.03, .015, .008), vec3(.14, .07, .035)), .3, 0., .2, vec3(0), 1.);
        vec3 q = p - vec3(.12, 1.02, 0);
        q.xz = rot(.14) * q.xz;
        if (id < 2.5) {
          if (q.z > .5) return M(vec3(.03), .4, 0., .1, vec3(0), 1.);
          return M(wood(q, vec3(.1, .045, .02), vec3(.32, .16, .07)), .35, 0., .25, vec3(0), 1.);
        }
        if (id < 3.5) {
          vec2 uv = (q.xy - vec2(-.24, .02)) / vec2(1.98, 1.5) + .5;
          vec3 e = in01(uv) ? tex0(uv) * 3.1 : vec3(0);
          return M(vec3(.01), .05, 0., 1., e, 1.);
        }
        if (id < 4.5) return metal(vec3(.7), .25);
        if (id < 5.5) return mk(vec3(.05, .07, .1), .95);
        return mk(vec3(.015), .5);
      }
      vec3 sky(vec3 rd) { return vec3(.004, .006, .01); }
    `,
    post(b) {
      b.bloom(24, 0.55, 0.5);
      b.vignette(0.42);
      b.grain(0.03);
    },
  },

  'essays/performing': {
    cam: {
      pos: [0.5, 0.1, 5.4],
      at: [0, -0.02, 0],
      fov: 30,
      aperture: 0.03,
      focus: 4.9,
      shift: [-0.82, 0],
    },
    lights: [
      { p: [-3.2, 1.8, 2.6], at: [0, 0, 0], w: 1, h: 2.4, e: [34, 31, 27] },
      { p: [3.2, 0.4, -0.6], at: [0, 0, 0], w: 0.6, h: 3, e: [44, 3, 2.4] },
    ],
    look: { exposure: 1.1, sat: 1.1, contrast: 0.14 },
    glsl: `
      float face(vec3 p) {
        vec3 q = vec3(abs(p.x), p.yz);
        float d = ell(p, vec3(.8, 1.14, .6));
        d = smin(d, ell(q - vec3(.3, .36, .44), vec3(.3, .08, .15)), .16);
        d = smin(d, seg(p, vec3(0, .3, .56), vec3(0, -.1, .73), .07), .15);
        d = smin(d, ell(q - vec3(.085, -.15, .64), vec3(.075, .06, .09)), .08);
        d = smin(d, ell(q - vec3(.4, -.14, .36), vec3(.24, .22, .2)), .25);
        d = smin(d, ell(p - vec3(0, -.8, .36), vec3(.24, .18, .2)), .2);
        d = smin(d, ell(p - vec3(0, -.44, .56), vec3(.25, .12, .1)), .1);
        return d;
      }
      float lipCurve(float x) { return -.45 + (x < 0. ? .85 : -.75) * x * x; }
      vec2 map(vec3 p) {
        vec3 r = p;
        r.xz = rot(.2) * r.xz; r.xy = rot(-.07) * r.xy;
        vec3 q = vec3(abs(r.x), r.yz);
        float f = face(r);
        float d = max(max(f, -(f + .055)), -r.z + .02);
        vec2 e = q.xy - vec2(.31, .15 + .1 * (q.x - .31));
        float eye = max(length(vec2(e.x, abs(e.y) + .16)) - .25, -r.z);
        d = smax(d, -eye, .025);
        float m = max(max(abs(r.y - lipCurve(r.x)) - .045 * smoothstep(.36, .1, abs(r.x)), abs(r.x) - .34), -r.z);
        d = smax(d, -m, .02);
        vec2 res = vec2(d * .8, 2.);
        float ribbon = max(abs(length(vec2(r.x, r.z) / vec2(1., .72)) - .84) - .012, abs(r.y - .14 - .03 * sin(r.z * 4.)) - .05);
        res = U(res, vec2(max(ribbon, r.z - .06) * .7, 3.));
        return U(res, vec2(p.z + 3.4, 1.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(vec3(.055, .008, .012), .95);
        if (id > 2.5) return mk(vec3(.35, .012, .02), .7);
        vec3 r = p;
        r.xz = rot(.2) * r.xz; r.xy = rot(-.07) * r.xy;
        float crack = abs(r.x - .42 - .16 * vnoise(vec3(r.y * 3.2, 1, 2)) + .1 * r.y + .05 * vnoise(vec3(r.y * 17., 4, 2)));
        float gold = smoothstep(.014, .006, crack) * step(.1, r.y + .35);
        vec3 c = vec3(.84, .81, .76);
        if (abs(r.y - lipCurve(r.x)) < .1 * smoothstep(.42, .05, abs(r.x)) && r.z > .4) c = vec3(.62, .03, .04);
        return M(mix(c, vec3(.95, .6, .16), gold), mix(.28, .2, gold), gold, .4, vec3(0), 1.);
      }
      vec3 sky(vec3 rd) { return vec3(.012, .004, .006); }
    `,
    post(b) {
      b.bloom(16, 0.25, 0.75);
      b.lines(['we’re all', 'performing'], 34, 212, {
        font: 'playfair',
        size: 72,
        weight: 600,
        leading: 1.0,
        color: '#f7ebe0',
      });
      b.vignette(0.4, 0.62, 0.5);
      b.grain(0.024);
    },
  },

  'essays/the-letter-everywhere': {
    post(b) {
      const { ctx } = b;
      b.fill('#e4002b');
      b.text('a', 470, 500, {
        font: 'archivo',
        size: 900,
        weight: 800,
        stretch: 'semi-condensed',
        color: '#fff',
        align: 'center',
      });
      ctx.strokeStyle = 'rgba(0,0,0,.62)';
      ctx.lineWidth = 2;
      for (const y of [23, 409]) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(768, y);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(449, 296, 114, 0, 7);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(238, 118);
      ctx.lineTo(410, 23);
      ctx.moveTo(449, 182);
      ctx.lineTo(592, 182);
      ctx.moveTo(335, 296);
      ctx.lineTo(335, 400);
      ctx.stroke();
      for (const [x, y] of [
        [238, 118],
        [410, 23],
        [592, 182],
        [449, 182],
        [335, 296],
        [335, 400],
        [563, 296],
      ]) {
        b.rect(x - 6, y - 6, 12, 12, '#fff');
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 3;
        ctx.strokeRect(x - 6, y - 6, 12, 12);
      }
      b.lines(['you’ve', 'seen it', 'today'], 30, 108, {
        font: 'archivo',
        size: 56,
        weight: 700,
        stretch: 'semi-condensed',
        leading: 1.02,
        color: '#111',
      });
    },
  },

  'essays/down-the-stairs': {
    cam: { pos: [0.42, 11.6, 0.5], at: [-0.05, 0, -0.05], fov: 58, aperture: 0, roll: 0.5 },
    lights: [
      { p: [2.45, 9.9, 0.6], at: [0, 9.2, 0], w: 0.5, h: 0.5, e: [26, 19, 11], show: true },
      { p: [-2.2, 7.4, -1.1], at: [0, 6.8, 0], w: 0.5, h: 0.5, e: [26, 19, 11], show: true },
      { p: [1.1, 5, 2.2], at: [0, 4.4, 0], w: 0.5, h: 0.5, e: [26, 19, 11], show: true },
      { p: [0.3, 2.8, -2.4], at: [0, 2.2, 0], w: 0.5, h: 0.5, e: [26, 19, 11], show: true },
      { p: [-1.6, 1.6, 1.6], at: [0, 0, 0], w: 0.7, h: 0.7, e: [48, 33, 16] },
      { p: [0, 13.4, 0], at: [0, 0, 0], w: 3, h: 3, e: [1.6, 2.4, 3.2] },
    ],
    look: { exposure: 1.7, sat: 1.12, contrast: 0.14 },
    glsl: `
      #define STEPK .75
      #define STEPS 220
      const float N = 22., PITCH = 2.35, RIN = .92, ROUT = 2.65;
      vec2 map(vec3 p) {
        float r = length(p.xz), a = atan(p.z, p.x) / (2. * PI);
        vec2 d = vec2(ROUT - r, 1.);
        d = U(d, vec2(p.y, 4.));
        float t = a * N, i = floor(t), rise = PITCH / N, w = 2. * PI / N;
        for (int j = -1; j <= 1; j++) {
          float s = i + float(j), mid = (s + .5) * w;
          float y0 = s * rise, k = floor((p.y - y0) / PITCH + .5);
          float y = y0 + k * PITCH;
          if (y < -.1 || y > 11.) continue;
          vec2 q = vec2(p.x * cos(mid) + p.z * sin(mid), -p.x * sin(mid) + p.z * cos(mid));
          float ang = abs(q.y) - q.x * tan(w * .52);
          float slab = max(max(ang * .95, abs(p.y - y + .07) - .07), max(RIN - r, r - ROUT));
          d = U(d, vec2(slab - .006, 2.));
          float post = max(length(vec2(q.x - RIN - .05, q.y)) - .017, abs(p.y - y - .46) - .46);
          d = U(d, vec2(post, 3.));
        }
        float hy = a * PITCH + .5 * rise + .93;
        float hk = floor((p.y - hy) / PITCH + .5);
        float rail = length(vec2(r - RIN - .05, (p.y - hy - hk * PITCH) * .93)) - .045;
        return U(d, vec2(rail * .9, 5.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(vec3(.05, .2, .2) * (.85 + .3 * fbm(p * 1.4)), .85);
        if (id < 2.5) {
          if (n.y > .5) {
            float edge = smoothstep(.0, .03, abs(length(p.xz) - 1.78) - .5);
            return mk(mix(vec3(.5, .05, .045), vec3(.62, .56, .46), edge), .7);
          }
          return mk(vec3(.6, .54, .44), .8);
        }
        if (id < 3.5) return metal(vec3(.1), .4);
        if (id < 4.5) {
          float k = mod(floor(p.x / .42) + floor(p.z / .42), 2.);
          return M(mix(vec3(.04), vec3(.72, .68, .6), k), .2, 0., .4, vec3(0), 1.);
        }
        return M(vec3(.2, .075, .03), .25, 0., .5, vec3(0), 1.);
      }
      vec3 sky(vec3 rd) { return vec3(.02); }
    `,
    post(b) {
      b.bloom(16, 0.4, 0.75);
      b.vignette(0.4);
      b.grain(0.022);
    },
  },

  'essays/last-phone-booth': {
    cam: {
      pos: [-3.0, 1.35, 7.4],
      at: [0.55, 1.72, 0],
      fov: 28,
      aperture: 0.1,
      focus: 8.2,
      shift: [-0.45, 0],
    },
    tex: [
      Object.assign(
        (ctx, w, h) => {
          ctx.fillStyle = '#fff6df';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#0a2c55';
          ctx.textAlign = 'center';
          ctx.font = '900 150px Archivo';
          ctx.letterSpacing = '26px';
          ctx.fillText('PHONE', w / 2 + 13, 146);
        },
        { size: [768, 192] },
      ),
    ],
    lights: [
      { p: [0.9, 2.66, 0], at: [0.9, 0, 0], w: 0.8, h: 0.8, e: [74, 80, 70], show: true },
      { p: [0.9, 2.2, 3.4], at: [0.9, 1.2, 0], w: 1.4, h: 0.8, e: [5, 5.6, 5.4] },
      { p: [-7, 6, -5], at: [0, 0, 0], w: 3, h: 2, e: [9, 4.4, 1.8] },
      { p: [8, 5, 5], at: [1, 1, 0], w: 3, h: 3, e: [0.9, 1.5, 2.8] },
    ],
    fog: 0.02,
    fogColor: [0.92, 0.95, 1],
    look: { exposure: 1.25, sat: 1.1, contrast: 0.14 },
    glsl: `
      #define HAS_GLASS
      #define BOUNCES 8
      vec3 B(vec3 p) { p -= vec3(.9, 0, 0); p.xz = rot(.34) * p.xz; return p; }
      float glass(vec3 p) {
        vec3 q = B(p) - vec3(0, 1.45, 0);
        return max(abs(box(q, vec3(.56, 1.22, .56))) - .008, abs(q.y) - 1.2);
      }
      vec2 map(vec3 p) {
        float gutter = smoothstep(2.2, 2.3, p.z) * .12;
        vec2 d = vec2(p.y + gutter - .006 * vnoise(p * 9.), 1.);
        vec3 q = B(p);
        vec2 a = abs(q.xz);
        float frame = max(max(abs(a.x - .58), abs(a.y - .58)) - .045, abs(q.y - 1.5) - 1.5);
        float bars = max(abs(max(a.x, a.y) - .58) - .03, min(abs(q.y - .22) - .05, min(abs(q.y - .95) - .025, abs(q.y - 1.72) - .025)));
        bars = max(bars, -q.y);
        d = U(d, vec2(min(frame, bars), 2.));
        d = U(d, vec2(rbox(q - vec3(0, 2.92, 0), vec3(.68, .2, .68), .03), 3.));
        d = U(d, vec2(rbox(q - vec3(0, 3.16, 0), vec3(.62, .05, .62), .04), 2.));
        vec3 t = q - vec3(.12, 1.4, -.42);
        d = U(d, vec2(rbox(t, vec3(.2, .34, .09), .03), 4.));
        d = U(d, vec2(rbox(t - vec3(-.09, .06, .12), vec3(.045, .19, .04), .035), 5.));
        d = U(d, vec2(rbox(t - vec3(.08, .02, .09), vec3(.075, .1, .012), .008), 6.));
        vec3 c = t - vec3(-.09, -.28, .12);
        d = U(d, vec2(length(vec2(length(vec2(c.x - .09, c.y)) - .1, c.z)) - .012 + step(.04, c.y) * .1, 5.));
        if (p.z < -4.) {
          float wall = p.z + 7.;
          vec2 w = vec2(p.x, p.y - .5), f = abs(mod(w, vec2(1.35, 1.7)) - vec2(.675, .85));
          wall = max(wall, -max(max(f.x - .36, f.y - .52), abs(p.z + 7.) - .18));
          d = U(d, vec2(wall * .9, 7.));
        } else d = U(d, vec2(p.z + 6.8, 7.));
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) {
          float wet = smoothstep(.36, .56, fbm(p * .8));
          n = normalize(n + (vnoise(p * 24.) - .5) * .02 * wet);
          return M(vec3(.028, .03, .036) * (.6 + .8 * vnoise(p * 40.)), mix(.55, .05, wet), 0., wet, vec3(0), 1.);
        }
        if (id < 2.5) return M(vec3(.5, .035, .03), .35, 0., .3, vec3(0), 1.);
        if (id < 3.5) {
          vec3 q = B(p) - vec3(0, 2.92, 0);
          vec2 uv = abs(q.z) > .66 ? vec2(q.x * sign(q.z), q.y) : vec2(-q.z * sign(q.x), q.y);
          uv = uv / vec2(1.2, .3) + .5;
          if (in01(uv) && abs(q.y) < .15) return glow(tex0(uv) * 3.2);
          return mk(vec3(.4, .03, .025), .4);
        }
        if (id < 4.5) return metal(vec3(.55), .35);
        if (id < 5.5) return M(vec3(.012), .3, 0., .3, vec3(0), 1.);
        if (id < 6.5) return metal(vec3(.8), .3);
        if (p.z < -7.1) {
          vec2 k = floor(vec2(p.x, p.y - .5) / vec2(1.35, 1.7));
          float h = hash2(k + 3.);
          return glow(h > .62 ? vec3(.95, .5, .2) * (h - .3) : vec3(.022, .03, .045));
        }
        float brick = step(.08, fract(p.y * 7.)) * step(.05, fract(p.x * 2.6 + .5 * mod(floor(p.y * 7.), 2.)));
        return mk(vec3(.1, .055, .045) * (.5 + .5 * brick) * (.7 + .5 * fbm(p)), .9);
      }
      vec3 sky(vec3 rd) { return vec3(.008, .012, .022); }
    `,
    post(b) {
      const { ctx } = b;
      const next = random(14);
      b.bloom(20, 0.55, 0.6);
      b.layer(
        (l) => {
          l.ctx.strokeStyle = '#cfe0f5';
          for (let i = 0; i < 260; i++) {
            const [x, y, len] = [next() * 820 - 20, next() * 460 - 30, 14 + next() * 34];
            l.ctx.globalAlpha = 0.05 + next() * 0.17;
            l.ctx.lineWidth = 0.6 + next() * 0.9;
            l.ctx.beginPath();
            l.ctx.moveTo(x, y);
            l.ctx.lineTo(x - len * 0.12, y + len);
            l.ctx.stroke();
          }
        },
        { blend: 'screen' },
      );
      ctx.globalAlpha = 1;
      b.vignette(0.42);
      b.grain(0.026);
    },
  },

  'essays/all-the-same': {
    cam: { pos: [-9.5, 11.5, 13.5], at: [0.6, 0, -0.6], fov: 31, aperture: 0.05 },
    sun: { dir: [0.62, 0.5, 0.36], size: 0.03, e: [2.7, 2.45, 2.1] },
    look: { exposure: 1.02, sat: 1.12, contrast: 0.08 },
    glsl: `
      #define TMAX 90.
      const vec2 S = vec2(3.1, 5.4);
      vec2 cellOf(vec2 p) { return floor(p / S + .5); }
      vec2 house(vec3 p) {
        float walls = max(box(p - vec3(0, .55, 0), vec3(.9, .75, .72)), dot(vec2(abs(p.z), p.y - 1.42), normalize(vec2(.62, .82))));
        vec2 d = vec2(walls, 2.);
        vec2 q = vec2(abs(p.z), p.y - 1.44);
        d = U(d, vec2(max(max(abs(dot(q, normalize(vec2(.62, .82)))) - .04, abs(p.x) - 1.02), q.x - .92), 3.));
        d = U(d, vec2(box(p - vec3(1.12, .4, .32), vec3(.42, .42, .55)), 2.));
        d = U(d, vec2(box(p - vec3(1.14, .86, .32), vec3(.48, .04, .62)), 3.));
        d = U(d, vec2(box(p - vec3(-.5, 1.42, -.2), vec3(.11, .34, .11)), 2.));
        d = U(d, vec2(box(p - vec3(1.14, .33, .88), vec3(.32, .3, .02)), 4.));
        d = U(d, vec2(box(p - vec3(-.05, .3, .73), vec3(.13, .3, .02)), 5.));
        return U(d, vec2(box(vec3(abs(p.x + .02) - .55, p.y - .52, p.z - .73), vec3(.18, .17, .02)), 6.));
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        if (p.y > 2.2) return vec2(p.y - 1.9, 1.);
        vec2 c = cellOf(p.xz);
        vec3 q = vec3(p.x - c.x * S.x, p.y, p.z - c.y * S.y);
        vec2 h = house(q);
        h.x = min(h.x, S.x * .5 - abs(q.x) + .35);
        d = U(d, h);
        vec3 t = q - vec3(-1.18, 0, 1.25);
        d = U(d, vec2(min(seg(t, vec3(0), vec3(0, .5, 0), .035), length(t - vec3(0, .68, 0)) - .27), 7.));
        vec3 v = q - vec3(1.14, .13, 1.5);
        return U(d, vec2(min(rbox(v, vec3(.17, .09, .36), .05), rbox(v - vec3(0, .11, -.03), vec3(.14, .07, .2), .05)), 8.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        vec2 c = cellOf(p.xz);
        vec3 q = vec3(p.x - c.x * S.x, p.y, p.z - c.y * S.y);
        bool odd = c == vec2(0, 0);
        if (id < 1.5) {
          if (q.z > 2.1 || q.z < -2.25) return mk(abs(abs(q.z) - 2.7) < .03 && fract(p.x * .8) > .45 ? vec3(.7) : vec3(.12, .12, .13), .9);
          if (q.z > 1.95) return mk(vec3(.5), .9);
          if (q.x > .78 && q.x < 1.5 && q.z > .8) return mk(vec3(.46), .9);
          return mk(vec3(.2, .34, .1) * (.9 + .2 * vnoise(p * 9.)), .95);
        }
        if (id < 2.5) return mk(odd ? vec3(.95, .22, .42) : vec3(.72, .69, .63), .9);
        if (id < 3.5) return mk((odd ? vec3(.98, .74, .1) : vec3(.23, .23, .25)) * (.85 + .15 * step(.3, fract(p.y * 9.))), .9);
        if (id < 4.5) return mk(vec3(.82) * (.85 + .15 * step(.16, fract(p.y * 7.))), .7);
        if (id < 5.5) return mk(odd ? vec3(.05, .35, .8) : vec3(.16, .14, .13), .6);
        if (id < 6.5) return M(vec3(.03, .05, .07), .1, 0., .9, vec3(0), 1.);
        if (id < 7.5) return mk(q.y > .42 ? vec3(.1, .24, .07) : vec3(.2, .12, .07), .95);
        return M(vec3(.5, .52, .54), .3, 0., .5, vec3(0), 1.);
      }
      vec3 sky(vec3 rd) { return vec3(.5, .62, .82); }
    `,
    post(b) {
      b.vignette(0.24);
    },
  },
};
