const tex = (size, draw) => Object.assign(draw, { size });

/** Products on seamless paper, macro hardware and one screen recording style frame. */
export const technology = {
  'technology/folding-phone': {
    cam: {
      pos: [1.5, 1.55, 4.3],
      at: [0.05, 0.62, 0.1],
      fov: 31,
      aperture: 0.035,
      focus: 4.4,
      shift: [-0.8, 0.02],
    },
    tex: [
      tex([720, 1536], (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, w, h);
        [
          [0, '#ff8a5c'],
          [0.42, '#ff4f7a'],
          [0.75, '#7a3cf0'],
          [1, '#1c1f6b'],
        ].forEach((s) => g.addColorStop(...s));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 0.28;
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = i % 2 ? '#fff' : '#ffd07a';
          ctx.beginPath();
          ctx.ellipse(w * (0.2 + i * 0.16), h * (0.72 - i * 0.05), 420, 90 + i * 14, -0.5, 0, 7);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.font = '500 210px Archivo';
        ctx.fillText('9:41', w / 2, 330);
        ctx.font = '600 44px Archivo';
        ctx.fillText('Tuesday 12 May', w / 2, 410);
        const icons = [
          '#fff',
          '#1fc46b',
          '#ffcf33',
          '#2a8dff',
          '#ff5a4e',
          '#16181d',
          '#fff',
          '#9b6bff',
        ];
        icons.forEach((c, i) => {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.roundRect(70 + (i % 4) * 156, 1080 + ((i / 4) | 0) * 190, 116, 116, 30);
          ctx.fill();
        });
      }),
    ],
    lights: [
      { p: [-3.4, 4.6, 3.2], at: [0, 0.5, 0], w: 3, h: 3, e: [13, 12.6, 12] },
      { p: [4.4, 2.6, -1.5], at: [0, 0.6, 0], w: 1.4, h: 3.4, e: [14, 12, 10] },
    ],
    look: { exposure: 1.05, sat: 1.08 },
    glsl: `
      const float TILT = .5;
      vec3 upper(vec3 p) { p.y -= .07; p.yz = rot(-TILT) * p.yz; return p; }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        d.x = smin(d.x, p.z + 3.2, 2.2);
        vec3 a = p - vec3(0, .07, .8), b = upper(p) - vec3(0, .8, 0);
        float lo = rbox(a, vec3(.72, .045, .77), .04), up = rbox(b, vec3(.72, .77, .045), .04);
        d = U(d, vec2(lo, 2.));
        d = U(d, vec2(up, 3.));
        d = U(d, vec2(rcyl((p - vec3(0, .055, -.02)).yxz, .075, .66, .02), 4.));
        d = U(d, vec2(rcyl((b - vec3(0, .66, .05)).xzy, .022, .003, .002), 5.));
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(vec3(.8, .66, .5), .8);
        if (id > 3.5 && id < 4.5) return metal(vec3(.62, .6, .58), .22);
        if (id > 4.5) return mk(vec3(.005), .1);
        vec2 uv; bool face;
        if (id < 2.5) { vec3 a = p - vec3(0, .07, .8); uv = vec2(a.x / 1.36 + .5, .5 - (a.z + .73) / 1.5 * .5); face = a.y > .03; }
        else { vec3 b = upper(p) - vec3(0, .8, 0); uv = vec2(b.x / 1.36 + .5, .5 + (b.y + .73) / 1.5 * .5); face = b.z > .03; }
        if (face && in01(uv)) {
          float crease = smoothstep(.02, .0, abs(uv.y - .5));
          n = normalize(n + vec3(0, crease * .25, crease * .1));
          return M(vec3(.01), .06, 0., 1., tex0(uv) * 1.25, 1.);
        }
        return M(vec3(.05, .055, .07), .3, .6, .4, vec3(0), 1.);
      }
      vec3 sky(vec3 rd) { return vec3(.5, .46, .42); }
    `,
    post(b) {
      b.lines(['ONE', 'YEAR', 'LATER'], 32, 146, { size: 116, leading: 1.0, color: '#24120a' });
      b.vignette(0.18);
    },
  },

  'technology/silent-pc': {
    cam: {
      pos: [-3.3, 1.9, 4.6],
      at: [0.1, 0.78, 0],
      fov: 30,
      aperture: 0.03,
      shift: [-0.42, 0.04],
    },
    lights: [
      { p: [-4.6, 3.6, 0.6], at: [0, 0.8, 0], w: 1.6, h: 3, e: [22, 20, 17] },
      { p: [2.6, 4.4, -2.4], at: [0, 0.8, 0], w: 3.2, h: 0.8, e: [18, 20, 24] },
      { p: [3.6, 1.2, 4], at: [0, 0.8, 0], w: 1, h: 2, e: [3, 2.4, 1.8] },
    ],
    look: { exposure: 1.1, sat: 1.05, contrast: 0.1 },
    glsl: `
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        d = U(d, vec2(p.z + 3., 5.));
        vec3 q = p - vec3(.1, .88, 0);
        q.xz = rot(.12) * q.xz;
        d = U(d, vec2(rbox(q, vec3(.62, .82, .86), .05), 2.));
        float s = abs(q.x);
        if (s < 1.3) {
          float z = clamp(floor(q.z / .1 + .5), -8., 8.) * .1;
          float fin = rbox(vec3(s - .78, q.y, q.z - z), vec3(.17, .8, .016), .008);
          d = U(d, vec2(fin, 3.));
        }
        d = U(d, vec2(rcyl((q - vec3(.4, .62, .87)).xzy, .055, .012, .008), 4.));
        d = U(d, vec2(rbox(vec3(q.x + .2, q.y + .55, q.z - .87), vec3(.28, .012, .01), .005), 6.));
        d = U(d, vec2(rcyl(p - vec3(-1.75, .1, 1.05), .2, .1, .03), 7.));
        for (int i = 0; i < 7; i++) {
          float a = float(i) * 2.4, h = .5 + .28 * hash1(float(i));
          vec3 tip = vec3(-1.75 + cos(a) * .34, .2 + h, 1.05 + sin(a) * .34);
          vec3 leaf = p - tip;
          leaf.xz = rot(-a) * leaf.xz; leaf.xy = rot(.7) * leaf.xy;
          d = U(d, vec2(ell(leaf, vec3(.24, .025, .1)) * .7, 8.));
          d = U(d, vec2(seg(p, vec3(-1.75, .15, 1.05), tip, .009), 8.));
        }
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return M(vec3(.5, .47, .43), .45, 0., .05, vec3(0), 1.);
        if (id < 2.5) return M(wood(p.yxz * .8, vec3(.075, .03, .013), vec3(.3, .145, .06)), .4, 0., .22, vec3(0), 1.);
        if (id < 3.5) return metal(vec3(.09, .092, .1), .34);
        if (id < 4.5) return M(vec3(.05), .3, 0., 0., vec3(2.6, 2.3, 1.9), 1.);
        if (id < 5.5) return mk(vec3(.33, .35, .34), .95);
        if (id < 6.5) return mk(vec3(.01), .5);
        if (id < 7.5) return mk(vec3(.62, .57, .5), .8);
        return M(vec3(.05, .13, .045), .4, 0., .15, vec3(0), 1.);
      }
      vec3 sky(vec3 rd) { return vec3(.05); }
    `,
    post(b) {
      b.text('0', 24, 244, {
        font: 'archivo',
        size: 250,
        weight: 250,
        stretch: 'condensed',
        color: '#fff',
      });
      b.text('dB', 158, 244, {
        font: 'archivo',
        size: 96,
        weight: 300,
        stretch: 'condensed',
        color: '#fff',
      });
      b.vignette(0.35, 0.6, 0.5);
      b.grain(0.014);
    },
  },

  'technology/keyboard-macro': {
    cam: {
      pos: [-1.5, 1.45, 2.7],
      at: [0.12, 0.2, -0.05],
      fov: 30,
      aperture: 0.12,
      focus: 3.1,
      roll: -0.08,
    },
    tex: [
      tex([2048, 1280], (ctx, w, h) => {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#fff';
        ctx.font = '700 120px Archivo';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ['12345678', 'QWERTYUI', 'ASDFGHJK', 'ZXCVBNM,', '~<>/[]=-'].forEach((row, y) =>
          [...row].forEach((c, x) => ctx.fillText(c, 96 + x * 256, 96 + y * 256)),
        );
      }),
    ],
    lights: [
      { p: [-2.4, 3.6, -3], at: [0, 0.2, 0], w: 3.4, h: 1.2, e: [22, 21, 19] },
      { p: [3.6, 2.4, 1], at: [0, 0.2, 0], w: 0.8, h: 2.4, e: [18, 11, 6] },
    ],
    look: { exposure: 1.1, sat: 1.12, contrast: 0.08 },
    glsl: `
      vec2 cellOf(vec3 p) { float r = floor(p.z / .62 + .5); return vec2(floor((p.x + r * .16) / .62 + .5), r); }
      vec3 keyP(vec3 p, vec2 c) { return p - vec3(c.x * .62 - c.y * .16, .26 - .035 * c.y, c.y * .62); }
      float cap(vec3 q) {
        float t = clamp((q.y + .2) / .4, 0., 1.), w = mix(.285, .2, t);
        float d = max(rbox2(q.xz - vec2(0, -.03 * t), vec2(w, w), .07), abs(q.y) - .2);
        float dish = length(vec3(q.x, q.y - 1.02, q.z * .25)) - .86;
        return smax(d, -dish, .03);
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y + .06, 1.);
        vec2 c = cellOf(p);
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
          vec2 g = c + vec2(i, j);
          vec3 q = keyP(p, g);
          if (abs(g.y) > 3.) continue;
          d = U(d, vec2(cap(q) * .8 - .006, 2.));
        }
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return metal(vec3(.12), .4);
        vec2 c = cellOf(p);
        vec3 q = keyP(p, c);
        float h = hash2(c + 11.);
        vec3 col = vec3(.68, .62, .5);
        vec3 ink = vec3(.045, .05, .06);
        if (c == vec2(0, 0)) { col = vec3(.86, .2, .03); ink = vec3(.95, .9, .8); }
        else if (c.x < -1.5 || h > .86) { col = vec3(.05, .15, .16); ink = vec3(.8, .75, .62); }
        vec2 uv = (vec2(mod(c.x + 4., 8.), mod(c.y + 2., 5.)) + clamp(vec2(q.x, q.z) / .4 + vec2(.62, .6), 0., 1.)) / vec2(8, 5);
        float t = q.y > .1 && abs(q.x) < .2 && abs(q.z) < .2 ? textureLod(uTex0, vec2(uv.x, 1. - uv.y), 0.).r : 0.;
        n = normalize(n + (vnoise(p * 130.) - .5) * .06);
        return M(mix(col, ink, t), .5, 0., .06, vec3(0), 1.);
      }
      vec3 sky(vec3 rd) { return vec3(.03); }
    `,
    post(b) {
      b.bloom(16, 0.25, 0.75);
      b.vignette(0.4);
      b.grain(0.014);
    },
  },

  'technology/cancelled-the-cloud': {
    cam: { pos: [2.7, 1.5, 5.2], at: [0.2, 0.98, 0], fov: 30, aperture: 0.03, shift: [-0.5, 0] },
    lights: [
      { p: [-3.4, 3.4, 3], at: [0, 1, 0], w: 1.4, h: 2.4, e: [12, 17, 26] },
      { p: [3.8, 2.6, -1.4], at: [0, 1, 0], w: 0.7, h: 3.4, e: [34, 12, 30] },
    ],
    look: { exposure: 1.15, sat: 1.12, contrast: 0.12 },
    glsl: `
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        d = U(d, vec2(p.z + 2.6, 5.));
        vec3 q = p - vec3(.2, 1.02, 0);
        d = U(d, vec2(max(rbox(q, vec3(.98, 1.02, .8), .04), -box(q - vec3(0, 0, .3), vec3(.9, .94, .8))), 2.));
        float r = clamp(floor(q.y / .46 + .5), -1., 2.) - .5;
        r = clamp(floor(q.y / .46), -2., 1.) + .5;
        vec3 u = q - vec3(0, r * .46, .03);
        d = U(d, vec2(rbox(u, vec3(.86, .2, .72), .02), 3.));
        float c = clamp(floor((u.x + .25) / .24 + .5), -2., 2.);
        vec3 bay = vec3(u.x + .25 - c * .24, u.y, u.z - .73);
        d = U(d, vec2(rbox(bay, vec3(.1, .15, .03), .012), 4.));
        d = U(d, vec2(rbox(bay - vec3(0, -.11, .03), vec3(.014, .012, .01), .004), 6.));
        d = U(d, vec2(rcyl((u - vec3(.72, .06, .74)).xzy, .035, .012, .006), 7.));
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return M(vec3(.03, .03, .04), .25, 0., .1, vec3(0), 1.);
        if (id < 2.5) return M(vec3(.03), .4, 0., .1, vec3(0), 1.);
        if (id < 3.5) return M(vec3(.045, .047, .055), .38, .2, 0., vec3(0), 1.);
        if (id < 4.5) {
          float slot = step(.5, fract((p.y) * 24.)) * step(abs(fract((p.x + .05) / .24) - .5), .32);
          return M(vec3(.02) + .012 * slot, .45, .2, 0., vec3(0), 1.);
        }
        if (id < 5.5) return mk(vec3(.05, .05, .1), .9);
        if (id < 6.5) {
          float h = hash2(vec2(floor((p.x + .17) / .24), floor(p.y / .46)));
          return glow(h > .28 ? vec3(.4, 11, 3.) : vec3(12, 5, .4));
        }
        return glow(vec3(1.5, 5, 13));
      }
      vec3 sky(vec3 rd) { return vec3(.02, .02, .035); }
    `,
    post(b) {
      b.bloom(16, 0.7, 0.5);
      b.text('$0', 26, 196, {
        size: 176,
        color: '#4dff9a',
        shadow: { blur: 30, color: 'rgba(20,255,120,.35)', y: 0 },
      });
      b.text('PER MONTH', 32, 256, {
        font: 'archivo',
        size: 46,
        weight: 900,
        stretch: 'semi-condensed',
        color: '#fff',
      });
      b.text('FOREVER', 32, 302, {
        font: 'archivo',
        size: 46,
        weight: 900,
        stretch: 'semi-condensed',
        color: '#fff',
      });
      b.vignette(0.35, 0.6, 0.5);
      b.grain(0.016);
    },
  },

  'technology/dinner-plate-chip': {
    cam: { pos: [0.3, 5.2, 3.1], at: [0.02, 0, 0.12], fov: 34, aperture: 0.03 },
    lights: [
      { p: [-3.6, 4.6, -3.4], at: [0, 0, 0], w: 3.4, h: 1.6, e: [8, 8, 8.4] },
      { p: [3.8, 3.2, 1.6], at: [0, 0, 0], w: 0.7, h: 3, e: [11, 9, 7] },
    ],
    look: { exposure: 1.15, sat: 1.2, contrast: 0.1 },
    glsl: `
      float plate(vec3 p) {
        float r = length(p.xz);
        float h = .1 + .16 * smoothstep(1.28, 1.72, r) + .03 * smoothstep(1.66, 1.95, r);
        return max(abs(p.y - h) - .035, r - 2.02) - .012;
      }
      float fork(vec3 p) {
        float bend = .06 * smoothstep(-.4, -1.2, p.z);
        p.y -= bend;
        float d = rbox(p - vec3(0, 0, .75), vec3(.075 + .03 * smoothstep(.2, 1.6, p.z), .022, .95), .02);
        d = smin(d, rbox(p - vec3(0, 0, -.42), vec3(.17, .02, .24), .02), .12);
        float k = clamp(floor(p.x / .096 + .5 + .5), -1., 2.) - .5;
        return min(d, rbox(p - vec3(k * .096, 0, -.95), vec3(.024, .018, .34), .015));
      }
      float knife(vec3 p) {
        float d = rbox(p - vec3(0, 0, .85), vec3(.085, .03, .85), .028);
        float blade = rbox(p - vec3(.02, 0, -.72), vec3(.13 - .1 * smoothstep(-1.1, -1.75, p.z), .012, 1.), .01);
        return min(d, blade);
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        d = U(d, vec2(plate(p) * .8, 2.));
        d = U(d, vec2(max(rcyl(p - vec3(0, .165, 0), 1.26, .012, .006), .05 - length(p.xz - vec2(0, 1.29))), 3.));
        d = U(d, vec2(fork(p - vec3(-2.5, .04, .1)), 4.));
        return U(d, vec2(knife(p - vec3(2.52, .05, .1)), 4.));
      }
      vec3 spectrum(float t) { return clamp(.5 + .5 * cos(6.2831 * (t + vec3(0, .33, .67))), 0., 1.); }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) {
          float weave = .5 + .25 * sin(p.x * 150.) + .25 * sin(p.z * 150.);
          float fold = smoothstep(.02, .0, abs(p.x + 3.1)) + smoothstep(.02, .0, abs(p.z + 1.9));
          return mk(vec3(.022, .05, .085) * (.7 + .6 * weave + .5 * fold), .95);
        }
        if (id < 2.5) return M(vec3(.78, .77, .74), .3, 0., .7, vec3(0), 1.);
        if (id > 3.5) return metal(vec3(.78, .76, .72), .16);
        vec2 q = rot(.32) * p.xz;
        vec2 z = vec2(.236, .19), g = q / z, c = floor(g), f = fract(g), lo = c * z, hi = lo + z;
        float far_ = max(max(length(lo), length(hi)), max(length(vec2(lo.x, hi.y)), length(vec2(hi.x, lo.y))));
        float live = step(far_, 1.22) * step(.5, n.y);
        float line = step(.045, min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)));
        float block = hash3(vec3(floor(f * vec2(6., 5.)), 4.));
        float fine = block > .5 ? step(.4, fract(f.x * 42.)) : step(.4, fract(f.y * 36.));
        vec3 rain = spectrum(dot(q, vec2(.36, .27)) + dot(rd, vec3(.9, .4, 1.3)) + block * .07 + .15);
        vec3 col = mix(vec3(.42, .43, .47), mix(vec3(.1), rain, .85) * (.6 + .4 * fine), live * line);
        return M(col, live > .5 ? .26 : .12, 1., 0., live * line * rain * rain * .16, 1.);
      }
      vec3 sky(vec3 rd) { return vec3(.3, .32, .36); }
    `,
    post(b) {
      b.bloom(14, 0.25, 0.8);
      b.vignette(0.35);
    },
  },

  'technology/thirty-days-offline': {
    cam: { pos: [0.5, 2.4, 5.4], at: [0, 0.1, 0], fov: 28, aperture: 0.01, shift: [-0.61, 0] },
    tex: [
      tex([512, 400], (ctx, w, h) => {
        ctx.fillStyle = '#a9c48a';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#1c2a16';
        ctx.font = '700 150px Archivo';
        ctx.textAlign = 'center';
        ctx.fillText('08:15', w / 2, 190);
        ctx.font = '600 52px Archivo';
        ctx.fillText('0 notifications', w / 2, 290);
        ctx.fillRect(40, 336, 90, 12);
        ctx.fillRect(382, 336, 90, 12);
      }),
      tex([768, 1024], (ctx, w, h) => {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 120px Archivo';
        ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].forEach((c, i) =>
          ctx.fillText(c, 128 + (i % 3) * 256, 128 + ((i / 3) | 0) * 256),
        );
      }),
    ],
    sun: { dir: [-0.62, 0.72, 0.42], size: 0.02, e: [2.7, 2.6, 2.4] },
    look: { exposure: 1.0, sat: 1.1 },
    glsl: `
      vec3 ph(vec3 p) { p -= vec3(.15, .62, 0); p.xz = rot(.22) * p.xz; p.yz = rot(-1.02) * p.yz; return p; }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        vec3 q = ph(p);
        d = U(d, vec2(rbox(q, vec3(.62, 1.42, .16), .15), 2.));
        d = U(d, vec2(max(rbox(q - vec3(0, .74, .13), vec3(.5, .42, .05), .04), -rbox(q - vec3(0, .74, .2), vec3(.44, .35, .05), .02)), 3.));
        d = U(d, vec2(rbox(q - vec3(0, .74, .125), vec3(.45, .36, .03), .01), 4.));
        vec3 k = q - vec3(0, -.62, .17);
        vec2 c = clamp(floor(vec2(k.x / .36, k.y / .27) + .5), vec2(-1, -1.5), vec2(1, 1.5));
        c.y = clamp(floor(k.y / .27), -2., 1.) + .5;
        vec3 u = vec3(k.x - c.x * .36, k.y - c.y * .27, k.z);
        d = U(d, vec2(rbox(u, vec3(.15, .095, .045), .04), 5.));
        d = U(d, vec2(rbox(q - vec3(0, .1, .17), vec3(.2, .075, .04), .035), 6.));
        d = U(d, vec2(rbox(vec3(abs(q.x) - .42, q.y - .1, q.z - .17), vec3(.12, .06, .035), .03), 5.));
        d = U(d, vec2(rbox(q - vec3(.4, 1.5, 0), vec3(.07, .22, .07), .05), 7.));
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(vec3(.95, .58, .0), .9);
        vec3 q = ph(p);
        if (id < 2.5) return M(vec3(.035, .07, .3), .35, 0., .12, vec3(0), 1.);
        if (id < 3.5) return M(vec3(.02), .3, 0., .2, vec3(0), 1.);
        if (id < 4.5) { vec2 uv = (q.xy - vec2(0, .74)) / vec2(.88, .7) + .5; return M(in01(uv) ? tex0(uv) * .85 : vec3(.05), .3, 0., .25, vec3(0), 1.); }
        if (id < 5.5) {
          vec2 uv = vec2((q.x + .54) / 1.08, (q.y + 1.16) / 1.08);
          float t = in01(uv) && q.z > .19 ? textureLod(uTex1, uv, 0.).r : 0.;
          return M(mix(vec3(.72, .74, .78), vec3(.03, .05, .2), t), .4, 0., .1, vec3(0), 1.);
        }
        if (id < 6.5) return M(vec3(.9, .13, .06), .35, 0., .1, vec3(0), 1.);
        return mk(vec3(.02), .5);
      }
      vec3 sky(vec3 rd) { return vec3(.62, .6, .55); }
    `,
    post(b) {
      b.lines(['30', 'DAYS'], 32, 202, { size: 180, leading: 0.98, color: '#151c4e' });
    },
  },

  'technology/one-cable-they-said': {
    cam: { pos: [0.1, 3.2, 4.1], at: [0.05, 0.12, 0.05], fov: 35, aperture: 0.05, focus: 4.5 },
    lights: [
      { p: [-3, 4.4, 1.6], at: [0, 0, 0], w: 2.4, h: 2.4, e: [15, 15, 15] },
      { p: [3.6, 2.6, -2], at: [0, 0, 0], w: 0.8, h: 3, e: [16, 20, 28] },
    ],
    look: { exposure: 1.12, sat: 1.12, contrast: 0.1 },
    glsl: `
      #define STEPK .6
      #define STEPS 200
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        float a = atan(p.z, p.x), r = length(p.xz);
        for (int i = 0; i < 13; i++) {
          float f = float(i), h1 = hash1(f + 1.), h2 = hash1(f + 20.), h3 = hash1(f + 50.);
          vec2 o = (vec2(h1, h2) - .5) * vec2(2.6, 1.3);
          float aa = atan(p.z - o.y, p.x - o.x), rr = length(p.xz - o);
          float w = .055 + .02 * h3;
          float R = .75 + .8 * h3 + .26 * sin(aa * 2. + h1 * 6.) + .14 * sin(aa * 5. + h2 * 6.);
          float y = w + .22 + .2 * sin(aa * 3. + h2 * 9.) + .16 * h1 + .1 * sin(aa * 7. + h3 * 8.);
          d = U(d, vec2(length(vec2(rr - R, p.y - y)) - w, 10. + f));
        }
        for (int i = 0; i < 3; i++) {
          float f = float(i);
          vec3 q = p - vec3(-1.15 + f * 1.15, .62 + .1 * f, 1.1 - .24 * f);
          q.xz = rot(.35 - f * .4) * q.xz; q.yz = rot(-.35) * q.yz;
          d = U(d, vec2(rbox(q, vec3(.15, .085, .24), .04), 30.));
          d = U(d, vec2(max(rbox(q - vec3(0, 0, .33), vec3(.105, .042, .13), .04), -rbox(q - vec3(0, 0, .44), vec3(.086, .024, .1), .02)), 31.));
          d = U(d, vec2(seg(q, vec3(0, 0, -.22), vec3(0, -.5, -1.), .06), 30.));
        }
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(vec3(.62, .07, .05), .85);
        if (id > 30.5) return metal(vec3(.8), .2);
        if (id > 29.5) return M(vec3(.82), .4, 0., .1, vec3(0), 1.);
        float k = mod(id, 5.);
        float braid = step(.5, fract((atan(p.z, p.x) * 34.) + p.y * 20.)) * .35;
        vec3 c = k < .5 ? vec3(.8) : k < 1.5 ? vec3(.02) : k < 2.5 ? vec3(.74, .76, .8) : k < 3.5 ? vec3(.03, .09, .3) * (1. + braid) : vec3(.16) * (1. + braid);
        return M(c, .42, 0., .08, vec3(0), 1.);
      }
      vec3 sky(vec3 rd) { return vec3(.12); }
    `,
    post(b) {
      b.text('WHICH ONE?', 384, 116, {
        size: 110,
        align: 'center',
        color: '#fff',
        stroke: '#1a0404',
        strokeWidth: 16,
      });
      b.arrow([196, 142], [150, 170], [168, 236], {
        color: '#fff',
        width: 8,
        head: 26,
        outline: '#1a0404',
      });
      b.arrow([556, 142], [606, 160], [588, 212], {
        color: '#fff',
        width: 8,
        head: 26,
        outline: '#1a0404',
      });
      b.vignette(0.3);
    },
  },

  'technology/terminal-habits': {
    post(b) {
      const { ctx } = b;
      b.fill('#c8f04a');
      ctx.save();
      ctx.translate(400, 262);
      ctx.rotate(-0.03);
      ctx.shadowColor = 'rgba(40,60,0,.5)';
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 18;
      b.rect(-366, -150, 800, 400, '#12141a', 14);
      ctx.shadowColor = 'transparent';
      b.rect(-366, -150, 800, 36, '#23262f', 14);
      b.rect(-366, -128, 800, 14, '#23262f');
      ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => b.circle(-344 + i * 21, -132, 6.5, c));
      const mono = (t, x, y, color, size) => {
        ctx.font = `700 ${size}px Consolas, Menlo, "DejaVu Sans Mono", monospace`;
        ctx.fillStyle = color;
        ctx.fillText(t, x, y);
        return ctx.measureText(t).width;
      };
      ['cd ../../../..', 'cd projects/api/src'].forEach((command, i) => {
        const y = -56 + i * 64;
        const w = mono('$ ', -338, y, '#5ef0a5', 48);
        const end = mono(command, -338 + w, y, '#f1f3f6', 48);
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#ff3b4e';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(-338 + w - 8, y - 10);
        ctx.quadraticCurveTo(-338 + w + end * 0.5, y - 26, -338 + w + end + 14, y - 14);
        ctx.stroke();
      });
      const w = mono('$ ', -338, 110, '#5ef0a5', 96);
      const w2 = mono('z api', -338 + w, 110, '#ffe066', 96);
      b.rect(-338 + w + w2 + 10, 34, 44, 90, '#ffe066');
      ctx.restore();
      b.text('STOP DOING THIS', 34, 99, { size: 96, color: '#12141a' });
    },
  },
};
