/** Full frames shown where a video would be playing. */
export const stills = {
  'stills/now-playing': {
    size: [1280, 720],
    budget: 120,
    spp: 900,
    cam: { pos: [0, 1.5, 13], at: [0, 3.05, 0], fov: 37, aperture: 0 },
    lights: [
      { p: [4.35, 0.98, -10.0], at: [4.0, 0, 2], w: 0.9, h: 0.5, e: [46, 24, 8] },
      { p: [-14, 12, 14], at: [0, 1, -10], w: 9, h: 6, e: [2.6, 1.9, 1.9] },
    ],
    look: { exposure: 1.1, sat: 1.08, contrast: 0.06 },
    glsl: `
      #define TMAX 130.
      #define STEPS 260
      #define STEPK .8
      float ridge(vec2 q) {
        float v = 0., a = .56;
        for (int i = 0; i < 5; i++) {
          v += a * (1. - abs(2. * vnoise(vec3(q, 3.7)) - 1.));
          q = rot(.7) * q * 2.05 + 11.3;
          a *= .46;
        }
        return v;
      }
      float land(vec3 p) {
        float far = smoothstep(-24., -62., p.z) * (.5 + .5 * smoothstep(-2., -34., p.x + 8. * sin(p.z * .05)) + .42 * smoothstep(6., 40., p.x));
        float h = 27. * far * pow(ridge(p.xz * .034), 1.7);
        h += 3.4 * smoothstep(-13., -30., p.z) * fbm(vec3(p.x * .13, 2., p.z * .13));
        return h + .5 * smoothstep(-8.6, -10.5, p.z + .5 * sin(p.x * .7)) - .25;
      }
      vec2 pines(vec3 p) {
        float b = box(p - vec3(0, 2.2, -15.8), vec3(70., 2.6, 5.6));
        if (b > .6) return vec2(b, 4.);
        float d = .8;
        vec2 g = floor(p.xz / 1.15);
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
          vec2 c = g + vec2(i, j);
          float r = hash2(c + 3.);
          vec2 o = (c + .5 + .6 * (vec2(hash2(c), hash2(c + 41.)) - .5)) * 1.15;
          if (r < .22 || o.y > -10.6 || length((o - vec2(4.2, -10.6)) / vec2(2., 1.5)) < 1.) continue;
          float h = 1.5 + 2.1 * r;
          vec3 q = p - vec3(o.x, land(vec3(o.x, 0, o.y)), o.y);
          float layers = .1 * fract(q.y * 3.2 + r);
          d = min(d, max(length(q.xz) - (.42 + .1 * r) * clamp(1. - q.y / h, 0., 1.) - layers * step(q.y, h * .92), q.y - h) * .55);
        }
        return vec2(d, 4.);
      }
      vec2 cabin(vec3 p) {
        p -= vec3(4.35, .32, -10.9);
        p.xz = rot(.16) * p.xz;
        float b = box(p - vec3(0, .8, 0), vec3(1.4, 1.1, 1.));
        if (b > .5) return vec2(b, 5.);
        float gable = dot(vec2(abs(p.x), p.y - 1.42), normalize(vec2(.62, .78)));
        vec2 d = vec2(max(box(p - vec3(0, .7, 0), vec3(.98, .8, .72)), gable), 5.);
        vec2 q = vec2(abs(p.x), p.y - 1.46);
        d = U(d, vec2(max(max(abs(dot(q, normalize(vec2(.62, .78)))) - .045, abs(p.z) - .92), q.x - 1.22), 6.));
        d = U(d, vec2(box(p - vec3(.52, 1.5, -.2), vec3(.1, .34, .1)), 6.));
        d = U(d, vec2(box(vec3(abs(p.x) - .46, p.y - .62, p.z - .73), vec3(.2, .2, .012)), 7.));
        return U(d, vec2(box(p - vec3(0, 1.08, .73), vec3(.12, .12, .012)), 7.));
      }
      vec2 jetty(vec3 p) {
        p -= vec3(-3.3, .3, 6.2);
        p.xz = rot(-.2) * p.xz;
        float b = box(p, vec3(.75, .7, 4.));
        if (b > .5) return vec2(b, 8.);
        float board = abs(fract(p.z * 3.4) - .5) / 3.4;
        float d = max(box(p, vec3(.56, .035, 3.6)), .012 - board);
        vec3 q = vec3(abs(p.x) - .56, p.y + .05, p.z - 1.75 * clamp(floor(p.z / 1.75 + .5), -2., 2.));
        return vec2(min(d, rcyl(q, .065, .42, .015)), 8.);
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        d = U(d, vec2((p.y - land(p)) * .6, 2.));
        d = U(d, pines(p));
        d = U(d, cabin(p));
        return U(d, jetty(p));
      }
      vec3 sky(vec3 rd) {
        float h = max(rd.y, 0.), glow_ = exp(-pow(length(vec2(rd.x + .28, h * 2.2)) * 2.1, 2.));
        vec3 c = mix(vec3(.82, .47, .36), vec3(.36, .33, .47), smoothstep(.0, .2, h));
        c = mix(c, vec3(.07, .11, .24), smoothstep(.12, .62, h));
        c += vec3(.85, .36, .1) * glow_ * .8;
        vec2 u = rd.xz / (h + .09);
        float w = fbm(vec3(u * vec2(.32, 1.05), 4.)) + .4 * fbm(vec3(u * vec2(.9, 2.6), 9.));
        vec3 lit = mix(vec3(1.15, .52, .38), vec3(.36, .28, .42), smoothstep(.06, .42, h));
        return mix(c, lit, smoothstep(.62, .98, w) * .72 * smoothstep(.015, .1, h));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        float away = length(p - vec3(0, 1.5, 13));
        if (id < 1.5) {
          float calm = 1. / (1. + away * .05);
          vec3 q = p * vec3(.7, 1., 2.6);
          n = normalize(n + (vec3(vnoise(q * 1.7), .5, vnoise(q * 1.9 + 7.)) - .5) * vec3(.05, 0, .1) * calm);
          return M(vec3(.006, .012, .018), .02, 0., 1., vec3(0), 1.);
        }
        if (id < 2.5) {
          float high = smoothstep(4., 13., p.y);
          float snow = smoothstep(.42, .62, n.y + .5 * (fbm(p * .5) - .5) + .2 * high) * high;
          vec3 c = mix(mix(vec3(.05, .06, .045), vec3(.13, .12, .13), high), vec3(.72, .74, .8), snow);
          float warm = max(dot(n, normalize(vec3(-.72, .16, .55))), 0.) * smoothstep(6., 15., p.y);
          float haze = 1. - exp(-max(away - 20., 0.) * .0125);
          M m = mk(c * (1. - haze), .95);
          m.emit = c * vec3(1.5, .55, .34) * warm * (1. - haze * .6) + vec3(.42, .33, .4) * haze * mix(1., .55, high);
          return m;
        }
        if (id < 4.5) return mk(vec3(.018, .032, .026), .95);
        if (id < 5.5) return mk(vec3(.11, .06, .04) * (.7 + .3 * step(.15, fract(p.y * 7.))), .9);
        if (id < 6.5) return mk(vec3(.03, .03, .035), .8);
        if (id < 7.5) return glow(vec3(7.5, 3.9, 1.3));
        return mk(wood(p.zyx, vec3(.06, .05, .045), vec3(.2, .16, .14)), .8);
      }
    `,
    post(b) {
      b.bloom(16, 0.4, 0.7);
      b.grade({ contrast: 1.03, shadows: [-0.004, 0.002, 0.018], lights: [0.02, 0.004, -0.02] });
      b.vignette(0.3);
      b.grain(0.014);
    },
  },
};
