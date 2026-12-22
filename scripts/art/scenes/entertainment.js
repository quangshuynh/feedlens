import { FIGURES } from '../engine/shapes.js';

const playingCard = Object.assign(
  (ctx, w, h) => {
    // Left half: the ace. Right half: the patterned back.
    const half = w / 2;
    ctx.fillStyle = '#fbf8f0';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#111318';
    const spade = (x, y, s, flip) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, flip ? -s : s);
      ctx.fill(
        new Path2D(
          'M0 -50 C10 -26 46 -8 46 18 C46 42 16 46 6 26 C6 40 12 48 20 54 L-20 54 C-12 48 -6 40 -6 26 C-16 46 -46 42 -46 18 C-46 -8 -10 -26 0 -50 Z',
        ),
      );
      ctx.restore();
    };
    spade(half / 2, h / 2, 2.6);
    ctx.font = '700 104px "Playfair Display"';
    ctx.textAlign = 'center';
    ctx.fillText('A', 62, 106);
    spade(62, 158, 0.62);
    ctx.save();
    ctx.translate(half, h);
    ctx.rotate(Math.PI);
    ctx.fillText('A', 62, 106);
    spade(62, 158, 0.62);
    ctx.restore();
    ctx.fillStyle = '#b3122a';
    ctx.fillRect(half + 26, 26, half - 52, h - 52);
    ctx.strokeStyle = '#f6d9c4';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = -20; i < 40; i++) {
      ctx.moveTo(half + i * 34, 0);
      ctx.lineTo(half + i * 34 + h, h);
      ctx.moveTo(half + i * 34 + h, 0);
      ctx.lineTo(half + i * 34, h);
    }
    ctx.save();
    ctx.clip(new Path2D(`M${half + 40} 40 H${w - 40} V${h - 40} H${half + 40} Z`));
    ctx.stroke();
    ctx.restore();
  },
  { size: [1024, 720] },
);

const BURGER = /* glsl */ `
  float wavy(vec3 p, float r, float amp, float seed) {
    float a = atan(p.z, p.x), l = length(p.xz);
    float y = p.y - amp * sin(a * 9. + seed) * smoothstep(r * .55, r, l) - amp * .5 * sin(a * 17. + seed * 2.) * smoothstep(r * .7, r, l);
    return max(abs(y) - .018, l - r - .05 * sin(a * 5. + seed)) * .55;
  }
  vec2 burger(vec3 p, float fancy) {
    vec2 d = vec2(rcyl(p - vec3(0, .17, 0), 1.02, .15, .13), 1.);
    d = U(d, vec2(rcyl(p - vec3(0, .43, 0), 1.05, .12, .08) - .03 * (fbm(p * 7.) - .4), 2.));
    vec3 c = p - vec3(0, .575, 0);
    float over = max(abs(c.x), abs(c.z)) - .84;
    c.y += .32 * smoothstep(-.02, .3, over) * smoothstep(1.02, 1.12, length(c.xz));
    d = U(d, vec2((rbox(c, vec3(.92, .024, .92), .02)) * .6, 3.));
    float top = .62;
    if (fancy > .5) {
      d = U(d, vec2(rcyl(p - vec3(0, .74, 0), 1.03, .12, .08) - .03 * (fbm(p * 7. + 4.) - .4), 2.));
      vec3 e = p - vec3(0, .885, 0);
      e.xz = rot(.7) * e.xz;
      float o2 = max(abs(e.x), abs(e.z)) - .84;
      e.y += .3 * smoothstep(-.02, .3, o2) * smoothstep(1.02, 1.12, length(e.xz));
      d = U(d, vec2(rbox(e, vec3(.92, .024, .92), .02) * .6, 3.));
      top = .93;
    }
    for (int i = 0; i < 3; i++) {
      float a = float(i) * 2.094 + .5;
      d = U(d, vec2(rcyl(p - vec3(cos(a) * .5, top + .05, sin(a) * .5), .5, .045, .03), 4.));
    }
    d = U(d, vec2(wavy(p - vec3(0, top + .14, 0), 1.16, .07, fancy * 2.), 5.));
    vec3 b = p - vec3(0, top + .2, 0);
    float bun = smax(ell(b, vec3(1.07, .7, 1.07)), -b.y, .1);
    return U(d, vec2(bun, 6.));
  }
  float sesame(vec3 p) {
    float s = 0.;
    vec3 n = normalize(p);
    vec2 g = vec2(atan(n.z, n.x) * 3.2, n.y * 7.);
    vec2 c = floor(g), f = fract(g) - .5;
    f += (vec2(hash2(c), hash2(c + 5.)) - .5) * .5;
    return step(.25, n.y) * step(hash2(c + 9.), .72) * smoothstep(.2, .15, length(f * vec2(1., 1.9)));
  }
  M burgerMat(float id, vec3 p, float fancy, float top) {
    if (id < 1.5) return mk(mix(vec3(.78, .5, .2), vec3(.62, .3, .09), smoothstep(.2, .05, abs(p.y - .17))), .7);
    if (id < 2.5) return M(vec3(.13, .05, .022) * (.5 + 1. * fbm(p * 9.)), .5, 0., .3, vec3(0), 1.);
    if (id < 3.5) return M(vec3(.98, .56, .05), .35, 0., .2, vec3(0), 1.);
    if (id < 4.5) return M(vec3(.78, .07, .03), .22, 0., .4, vec3(0), 1.);
    if (id < 5.5) return M(vec3(.26, .52, .06) * (.7 + .6 * vnoise(p * 11.)), .5, 0., .15, vec3(0), 1.);
    float s = sesame(p - vec3(0, top + .2, 0));
    vec3 crust = mix(vec3(.68, .3, .07), vec3(.5, .17, .03), smoothstep(.2, .8, p.y - top - .2));
    return M(mix(crust, vec3(.95, .85, .62), s), .3, 0., .35, vec3(0), 1.);
  }
`;

/** Big, loud, high-key thumbnails: challenges, food, tricks and film nights. */
export const entertainment = {
  'entertainment/big-red-button': {
    cam: { pos: [0.2, 2.5, 6.4], at: [0.15, 1.0, 0], fov: 34, aperture: 0.03, shift: [0, 0.05] },
    lights: [
      { p: [-3.4, 6, 3.4], at: [0, 0.8, 0], w: 2.6, h: 2.6, e: [17, 16, 15] },
      { p: [5, 3.2, -2.4], at: [0, 1, 0], w: 1.2, h: 4, e: [8, 14, 26] },
      { p: [-5, 2.6, -3], at: [0, 1, 0], w: 1.2, h: 4, e: [8, 14, 26] },
    ],
    look: { exposure: 1.05, sat: 1.12 },
    glsl: `
      vec2 map(vec3 p) {
        vec2 r = vec2(p.y, 1.);
        r = U(r, vec2(rcyl(p - vec3(0, .32, 0), 2.05, .32, .08), 2.));
        r = U(r, vec2(rcyl(p - vec3(0, .72, 0), 1.62, .1, .05), 3.));
        float dome = smax(ell(p - vec3(0, .82, 0), vec3(1.42, 1.02, 1.42)), .8 - p.y, .06);
        return U(r, vec2(dome, 4.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(vec3(.02, .05, .16), .35);
        if (id < 2.5) {
          float a = atan(p.z, p.x) * 10. / PI + p.y * 1.4;
          vec3 c = fract(a * .5) < .5 ? vec3(.9, .55, .02) : vec3(.015);
          return mk(p.y > .62 ? vec3(.02) : c, .35);
        }
        if (id < 3.5) return metal(vec3(.75), .22);
        return paint(vec3(.78, .012, .012), .35);
      }
      vec3 sky(vec3 rd) { return mix(vec3(.02, .05, .15), vec3(.05, .16, .5), smoothstep(-.1, .6, rd.y)); }
    `,
    post(b) {
      b.bloom(18, 0.35, 0.7);
      b.text('$100,000', 384, 111, {
        size: 104,
        align: 'center',
        color: '#ffe11a',
        stroke: '#0a0a12',
        strokeWidth: 16,
        extrude: { y: 7, color: '#0a0a12' },
      });
      b.vignette(0.35);
    },
  },

  'entertainment/block-tower': {
    cam: {
      pos: [2.7, 0.75, 4.6],
      at: [-0.15, 3.15, 0],
      fov: 58,
      aperture: 0.015,
      focus: 5.4,
      shift: [-0.3, 0],
    },
    lights: [
      { p: [-4, 6, 4], at: [0, 3, 0], w: 3, h: 3, e: [22, 21, 19] },
      { p: [5, 5, -2], at: [0, 3, 0], w: 1.4, h: 5, e: [16, 14, 12] },
      { p: [2, 1, 6], at: [0, 1.6, 0], w: 3, h: 2, e: [3, 3, 3] },
    ],
    look: { exposure: 1.08, sat: 1.12, contrast: 0.08 },
    glsl: `
      const float H = .3;
      vec2 lean(float k) {
        float t = max(k - 3., 0.);
        return vec2(.0011 * t * t, .0) + (vec2(hash1(k + 3.), hash1(k + 77.)) - .5) * .05;
      }
      float layer_(vec3 p, float k) {
        if (k < 0. || k > 27.) return 9.;
        vec3 q = p - vec3(0, (k + .5) * H, 0);
        q.xz -= lean(k);
        q.xz = rot((hash1(k + 9.) - .5) * .12 + (mod(k, 2.) > .5 ? PI * .5 : 0.)) * q.xz;
        float d = 9.;
        for (int i = -1; i <= 1; i++) {
          float h = hash2(vec2(k, float(i) + 5.));
          if (k > 2. && k < 26. && (h > .8 && (i != 0 || h > .93))) continue;
          vec3 b = q - vec3(float(i) * .335, 0, (h > .62 && k > 3. ? .16 : 0.) + (h - .5) * .05);
          d = min(d, rbox(b, vec3(.16, H * .485, .5), .018));
        }
        return d;
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        float bound = box(p - vec3(.35, 4.2, 0), vec3(1.3, 4.4, .9));
        if (bound > .4) return U(d, vec2(bound, 2.));
        float k = floor(p.y / H);
        for (int i = -1; i <= 1; i++) d = U(d, vec2(layer_(p, k + float(i)), 2.));
        vec3 f = p - vec3(1.35, .16, 1.1);
        return U(d, vec2(rbox(f, vec3(.5, .145, .16), .018), 2.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return M(vec3(.02, .2, .58), .5, 0., .04, vec3(0), 1.);
        float k = floor(p.y / H), h = hash2(vec2(k, floor((mod(k, 2.) > .5 ? p.z : p.x) / .335 + .5)));
        vec3 q = mod(k, 2.) > .5 ? p : p.zyx;
        return mk(wood(q + h * 7., vec3(.52, .3, .13), vec3(.84, .6, .33)) * (.8 + .32 * h), .6);
      }
      vec3 sky(vec3 rd) { return mix(vec3(.04, .3, .8), vec3(.02, .16, .5), smoothstep(-.1, .9, rd.y)); }
    `,
    post(b) {
      b.lines(['DON’T', 'BREATHE'], 28, 300, {
        size: 112,
        leading: 0.96,
        color: '#fff',
        stroke: '#07183d',
        strokeWidth: 16,
      });
      b.vignette(0.22);
    },
  },

  'entertainment/one-card': {
    cam: { pos: [0, 0.3, 6.4], at: [0, 0.1, 0], fov: 34, aperture: 0.07, focus: 4.7 },
    tex: [playingCard],
    lights: [
      { p: [-3.6, 4.2, 3.4], at: [0, 0, 0], w: 1.8, h: 1.8, e: [34, 32, 28] },
      { p: [3.8, 1.6, -2.4], at: [0, 0, 0], w: 0.9, h: 3.4, e: [32, 18, 44] },
      { p: [-4.4, -0.6, -2], at: [0, 0, 0], w: 0.9, h: 3, e: [8, 14, 32] },
    ],
    look: { exposure: 1.1, sat: 1.12, contrast: 0.12 },
    glsl: `
      const int CARDS = 13;
      vec3 place(vec3 p, int i) {
        if (i == 0) {
          p -= vec3(1.15, .2, 1.55);
          p.xz = rot(.28) * p.xz; p.xy = rot(.2) * p.xy;
          return p;
        }
        float t = float(i) / float(CARDS - 1), a = mix(-.6, 2.6, t);
        p -= vec3(-3.3 + 5.4 * t, -1.5 + 2.5 * sin(t * 2.7), -.4 - 1.1 * sin(t * 3.14));
        p.xy = rot(-.75 + t * 1.5) * p.xy;
        p.xz = rot(.9 + a * .5) * p.xz;
        p.yz = rot(.35 * sin(t * 9.)) * p.yz;
        return p;
      }
      float card(vec3 q) {
        q.z += .07 * q.y * q.y;
        return ext(rbox2(q.xy, vec2(.63, .88), .07), q.z, .006) - .003;
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.z + 4., 1.);
        for (int i = 0; i < CARDS; i++) {
          vec3 q = place(p, i);
          float b = length(q) - 1.12;
          d = U(d, vec2(b > .3 ? b : card(q) * .9, 10. + float(i)));
        }
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(vec3(.03, .014, .06), .95);
        vec3 q = place(p, int(id - 9.5));
        q.z += .07 * q.y * q.y;
        bool front = id < 10.5 ? q.z > 0. : q.z < 0. && mod(id, 3.) < .5;
        vec2 uv = q.xy / vec2(1.26, 1.76) + .5;
        if (!front) uv.x = 1. - uv.x;
        return M(tex0(vec2(uv.x * .5 + (front ? 0. : .5), uv.y)), .3, 0., .3, vec3(0), 1.);
      }
      vec3 sky(vec3 rd) { return vec3(.02, .012, .04); }
    `,
    post(b) {
      b.bloom(16, 0.35, 0.75);
      b.vignette(0.38);
      b.grain(0.014);
    },
  },

  'entertainment/worlds-hottest': {
    cam: { pos: [0.1, 0.75, 5.2], at: [0, 0.42, 0], fov: 33, aperture: 0.03 },
    lights: [
      { p: [-3, 3.8, 2.8], at: [0, 0.2, 0], w: 1.2, h: 2.2, e: [30, 28, 25] },
      { p: [3.4, 1.6, 1.4], at: [0, 0.2, 0], w: 0.7, h: 2.6, e: [30, 13, 3] },
      { p: [0, 2.6, -3], at: [0, 0.2, 0], w: 5, h: 1.4, e: [26, 9, 1.6] },
    ],
    look: { exposure: 1.1, sat: 1.12, contrast: 0.1 },
    glsl: `
      float pepper(vec3 p) {
        p.y -= .42 - .085 * p.x * p.x + .02 * p.x * p.x * p.x;
        float t = clamp((p.x + 1.45) / 3.1, 0., 1.);
        float r = .5 * pow(1. - t, .62) * smoothstep(-.12, .14, t) + .02;
        r *= 1. + .13 * sin(atan(p.z, p.y) * 3. + p.x * 1.6) + .16 * (fbm(p * 2.4) - .5);
        float d = length(vec3(max(abs(p.x - .1) - 1.55, 0.), p.y, p.z)) - r;
        return d * .55;
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y + .1 - .02 * vnoise(p * 7.), 1.);
        vec3 q = p;
        q.xz = rot(-.24) * q.xz;
        d = U(d, vec2(pepper(q), 2.));
        vec3 s = q - vec3(-1.45, .25, 0);
        float cap = smin(ell(s - vec3(.02, .0, 0), vec3(.17, .4, .4)), seg(s, vec3(-.1, .02, 0), vec3(-.55, .34, .02), .085), .16);
        cap = smin(cap, seg(s, vec3(-.55, .34, .02), vec3(-.92, .82, .06), .07), .08);
        return U(d, vec2(cap * .8, 3.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return M(vec3(.02, .018, .017), .22, 0., .3, vec3(0), 1.);
        if (id < 2.5) {
          n = normalize(n + (vnoise(p * 19.) - .5) * .12);
          return M(vec3(.78, .016, .008) * (.8 + .4 * vnoise(p * 3.)), .22, 0., .75, vec3(0), 1.);
        }
        return M(vec3(.12, .3, .04) * (.7 + .5 * vnoise(p * 14.)), .45, 0., .15, vec3(0), 1.);
      }
      vec3 sky(vec3 rd) {
        vec2 u = rd.xy / max(-rd.z, .2) * vec2(2.3, 1.75) + vec2(0, .35);
        vec3 q = vec3(u.x * 1.6, u.y * .85 - 2., 2.);
        float w = fbm(q + vec3(fbm(q * 2.) * .9, 0, 0));
        float ridge = 1. - abs(2. * fbm(vec3(u.x * 3. + w * 2., u.y * 1.3 - w, 5.)) - 1.);
        float f = clamp(w * 1.5 + ridge * .65 - u.y * .62 - .42, 0., 1.);
        return mix(vec3(.02, .003, .002), vec3(1.6, .3, .02), smoothstep(.12, .5, f)) + vec3(1.4, 1.1, .25) * smoothstep(.45, .95, f);
      }
    `,
    post(b) {
      b.bloom(20, 0.4, 0.65);
      b.text('2,700,000 SHU', 384, 106, {
        size: 100,
        align: 'center',
        color: '#fff',
        stroke: '#230400',
        strokeWidth: 17,
      });
      b.vignette(0.3);
    },
  },

  'entertainment/open-mic': {
    cam: {
      pos: [-0.5, 1.72, 4.2],
      at: [0.1, 1.72, 0],
      fov: 32,
      aperture: 0.05,
      focus: 4.1,
      shift: [-0.92, 0],
    },
    lights: [
      {
        p: [-2.2, 4.4, 3.6],
        at: [0.4, 1.7, -2],
        w: 0.5,
        h: 0.5,
        e: [560, 480, 360],
        cone: 24,
        soft: 0.8,
      },
      { p: [-2.6, 2.7, 2.2], at: [0, 1.9, 0], w: 0.9, h: 2.4, e: [15, 14, 12.5] },
      { p: [1.9, 1.3, 2.9], at: [0, 1.9, 0], w: 0.5, h: 2.2, e: [9, 6.6, 5] },
      { p: [2.6, 2.6, -0.7], at: [0, 1.9, 0], w: 0.6, h: 2, e: [40, 15, 7] },
    ],
    look: { exposure: 1.1, sat: 1.08, contrast: 0.14 },
    glsl: `
      vec2 mic(vec3 p) {
        p.yz = rot(-.2) * p.yz; p.xz = rot(.42) * p.xz;
        vec3 q = p - vec3(0, 2.0, 0);
        float body = ell(q, vec3(.36, .56, .29));
        body = smax(body, abs(q.y) - .5, .1);
        float ribs = .03 * smoothstep(.25, .05, abs(fract(q.x * 9.) - .5)) * step(abs(q.x), .29);
        float slots = step(.1, abs(q.y - .02)) * step(abs(q.y), .43);
        vec2 d = vec2((body + ribs * slots) * .75, 2.);
        d = U(d, vec2(max(body - .022, abs(q.y - .02) - .055), 3.));
        d = U(d, vec2(max(body - .026, abs(q.x) - .026), 3.));
        d = U(d, vec2(rcyl(q - vec3(0, -.58, 0), .1, .1, .02), 3.));
        d = U(d, vec2(rbox(q - vec3(0, -.72, -.04), vec3(.055, .1, .13), .03), 3.));
        return d;
      }
      vec2 map(vec3 p) {
        vec2 f = vec2(p.x / .62 + .5 * mod(floor((p.y + 9.) / .21), 2.), (p.y + 9.) / .21);
        vec2 b = abs(fract(f) - .5) * vec2(.62, .21);
        float brick = smoothstep(.0, .022, min(.31 - b.x, .105 - b.y)) * .03;
        vec2 d = vec2((p.z + 2.1 - brick - .012 * fbm(p * 9.)) * .8, 1.);
        vec2 m = mic(p);
        d = U(d, m);
        return U(d, vec2(seg(p, vec3(0, 1.3, .16), vec3(0, -.4, .16), .034), 4.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) {
          vec2 f = vec2(p.x / .62 + .5 * mod(floor((p.y + 9.) / .21), 2.), (p.y + 9.) / .21);
          vec2 b = abs(fract(f) - .5) * vec2(.62, .21);
          float mortar = step(min(.31 - b.x, .105 - b.y), .012);
          vec3 c = mix(vec3(.34, .1, .06), vec3(.2, .055, .04), hash2(floor(f))) * (.75 + .5 * fbm(p * 8.));
          return mk(mix(c, vec3(.24, .2, .17), mortar), .95);
        }
        if (id < 2.5) return metal(vec3(.82, .82, .84), .14);
        if (id < 3.5) return metal(vec3(.9, .88, .84), .1);
        return metal(vec3(.3), .3);
      }
      vec3 sky(vec3 rd) { return vec3(.05, .035, .03); }
    `,
    post(b) {
      b.bloom(16, 0.35, 0.72);
      b.lines(['I', 'BOMBED'], 34, 190, {
        size: 150,
        leading: 0.96,
        color: '#fff',
        shadow: { blur: 22, color: 'rgba(0,0,0,.65)' },
      });
      b.vignette(0.45);
      b.grain(0.02);
    },
  },

  'entertainment/one-shot': {
    cam: {
      pos: [0.5, 21, 5.4],
      at: [0.25, 0, 0.3],
      fov: 34,
      aperture: 0.14,
      focus: 17.5,
      shift: [-0.62, 0],
    },
    sun: { dir: [-0.5, 0.62, 0.36], size: 0.014, e: [3.5, 3.1, 2.6] },
    look: { exposure: 1.02, sat: 1.15, contrast: 0.1 },
    glsl: `
      ${FIGURES}
      vec3 ballP(vec3 p) { return p - vec3(-1.95, 13.2, 4.15); }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        vec3 h = p - vec3(1.6, 0, -2.2);
        d = U(d, vec2(rbox(h - vec3(0, 3.6, -.68), vec3(.95, .58, .035), .02), 2.));
        d = U(d, vec2(torus(h - vec3(0, 3.15, 0), .42, .028), 3.));
        float r = .42 - .16 * smoothstep(3.15, 2.5, h.y);
        float net = max(abs(length(h.xz) - r) - .008, abs(h.y - 2.82) - .33);
        float a = atan(h.z, h.x) * 6. / PI;
        net = max(net, min(abs(fract(a + h.y * 3.) - .5), abs(fract(a - h.y * 3.) - .5)) * .2 - .01);
        d = U(d, vec2(net * .7, 4.));
        d = U(d, vec2(min(seg(h, vec3(0, 3.5, -.8), vec3(0, 3.3, -1.7), .07), seg(h, vec3(0, 3.3, -1.7), vec3(0, 0, -1.7), .1)), 5.));
        for (int i = 0; i < 2; i++) {
          vec3 q = p - (i == 0 ? vec3(3.9, 0, .2) : vec3(4.7, 0, -.5));
          float b = length(q - vec3(0, .9, 0));
          if (b < 1.6) {
            q.xz = rot(i == 0 ? 2.2 : 2.8) * q.xz;
            float s = standing(q, .06);
            s = min(s, min(seg(q, vec3(.2, 1.42, 0), vec3(.42, 1.95, .1), .05), seg(q, vec3(-.2, 1.42, 0), vec3(-.42, 1.95, .1), .05)));
            d = U(d, vec2(s, 7. + float(i)));
          } else d = U(d, vec2(b - 1.4, 7.));
        }
        vec3 b = ballP(p);
        float s = length(b) - 1.12;
        if (s < .1) {
          b.xy = rot(.5) * b.xy; b.yz = rot(.7) * b.yz;
          float seam = min(min(abs(b.x), abs(b.y)), abs(length(b.xz - vec2(0, 1.35)) - .98));
          seam = min(seam, abs(length(b.xz + vec2(0, 1.35)) - .98));
          s += .022 * smoothstep(.03, .01, seam);
        }
        return U(d, vec2(s, 6.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) {
          vec3 c = vec3(.05, .3, .36);
          vec2 q = p.xz - vec2(1.6, -3.);
          float line = min(abs(box2(q - vec2(0, 1.7), vec2(1.35, 1.9))), max(abs(length(q - vec2(0, 3.6)) - 1.35), 3.6 - q.y));
          line = min(line, max(abs(length(q - vec2(0, .8)) - 4.7), .8 - q.y));
          line = min(line, abs(q.y + .35));
          if (max(abs(q.x) - 1.35, abs(q.y - 1.7) - 1.9) < 0.) c = vec3(.82, .3, .07);
          c = mix(c, vec3(.92), smoothstep(.055, .04, line));
          return mk(c * (.86 + .24 * fbm(p * 3.)), .85);
        }
        if (id < 2.5) return mk(max(abs(p.x - 1.6) - .3, abs(p.y - 3.5) - .22) < 0. && max(abs(p.x - 1.6) - .25, abs(p.y - 3.5) - .17) > 0. ? vec3(.8, .06, .03) : vec3(.85), .3);
        if (id < 3.5) return mk(vec3(.95, .2, .02), .4);
        if (id < 4.5) return mk(vec3(.9), .8);
        if (id < 5.5) return mk(vec3(.08), .5);
        if (id < 6.5) {
          vec3 b = ballP(p);
          float s = length(b);
          return mk(s < 1.113 ? vec3(.015) : vec3(.85, .27, .045) * (.8 + .3 * vnoise(p * 34.)), .55);
        }
        if (p.y > 1.8 && p.y < 1.9) return mk(vec3(.05, .03, .02), .9);
        if (p.y > 1. && p.y < 1.5) return mk(id < 7.5 ? vec3(.95, .85, .15) : vec3(.9), .8);
        return mk(p.y > .5 && p.y < 1. ? vec3(.05, .07, .15) : vec3(.45, .28, .19), .8);
      }
      vec3 sky(vec3 rd) { return vec3(.5, .6, .78); }
    `,
    post(b) {
      const { ctx } = b;
      ctx.save();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.setLineDash([2, 17]);
      ctx.beginPath();
      ctx.moveTo(402, 236);
      ctx.quadraticCurveTo(470, 60, 556, 96);
      ctx.stroke();
      ctx.restore();
      b.text('DAY 11', 28, 124, { size: 112, color: '#fff', stroke: '#0b1d24', strokeWidth: 16 });
      b.vignette(0.24);
    },
  },

  'entertainment/blind-burger': {
    cam: { pos: [0, 1.6, 6.4], at: [0, 1.02, 0], fov: 32, aperture: 0.02 },
    lights: [
      { p: [-3.8, 4.6, 3.2], at: [0, 0.7, 0], w: 2.4, h: 2.4, e: [22, 21, 19] },
      { p: [4.6, 3, -1.4], at: [0, 0.7, 0], w: 1, h: 3, e: [18, 16, 14] },
      { p: [-4.6, 2, -2], at: [0, 0.7, 0], w: 1, h: 3, e: [14, 13, 12] },
    ],
    look: { exposure: 1.08, sat: 1.15, contrast: 0.08 },
    glsl: `
      ${BURGER}
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        d = U(d, vec2(p.z + 2.4, 2.));
        vec3 a = p - vec3(-1.62, .02, 0), b = p - vec3(1.62, .13, 0);
        float ba = box(a - vec3(0, .7, 0), vec3(1.3, .8, 1.3)), bb = box(b - vec3(0, .85, 0), vec3(1.3, .95, 1.3));
        if (ba < .2) { vec2 q = burger(a / .95, 0.) * vec2(.95, 1); d = U(d, vec2(q.x, q.y + 10.)); } else d = U(d, vec2(ba, 11.));
        if (bb < .2) { vec2 q = burger(b, 1.); d = U(d, vec2(q.x, q.y + 20.)); } else d = U(d, vec2(bb, 21.));
        d = U(d, vec2(rcyl(p - vec3(1.62, .06, 0), 1.42, .06, .03), 3.));
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 2.5) return mk(p.x < 0. ? vec3(.86, .1, .07) : vec3(.03, .035, .05), id < 1.5 ? .5 : .95);
        if (id < 3.5) return M(vec3(.015), .12, 0., .8, vec3(0), 1.);
        if (id < 18.) return burgerMat(id - 10., (p - vec3(-1.62, .02, 0)) / .95, 0., .62);
        if (id > 25.5) {
          M m = burgerMat(6., p - vec3(1.62, .13, 0), 1., .93);
          vec3 q = p - vec3(1.62, 0, 0);
          if (p.y > 1.4 + .3 * (fbm(q * 3.1) - .5) + .12 * (vnoise(q * 15.) - .5)) {
            n = normalize(n + (vec3(vnoise(q * 13.), vnoise(q * 13. + 4.), vnoise(q * 13. + 9.)) - .5) * .35);
            return M(vec3(1., .66, .16), .3, .55, .25, vec3(0), 1.);
          }
          return m;
        }
        return burgerMat(id - 20., p - vec3(1.62, .13, 0), 1., .93);
      }
      vec3 sky(vec3 rd) { return vec3(.24); }
    `,
    post(b) {
      b.rect(381, -4, 6, 440, '#fff');
      b.text('$3', 192, 108, {
        size: 112,
        align: 'center',
        color: '#fff',
        stroke: '#2a0503',
        strokeWidth: 15,
      });
      b.text('$300', 576, 108, {
        size: 112,
        align: 'center',
        color: '#ffd24a',
        stroke: '#0b0a0d',
        strokeWidth: 15,
      });
      b.vignette(0.2);
    },
  },

  'entertainment/villain-plans': {
    cam: {
      pos: [0.4, 1.9, 6.2],
      at: [0, 1.5, 0],
      fov: 33,
      aperture: 0.04,
      focus: 5.9,
      shift: [-0.55, 0],
    },
    lights: [
      { p: [-3.6, 5, 3.6], at: [0, 1.4, 0], w: 2, h: 2, e: [32, 30, 26] },
      { p: [4, 2.4, -2], at: [0, 1.4, 0], w: 1, h: 3.6, e: [36, 10, 26] },
      { p: [-4.4, 1.6, -2.4], at: [0, 1.4, 0], w: 1, h: 3.4, e: [8, 14, 34] },
    ],
    look: { exposure: 1.08, sat: 1.12, contrast: 0.1 },
    glsl: `
      #define STEPK .8
      float pop(vec3 p, float h) {
        p.xy = rot(h * 20.) * p.xy; p.yz = rot(h * 31.) * p.yz;
        float d = length(p) - .1;
        d = smin(d, length(p - vec3(.1, .03, .02)) - .085, .035);
        d = smin(d, length(p - vec3(-.07, .08, .03)) - .09, .035);
        d = smin(d, length(p - vec3(-.02, -.07, .09)) - .08, .035);
        return smin(d, length(p - vec3(0, .02, -.1)) - .085, .035);
      }
      float heap(vec3 p, float top) {
        const float S = .27;
        vec3 c = floor(p / S - .5);
        float d = .2;
        for (int i = 0; i < 8; i++) {
          vec3 g = c + vec3(i & 1, (i >> 1) & 1, i >> 2);
          vec3 o = (g + .5 + .35 * (vec3(hash3(g), hash3(g + 7.), hash3(g + 13.)) - .5)) * S;
          if (length(vec3(o.x, (o.y - top) * 1.15, o.z)) > 1.03 || o.y < top - .5) continue;
          d = min(d, pop(p - o, hash3(g + 31.)));
        }
        return d;
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        d = U(d, vec2(p.z + 3.4, 5.));
        float a = atan(p.z, p.x), r = length(p.xz);
        float R = .74 + .19 * p.y;
        float scallop = 2.02 + .06 * abs(sin(a * 8.));
        float cup = max(max(abs(r - R) - .02, p.y - scallop), -p.y) * .95;
        d = U(d, vec2(cup, 2.));
        float b = length(p - vec3(0, 2.1, 0)) - 1.35;
        d = U(d, b > .2 ? vec2(b, 3.) : vec2(max(heap(p, 2.0), -.0 + (p.y < 1.9 ? r - R + .02 : -1.)), 3.));
        const vec3 F[9] = vec3[9](vec3(-1.35, 3.0, .3), vec3(1.25, 3.15, -.3), vec3(1.65, 2.2, .4), vec3(-1.6, 1.8, -.2), vec3(.5, 3.45, .2), vec3(1.4, .12, .8), vec3(-1.3, .12, .9), vec3(.9, .12, 1.4), vec3(-.55, 3.6, -.5));
        for (int i = 0; i < 9; i++) {
          vec3 q = p - F[i];
          float s = length(q) - .25;
          d = U(d, vec2(s > .15 ? s : pop(q, float(i) * .13 + .05), 3.));
        }
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return M(vec3(.03, .012, .05), .25, 0., .25, vec3(0), 1.);
        if (id < 2.5) return mk(fract(atan(p.z, p.x) * 8. / PI + .25) < .5 ? vec3(.82, .025, .035) : vec3(.9, .87, .8), .5);
        if (id < 3.5) return mk(mix(vec3(.93, .82, .52), vec3(.96, .92, .8), vnoise(p * 9.)), .75);
        return mk(vec3(.055, .02, .1), .95);
      }
      vec3 sky(vec3 rd) { return vec3(.03, .015, .05); }
    `,
    post(b) {
      b.bloom(16, 0.3, 0.75);
      b.lines(['WORST', 'PLAN', 'EVER'], 32, 140, { size: 121, leading: 1, color: '#ffe11a' });
      b.vignette(0.3);
    },
  },
};
