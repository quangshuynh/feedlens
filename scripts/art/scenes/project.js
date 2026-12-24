import { BENCH, LENS, lensNameRing, lensScales } from '../engine/shapes.js';

const SIZE = [1280, 720];
const BUDGET = 130;

/** The demo creator's three takes on one video: restoring a twelve dollar lens. */
export const project = {
  'project/lens-price': {
    size: SIZE,
    budget: BUDGET,
    spp: 2400,
    cam: { pos: [0, 0.3, 5.2], at: [0, 0.05, -0.4], fov: 30, aperture: 0.03, focus: 4.6 },
    tex: [lensNameRing, lensScales],
    lights: [
      { p: [-1.9, 2.9, 4.4], at: [0.9, 0, 0], w: 1.05, h: 2.2, e: [40, 38, 34] },
      { p: [-0.7, 3.1, 4.6], at: [0.9, 0, 0], w: 1.05, h: 2.2, e: [40, 38, 34] },
      { p: [4.9, 0.6, 1.6], at: [0.9, 0, -0.6], w: 0.8, h: 4.2, e: [44, 25, 11] },
      { p: [0.4, 4.4, -2.6], at: [0.9, 0, -0.8], w: 4.4, h: 1, e: [18, 30, 34] },
      { p: [-3.4, -1.2, 1.2], at: [0.6, 0, -0.8], w: 0.8, h: 3, e: [6, 13, 14] },
    ],
    look: { exposure: 1.15, sat: 1.12, contrast: 0.12 },
    glsl: `
      #define HAS_GLASS
      #define GLASS_REFL(p, n) (lensCoating(toLens(p)) * 2.6)
      ${LENS}
      vec3 toLens(vec3 p) {
        p -= vec3(.93, -.02, 0);
        p.xz = rot(-.5) * p.xz;
        p.yz = rot(.1) * p.yz;
        return p * .66;
      }
      vec2 map(vec3 p) {
        vec2 d = lensMap(toLens(p));
        d.x /= .66;
        return U(d, vec2(p.z + 5., 1.));
      }
      float glass(vec3 p) { return lensGlass(toLens(p)) / .66; }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(mix(vec3(.02, .12, .115), vec3(.05, .26, .24), smoothstep(4., 0., length(p.xy - vec2(-1.4, .6)))), .95);
        vec3 q = toLens(p);
        return lensMat(id, q, n);
      }
      vec3 sky(vec3 rd) { return vec3(.02, .04, .04); }
    `,
    post(b) {
      b.bloom(18, 0.45, 0.72);
      b.vignette(0.4, 0.55, 0.5);
      const { ctx } = b;
      // A thrift shop price sticker, stuck on at a slight angle.
      ctx.save();
      ctx.translate(196, 222);
      ctx.rotate(-0.085);
      ctx.shadowColor = 'rgba(0,0,0,.55)';
      ctx.shadowBlur = 34 * b.k;
      ctx.shadowOffsetY = 12 * b.k;
      ctx.shadowOffsetX = 5 * b.k;
      b.rect(-172, -138, 344, 276, '#ff6a13', 16);
      ctx.shadowColor = 'transparent';
      b.rect(
        -172,
        -138,
        344,
        276,
        b.linear(-172, -138, 172, 138, [
          [0, 'rgba(255,255,255,.2)'],
          [0.4, 'rgba(255,255,255,0)'],
          [1, 'rgba(120,20,0,.22)'],
        ]),
        16,
      );
      b.text('AS IS', -148, -94, {
        font: 'archivo',
        size: 31,
        weight: 800,
        color: '#1c0a02',
        spacing: 0.04,
      });
      b.text('NO RETURNS', 148, -94, {
        font: 'archivo',
        size: 31,
        weight: 800,
        stretch: 'condensed',
        color: '#1c0a02',
        align: 'right',
      });
      b.rect(-148, -82, 296, 5, '#1c0a02');
      b.text('$12', 0, 118, { size: 200, fit: 282, align: 'center', color: '#1c0a02' });
      ctx.restore();
      b.grain(0.018);
    },
  },

  'project/lens-split': {
    size: SIZE,
    budget: BUDGET,
    spp: 2400,
    cam: { pos: [0, 0, 6.2], at: [0, 0, 0], fov: 24, aperture: 0.02, focus: 6.2 },
    tex: [lensNameRing, lensScales],
    lights: [
      { p: [2.2, 2.7, 4.6], at: [0, 0, 0], w: 1.2, h: 2.2, e: [36, 33, 28] },
      { p: [-2.2, 2.7, 4.6], at: [0, 0, 0], w: 1.2, h: 2.2, e: [24, 25, 25] },
      { p: [4.6, -0.4, 0.8], at: [0, 0, -0.6], w: 0.8, h: 4.2, e: [44, 24, 9] },
      { p: [0, 4.4, -2], at: [0, 0, -0.8], w: 5, h: 1, e: [14, 16, 17] },
    ],
    look: { exposure: 1.1, sat: 1.1, contrast: 0.1 },
    glsl: `
      #define HAS_GLASS
      #define GLASS_REFL(p, n) (lensCoating(p * .82) * 2.6)
      #define DUST_COL mix(vec3(.3, .29, .24), vec3(.62, .62, .54), smoothstep(.35, .75, vnoise(p * 9.)))
      #define GLASS_DUST(p) dustOn(p)
      ${LENS}
      float strands(vec2 q) {
        float s = 0.;
        for (int i = 0; i < 9; i++) {
          vec2 c = vec2(hash1(float(i) * 3.1), hash1(float(i) * 5.7 + 2.)) * 1.3 - vec2(1.05, .65);
          vec2 d = q - c;
          float a = atan(d.y, d.x), r = length(d), reach = .16 + .2 * hash1(float(i) + 40.);
          float w = a * (9. + float(i)) + vnoise(vec3(d * 13., float(i))) * 5.;
          s = max(s, smoothstep(.82, .98, abs(sin(w))) * smoothstep(reach, reach * .2, r));
        }
        return s;
      }
      float dustOn(vec3 p) {
        if (p.x > 0.) return .0;
        float haze = .3 + .35 * smoothstep(.35, .7, fbm(p * 4.));
        float specks = step(.982, vnoise(p * 46.)) + step(.8, vnoise(p * 30.)) * .5;
        return clamp(haze + strands(p.xy) * .75 + specks, 0., .97);
      }
      vec2 map(vec3 p) {
        vec2 d = lensMap(p * .82);
        d.x /= .82;
        return U(d, vec2(p.z + 3.4, 1.));
      }
      float glass(vec3 p) { return lensGlass(p * .82) / .82; }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) {
          float fall = smoothstep(4.6, .4, length(p.xy - vec2(0, .2)));
          return mk(p.x < 0. ? mix(vec3(.05, .052, .05), vec3(.17, .17, .155), fall) : mix(vec3(.2, .045, .012), vec3(.8, .27, .05), fall), .95);
        }
        M m = lensMat(id, p * .82, n);
        if (p.x < 0.) {
          float grime = smoothstep(.3, .72, fbm(p * 5. + 3.)) * .8 + .14;
          float speck = step(.8, vnoise(p * 38.));
          float up = .55 + .45 * n.y;
          float a = clamp(grime * up + speck * .5, 0., .94);
          m.col = mix(m.col, vec3(.36, .32, .25) * (.7 + .5 * vnoise(p * 60.)), a);
          m.rough = mix(m.rough, .95, a);
          m.coat *= 1. - a;
        }
        return m;
      }
      vec3 sky(vec3 rd) { return vec3(.02); }
    `,
    post(b) {
      b.bloom(16, 0.35, 0.74);
      b.vignette(0.34);
      const { ctx } = b;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.55)';
      ctx.shadowBlur = 18 * b.k;
      b.rect(381, -4, 6, b.h + 8, '#fff');
      ctx.restore();
      b.tag('BEFORE', 28, 366, {
        font: 'archivo',
        size: 40,
        weight: 900,
        stretch: 'semi-condensed',
        bg: '#15150f',
        color: '#e9e4d3',
        r: 5,
      });
      b.tag('AFTER', 740, 366, {
        font: 'archivo',
        size: 40,
        weight: 900,
        stretch: 'semi-condensed',
        bg: '#fff',
        color: '#170802',
        r: 5,
        align: 'right',
      });
      b.grain(0.02);
    },
  },

  'project/lens-quiet': {
    size: SIZE,
    budget: BUDGET,
    spp: 3000,
    cam: {
      pos: [-1.6, 1.75, 6.2],
      at: [0.1, 0.92, 0],
      fov: 32,
      aperture: 0.075,
      focus: 5.75,
      shift: [-0.36, 0.02],
    },
    tex: [lensNameRing, lensScales],
    lights: [
      { p: [-4.4, 3.4, 2.3], at: [0, 0.9, 0], w: 1.2, h: 2.6, e: [52, 46, 37] },
      { p: [-4.6, 3.3, 0.3], at: [0, 0.9, 0], w: 1.2, h: 2.6, e: [52, 46, 37] },
      { p: [2.6, 3.3, -2.6], at: [0, 0.9, 0], w: 2.8, h: 0.7, e: [20, 24, 31] },
      { p: [3.8, 1.3, 1.6], at: [0, 0.9, 0], w: 0.5, h: 2, e: [6, 4.2, 2.6] },
      // Behind the lens and out of frame, facing straight forward so it draws the edge of the
      // barrel without grazing the wall.
      { p: [-0.9, 3.3, -4.3], at: [-0.9, 3.3, 0], w: 3.4, h: 0.6, e: [26, 28, 33] },
      // A soft pool of light on the wall, so the lens stands out as a dark shape.
      {
        p: [0.6, 5.6, -0.6],
        at: [0.9, 1.5, -4.6],
        w: 0.6,
        h: 0.6,
        e: [40, 38, 35],
        cone: 30,
        soft: 0.25,
      },
    ],
    look: { exposure: 1.08, sat: 1.02, contrast: 0.08 },
    glsl: `
      #define HAS_GLASS
      #define GLASS_REFL(p, n) (lensCoating(toLens(p)) * 2.4)
      ${LENS}
      ${BENCH}
      vec3 toLens(vec3 p) {
        p -= vec3(0, 1.02, .5);
        p.xz = rot(.36) * p.xz;
        p.xy = rot(.4) * p.xy;
        return p;
      }
      vec2 map(vec3 p) {
        return U(bench(p), lensMap(toLens(p)));
      }
      float glass(vec3 p) { return lensGlass(toLens(p)); }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 2.5) {
          M m = benchMat(id, p);
          // Finer grain than the rest of the bench, so the lens keeps its real size.
          if (id < 1.5) m.col = wood(p.xyz * vec3(1.5, 2., 2.) + 5., vec3(.04, .018, .008), vec3(.2, .092, .04));
          return m;
        }
        return lensMat(id, toLens(p), n);
      }
      vec3 sky(vec3 rd) { return vec3(.014, .015, .018); }
    `,
    post(b) {
      b.bloom(20, 0.4, 0.7);
      b.grade({ contrast: 1.04, shadows: [-0.005, 0.004, 0.012], lights: [0.03, 0.01, -0.03] });
      b.vignette(0.42, 0.62, 0.5);
      b.grain(0.022);
    },
  },
};
