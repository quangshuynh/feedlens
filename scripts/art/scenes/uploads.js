import { BENCH } from '../engine/shapes.js';

const ORANGE = '#ff6a13';
const CREAM = '#f6ead4';

/**
 * Second Shelf's house style: one object on the workbench, a warm key light, a cool edge and a
 * short caption beside an orange bar. Each object supplies `thing` and `thingMat` (ids from 3).
 */
function onTheBench(caption, { glsl, defines = '', lights = [], cam, ...rest }) {
  return {
    cam: {
      pos: [-1.3, 1.95, 6.6],
      at: [0, 0.98, 0],
      fov: 29,
      aperture: 0.05,
      focus: 6.4,
      shift: [-0.52, 0],
      ...cam,
    },
    lights: [
      { p: [-3.8, 3.9, 3], at: [0, 0.9, 0], w: 1.3, h: 2.4, e: [48, 41, 31] },
      { p: [3.9, 2.6, -2.2], at: [0, 1, 0], w: 0.9, h: 2.8, e: [24, 33, 46] },
      { p: [3.4, 2.4, 4.4], at: [0, 0.9, 0], w: 1.6, h: 1.6, e: [3.4, 3, 2.7] },
      ...lights,
    ],
    look: { exposure: 1.1, sat: 1.1, contrast: 0.1 },
    ...rest,
    glsl: `
      ${defines}
      ${BENCH}
      ${glsl}
      vec2 map(vec3 p) { return U(bench(p), thing(p)); }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 2.5) return benchMat(id, p);
        return thingMat(id, p, n);
      }
      vec3 sky(vec3 rd) { return vec3(.014, .015, .018); }
    `,
    post(b) {
      b.bloom(16, 0.35, 0.72);
      b.scrim('left', 0.5, 0.62, '10,7,5');
      b.vignette(0.34, 0.6, 0.5);
      const size = 74;
      const step = size * 0.94;
      const top = 392 - step * (caption.length - 1) - size * 0.7;
      b.rect(32, top, 9, 392 - top, ORANGE, 2);
      caption.forEach((row, i) =>
        b.text(row, 56, 392 - step * (caption.length - 1 - i), {
          font: 'archivo',
          size,
          weight: 900,
          stretch: 'condensed',
          color: CREAM,
          shadow: { blur: 16, color: 'rgba(0,0,0,.55)' },
        }),
      );
      b.grain(0.02);
    },
  };
}

const radioDial = Object.assign(
  (ctx, w) => {
    ctx.fillStyle = '#ffd58a';
    ctx.fillRect(0, 0, w, w);
    ctx.translate(w / 2, w / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#4a1c06';
    ctx.strokeStyle = '#4a1c06';
    const numbers = ['55', '60', '70', '80', '100', '120', '140', '160'];
    for (let i = 0; i < 36; i++) {
      const a = -2.35 + (i / 35) * 4.7;
      ctx.lineWidth = i % 5 ? 5 : 11;
      ctx.beginPath();
      ctx.moveTo(Math.sin(a) * w * 0.44, -Math.cos(a) * w * 0.44);
      ctx.lineTo(Math.sin(a) * w * (i % 5 ? 0.4 : 0.38), -Math.cos(a) * w * (i % 5 ? 0.4 : 0.38));
      ctx.stroke();
      if (i % 5 === 0) {
        ctx.font = `800 ${w * 0.1}px Archivo`;
        ctx.fillText(numbers[i / 5], Math.sin(a) * w * 0.3, -Math.cos(a) * w * 0.3);
      }
    }
    ctx.rotate(0.75);
    ctx.fillStyle = '#d3290f';
    ctx.fillRect(-7, -w * 0.4, 14, w * 0.46);
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.07, 0, 7);
    ctx.fill();
  },
  { size: [768, 768] },
);

const clockFace = Object.assign(
  (ctx, w) => {
    ctx.fillStyle = '#f2ead6';
    ctx.fillRect(0, 0, w, w);
    ctx.translate(w / 2, w / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1b1712';
    ctx.strokeStyle = '#1b1712';
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const inner = i % 5 ? 0.45 : 0.435;
      ctx.lineWidth = i % 5 ? 4 : 11;
      ctx.beginPath();
      ctx.moveTo(Math.sin(a) * w * 0.47, -Math.cos(a) * w * 0.47);
      ctx.lineTo(Math.sin(a) * w * inner, -Math.cos(a) * w * inner);
      ctx.stroke();
    }
    ctx.font = `700 ${w * 0.115}px "Playfair Display"`;
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.fillText(String(i), Math.sin(a) * w * 0.355, -Math.cos(a) * w * 0.355);
    }
  },
  { size: [1024, 1024] },
);

const KEY_ROWS = ['1234567890-', 'QWERTYUIOP½', 'ASDFGHJKL;@', 'ZXCVBNM,.?!'];

const keyCaps = Object.assign(
  (ctx, w, h) => {
    ctx.fillStyle = '#f1e8d2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#16110d';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 74px Archivo';
    KEY_ROWS.forEach((row, y) =>
      [...row].forEach((c, x) => ctx.fillText(c, (x + 0.5) * (w / 11), (y + 0.5) * (h / 4) + 4)),
    );
  },
  { size: [1408, 512] },
);

const typedPage = Object.assign(
  (ctx, w, h) => {
    ctx.fillStyle = '#f7f1e2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#26221d';
    ctx.font = '700 58px monospace';
    ['Dear Ruth,', '', 'the e works again.', 'So does everything', 'else, more or less.'].forEach(
      (row, i) => ctx.fillText(row, 84, 300 + i * 96),
    );
  },
  { size: [900, 900] },
);

const recordLabel = Object.assign(
  (ctx, w) => {
    ctx.fillStyle = ORANGE;
    ctx.fillRect(0, 0, w, w);
    ctx.fillStyle = CREAM;
    ctx.fillRect(0, w * 0.56, w, w * 0.07);
    ctx.fillRect(0, w * 0.67, w, w * 0.035);
    ctx.fillStyle = '#2a0f04';
    ctx.textAlign = 'center';
    ctx.font = `900 ${w * 0.13}px Archivo`;
    ctx.fillText('SIDE A', w / 2, w * 0.3);
    ctx.font = `700 ${w * 0.055}px Archivo`;
    ctx.fillText('33⅓ RPM', w / 2, w * 0.84);
  },
  { size: [512, 512] },
);

export const uploads = {
  'uploads/desk-fan': onTheBench(['SEIZED', 'SOLID'], {
    cam: { at: [0, 1.24, 0], fov: 27.5, focus: 6.2, shift: [-0.56, 0] },
    glsl: `
      #define STEPK .8
      vec3 F(vec3 p) { p.xz = rot(-.5) * p.xz; return p; }
      vec2 thing(vec3 p) {
        p = F(p);
        float bound = box(p - vec3(0, 1.28, -.1), vec3(1.14, 1.3, .85));
        if (bound > .3) return vec2(bound, 3.);
        vec2 d = vec2(rcyl(p - vec3(0, .08, -.16), .64, .08, .06), 3.);
        float neck = smin(cone(p - vec3(0, .28, -.2), .16, .36, .12), seg(p, vec3(0, .3, -.2), vec3(0, 1.1, -.42), .09), .14);
        d = U(d, vec2(neck, 3.));
        vec3 q = p - vec3(0, 1.46, 0);
        q.yz = rot(.1) * q.yz;
        d = U(d, vec2(rcyl((q + vec3(0, 0, .5)).xzy, .3, .32, .16), 3.));
        d = U(d, vec2(rcyl(p - vec3(.36, .18, .12), .07, .05, .02), 6.));
        float r = length(q.xy), a = atan(q.y, q.x), i;
        vec3 t = polar(q.xzy, 4., i) - vec3(.5, 0, 0);
        t.yz = rot(.42 + .3 * t.x) * t.yz;
        float blade = max(abs(t.y + .25 * t.z * t.z) - .012, (length(t.xz / vec2(.4, .3)) - 1.) * .28);
        d = U(d, vec2(blade * .8, 4.));
        d = U(d, vec2(rcyl(q.xzy, .15, .13, .06), 4.));
        float w = abs(fract((a + .7 * r) * 32. / (2. * PI)) - .5) * 2. * PI * r / 32.;
        w = min(w, min(abs(r - .4), abs(r - .74)));
        float dome = abs(q.z) - .34 * sqrt(max(1.03 - r * r, 0.));
        float wire = max(length(vec2(w, dome * .8)) - .0125, max(.16 - r, r - 1.02));
        d = U(d, vec2(wire * .65, 5.));
        d = U(d, vec2(length(vec2(r - 1.02, max(abs(q.z) - .045, 0.))) - .028, 5.));
        return U(d, vec2(rcyl((q - vec3(0, 0, .345)).xzy, .18, .025, .015), 6.));
      }
      M thingMat(float id, vec3 p, inout vec3 n) {
        if (id < 3.5) return paint(vec3(.1, .37, .32), .4);
        if (id < 4.5) return paint(vec3(.86, .76, .55), .4);
        if (id < 5.5) return metal(vec3(.82, .8, .77), .2);
        return paint(vec3(.9, .2, .02), .4);
      }
    `,
  }),

  'uploads/radio': onTheBench(['FIRST SOUND', 'IN 40 YEARS'], {
    tex: [radioDial],
    cam: { pos: [-1.1, 1.75, 6.6], at: [0, 1.06, 0], fov: 31, shift: [-0.74, 0] },
    glsl: `
      vec3 F(vec3 p) { p.xz = rot(-.34) * p.xz; p.y -= .9; return p; }
      vec2 thing(vec3 p) {
        p = F(p);
        float bound = box(p, vec3(1.4, .92, .68));
        if (bound > .3) return vec2(bound, 3.);
        float body = rbox(p, vec3(1.32, .82, .46), .24);
        body = smin(body, rbox(p - vec3(0, -.7, 0), vec3(1.36, .1, .5), .08), .06);
        vec3 g = p - vec3(-.44, .08, .46);
        body = smax(body, -rbox(g, vec3(.68, .54, .09), .08), .03);
        vec2 d = vec2(body, 3.);
        d = U(d, vec2(rbox(g + vec3(0, 0, .08), vec3(.68, .54, .02), .01), 4.));
        float bar = rbox(vec3(g.x, (fract(g.y * 6.5 + .5) - .5) / 6.5, g.z + .02), vec3(.69, .03, .05), .025);
        d = U(d, vec2(max(bar, abs(g.y) - .5) * .9, 3.));
        d = U(d, vec2(rbox(g, vec3(.035, .54, .06), .03), 5.));
        vec3 k = p - vec3(.76, .24, .47);
        d = U(d, vec2(torus(k.xzy, .37, .04), 5.));
        d = U(d, vec2(rcyl(k.xzy, .36, .02, .005), 6.));
        vec3 b = vec3(abs(p.x - .76) - .21, p.y + .4, p.z - .52);
        float ribs = .008 * cos(atan(b.y, b.x) * 16.);
        d = U(d, vec2(rcyl(b.xzy, .135 + ribs, .09, .035) * .9, 7.));
        return U(d, vec2(rbox(vec3(abs(p.x) - 1., p.y + .86, abs(p.z) - .3), vec3(.13, .04, .08), .02), 8.));
      }
      M thingMat(float id, vec3 p, inout vec3 n) {
        vec3 q = F(p);
        if (id < 3.5) return paint(mix(vec3(.13, .016, .01), vec3(.32, .06, .022), smoothstep(.4, .75, fbm(q * vec3(2., 5., 2.) + fbm(q * 3.) * 2.))), .4);
        if (id < 4.5) return mk(vec3(.62, .47, .26) * (.6 + .4 * step(.5, fract(q.x * 26.)) * step(.5, fract(q.y * 26.))), .95);
        if (id < 5.5) return metal(vec3(.95, .7, .36), .2);
        if (id < 6.5) return M(vec3(.02), .05, 0., 1., tex0((q.xy - vec2(.76, .24)) / .72 + .5) * 1.5, 1.);
        if (id < 7.5) return paint(vec3(.8, .7, .5), .45);
        return mk(vec3(.02), .7);
      }
    `,
  }),

  'uploads/vise': onTheBench(['90 LB', 'OF RUST'], {
    cam: { pos: [-0.9, 2.0, 6.4], at: [0.1, 0.94, 0], fov: 28, shift: [-0.68, 0] },
    glsl: `
      vec3 F(vec3 p) { p.x += .3; p.xz = rot(.36) * p.xz; return p / 1.12; }
      vec2 thing(vec3 p) {
        p = F(p);
        float bound = box(p - vec3(.25, .8, 0), vec3(1.6, .85, .8));
        if (bound > .3) return vec2(bound * 1.12, 3.);
        float body = rcyl(p - vec3(-.3, .09, 0), .7, .09, .04);
        body = smin(body, rbox(p - vec3(-.3, .5, 0), vec3(.36, .42, .32), .12), .16);
        body = smin(body, rbox(p - vec3(-.72, .98, 0), vec3(.44, .14, .3), .05), .16);
        body = smin(body, rbox(p - vec3(-.05, 1.03, 0), vec3(.15, .3, .58), .05), .14);
        float jaw = rbox(p - vec3(.66, 1.0, 0), vec3(.15, .33, .58), .05);
        jaw = smin(jaw, rbox(p - vec3(.82, .62, 0), vec3(.3, .26, .3), .09), .2);
        vec2 d = vec2(min(body, jaw) - .02 * (fbm(p * 7.) - .5), 3.);
        d = U(d, vec2(rbox(p - vec3(.55, .58, 0), vec3(.95, .16, .16), .03), 4.));
        float grip = .008 * step(.5, fract((p.y + p.z) * 11.)) * step(.5, fract((p.y - p.z) * 11.));
        d = U(d, vec2(rbox(p - vec3(.13, 1.2, 0), vec3(.035, .13, .57), .01) + grip, 5.));
        d = U(d, vec2(rbox(p - vec3(.48, 1.2, 0), vec3(.035, .13, .57), .01) + grip, 5.));
        d = U(d, vec2(rcyl((p - vec3(1.28, .6, 0)).yxz, .19, .18, .05), 4.));
        vec3 dir = vec3(0, .93, .36), c = vec3(1.36, .6, 0);
        d = U(d, vec2(seg(p, c - dir * .66, c + dir * .5, .046), 4.));
        d = U(d, vec2(min(length(p - c + dir * .68), length(p - c - dir * .52)) - .085, 4.));
        for (int i = 0; i < 3; i++) {
          float a = float(i) * 2.094 + .5;
          d = U(d, vec2(rcyl(p - vec3(-.3 + .55 * cos(a), .2, .55 * sin(a)), .075, .04, .01), 4.));
        }
        return vec2(d.x * 1.12 * .9, d.y);
      }
      M thingMat(float id, vec3 p, inout vec3 n) {
        vec3 q = F(p);
        n = normalize(n + (vec3(vnoise(q * 34.), vnoise(q * 34. + 7.), vnoise(q * 34. + 13.)) - .5) * .4);
        vec3 rust = mix(vec3(.12, .035, .012), vec3(.5, .18, .05), fbm(q * 6.));
        rust = mix(rust, vec3(.62, .28, .09), step(.72, vnoise(q * 33.)) * .4);
        if (id < 3.5) {
          float left = smoothstep(.5, .57, fbm(q * 2.6 + 3.) + .12 * (vnoise(q * 21.) - .5));
          return M(mix(rust, vec3(.05, .19, .27), left), mix(.85, .42, left), 0., .12 * left, vec3(0), 1.);
        }
        if (id > 4.5) return M(mix(rust, vec3(.5, .48, .45), smoothstep(.45, .6, fbm(q * 5. + 8.))), .45, .3, 0., vec3(0), 1.);
        return mk(mix(rust, vec3(.3, .28, .26), smoothstep(.5, .62, fbm(q * 4. + 2.)) * .7), .6);
      }
    `,
  }),

  'uploads/mantel-clock': onTheBench(['IT TICKS', 'AGAIN'], {
    tex: [clockFace],
    cam: { pos: [-1.1, 1.6, 6.8], at: [0, 0.98, 0], shift: [-0.62, 0] },
    glsl: `
      vec3 F(vec3 p) { p.xz = rot(-.32) * p.xz; return p; }
      vec2 thing(vec3 p) {
        p = F(p);
        float bound = box(p - vec3(0, .85, 0), vec3(1.8, .9, .5));
        if (bound > .3) return vec2(bound, 3.);
        float side = smin(length(p.xy - vec2(0, .92)) - .8, box2(p.xy - vec2(0, .2), vec2(1.62, .1)), .85);
        float body = ext(max(side, .1 - p.y) + .05, p.z, .28) - .05;
        vec2 d = vec2(body * .85, 3.);
        d = U(d, vec2(rbox(p - vec3(0, .07, 0), vec3(1.76, .07, .42), .03), 4.));
        vec3 q = p - vec3(0, .92, .34);
        d = U(d, vec2(torus(q.xzy, .62, .055), 5.));
        d = U(d, vec2(rcyl(q.xzy, .61, .012, .004), 6.));
        d = U(d, vec2(max(seg(q, vec3(0, 0, .035), vec3(-.21, .24, .035), .024), abs(q.z - .035) - .007), 7.));
        d = U(d, vec2(max(seg(q, vec3(0, 0, .05), vec3(.28, .36, .05), .017), abs(q.z - .05) - .007), 7.));
        return U(d, vec2(rcyl(q.xzy, .04, .07, .015), 5.));
      }
      M thingMat(float id, vec3 p, inout vec3 n) {
        vec3 q = F(p);
        if (id < 3.5) return paint(wood(q * vec3(1.2, 1.2, 1.) + 3., vec3(.09, .026, .009), vec3(.36, .13, .045)), .4);
        if (id < 4.5) return paint(vec3(.035, .012, .006), .35);
        if (id < 5.5) return metal(vec3(.96, .72, .36), .16);
        if (id < 6.5) return M(tex0((q.xy - vec2(0, .92)) / 1.2 + .5), .4, 0., .7, vec3(0), 1.);
        return M(vec3(.012, .014, .03), .25, 0., .4, vec3(0), 1.);
      }
    `,
  }),

  'uploads/typewriter': onTheBench(['44 STUCK', 'KEYS'], {
    tex: [keyCaps, typedPage],
    cam: { pos: [-1.2, 2.9, 6.3], at: [0, 0.98, -0.1], fov: 30, focus: 6.3, shift: [-0.58, 0] },
    glsl: `
      vec3 F(vec3 p) { p.xz = rot(-.4) * p.xz; return p; }
      float rowY(float k) { return .455 + k * .088; }
      float rowX(float k) { return (k < .5 ? .02 : k < 1.5 ? -.06 : k < 2.5 ? -.1 : -.16); }
      vec3 keyOf(vec3 p, out vec2 cell) {
        float k = clamp(floor((.98 - p.z) / .205 + .5), 0., 3.);
        float x = p.x - rowX(k), c = clamp(floor(x / .2 + .5), -5., 5.);
        cell = vec2(c + 5., k);
        return vec3(x - c * .2, p.y - rowY(k), p.z - .98 + k * .205);
      }
      vec2 thing(vec3 p) {
        p = F(p);
        float bound = box(p - vec3(0, 1.05, 0), vec3(1.8, 1.1, 1.3));
        if (bound > .3) return vec2(bound, 3.);
        float body = rbox(p - vec3(0, .45, 0), vec3(1.32, .45, 1.2), .16);
        float slope = (p.y - .36 - (1. - p.z) * .43) * .92;
        body = smax(body, slope - .15, .06);
        body = smax(body, -max(-slope, abs(p.x) - 1.16), .05);
        body = smax(body, -ell(p - vec3(0, .98, -.34), vec3(.72, .3, .34)), .05);
        vec2 d = vec2(body * .9, 3.);
        d = U(d, vec2(max(max(slope + .03, abs(p.x) - 1.17), max(p.z - 1.12, -p.z - .3)), 4.));
        vec3 c = p - vec3(0, 1.0, -.74);
        d = U(d, vec2(rbox(c + vec3(0, .08, .1), vec3(1.42, .07, .2), .04), 5.));
        d = U(d, vec2(rcyl(c.yxz, .16, 1.34, .01), 4.));
        d = U(d, vec2(rcyl(vec3(c.y, abs(c.x) - 1.5, c.z), .18, .09, .03), 4.));
        d = U(d, vec2(seg(p, vec3(-1.42, 1.08, -.6), vec3(-1.72, 1.26, -.18), .032), 5.));
        d = U(d, vec2(rbox(c - vec3(0, .17, .06), vec3(1.05, .012, .03), .01), 5.));
        vec3 q = c - vec3(-.05, .72, -.13);
        q.z += .1 * (q.y + .7) * (q.y + .7);
        d = U(d, vec2(box(q, vec3(.74, .72, .004)) * .9, 6.));
        vec2 cell;
        vec3 k = keyOf(p, cell);
        d = U(d, vec2(rcyl(k, .084, .024, .012), 7.));
        d = U(d, vec2(rcyl(k + vec3(0, .07, 0), .02, .07, .01), 5.));
        d = U(d, vec2(rbox(p - vec3(0, .37, 1.16), vec3(.62, .03, .055), .025), 7.));
        for (int i = 0; i < 9; i++) {
          float a = (float(i) - 4.) * .21;
          d = U(d, vec2(seg(p, vec3(sin(a) * .56, .74 + .02 * cos(a), -.34 + .22 * cos(a)), vec3(sin(a) * .16, .72, -.44), .012), 5.));
        }
        return d;
      }
      M thingMat(float id, vec3 p, inout vec3 n) {
        vec3 q = F(p);
        if (id < 3.5) return paint(vec3(.52, .035, .03), .42);
        if (id < 4.5) return M(vec3(.015), .45, 0., .15, vec3(0), 1.);
        if (id < 5.5) return metal(vec3(.78, .76, .72), .2);
        if (id < 6.5) {
          vec3 s = q - vec3(-.05, 1.72, -.87);
          return mk(tex1(vec2(s.x / 1.48, s.y / 1.44) + .5), .9);
        }
        if (q.z > 1.09) return paint(vec3(.02), .4);
        vec2 cell;
        vec3 k = keyOf(q, cell);
        if (length(k.xz) > .068) return metal(vec3(.8), .2);
        vec2 uv = vec2(cell.x + .5 + k.x / .16, 3.5 - (3. - cell.y) - k.z / .16) / vec2(11., 4.);
        return M(tex0(uv), .35, 0., .5, vec3(0), 1.);
      }
    `,
  }),

  'uploads/turntable': onTheBench(['WHY IT', 'STOPPED'], {
    tex: [recordLabel],
    cam: { pos: [-1.3, 3.3, 5.9], at: [0.05, 0.42, 0], fov: 30, focus: 6.4, shift: [-0.55, 0] },
    glsl: `
      vec3 F(vec3 p) { p.xz = rot(-.42) * p.xz; return p; }
      const vec3 PIVOT = vec3(1.22, .74, -.74), TIP = vec3(.36, .56, .5);
      vec2 thing(vec3 p) {
        p = F(p);
        float bound = box(p - vec3(0, .45, 0), vec3(1.7, .5, 1.3));
        if (bound > .3) return vec2(bound, 3.);
        vec2 d = vec2(rbox(p - vec3(0, .22, 0), vec3(1.62, .15, 1.24), .04), 3.);
        d = U(d, vec2(rbox(p - vec3(0, .375, 0), vec3(1.55, .015, 1.17), .012), 4.));
        d = U(d, vec2(rcyl(vec3(abs(p.x) - 1.3, p.y - .04, abs(p.z) - .95), .13, .045, .02), 5.));
        vec3 r = p - vec3(-.32, .44, 0);
        d = U(d, vec2(rcyl(r, 1.08, .045, .012), 6.));
        d = U(d, vec2(rcyl(r - vec3(0, .06, 0), 1.03, .014, .006), 7.));
        d = U(d, vec2(rcyl(r - vec3(0, .07, 0), .36, .01, .004), 8.));
        d = U(d, vec2(rcyl(r - vec3(0, .1, 0), .022, .06, .01), 6.));
        d = U(d, vec2(rcyl(p - vec3(PIVOT.x, .5, PIVOT.z), .2, .12, .03), 6.));
        d = U(d, vec2(rcyl(p - vec3(PIVOT.x, .64, PIVOT.z), .1, .12, .03), 6.));
        vec3 dir = normalize(PIVOT - TIP);
        d = U(d, vec2(seg(p, TIP, PIVOT + dir * .3, .024), 6.));
        d = U(d, vec2(seg(p, PIVOT + dir * .16, PIVOT + dir * .3, .1), 5.));
        vec3 h = p - TIP;
        h.xz = rot(.61) * h.xz;
        d = U(d, vec2(rbox(h - vec3(0, 0, .02), vec3(.055, .03, .13), .015), 5.));
        d = U(d, vec2(rcyl(p - vec3(1.24, .42, .86), .1, .035, .012), 9.));
        return U(d, vec2(rcyl(p - vec3(1.24, .42, .54), .1, .035, .012), 6.));
      }
      M thingMat(float id, vec3 p, inout vec3 n) {
        vec3 q = F(p);
        if (id < 3.5) return M(wood(q * vec3(1.1, 1., 1.) + 5., vec3(.12, .045, .016), vec3(.42, .19, .075)), .38, 0., .5, vec3(0), 1.);
        if (id < 4.5) return M(vec3(.74, .69, .58), .42, 0., .15, vec3(0), 1.);
        if (id < 5.5) return M(vec3(.018), .4, 0., .2, vec3(0), 1.);
        if (id < 6.5) return metal(vec3(.8, .79, .77), .2);
        vec3 r = q - vec3(-.32, .5, 0);
        float l = length(r.xz);
        if (id < 7.5) {
          vec3 out_ = vec3(rot(.42) * r.xz / l, 0).xzy;
          float band = step(.985, 1. - .03 * step(.93, vnoise(vec3(floor(l * 24.), 1., 2.))));
          n = normalize(n + out_ * sin(l * 420.) * .2 * band * step(l, 1.));
          return M(vec3(.012), .2, 0., .35, vec3(0), 1.);
        }
        if (id < 8.5) return mk(tex0(rot(.3) * vec2(r.x, -r.z) / .72 + .5), .6);
        return paint(vec3(.95, .24, .02), .4);
      }
    `,
  }),

  'uploads/lantern': onTheBench(['LIT AFTER', '60 YEARS'], {
    defines: `
      #define HAS_GLASS
      #define BOUNCES 9
    `,
    spp: 2200,
    cam: { pos: [-1.1, 1.75, 6.6], at: [0, 1.2, 0], fov: 29, shift: [-0.55, 0] },
    lights: [
      { p: [0, 1.02, 0], at: [-3, 0.8, 4], w: 0.11, h: 0.34, e: [330, 172, 58] },
      { p: [0, 1.02, 0], at: [4, 0.8, 1.4], w: 0.11, h: 0.34, e: [330, 172, 58] },
      { p: [0, 1.02, 0], at: [-0.6, 0.9, -4], w: 0.11, h: 0.34, e: [330, 172, 58] },
    ],
    look: { exposure: 1.0, sat: 1.12, contrast: 0.12 },
    glsl: `
      float globe(vec3 p) {
        float y = p.y - 1.1;
        float r = .3 + .17 * cos(clamp(y * 3., -1.5, 1.5));
        return max((length(p.xz) - r) * .85, abs(y) - .47);
      }
      float glass(vec3 p) { float g = globe(p); return max(g, -g - .035); }
      vec2 thing(vec3 p) {
        p.xz = rot(-.35) * p.xz;
        float bound = box(p - vec3(0, 1.3, 0), vec3(1., 1.32, .75));
        if (bound > .3) return vec2(bound, 3.);
        float tank = smin(rcyl(p - vec3(0, .19, 0), .66, .19, .1), ell(p - vec3(0, .36, 0), vec3(.5, .18, .5)), .08);
        vec2 d = vec2(tank, 3.);
        d = U(d, vec2(rcyl(p - vec3(0, .02, 0), .7, .03, .015), 3.));
        d = U(d, vec2(rcyl(p - vec3(0, .59, 0), .33, .035, .015), 4.));
        d = U(d, vec2(cone(p - vec3(0, .7, 0), .08, .2, .09), 4.));
        d = U(d, vec2(rcyl(p - vec3(.4, .43, .3), .1, .05, .02), 4.));
        vec3 q = vec3(abs(p.x), p.yz);
        float tube = seg(q, vec3(.52, .3, 0), vec3(.76, .52, 0), .055);
        tube = smin(tube, seg(q, vec3(.76, .52, 0), vec3(.76, 1.6, 0), .055), .08);
        tube = smin(tube, seg(q, vec3(.76, 1.6, 0), vec3(.3, 1.9, 0), .055), .08);
        d = U(d, vec2(tube, 3.));
        d = U(d, vec2(min(torus(p - vec3(0, .9, 0), .485, .013), torus(p - vec3(0, 1.32, 0), .485, .013)), 4.));
        d = U(d, vec2(rcyl(p - vec3(0, 1.63, 0), .34, .05, .02), 3.));
        d = U(d, vec2(cone(p - vec3(0, 1.8, 0), .13, .32, .18), 3.));
        d = U(d, vec2(rcyl(p - vec3(0, 2.0, 0), .22, .08, .04), 3.));
        vec3 h = p - vec3(0, 1.66, 0);
        d = U(d, vec2(max(length(vec2(length(h.xy / vec2(1., 1.12)) - .8, h.z)) - .017, -h.y), 4.));
        vec3 f = p - vec3(0, .98, 0);
        float r = .075 * (1. - smoothstep(-.05, .24, f.y)) + .006;
        return U(d, vec2(max(length(f.xz) - r * smoothstep(-.2, -.08, f.y), abs(f.y - .02) - .2) * .6, 5.));
      }
      M thingMat(float id, vec3 p, inout vec3 n) {
        if (id < 3.5) return paint(vec3(.02, .1, .24), .45);
        if (id < 4.5) return metal(vec3(.92, .68, .36), .26);
        return glow(mix(vec3(9., 4.6, 1.3), vec3(16., 10.5, 4.6), smoothstep(1.15, .85, p.y)));
      }
    `,
  }),

  'uploads/toaster': onTheBench(['WORTH', 'FIXING?'], {
    cam: { pos: [-1.2, 1.95, 6.5], at: [0, 0.98, 0], shift: [-0.58, 0] },
    lights: [
      { p: [-0.6, 3.2, 5.4], at: [0, 0.8, 0], w: 3.4, h: 0.5, e: [11, 10, 9] },
      { p: [0.4, 5.2, 0.6], at: [0, 0.8, 0], w: 3.4, h: 2.4, e: [4.6, 4.4, 4.2] },
      { p: [-1.6, 0.9, 6.2], at: [0, 0.8, 0], w: 1.5, h: 0.7, e: [3.4, 3.1, 2.8] },
    ],
    glsl: `
      vec3 F(vec3 p) { p.xz = rot(-.44) * p.xz; p.y -= .8; return p; }
      float slice(vec3 q) {
        float crumb = rbox2(q.xy, vec2(.56, .5), .12);
        crumb = smin(crumb, length(vec2(abs(q.x) - .4, q.y - .4)) - .2, .05);
        return ext(crumb, q.z, .05) - .015;
      }
      vec3 loaf(vec3 p) { return vec3(p.x - (p.z > 0. ? -.02 : .03), p.y - (p.z > 0. ? .62 : .7), abs(p.z) - .19); }
      vec2 thing(vec3 p) {
        p = F(p);
        float bound = box(p - vec3(.05, .25, 0), vec3(1.5, 1.1, .7));
        if (bound > .3) return vec2(bound, 3.);
        float body = rbox(p, vec3(1.18, .7, .56), .32);
        body = smax(body, -p.y - .56, .04);
        float lines = smoothstep(.028, .008, abs(abs(p.y + .12) - .11)) + smoothstep(.028, .008, abs(p.y + .12));
        body -= .02 * lines * smoothstep(.62, .4, abs(p.x) * .5);
        body = smax(body, -box(vec3(p.x, p.y - .6, abs(p.z) - .19), vec3(.68, .4, .085)), .03);
        vec2 d = vec2(body * .9, 3.);
        d = U(d, vec2(rbox(p + vec3(0, .65, 0), vec3(1.12, .1, .5), .05), 4.));
        d = U(d, vec2(rbox(vec3(abs(p.x) - 1.24, p.y + .06, p.z), vec3(.12, .07, .34), .06), 4.));
        d = U(d, vec2(rbox(p - vec3(1.3, .3, 0), vec3(.12, .035, .1), .03), 4.));
        d = U(d, vec2(rcyl((p - vec3(.72, -.4, .56)).xzy, .11, .05, .02), 4.));
        return U(d, vec2(slice(loaf(p)) * .9, 5.));
      }
      M thingMat(float id, vec3 p, inout vec3 n) {
        vec3 q = F(p);
        if (id < 3.5) return metal(vec3(.88, .87, .85), .07);
        if (id < 4.5) return M(vec3(.02, .012, .01), .3, 0., .5, vec3(0), 1.);
        vec3 s = loaf(q);
        float edge = min(.56 - abs(s.x), .56 - s.y);
        float toast = smoothstep(.24, .02, edge) * .6 + .55 * fbm(q * 6.) ;
        vec3 c = mix(vec3(.82, .52, .22), vec3(.3, .12, .035), smoothstep(.2, .85, toast));
        return mk(abs(s.z) < .045 ? vec3(.34, .15, .05) : c * (.8 + .4 * vnoise(q * 40.)), .9);
      }
    `,
  }),
};
