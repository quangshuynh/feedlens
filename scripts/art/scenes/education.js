import { random } from '../engine/board.js';

/** Dusty chalk strokes: a rough line with gaps, drawn from many short dabs. */
function chalk(b, points, { color = '#f4f1e6', width = 5, seed = 1, alpha = 0.9 } = {}) {
  const next = random(seed);
  const { ctx } = b;
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.6);
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      for (let k = 0; k < 3; k++) {
        ctx.globalAlpha = alpha * next() * 0.8;
        const spread = (next() + next() - 1) * width * 0.62;
        const r = 0.5 + next() * width * 0.2;
        ctx.fillRect(
          x0 + (x1 - x0) * t + spread,
          y0 + (y1 - y0) * t + (next() - 0.5) * width * 0.9,
          r,
          r,
        );
      }
    }
  }
  ctx.restore();
}

/** Text rubbed with a noise mask so it reads as chalk. */
function chalkText(b, text, x, y, style, seed = 3) {
  b.layer((l) => {
    l.text(text, x, y, style);
    const next = random(seed);
    l.ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 16000; i++) {
      l.ctx.globalAlpha = next() * 0.75;
      l.ctx.fillRect(next() * 768, next() * 432, 1 + next() * 2, 1);
    }
  });
}

export const education = {
  'education/you-are-here': {
    spp: 420,
    cam: { pos: [0, 1.5, 17], at: [1.2, 0.35, 0], fov: 32, roll: -0.24 },
    look: { exposure: 1.0, sat: 1.05, contrast: 0.08 },
    glsl: `
      #define TMAX 1.
      vec2 map(vec3 p) { return vec2(1e3, 0.); }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) { return mk(vec3(0), 1.); }
      vec3 stars(vec3 d) {
        vec3 c = vec3(0);
        for (int k = 0; k < 2; k++) {
          vec3 g = d * (k == 0 ? 130. : 70.), i = floor(g);
          float h = hash3(i + float(k) * 40.);
          if (h > .985) c += smoothstep(.42, .0, length(fract(g) - .5)) * mix(vec3(.7, .8, 1.2), vec3(1.2, .9, .7), hash3(i + 9.)) * (h - .985) * 130.;
        }
        float band = fbm(d * 3.1 + 5.);
        return c + vec3(.022, .02, .045) * smoothstep(.45, .8, band) * 2.;
      }
      /* Bends each ray around a mass at the origin and picks up the glowing disk it crosses. */
      vec3 sky(vec3 rd) {
        vec3 p = uCam, v = rd, L = vec3(0);
        vec3 h = cross(p, v);
        float h2 = dot(h, h), through = 1.;
        for (int i = 0; i < 420; i++) {
          float r2 = dot(p, p), r = sqrt(r2);
          if (r < 1.) return L;
          if (r > 26. && dot(p, v) > 0.) break;
          float dt = clamp(r * .045, .02, .5);
          v += -1.5 * h2 * p / (r2 * r2 * r) * dt;
          vec3 q = p + v * dt;
          if (p.y * q.y < 0.) {
            vec3 x = mix(p, q, p.y / (p.y - q.y));
            float R = length(x.xz);
            if (R > 2.55 && R < 9.) {
              float a = atan(x.z, x.x), sw = a + 9. / R;
              float band = fbm(vec3(R * 3.4, cos(sw) * 1.4, sin(sw) * 1.4)) * .75 + vnoise(vec3(R * 15., cos(sw) * 2., sin(sw) * 2.)) * .45;
              float heat = pow(2.7 / R, 2.1) * smoothstep(2.55, 2.95, R) * smoothstep(9., 5.4, R);
              vec3 dir = normalize(vec3(-x.z, 0, x.x));
              float boost = pow(1. / (1. - .46 * dot(dir, -normalize(v)) * inversesqrt(R / 2.4)), 3.);
              vec3 col = mix(vec3(1.5, .34, .05), vec3(1.7, 1.15, .7), clamp(heat * boost * .8, 0., 1.));
              float dens = clamp(heat * 2.4 * band * 1.8, 0., 1.);
              L += through * col * heat * band * boost * 5.4;
              through *= 1. - dens * .72;
            }
          }
          p = q;
        }
        return L + through * stars(normalize(v));
      }
    `,
    post(b) {
      b.bloom(20, 0.55, 0.55);
      b.text('YOU ARE HERE', 30, 408, {
        size: 72,
        color: '#fff',
        shadow: { blur: 16, color: 'rgba(0,0,0,.9)' },
      });
      b.arrow([402, 386], [486, 374], [512, 300], { color: '#fff', width: 8, head: 26 });
      b.circle(516, 280, 6, '#5fd0ff');
      b.vignette(0.25);
    },
  },

  'education/bridge-1940': {
    post(b) {
      const { ctx } = b;
      b.fill('#0d3f7a');
      b.fill(
        b.radial(400, 190, 560, [
          [0, 'rgba(70,150,230,.5)'],
          [1, 'rgba(4,24,60,.5)'],
        ]),
      );
      ctx.strokeStyle = 'rgba(190,220,255,.14)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= 768; x += 24) ctx.strokeRect(x, -5, 0, 450);
      for (let y = 0; y <= 432; y += 24) ctx.strokeRect(-5, y, 780, 0);
      const project = (x, y, z) => {
        const [dx, dz] = [x + 40, z + 190];
        const c = Math.cos(0.5);
        const v = Math.sin(0.5);
        const [u, w] = [dx * c - dz * v, dx * v + dz * c];
        const f = 560 / (w + 40);
        return [566 + u * f, 268 - (y - 30) * f];
      };
      const L = 150;
      const wave = (x) => Math.sin(((x + L) / (2 * L)) * Math.PI * 2);
      const twist = (x) => wave(x) * 0.85;
      const deck = (x, side) => {
        const a = twist(x);
        return project(x, 10 + Math.sin(a) * 15 * side, Math.cos(a) * 15 * side);
      };
      const cable = (x, side) =>
        project(x, 24 + 44 * (x / L) ** 2 + Math.sin(twist(x)) * 4 * side, 15 * side);
      const line = (points, color, width) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        points.forEach(([x, y]) => ctx.lineTo(x, y));
        ctx.stroke();
      };
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const xs = Array.from({ length: 61 }, (_, i) => -L + (i / 60) * 2 * L);
      const tower = (x, width) => {
        for (const side of [-1, 1])
          line([project(x, -46, 15 * side), project(x, 72, 15 * side)], '#eaf4ff', width);
        for (const y of [72, 48, 24])
          line([project(x, y, -15), project(x, y, 15)], '#eaf4ff', width * 0.7);
      };
      tower(L, 5);
      for (let i = 0; i < xs.length - 1; i++) {
        const lit = Math.sin(twist(xs[i])) > 0;
        const face = i % 2 ? (lit ? '#ffd640' : '#d99a14') : lit ? '#ffe27a' : '#b87c08';
        b.poly(
          [deck(xs[i], -1), deck(xs[i + 1], -1), deck(xs[i + 1], 1), deck(xs[i], 1)],
          face,
          face,
          1,
        );
      }
      for (const side of [1, -1]) {
        xs.filter((_, i) => i % 2 === 0).forEach((x) =>
          line([cable(x, side), deck(x, side)], 'rgba(234,244,255,.7)', 1.6),
        );
        line(
          xs.map((x) => cable(x, side)),
          '#ffffff',
          4.5,
        );
        line(
          xs.map((x) => deck(x, side)),
          '#ffffff',
          3.5,
        );
      }
      tower(-L, 10);
      const wind = (y, len) =>
        b.arrow([26, y], [26 + len * 0.5, y - 22], [26 + len, y - 4], {
          color: '#ff5a4a',
          width: 9,
          head: 26,
        });
      wind(196, 120);
      wind(250, 150);
      wind(304, 120);
      b.text('IT WASN’T THE WIND', 30, 100, { size: 84, fit: 700, color: '#fff' });
      b.grain(0.03);
    },
  },

  'education/calculus': {
    post(b) {
      const { ctx } = b;
      const next = random(9);
      b.fill('#1f3a30');
      b.layer(
        (l) => {
          for (let i = 0; i < 46; i++) {
            l.ctx.save();
            l.ctx.translate(next() * 768, next() * 432);
            l.ctx.rotate(next() * 0.7 - 0.5);
            l.rect(-160, -14, 320, 28, `rgba(226,236,222,${0.02 + next() * 0.045})`, 14);
            l.ctx.restore();
          }
        },
        { blur: 9 },
      );
      const f = (x) => 392 - 250 * Math.exp(-(((x - 566) / 92) ** 2)) - 26 - (x - 380) * 0.08;
      const bars = 9;
      for (let i = 0; i < bars; i++) {
        const [x0, w] = [410 + i * 34, 34];
        const y = f(x0 + w / 2);
        ctx.save();
        ctx.globalAlpha = 0.34;
        b.rect(x0 + 2, y, w - 4, 372 - y, '#ffd45c');
        ctx.restore();
        chalk(
          b,
          [
            [x0 + 2, 372],
            [x0 + 2, y],
            [x0 + w - 2, y],
            [x0 + w - 2, 372],
          ],
          { color: '#ffe08a', width: 4, seed: i + 20 },
        );
      }
      chalk(
        b,
        [
          [384, 372],
          [744, 372],
        ],
        { width: 6, seed: 2 },
      );
      chalk(
        b,
        [
          [392, 60],
          [392, 390],
        ],
        { width: 6, seed: 3 },
      );
      chalk(
        b,
        Array.from({ length: 70 }, (_, i) => [396 + i * 5, f(396 + i * 5)]),
        { color: '#8fe3ff', width: 9, seed: 5, alpha: 1 },
      );
      chalkText(b, '∫', 26, 268, {
        font: 'playfair',
        size: 262,
        weight: 500,
        italic: true,
        color: '#f4f1e6',
      });
      chalkText(
        b,
        'in 20',
        152,
        170,
        { font: 'marker', size: 88, color: '#f4f1e6', rotate: -0.03 },
        4,
      );
      chalkText(
        b,
        'minutes',
        146,
        262,
        { font: 'marker', size: 58, color: '#ffe08a', rotate: -0.03 },
        6,
      );
      b.vignette(0.4);
      b.grain(0.03);
    },
  },

  'education/two-tides': {
    cam: { pos: [0, 0.5, 8.4], at: [0.55, 0, 0], fov: 32 },
    sun: { dir: [-0.62, 0.35, 0.62], size: 0.02, e: [3.4, 3.3, 3.1] },
    look: { exposure: 1.1, sat: 1.12, contrast: 0.12 },
    glsl: `
      float land(vec3 d) { return fbm(d * 2.1 + vec3(4.2, 1.3, 7.7)); }
      vec3 E(vec3 p) { return p - vec3(-1.15, -.1, 0); }
      vec2 map(vec3 p) {
        vec3 q = E(p);
        float r = length(q);
        vec2 e = vec2(r - 2.2, 3.);
        if (r < 2.5) {
          vec3 d = q / r;
          float l = land(d);
          e = vec2(ell(q, vec3(2.06, 1.33, 1.33)), 3.);
          e = U(e, vec2((r - 1.31 - .13 * smoothstep(.49, .56, l) - .1 * fbm(d * 11.) * smoothstep(.52, .6, l)) * .7, 1.));
        }
        vec3 m = p - vec3(3.05, .72, 0);
        float a = length(m) - .72;
        if (a < .2) {
          a += .02 * fbm(m * 7.);
          // Shallow bowls on a spiral, so they never gather into a face.
          for (int i = 0; i < 16; i++) {
            float f = float(i), z = 1. - (f + .5) / 11., k = sqrt(max(0., 1. - z * z)), t = f * 2.4 + .7;
            float R = .06 + .11 * hash1(f + 3.);
            vec3 c = vec3(cos(t) * k, sin(t) * k, z) * (.72 + R * .62);
            a = smax(a, -(length(m - c) - R), .025);
          }
        }
        return U(e, vec2(a * .8, 2.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id > 2.5) {
          n = normalize(n + (vec3(vnoise(p * 16.), vnoise(p * 16. + 5.), vnoise(p * 16. + 9.)) - .5) * .09);
          return M(vec3(.012, .16, .42), .22, 0., .5, vec3(0), 1.);
        }
        if (id > 1.5) return mk(vec3(.5, .48, .45) * (.35 + .65 * smoothstep(.36, .56, fbm(p * 2.4 + 3.))) * (.75 + .5 * fbm(p * 8.)), .95);
        vec3 d = normalize(E(p));
        if (abs(d.y) > .84 + .1 * vnoise(d * 6.)) return mk(vec3(.9), .8);
        return mk(mix(vec3(.1, .3, .06), vec3(.52, .38, .18), smoothstep(.4, .62, fbm(d * 5.))), .9);
      }
      vec3 sky(vec3 rd) {
        vec3 g = rd * 110.;
        float h = hash3(floor(g));
        return vec3(.006, .009, .022) + step(.988, h) * smoothstep(.4, 0., length(fract(g) - .5)) * vec3(.9, .95, 1.1);
      }
    `,
    post(b) {
      b.bloom(16, 0.25, 0.75);
      b.arrow([108, 44], [40, 66], [34, 142], { color: '#ffe14a', width: 9, head: 28 });
      b.arrow([318, 44], [390, 62], [398, 142], { color: '#ffe14a', width: 9, head: 28 });
      b.text('WHY', 584, 318, { size: 56, color: '#fff', align: 'center' });
      b.text('TWO?', 584, 404, { size: 82, color: '#ffe14a', align: 'center' });
      b.vignette(0.2);
    },
  },

  'education/letra-enye': {
    post(b) {
      const { ctx } = b;
      b.fill('#c8371f');
      b.text('N', 384, 452, {
        font: 'playfair',
        size: 440,
        weight: 900,
        color: '#fbeedd',
        align: 'center',
      });
      ctx.save();
      ctx.translate(384, 84);
      ctx.rotate(-0.1);
      b.text('n', 0, 34, {
        font: 'playfair',
        size: 150,
        weight: 600,
        italic: true,
        color: '#1d0f0a',
        align: 'center',
      });
      ctx.restore();
      b.arrow([600, 156], [606, 78], [470, 66], { color: '#1d0f0a', width: 6, head: 22 });
      b.text('siglo XII', 598, 194, {
        font: 'playfair',
        size: 38,
        weight: 600,
        italic: true,
        color: '#1d0f0a',
        align: 'center',
      });
      b.grain(0.045);
      b.vignette(0.14);
    },
  },

  'education/sixty-seconds': {
    cam: { pos: [0.3, 0.2, 5.4], at: [0, 0, 0], fov: 40, aperture: 0.16, focus: 4.6 },
    lights: [
      { p: [-2.8, 3.6, 3.4], at: [0, 0, 0], w: 2.4, h: 2.4, e: [15, 12, 10.5] },
      { p: [3.4, -1, -5], at: [0, 0, -2], w: 3, h: 3, e: [22, 7, 5] },
    ],
    fog: 0.035,
    fogColor: [0.95, 0.42, 0.36],
    look: { exposure: 1.3, sat: 1.12, contrast: 0.12 },
    glsl: `
      #define STEPK .75
      #define STEPS 190
      float disc(vec3 q, float R) {
        float r = length(q.xz) / R;
        float h = (.13 + .42 * r * r - .4 * r * r * r * r) * R * .62;
        return max(abs(q.y) - h, (r - .97) * R) * .72;
      }
      float cells(vec3 p, out float seed) {
        const float S = 1.75;
        vec3 c = floor(p / S - .5);
        float best = .55;
        seed = 0.;
        for (int i = 0; i < 8; i++) {
          vec3 g = c + vec3(i & 1, (i >> 1) & 1, i >> 2);
          float h = hash3(g + 50.);
          vec3 o = (g + .5 + .5 * (vec3(hash3(g), hash3(g + 7.), hash3(g + 13.)) - .5)) * S;
          if (h < .2 || length(o - uCam) < 2.7) continue;
          vec3 q = p - o;
          float R = .56;
          if (length(q) - R > best) continue;
          q.xy = rot(h * 9.) * q.xy; q.yz = rot(h * 23.) * q.yz;
          float d = disc(q, R) - .03;
          if (d < best) { best = d; seed = h; }
        }
        return best;
      }
      vec2 map(vec3 p) {
        float s, d = cells(p, s);
        float wall = 5.2 - length(p.xy * vec2(.72, 1.)) + .5 * fbm(p * .7);
        return U(vec2(d, 1. + s * .5), vec2(wall * .7, 2.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id > 1.9) return M(vec3(.42, .035, .035) * (.6 + .6 * fbm(p * 1.5)), .5, 0., .2, vec3(0), 1.);
        n = normalize(n + (vnoise(p * 15.) - .5) * .05);
        return M(mix(vec3(.6, .012, .016), vec3(.78, .05, .03), id - 1.), .36, 0., .5, vec3(0), 1.);
      }
      vec3 sky(vec3 rd) { return vec3(.12, .02, .02); }
    `,
    post(b) {
      b.bloom(18, 0.3, 0.7);
      b.text('60 SEC', 384, 290, {
        size: 210,
        color: '#fff',
        align: 'center',
        shadow: { blur: 34, color: 'rgba(50,0,0,.6)' },
      });
      b.vignette(0.35);
    },
  },

  'education/one-sided': {
    cam: { pos: [0, 3.3, 5.6], at: [0.02, 0.86, 0], fov: 26.5, aperture: 0.02 },
    lights: [
      { p: [-3.6, 5.6, 3.2], at: [0, 0.6, 0], w: 2.8, h: 2.8, e: [17, 16.5, 15.5] },
      { p: [4.4, 2.6, -2.6], at: [0, 0.8, 0], w: 1.4, h: 3, e: [15, 14, 13] },
    ],
    look: { exposure: 1.08, sat: 1.15, contrast: 0.06 },
    glsl: `
      #define STEPK .55
      #define STEPS 200
      const float R = 1.42, W = .66, TURN = 2.35;
      vec3 band(vec3 p) { return p - vec3(0, .98, 0); }
      vec3 local(vec3 q) {
        float a = atan(q.z, q.x);
        return vec3(rot(-(a * .5 + TURN)) * vec2(length(q.xz) - R, q.y), a);
      }
      vec3 carP(vec3 q) {
        const float A = 2.02;
        vec3 l = vec3(rot(-(A * .5 + TURN)) * vec2(dot(q.xz, vec2(cos(A), sin(A))) - R, q.y), dot(q.xz, vec2(-sin(A), cos(A))));
        return vec3(l.z, -l.x - .045, l.y);
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y + .42, 1.);
        vec3 q = band(p);
        d = U(d, vec2(rbox2(local(q).xy, vec2(.045, W), .04), 2.));
        vec3 c = carP(q);
        if (length(c) < .7) {
          float body = smin(rbox(c - vec3(0, .12, 0), vec3(.29, .065, .14), .05), rbox(c - vec3(-.03, .2, 0), vec3(.15, .08, .115), .05), .05);
          d = U(d, vec2(body, 3.));
          d = U(d, vec2(rcyl(vec3(abs(c.x) - .17, abs(c.z) - .13, c.y - .065), .066, .03, .012), 4.));
        } else d = U(d, vec2(length(c) - .5, 3.));
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(vec3(.95, .66, .1), .9);
        if (id > 3.5) return mk(vec3(.02), .6);
        if (id > 2.5) { vec3 c = carP(band(p)); return paint(c.y > .19 && c.y < .245 ? vec3(.02, .03, .04) : vec3(.86, .05, .04), .4); }
        vec3 l = local(band(p));
        float s = fract(l.z / (2. * PI) * 15. + .2), v = abs(l.y);
        float mark = max(step(v, .032) * step(.45, s), step(abs(v - .52), .022));
        return M(mix(vec3(.045, .05, .065), vec3(.92), mark), .6, 0., .06, vec3(0), 1.);
      }
      vec3 sky(vec3 rd) { return vec3(.6, .56, .46); }
    `,
    post(b) {
      b.vignette(0.16);
    },
  },

  'education/roman-concrete': {
    spp: 2600,
    cam: { pos: [2.4, 1.5, 7.7], at: [-0.35, 7.1, 0], fov: 66, aperture: 0 },
    fog: 0.03,
    fogColor: [0.98, 0.95, 0.9],
    sun: { dir: [0.42, 0.86, 0.12], size: 0.012, e: [52, 43, 30] },
    look: { exposure: 1.35, sat: 1.05, contrast: 0.14 },
    glsl: `
      #define TMAX 40.
      const float R = 9.4;
      float shellOf(vec3 p) {
        float r = length(p.xz);
        if (p.y < 5.) return max(R - r, r - R - .8);
        vec3 q = p - vec3(0, 5., 0);
        float l = length(q), lat = asin(clamp(q.y / l, 0., 1.)), rows = lat * 4.3;
        float cut = 0.;
        if (l > R - 1. && rows > .1 && rows < 5.) {
          const float N = 28.;
          float w = PI * cos(lat) / N * R, a = atan(p.z, p.x) / (2. * PI) * N;
          vec2 c = abs(vec2(fract(a), fract(rows)) - .5) * vec2(2. * w, R / 4.3);
          for (int i = 0; i < 3; i++) {
            float in_ = .1 + .13 * float(i);
            cut += .15 * smoothstep(.03, .0, max(c.x - w + in_ * 1.4, c.y - R / 8.6 + in_));
          }
        }
        return max(max(R + cut - l, l - R - .8), 1.8 - r);
      }
      vec2 map(vec3 p) {
        float r = length(p.xz);
        float shell = shellOf(p);
        vec2 d = vec2(p.y, 1.);
        d = U(d, vec2(shell * .7, 2.));
        float id;
        vec3 c = polar(p, 16., id);
        d = U(d, vec2(rcyl(c - vec3(8.75, 2.1, 0), .3, 2.1, .04) + .012 * sin(atan(c.z, c.x - 8.75) * 18.), 3.));
        d = U(d, vec2(rbox(c - vec3(8.75, 4.2, 0), vec3(.42, .16, .42), .04), 3.));
        d = U(d, vec2(rbox(c - vec3(8.75, .12, 0), vec3(.42, .12, .42), .04), 3.));
        float ring_ = max(abs(p.y - 4.72) - .3, 8.55 - r);
        ring_ = min(ring_, max(abs(p.y - 5.02) - .08, 8.35 - r));
        return U(d, vec2(ring_, 3.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) {
          vec2 g = p.xz / 1.5, f = abs(fract(g) - .5);
          float k = mod(floor(g.x) + floor(g.y), 2.);
          vec3 c = mix(vec3(.5, .42, .32), vec3(.34, .2, .14), k);
          return M(c * (.7 + .5 * fbm(p * 2.)), .22, 0., .3, vec3(0), 1.);
        }
        if (id < 2.5) return mk(vec3(.52, .46, .38) * (.6 + .6 * fbm(p * 1.4)), .95);
        return mk(vec3(.6, .53, .44) * (.7 + .5 * fbm(p * 2.)), .8);
      }
      vec3 sky(vec3 rd) { return vec3(1.4, 1.9, 2.6); }
    `,
    post(b) {
      b.bloom(26, 0.5, 0.7);
      b.text('2,000 YEARS', 384, 392, {
        size: 92,
        color: '#fff2d6',
        align: 'center',
        shadow: { blur: 22, color: 'rgba(20,8,0,.8)' },
      });
      b.vignette(0.35);
      b.grain(0.02);
    },
  },
};
