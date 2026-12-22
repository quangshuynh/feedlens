import { CARS } from '../engine/shapes.js';

const NIGHT = 'vec3 sky(vec3 rd) { return vec3(.006, .007, .01); }';

/** Studio cars, macro detail and one flat explainer. */
export const automotive = {
  'automotive/thousand-horsepower': {
    cam: {
      pos: [-6.0, 0.95, 4.2],
      at: [-0.35, 0.66, 0.1],
      fov: 27.5,
      aperture: 0.03,
      focus: 5.6,
      shift: [-0.1, 0.24],
    },
    fog: 0.006,
    fogColor: [0.9, 0.9, 0.95],
    lights: [
      { p: [-0.4, 3.6, -0.5], at: [-0.4, 0, -0.4], w: 0.6, h: 5.6, e: [66, 70, 84] },
      { p: [-0.6, 1.6, 6.4], at: [-0.6, 0.7, 0], w: 5.5, h: 0.4, e: [46, 50, 62] },
      { p: [-7.5, 2.6, 1.2], at: [-1.5, 0.6, 0], w: 0.5, h: 2.6, e: [40, 8, 5] },
      { p: [4.6, 0.25, -5.4], at: [4.8, 1.7, -6.6], w: 11, h: 0.3, e: [15, 0.7, 0.35] },
    ],
    look: { exposure: 1.25, sat: 1.1, contrast: 0.15 },
    glsl: `
      ${CARS}
      vec2 map(vec3 p) { return U(U(vec2(p.y, 1.), vec2(p.z + 6.6, 2.)), coupe(p)); }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id > 1.5 && id < 2.5) return mk(vec3(.4), .95);
        if (id < 1.5) return M(vec3(.018), .12 + .35 * smoothstep(.35, .65, fbm(p * 1.7)), 0., 0., vec3(0), 1.);
        if (id == 20.) id = coupePart(p);
        return carMat(id, p, vec3(.03, .033, .04), vec3(26, .9, .35));
      }
      ${NIGHT}
    `,
    post(b) {
      b.bloom(22, 0.7, 0.55);
      b.scrim('top', 0.4, 0.5);
      b.text('1,000 HP', 26, 112, {
        font: 'archivo',
        size: 112,
        weight: 900,
        stretch: 'semi-expanded',
        italic: false,
        skew: -0.16,
        color: '#fff',
        shadow: { blur: 24, color: 'rgba(0,0,0,.7)' },
      });
      b.text('ON STREET TIRES', 22, 162, {
        font: 'archivo',
        size: 46,
        weight: 900,
        stretch: 'semi-expanded',
        skew: -0.16,
        color: '#ffe14a',
        shadow: { blur: 14, color: 'rgba(0,0,0,.8)' },
      });
      b.vignette(0.35);
      b.grain(0.02);
    },
  },

  'automotive/barn-find': {
    cam: {
      pos: [5.3, 1.15, 4.7],
      at: [0.3, 0.78, 0],
      fov: 28.5,
      aperture: 0.03,
      focus: 5.9,
      shift: [0.03, 0.24],
    },
    fog: 0.0045,
    fogColor: [0.97, 0.93, 0.86],
    sun: { dir: [-0.5, 0.4, -0.78], size: 0.012, e: [40, 27, 13] },
    lights: [
      {
        p: [3.2, 6.2, 2.8],
        at: [1.1, 0.5, 0.2],
        w: 0.9,
        h: 0.9,
        e: [560, 430, 280],
        cone: 24,
        soft: 0.6,
      },
      { p: [5.2, 2.4, 4.6], at: [1.2, 0.6, 0], w: 2.4, h: 1.4, e: [3.4, 4.2, 5.6] },
    ],
    look: { exposure: 1.2, sat: 1.15, contrast: 0.14 },
    glsl: `
      #define STEPK .8
      ${CARS}
      /* Positive where the sheet has been pulled back from the nose. */
      float bare(vec3 p) { return p.x - .92 + .55 * (p.y - .5) - .07 * sin(p.z * 3.6 + 1.) - .03 * sin(p.z * 10.); }
      float sheet(vec3 p) {
        // It rests on the roof and shoulders, then hangs straight down from them.
        float d = smin(coupeShell(p), rbox(p - vec3(0, .4, 0), vec3(2.24, .33, .95), .17), .16);
        float round_ = atan(p.z, p.x * .42), hang = smoothstep(.82, .12, p.y), e = bare(p);
        d += .06 * hang * (.6 - pow(abs(sin(round_ * 11. + 2.4 * vnoise(vec3(round_ * 2.5, p.y * .7, 1.)))), .7));
        d += .014 * (1. - hang) * sin(p.x * 3.4 + p.z * 6. + 5. * vnoise(p * 1.2));
        d -= .035 + .05 * exp(-e * e * 38.);
        return max(max(d, e), .07 + .025 * sin(round_ * 11.) - p.y);
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y + .02 * fbm(p * 5.), 1.);
        // Upright planks with gaps between them, and daylight outside.
        float gap = floor(p.x / .44 + .5), open = .007 + .04 * pow(hash1(gap + 3.), 4.);
        d = U(d, vec2(max(abs(p.z + 3.4) - .01, open - abs(p.x - gap * .44)), 2.));
        d = U(d, vec2(box(p - vec3(0, 2.02, -3.3), vec3(9., .09, .07)), 2.));
        float near = box(p - vec3(0, .72, 0), vec3(2.45, .75, 1.12));
        if (near > .3) d = U(d, vec2(near, 3.));
        else { d = U(d, vec2(sheet(p), 3.)); d = U(d, coupe(p)); }
        d = U(d, vec2(rcyl((p - vec3(-3.3, .4, -1.9)).xzy, .4, .15, .06), 7.));
        return U(d, vec2(rcyl(p - vec3(3.4, .32, -2.5), .3, .32, .02), 8.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(mix(vec3(.1, .07, .045), vec3(.32, .23, .12), step(.62, vnoise(p * vec3(40., 1., 9.))) * .7 + fbm(p * 3.) * .3), .95);
        if (id < 2.5) return mk(wood(p.yxz, vec3(.035, .022, .014), vec3(.16, .1, .06)), .9);
        if (id < 3.5) return mk(vec3(.6, .53, .41) * (.72 + .4 * fbm(p * 5.)), .95);
        if (id < 7.5) return mk(vec3(.02), .8);
        if (id < 8.5) return M(vec3(.16, .06, .035), .5, .4, 0., vec3(0), 1.);
        if (id == 20.) id = coupePart(p);
        M m = carMat(id, p, vec3(.01, .11, .3), vec3(0));
        float dust = clamp((.18 + .5 * max(n.y, 0.)) * (.4 + 1.1 * fbm(p * 6.)), 0., .75) * (id == 26. ? .3 : 1.);
        m.col = mix(m.col, vec3(.46, .38, .27), dust);
        m.rough = mix(m.rough, .8, dust);
        m.coat *= 1. - dust;
        return m;
      }
      /* Everything on this side of the wall is indoors, so only the gaps see the sky. */
      vec3 sky(vec3 rd) { return rd.z < 0. ? vec3(3.6, 2.8, 1.9) : vec3(.012); }
    `,
    post(b) {
      b.bloom(22, 0.5, 0.62);
      b.scrim('top', 0.5, 0.42);
      b.text('PARKED IN 1987', 30, 88, {
        size: 74,
        color: '#ffe9c4',
        shadow: { blur: 22, color: 'rgba(0,0,0,.85)' },
      });
      b.arrow([486, 62], [600, 92], [542, 270], { color: '#ffe9c4', width: 7, head: 26 });
      b.vignette(0.4);
      b.grain(0.022);
    },
  },

  'automotive/paint-correction': {
    cam: { pos: [0.25, 1.75, 2.35], at: [0.05, 0, 0.32], fov: 28, aperture: 0.02, focus: 2.7 },
    lights: [
      { p: [-2.6, 2.6, 1.6], at: [0, 0, 0], w: 1.6, h: 1.6, e: [13, 13, 13.5] },
      { p: [2.8, 2.4, 1.2], at: [0.4, 0, 0], w: 1.2, h: 1.2, e: [8, 8, 8.5] },
    ],
    look: { exposure: 1.15, sat: 1.18, contrast: 0.12 },
    glsl: `
      /* Distance to the nearest edge of a hexagonal grid: the usual detailing bay ceiling. */
      float hexEdge(vec2 p) {
        const vec2 S = vec2(1., 1.7320508);
        vec4 c = floor(vec4(p, p - vec2(.5, 1.)) / S.xyxy) + .5;
        vec4 h = vec4(p - c.xy * S, p - (c.zw + .5) * S);
        vec2 q = abs(dot(h.xy, h.xy) < dot(h.zw, h.zw) ? h.xy : h.zw);
        return .5 - max(dot(q, S * .5), q.x);
      }
      float panel(vec3 p) {
        float crease = p.z + .16 * p.x + .62;
        return p.y + .05 * p.x * p.x + .07 * p.z * p.z + .07 * smoothstep(.02, -.16, crease);
      }
      float tapeEdge(vec3 p) { return abs(p.x + .05 * p.z) - .1 - .004 * vnoise(p * 34.); }
      vec2 map(vec3 p) {
        float s = panel(p);
        vec2 d = vec2(s * .85, 1.);
        d = U(d, vec2(max(tapeEdge(p), s - .008) * .85, 2.));
        return U(d, vec2(3.4 - p.y, 3.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id > 2.5) {
          // The tubes only shine toward the camera's mirror image, so they show in the paint
          // without washing out its color.
          float seen = smoothstep(.7, .9, dot(rd, normalize(vec3(-.07, .63, -.77))));
          return glow(vec3(74, 77, 84) * seen * smoothstep(.045, .03, hexEdge(p.xz * .62 + vec2(.2, .1))));
        }
        if (id > 1.5) return mk(vec3(.02, .26, .62) * (.86 + .2 * vnoise(vec3(p.x * 9., 1., p.z * 60.))), .75);
        vec3 red = vec3(.42, .006, .01);
        if (p.x > 0.) return M(red, .3, 0., 1., vec3(0), 1.);
        float arcs = 0.;
        for (int i = 0; i < 4; i++) {
          float f = float(i);
          vec2 q = p.xz - vec2(-.95 + .6 * hash1(f), -.8 + .5 * f);
          arcs += smoothstep(.72, .95, vnoise(vec3(length(q) * 105., atan(q.y, q.x) * 1.4, f)));
        }
        float dust = .2 * fbm(vec3(p.xz * 5., 2.)) + .5 * step(.84, vnoise(vec3(p.xz * 70., 3.)));
        n = normalize(n + .05 * (vec3(vnoise(p * 80.), 0, vnoise(p * 80. + 9.)) - .5) * vec3(1, 0, 1));
        return M(mix(red * .75 + .025, vec3(.55, .3, .28), clamp(arcs * .2 + dust * .7, 0., .6)), .36, 0., .12, vec3(0), 1.);
      }
      vec3 sky(vec3 rd) { return vec3(.03); }
    `,
    post(b) {
      b.bloom(14, 0.35, 0.8);
      b.vignette(0.3);
      b.grain(0.012);
    },
  },

  'automotive/winter-tires': {
    cam: {
      pos: [1.75, 0.85, 3.4],
      at: [0.12, 0.62, 0],
      fov: 31,
      aperture: 0.045,
      focus: 3.3,
      shift: [-0.5, -0.02],
    },
    sun: { dir: [-0.6, 0.5, 0.55], size: 0.06, e: [2.6, 2.1, 1.6] },
    look: { exposure: 1.0, sat: 1.05, contrast: 0.12 },
    glsl: `
      float ground(vec3 p) {
        float rut = .1 * smoothstep(.5, .28, abs(p.z)) * smoothstep(-.2, .5, p.x + .4);
        return p.y - .09 * fbm(p * 1.6) - .035 * fbm(p * 9.) + rut - .02;
      }
      float tyre(vec3 p) {
        float r = length(p.xy), a = atan(p.y, p.x);
        float d = rcyl(p.xzy, 1., .36, .13);
        float zz = abs(p.z);
        float lug = abs(fract(a * 9. + sign(p.z) * zz * 2.6 + step(.12, zz) * .35) - .5);
        float groove = smoothstep(.13, .2, lug) * smoothstep(.022, .04, abs(zz - .13)) * smoothstep(.012, .03, abs(zz - .25) + step(.3, zz));
        float sipe = smoothstep(.02, .06, abs(fract(a * 58.) - .5));
        d += (1. - groove * (.8 + .2 * sipe)) * .055 * smoothstep(.86, .95, r);
        float ring_ = .012 * smoothstep(.02, .0, abs(r - .8)) + .008 * smoothstep(.015, 0., abs(r - .7));
        d -= ring_ * step(.3, zz);
        return max(d, -(ext(r - .62, zz - .36, .3)));
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(ground(p) * .8, 1.);
        vec3 q = p - vec3(0, .93, 0);
        q.xz = rot(-.28) * q.xz;
        float b = length(q) - 1.15;
        if (b > .3) return U(d, vec2(b, 2.));
        d = U(d, vec2(tyre(q) * .75, 2.));
        float r = length(q.xy), id;
        vec3 s = polar(q.xzy, 6., id);
        float bowl = .1 * (1. - r / .62);
        float spokes = max(rbox(s - vec3(.32, .16 - bowl, 0), vec3(.32, .05, .07 + .05 * r), .025), r - .63);
        spokes = min(spokes, max(abs(r - .61) - .025, abs(q.z) - .3));
        spokes = min(spokes, rcyl(q.xzy - vec3(0, .12, 0), .13, .09, .03));
        return U(d, vec2(spokes, 3.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        float snow = smoothstep(.55, .75, fbm(p * 6.) + n.y * .42);
        if (id < 1.5) return M(vec3(.86, .9, .96), .5, 0., .04 * step(.985, vnoise(p * 90.)), vec3(0), 1.);
        if (id < 2.5) return mk(mix(vec3(.017), vec3(.8, .85, .92), clamp(snow + step(.75, vnoise(p * 34.)) * smoothstep(.9, .2, p.y) * .8, 0., 1.)), .75);
        return M(mix(vec3(.5), vec3(.85), snow), .26, 1. - snow, 0., vec3(0), 1.);
      }
      vec3 sky(vec3 rd) { return mix(vec3(.42, .5, .62), vec3(.16, .27, .48), smoothstep(-.05, .55, rd.y)); }
    `,
    post(b) {
      b.lines(['ALL-', ['SEASON?', { color: '#ffd400' }]], 28, 128, {
        size: 122,
        leading: 1.02,
        stroke: '#0b1220',
        strokeWidth: 14,
      });
      const { ctx } = b;
      for (let i = 0; i < 90; i++) {
        const [x, y, r] = [(i * 197.3) % 768, (i * 89.7) % 432, 1 + ((i * 7) % 5) * 0.7];
        ctx.globalAlpha = 0.5 + ((i * 3) % 5) / 12;
        b.circle(x, y, r, '#fff');
      }
      ctx.globalAlpha = 1;
      b.vignette(0.22);
    },
  },

  'automotive/five-vs-fifty': {
    cam: { pos: [0, 1.5, 8.6], at: [0, 0.98, 0], fov: 27, aperture: 0.02 },
    lights: [
      { p: [-3.6, 5.2, 3.4], at: [-2.4, 0.6, 0], w: 3.2, h: 1.4, e: [15, 15, 14] },
      { p: [3.4, 4.8, 1.6], at: [2.6, 0.6, 0], w: 4.6, h: 0.8, e: [34, 34, 36] },
      { p: [0, 2, 7], at: [0, 0.8, 0], w: 7, h: 0.6, e: [9, 9, 9.5] },
    ],
    look: { exposure: 1.1, sat: 1.12, contrast: 0.1 },
    glsl: `
      ${CARS}
      vec3 left_(vec3 p) { p.x += 2.75; p.xz = rot(.3) * p.xz; return p; }
      vec3 right_(vec3 p) { p.x -= 2.75; p.x = -p.x; p.xz = rot(.3) * p.xz; return p; }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        d = U(d, vec2(p.z + 2.6, 2.));
        if (p.x < .6) d = U(d, hatch(left_(p)));
        if (p.x > -.6) { vec2 c = coupe(right_(p)); d = U(d, vec2(c.x, c.y + 20.)); }
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return M(p.x < 0. ? vec3(.2, .19, .17) : vec3(.02, .16, .5), p.x < 0. ? .85 : .22, 0., 0., vec3(0), 1.);
        if (id < 2.5) return mk(p.x < 0. ? vec3(.34, .31, .27) * (.75 + .5 * fbm(p * 1.3)) : vec3(.03, .26, .85), .9);
        if (id < 30.) {
          vec3 q = left_(p);
          if (id == 20.) id = hatchPart(q);
          M m = carMat(id, q, vec3(.34, .29, .16), vec3(.5, .02, .01));
          float rust = smoothstep(.5, .68, fbm(q * 3.4) + .18 * smoothstep(.75, .3, q.y));
          if (id == 20.) { m.col = mix(m.col, mix(vec3(.2, .06, .02), vec3(.4, .16, .06), vnoise(q * 30.)), rust); m.coat = .25 * (1. - rust); m.rough = mix(.5, .95, rust); }
          return m;
        }
        id -= 20.;
        vec3 q = right_(p);
        if (id == 20.) id = coupePart(q);
        return carMat(id, q, vec3(.9, .62, .02), vec3(8, .3, .1));
      }
      vec3 sky(vec3 rd) { return vec3(.05); }
    `,
    post(b) {
      b.bloom(14, 0.25, 0.8);
      const { ctx } = b;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.5)';
      ctx.shadowBlur = 14;
      b.rect(380, -2, 8, 436, '#fff');
      ctx.restore();
      const style = { size: 108, stroke: '#0c0c10', strokeWidth: 15 };
      b.text('$5K', 190, 122, { ...style, align: 'center', color: '#fff' });
      b.text('$50K', 578, 122, { ...style, align: 'center', color: '#ffe11a' });
      b.circle(384, 226, 38, '#fff');
      b.text('VS', 384, 241, { size: 42, align: 'center', color: '#0c0c10' });
      b.vignette(0.25);
    },
  },

  'automotive/ev-empty': {
    cam: { pos: [0.5, 0.35, 4.3], at: [0.05, 0.05, 0], fov: 34, aperture: 0.085, focus: 4.1 },
    tex: [
      Object.assign(
        (ctx, w, h) => {
          ctx.fillStyle = '#07090c';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#ff2f28';
          ctx.font = '900 470px Archivo';
          ctx.fontStretch = 'semi-condensed';
          ctx.textAlign = 'left';
          ctx.fillText('0', 96, 560);
          ctx.font = '700 150px Archivo';
          ctx.fillText('km', 420, 560);
          ctx.fillStyle = '#9aa4ad';
          ctx.font = '600 62px Archivo';
          ctx.fillText('REMAINING RANGE', 108, 170);
          ctx.fillStyle = '#e8edf0';
          ctx.fillText('Charge now to continue', 108, 690);
          ctx.strokeStyle = '#ff2f28';
          ctx.lineWidth = 20;
          ctx.beginPath();
          ctx.roundRect(820, 300, 380, 200, 34);
          ctx.stroke();
          ctx.fillStyle = '#ff2f28';
          ctx.beginPath();
          ctx.roundRect(1216, 358, 30, 84, 10);
          ctx.roundRect(848, 328, 26, 144, 8);
          ctx.fill();
          ctx.fillStyle = '#39424a';
          for (const [i, v] of [34, 22, 15, 9, 4, 1].entries())
            ctx.fillRect(850 + i * 62, 690 - v * 3.2, 40, v * 3.2 + 4);
        },
        { size: [1344, 768] },
      ),
    ],
    lights: [{ p: [-2.6, 2.8, 2], at: [0, 0, 0], w: 1.4, h: 1.4, e: [3, 4.6, 7] }],
    look: { exposure: 1.2, sat: 1.12, contrast: 0.1 },
    glsl: `
      #define TMAX 70.
      vec3 scr(vec3 p) { p.xz = rot(.2) * p.xz; p.yz = rot(-.14) * p.yz; return p; }
      vec2 map(vec3 p) {
        vec3 q = scr(p - vec3(.1, .12, 0));
        vec2 d = vec2(rbox(q, vec3(1.42, .84, .06), .05), 2.);
        float dash = p.y + 1.02 + .22 * smoothstep(-.4, 1.6, p.z) - .05 * sin(p.x * .7);
        d = U(d, vec2(smax(dash, -(p.z + 1.6), .2) * .9, 1.));
        d = U(d, vec2(rbox(p - vec3(.1, -.95, -.25), vec3(.3, .3, .1), .06), 1.));
        vec3 w = p - vec3(-2.6, -.55, .35);
        w.yz = rot(.42) * w.yz;
        d = U(d, vec2(torus(w.xzy, 1.12, .1), 4.));
        if (p.z < -9.) {
          vec3 g = p + vec3(0, .8, 0);
          vec3 c = vec3(floor(g.x / 1.5), floor(g.y / 1.3), floor(g.z / 7.));
          vec3 f = vec3(fract(g.x / 1.5) - .5, fract(g.y / 1.3) - .5, fract(g.z / 7.) - .5) * vec3(1.5, 1.3, 7.);
          float on = step(.7, hash3(c)) * step(-1.5, c.y) * step(c.y, 2.5);
          float s = on > .5 ? length(f) - .1 : .35;
          d = U(d, vec2(s, 5.));
        } else d = U(d, vec2(max(p.z + 8.6, .3), 6.));
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return M(vec3(.018) * (.8 + .4 * vnoise(p * 60.)), .55, 0., .04, vec3(0), 1.);
        if (id < 2.5) {
          vec3 q = scr(p - vec3(.1, .12, 0));
          vec2 uv = q.xy / vec2(2.72, 1.56) + .5;
          if (q.z > .04 && in01(uv)) return M(vec3(.01), .1, 0., 1., tex0(uv) * 3.4, 1.);
          return M(vec3(.012), .25, 0., .5, vec3(0), 1.);
        }
        if (id < 4.5) return mk(vec3(.02), .5);
        vec3 g = p + vec3(0, .8, 0);
        float h = hash3(vec3(floor(g.x / 1.5), floor(g.y / 1.3), floor(g.z / 7.)) + 31.);
        return glow(h < .4 ? vec3(12, 6.4, 2.2) : h < .62 ? vec3(12, 1, .6) : vec3(5, 8, 12));
      }
      vec3 sky(vec3 rd) { return vec3(.012, .018, .035); }
    `,
    post(b) {
      b.bloom(18, 0.6, 0.5);
      b.vignette(0.35);
      b.grain(0.02);
    },
  },

  'automotive/rotary-engine': {
    post(b) {
      const { ctx } = b;
      b.fill('#f6c51d');
      b.poly(
        [
          [430, 0],
          [768, 0],
          [768, 432],
          [330, 432],
        ],
        '#f0b400',
      );
      const [cx, cy, R, e] = [548, 214, 150, 22];
      const phi = 0.42;
      const at = (t, k = 1) => [
        cx + (e * Math.cos(3 * t) + R * Math.cos(t)) * k * 1.0,
        cy + (e * Math.sin(3 * t) + R * Math.sin(t)) * k,
      ];
      const tips = [0, 1, 2].map((i) => at(phi + (i * Math.PI * 2) / 3));
      const center = [cx + e * Math.cos(3 * phi), cy + e * Math.sin(3 * phi)];
      const housing = new Path2D();
      const outer = new Path2D();
      for (let i = 0; i <= 200; i++) {
        const t = (i / 200) * Math.PI * 2;
        housing.lineTo(...at(t));
        const [x, y] = at(t);
        const n = [x - cx, y - cy];
        const l = Math.hypot(...n);
        outer.lineTo(cx + (n[0] / l) * (l + 34), cy + (n[1] / l) * (l + 34));
      }
      ctx.save();
      ctx.shadowColor = 'rgba(90,50,0,.45)';
      ctx.shadowBlur = 26;
      ctx.shadowOffsetY = 12;
      ctx.fillStyle = '#16323c';
      ctx.fill(outer);
      ctx.restore();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#0a1a20';
      ctx.stroke(outer);
      for (let i = 0; i < 10; i++) {
        const t = (i / 10) * Math.PI * 2 + 0.2;
        const [x, y] = at(t);
        const l = Math.hypot(x - cx, y - cy);
        b.circle(cx + ((x - cx) / l) * (l + 18), cy + ((y - cy) / l) * (l + 18), 6, '#7d98a3');
      }
      ctx.save();
      ctx.clip(housing);
      ctx.fillStyle = '#fff';
      ctx.fill(housing);
      const wedge = (from, to, paint) => {
        ctx.fillStyle = paint;
        ctx.beginPath();
        ctx.moveTo(...center);
        for (let i = 0; i <= 30; i++) {
          const a = from + ((to - from) * i) / 30;
          ctx.lineTo(center[0] + Math.cos(a) * 320, center[1] + Math.sin(a) * 320);
        }
        ctx.fill();
      };
      const angles = tips.map(([x, y]) => Math.atan2(y - center[1], x - center[0]));
      wedge(angles[0], angles[1], '#2aa7e0');
      wedge(angles[1], angles[2] + Math.PI * 2, '#9fb4bd');
      wedge(
        angles[2],
        angles[0],
        b.radial(cx + 150, cy - 74, 130, [
          [0, '#fff3a0'],
          [0.3, '#ffb020'],
          [0.75, '#f0381c'],
          [1, '#c81d12'],
        ]),
      );
      ctx.restore();
      const rotor = new Path2D();
      tips.forEach((tip, i) => {
        const next = tips[(i + 1) % 3];
        const mid = [(tip[0] + next[0]) / 2, (tip[1] + next[1]) / 2];
        const bulge = 1.44;
        if (!i) rotor.moveTo(...tip);
        rotor.quadraticCurveTo(
          center[0] + (mid[0] - center[0]) * bulge,
          center[1] + (mid[1] - center[1]) * bulge,
          ...next,
        );
      });
      ctx.fillStyle = '#eef2f3';
      ctx.fill(rotor);
      ctx.lineWidth = 7;
      ctx.lineJoin = 'round';
      ctx.stroke(rotor);
      ctx.lineWidth = 6;
      ctx.stroke(housing);
      b.circle(...center, 58, '#16323c', '#0a1a20', 6);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        b.circle(center[0] + Math.cos(a) * 55, center[1] + Math.sin(a) * 55, 5, '#eef2f3');
      }
      b.circle(cx, cy, 33, '#7d98a3', '#0a1a20', 6);
      b.circle(cx, cy, 8, '#0a1a20');
      b.text('NO', 28, 190, { size: 150, color: '#10262e' });
      b.text('PISTONS', 28, 312, { size: 100, fit: 288, color: '#10262e' });
      b.text('SO HOW DOES IT RUN?', 30, 354, {
        font: 'archivo',
        size: 29,
        fit: 284,
        weight: 800,
        stretch: 'condensed',
        color: '#10262e',
      });
    },
  },

  'automotive/mountain-road': {
    spp: 700,
    cam: { pos: [0.5, 15.5, 6.4], at: [0.1, 0, 0.2], fov: 34, aperture: 0.6, focus: 16.3 },
    sun: { dir: [-0.62, 0.5, -0.24], size: 0.03, e: [4.4, 3.4, 2.3] },
    look: { exposure: 1.12, sat: 1.12, contrast: 0.12 },
    glsl: `
      #define STEPK .8
      #define STEPS 240
      #define TMAX 40.
      const float CELL = .92;
      float roadZ(float x) { return 2.15 * sin(x * .44 + .5) + .4 * sin(x * .95); }
      float roadD(vec2 p) {
        float s = .946 * cos(p.x * .44 + .5) + .38 * cos(p.x * .95);
        return abs(p.y - roadZ(p.x)) / sqrt(1. + s * s);
      }
      /* Distance to the nearest of a set of scattered points: rounded clusters of leaves. */
      float clump(vec3 p) {
        vec3 c = floor(p), f = p - c;
        float m = 2.;
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) {
          vec3 g = vec3(i, j, k), h = c + g;
          vec3 o = g + .5 + .8 * (vec3(hash3(h), hash3(h + 17.), hash3(h + 43.)) - .5) - f;
          m = min(m, dot(o, o));
        }
        return sqrt(m);
      }
      /* Nearest treetop. Leaves a clearing along the road. */
      float trees(vec3 p, out vec2 cell) {
        float best = .9;
        cell = vec2(0);
        vec2 c = floor(p.xz / CELL);
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
          vec2 g = c + vec2(i, j);
          float h = hash2(g + 5.);
          vec2 o = (g + .5 + .6 * (vec2(hash2(g), hash2(g + 9.)) - .5)) * CELL;
          if (roadD(o) < .92 + .25 * h) continue;
          vec3 q = p - vec3(o.x, 0, o.y);
          float d;
          if (hash2(g + 70.) < .34) {
            float top = 1.7 + .9 * h, y = clamp(q.y / top, 0., 1.);
            d = max((length(q.xz) - .46 * (1.05 - y) + .1 * fract(q.y * 3.6)) * .75, q.y - top);
          } else {
            d = length((q - vec3(0, .95 + .35 * h, 0)) * vec3(1., .85, 1.)) - .4 - .2 * h;
            // The clusters are steep, so step through them slowly or rays jump into the crown.
            d = d < .2 ? (d + .2 * clump(p * 4.2) - .1) * .5 : d - .1;
          }
          if (d < best) { best = d; cell = g; }
        }
        return best;
      }
      vec3 carP(vec3 p) {
        p -= vec3(-1.5, .04, roadZ(-1.5) + .2);
        p.xz = rot(-.87) * p.xz;
        return p;
      }
      vec2 map(vec3 p) {
        vec2 cell, d = vec2(p.y + .04 * fbm(p * 2.) * smoothstep(.5, .7, roadD(p.xz)), 1.);
        d = U(d, vec2(p.y > 2.9 ? p.y - 2.65 : trees(p, cell), 2.));
        vec3 q = carP(p);
        d = U(d, vec2(rbox(q - vec3(0, .1, 0), vec3(.31, .08, .14), .05), 3.));
        return U(d, vec2(rbox(q - vec3(-.03, .19, 0), vec3(.17, .07, .115), .05), 4.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id > 2.5) return paint(vec3(id > 3.5 && n.y < .75 ? .02 : .85), .4);
        if (id > 1.5) {
          vec2 cell;
          trees(p, cell);
          float h = hash2(cell + 31.);
          vec3 c = h < .3 ? vec3(.72, .24, .02) : h < .55 ? vec3(.8, .43, .03) : h < .72 ? vec3(.46, .07, .02) : vec3(.3, .27, .03);
          if (hash2(cell + 70.) < .34) c = vec3(.025, .09, .045);
          return mk(c * (.62 + .62 * vnoise(p * 9.)) * (.85 + .3 * vnoise(p * 31.)), .95);
        }
        float d = roadD(p.xz);
        if (d < .52) {
          float dash = smoothstep(.03, .018, d) * step(.5, fract(p.x * 1.25));
          float edge = smoothstep(.026, .014, abs(d - .44));
          return mk(mix(vec3(.085, .088, .095) * (.9 + .2 * vnoise(p * 30.)), vec3(.88), max(dash, edge)), .85);
        }
        return mk(mix(vec3(.13, .08, .03), vec3(.36, .18, .04), vnoise(p * 11.)), .95);
      }
      vec3 sky(vec3 rd) { return vec3(.3, .4, .58); }
    `,
    post(b) {
      b.grade({ shadows: [0.0, 0.004, 0.02], lights: [0.02, 0.004, -0.02] });
      b.vignette(0.32);
    },
  },
};
