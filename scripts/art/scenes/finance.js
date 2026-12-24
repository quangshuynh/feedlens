import { random } from '../engine/board.js';

/** Money videos: objects on seamless paper, bold charts and one very quiet frame. */
export const finance = {
  'finance/five-dollar-coffee': {
    cam: { pos: [0.4, 1.7, 5.8], at: [0, 1.02, 0], fov: 29, aperture: 0.02, shift: [-0.7, 0] },
    tex: [
      Object.assign(
        (ctx, w, h) => {
          ctx.fillStyle = '#b98a5c';
          ctx.fillRect(0, 0, w, h);
          const next = random(3);
          for (let i = 0; i < 9000; i++) {
            ctx.fillStyle = `rgba(${next() > 0.5 ? '90,55,25' : '230,190,140'},.16)`;
            ctx.fillRect(next() * w, next() * h, 2 + next() * 10, 1.5);
          }
          ctx.fillStyle = '#2b1508';
          ctx.textAlign = 'center';
          ctx.font = '400 250px Anton';
          ctx.fillText('$5', w / 2, h * 0.8);
        },
        { size: [1024, 384] },
      ),
    ],
    lights: [
      { p: [-3.4, 4.8, 3.6], at: [0, 1, 0], w: 2.6, h: 2.6, e: [17, 16.5, 16] },
      { p: [4, 2.6, -2], at: [0, 1, 0], w: 1.2, h: 3.2, e: [15, 13, 12] },
    ],
    look: { exposure: 1.05, sat: 1.12 },
    glsl: `
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        d.x = smin(d.x, p.z + 3., 2.);
        vec3 q = p - vec3(.15, 0, 0);
        float taper = (q.y - .9) * .16, r = length(q.xz);
        float cup = max(r - (.62 + taper), abs(q.y - .92) - .92) * .97;
        d = U(d, vec2(cup - .01, 2.));
        float sl = max(abs(r - (.645 + taper)) - .022, abs(q.y - .98) - .4);
        d = U(d, vec2(sl * .97, 3.));
        float lid = rcyl(q - vec3(0, 1.9, 0), .84, .07, .035);
        lid = min(lid, max(rcyl(q - vec3(0, 2.0, 0), .74, .1, .05), -rcyl(q - vec3(0, 2.13, 0), .64, .06, .03)));
        d = U(d, vec2(max(lid, -rbox(q - vec3(0, 2.08, .52), vec3(.1, .2, .035), .03)), 4.));
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(vec3(.95, .42, .5), .9);
        if (id < 2.5) return M(vec3(.86, .85, .82), .5, 0., .08, vec3(0), 1.);
        if (id < 3.5) {
          vec3 q = p - vec3(.15, 0, 0);
          vec2 uv = vec2(atan(q.x, q.z) / 2.3 + .5, (q.y - .58) / .8);
          return mk(in01(uv) ? tex0(uv) : vec3(.48, .26, .11), .9);
        }
        return M(vec3(.035), .35, 0., .15, vec3(0), 1.);
      }
      vec3 sky(vec3 rd) { return vec3(.62, .5, .52); }
    `,
    post(b) {
      b.lines(['NOT', 'THE', 'PROBLEM'], 32, 140, { size: 120, leading: 0.97, color: '#3a0a18' });
      b.vignette(0.12);
    },
  },

  'finance/rent-or-buy': {
    post(b) {
      const { ctx } = b;
      const half = (side, bg, wall, roof, dark) => {
        ctx.save();
        ctx.beginPath();
        if (side < 0) ctx.rect(0, 0, 384, 432);
        else ctx.rect(384, 0, 384, 432);
        ctx.clip();
        b.fill(bg);
        b.rect(0, 356, 768, 80, dark);
        b.rect(520, 74, 38, 90, dark);
        b.rect(226, 190, 316, 166, wall);
        b.poly(
          [
            [384, 58],
            [584, 210],
            [184, 210],
          ],
          roof,
        );
        b.poly(
          [
            [384, 58],
            [394, 58],
            [594, 210],
            [574, 210],
          ],
          'rgba(0,0,0,.18)',
        );
        ctx.restore();
      };
      half(-1, '#ff5a3c', '#ffe9dc', '#7d1407', '#c9341b');
      half(1, '#12b886', '#eafff6', '#04543c', '#078a62');
      b.rect(270, 238, 64, 62, '#ff9b7f');
      b.rect(299, 238, 6, 62, '#ffe9dc');
      b.rect(270, 266, 64, 6, '#ffe9dc');
      b.rect(424, 252, 66, 104, '#04543c');
      b.circle(478, 306, 5, '#ffe66b');
      b.rect(380, 0, 8, 432, '#fff');
      b.text('RENT', 100, 156, { size: 92, color: '#fff', align: 'center' });
      b.text('BUY', 668, 156, { size: 92, color: '#fff', align: 'center' });
      b.circle(384, 396, 0.1, '#fff');
      b.text('+$1,310', 116, 416, {
        font: 'archivo',
        size: 44,
        weight: 900,
        stretch: 'semi-condensed',
        color: '#fff',
        align: 'center',
      });
      b.text('+$2,480', 656, 416, {
        font: 'archivo',
        size: 44,
        weight: 900,
        stretch: 'semi-condensed',
        color: '#fff',
        align: 'center',
      });
    },
  },

  'finance/six-days-in-october': {
    post(b) {
      const { ctx } = b;
      const next = random(12);
      b.fill('#e7dcc3');
      ctx.fillStyle = 'rgba(60,45,30,.26)';
      for (let col = 0; col < 7; col++) {
        for (let row = 0; row < 48; row++) {
          let x = 18 + col * 108;
          const end = x + 92 - (next() > 0.86 ? next() * 60 : 0);
          while (x < end) {
            const w = 4 + next() * 16;
            ctx.fillRect(x, 10 + row * 9, Math.min(w, end - x), 3.2);
            x += w + 3;
          }
        }
      }
      b.fill(
        b.radial(400, 230, 520, [
          [0, 'rgba(236,224,198,.86)'],
          [0.75, 'rgba(236,224,198,.45)'],
          [1, 'rgba(120,90,50,.35)'],
        ]),
      );
      const pts = [
        [-10, 268],
        [40, 246],
        [82, 254],
        [126, 214],
        [168, 226],
        [214, 176],
        [256, 190],
        [304, 138],
        [338, 150],
        [378, 96],
        [410, 108],
        [444, 82],
        [470, 124],
        [492, 108],
        [520, 214],
        [540, 196],
        [566, 318],
        [588, 296],
        [618, 392],
        [640, 380],
        [668, 446],
      ];
      const draw = (dx, dy, color, width) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineJoin = 'miter';
        ctx.beginPath();
        pts.forEach(([x, y]) => ctx.lineTo(x + dx, y + dy));
        ctx.stroke();
      };
      b.poly([...pts, [668, 500], [-10, 500]], 'rgba(30,22,16,.12)');
      draw(5, 6, 'rgba(60,40,20,.28)', 15);
      draw(0, 0, '#1b1512', 15);
      b.text('1929', 30, 404, { font: 'playfair', size: 176, weight: 900, color: '#1b1512' });
      b.ring(446, 88, 48, 40, { color: '#d6241c', width: 9 });
      b.arrow([612, 62], [660, 150], [640, 290], { color: '#d6241c', width: 12, head: 38 });
      b.grain(0.06);
      b.vignette(0.25);
    },
  },

  'finance/boring-money': {
    post(b) {
      const { ctx } = b;
      b.fill('#f3efe6');
      ctx.strokeStyle = '#1d3d34';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const t = i / 200;
        ctx.lineTo(
          52 + t * 640,
          372 - 268 * t ** 2.5 - 14 * t - 2.4 * Math.sin(t * 34) * (0.4 + t),
        );
      }
      ctx.stroke();
      b.circle(692, 88, 13, '#1d3d34');
      b.text('boring.', 50, 214, {
        font: 'playfair',
        size: 148,
        weight: 500,
        italic: true,
        color: '#1d3d34',
      });
    },
  },

  'finance/zero-percent': {
    cam: { pos: [0.2, 3.1, 4.8], at: [0.1, 0.16, 0.12], fov: 32, aperture: 0.03, shift: [0, 0.17] },
    tex: [
      Object.assign(
        (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, '#15161c');
          g.addColorStop(1, '#2c2e3a');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = 'rgba(255,255,255,.07)';
          ctx.lineWidth = 3;
          for (let i = 0; i < 26; i++) {
            ctx.beginPath();
            ctx.arc(w * 0.95, h * 1.05, 60 + i * 44, 0, 7);
            ctx.stroke();
          }
          ctx.fillStyle = '#d9b25c';
          ctx.beginPath();
          ctx.roundRect(80, 220, 150, 116, 20);
          ctx.fill();
          ctx.strokeStyle = '#7d5f1f';
          ctx.lineWidth = 4;
          ctx.strokeRect(128, 222, 54, 112);
          ctx.beginPath();
          ctx.moveTo(82, 278);
          ctx.lineTo(228, 278);
          ctx.stroke();
          ctx.fillStyle = '#e8e6df';
          ctx.font = '600 74px Archivo';
          ctx.letterSpacing = '7px';
          ctx.fillText('0000 0000 0000 0000', 76, 448);
          ctx.font = '600 40px Archivo';
          ctx.fillText('A. CARDHOLDER', 80, 560);
          ctx.fillText('00/00', 800, 560);
          ctx.font = '800 60px Archivo';
          ctx.fillText('CREDIT', 80, 118);
        },
        { size: [1024, 640] },
      ),
    ],
    lights: [
      { p: [-3, 4.6, 1.6], at: [0, 0, 0], w: 2.2, h: 2.2, e: [18, 17.5, 17] },
      { p: [3.6, 3, -3], at: [0, 0, 0], w: 3.4, h: 0.8, e: [16, 18, 22] },
    ],
    look: { exposure: 1.08, sat: 1.12, contrast: 0.08 },
    glsl: `
      float zig(float z) { return .05 * (abs(fract(z * 2.6) - .5) * 4. - 1.); }
      vec3 A(vec3 p) { p -= vec3(-.52, .2, .52); p.xz = rot(.2) * p.xz; p.xy = rot(-.06) * p.xy; return p; }
      vec3 B(vec3 p) { p -= vec3(.72, .34, .42); p.xz = rot(-.14) * p.xz; p.xy = rot(.13) * p.xy; return p; }
      float card(vec3 q) { return ext(rbox2(q.xz, vec2(1.62, 1.02), .13), q.y, .018) - .006; }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        vec3 a = A(p), b = B(p);
        d = U(d, vec2(max(card(a), a.x - .1 - zig(a.z)), 2.));
        return U(d, vec2(max(card(b), .1 + zig(b.z) - b.x), 3.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(vec3(.06, .24, .95), .85);
        vec3 q = id < 2.5 ? A(p) : B(p);
        if (abs(q.y) < .016) return mk(vec3(.75), .6);
        return M(tex0(vec2(q.x / 3.24 + .5, .5 - q.z / 2.04)), .28, 0., .5, vec3(0), 1.);
      }
      vec3 sky(vec3 rd) { return vec3(.3, .36, .5); }
    `,
    post(b) {
      const w = b.text('0% APR', 118, 154, { size: 152, color: '#fff' });
      b.text('*', 118 + w + 8, 206, { size: 200, color: '#ffe22e' });
      b.vignette(0.2);
    },
  },

  'finance/fifty-thirty-twenty': {
    post(b) {
      const { ctx } = b;
      b.fill('#ffd9e0');
      const [cx, cy, R, r] = [562, 216, 176, 91];
      const parts = [
        [0.5, '#1c2a6b', '50'],
        [0.3, '#ff6b4a', '30'],
        [0.2, '#ffc229', '20'],
      ];
      let a = -Math.PI / 2;
      for (const [share, color, label] of parts) {
        const next = a + share * Math.PI * 2;
        const out = share === 0.2 ? 26 : 0;
        const mid = (a + next) / 2;
        const [ox, oy] = [Math.cos(mid) * out, Math.sin(mid) * out];
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, R, a, next);
        ctx.arc(cx + ox, cy + oy, r, next, a, true);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#ffd9e0';
        ctx.stroke();
        b.text(label, cx + ox + Math.cos(mid) * 135, cy + oy + Math.sin(mid) * 135 + 19, {
          size: 54,
          color: color === '#ffc229' ? '#1c2a6b' : '#fff',
          align: 'center',
        });
        a = next;
      }
      b.lines(['THIS', 'RULE', 'IS DEAD'], 36, 140, { size: 118, leading: 0.98, color: '#1c2a6b' });
      b.ctx.lineCap = 'round';
      b.path('M410 60 L 690 372', { stroke: '#e0123c', width: 20 });
      b.path('M690 60 L 410 372', { stroke: '#e0123c', width: 20 });
    },
  },

  'finance/same-price': {
    cam: { pos: [0, 2.6, 6.4], at: [0, 1.5, 0], fov: 32, aperture: 0.02, shift: [0, 0.09] },
    tex: [
      Object.assign(
        (ctx, w, h) => {
          ctx.fillStyle = '#d81f33';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#f9e4b4';
          ctx.fillRect(0, h * 0.07, w, 16);
          ctx.fillRect(0, h * 0.93 - 16, w, 16);
          ctx.save();
          ctx.translate(w / 2, h / 2);
          ctx.rotate(-Math.PI / 2);
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fff6df';
          ctx.font = '400 250px Anton';
          ctx.fillText('CHOCO', 0, 70);
          ctx.font = '700 58px Archivo';
          ctx.fillText('MILK CHOCOLATE', 0, 160);
          ctx.restore();
        },
        { size: [512, 1024] },
      ),
    ],
    lights: [
      { p: [-3.2, 5, 3], at: [0, 0.6, 0], w: 2.8, h: 2.8, e: [17, 16.5, 15.5] },
      { p: [4.2, 3, -2.4], at: [0, 0.8, 0], w: 1.2, h: 3, e: [14, 13, 12] },
    ],
    look: { exposure: 1.06, sat: 1.12, contrast: 0.06 },
    glsl: `
      vec3 L(vec3 p) { p -= vec3(-1.25, 1.28, 0); p.yz = rot(.24) * p.yz; p.xz = rot(-.16) * p.xz; return p; }
      vec3 S(vec3 p) { p -= vec3(1.32, .96, .1); p.yz = rot(.24) * p.yz; p.xz = rot(.16) * p.xz; return p; }
      vec2 bar(vec3 p, float s, float id) {
        vec3 h = vec3(.78, 1.28, .13) * vec3(s, s, 1);
        float cut = h.y * .34 + .035 * sin(p.x * 17.) + .02 * sin(p.x * 41.);
        vec2 g = vec2(.39, .32) * s;
        vec2 f = abs(mod(p.xy + vec2(0, g.y * .5), g) - g * .5);
        float seams = .05 * smoothstep(.045, .0, min(g.x * .5 - f.x, g.y * .5 - f.y));
        float choc = rbox(p, h * vec3(.95, .97, .86), .05) + seams * step(0., p.z);
        float wrap = max(rbox(p, h, .06), p.y - cut) - .006 - .008 * vnoise(p * vec3(9, 4, 9));
        float foil = max(rbox(p, h * vec3(.99, 1., .97), .05), abs(p.y - cut - .05) - .08) - .012 * vnoise(p * 15.);
        return U(U(vec2(choc * .8, id), vec2(wrap, id + 1.)), vec2(foil * .8, id + 2.));
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(smin(p.y, p.z + 2.6, 1.6), 1.);
        d = U(d, bar(L(p), 1., 10.));
        return U(d, bar(S(p), .74, 20.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(vec3(.98, .72, .3), .9);
        bool big = id < 15.;
        vec3 q = big ? L(p) : S(p);
        float k = mod(id, 10.);
        if (k < .5) return M(vec3(.12, .045, .018), .38, 0., .2, vec3(0), 1.);
        if (k > 1.5) return metal(vec3(.86, .85, .84), .24);
        vec2 uv = q.xy / (vec2(1.56, 2.56) * (big ? 1. : .74)) + .5;
        return M(q.z > 0. ? tex0(uv) : vec3(.6, .015, .035), .4, 0., .25, vec3(0), 1.);
      }
      vec3 sky(vec3 rd) { return vec3(.6, .55, .45); }
    `,
    post(b) {
      b.text('SAME PRICE?!', 384, 110, {
        size: 96,
        align: 'center',
        color: '#fff',
        stroke: '#4a0a12',
        strokeWidth: 15,
      });
      b.vignette(0.16);
    },
  },

  'finance/why-gold': {
    cam: { pos: [-2.2, 1.7, 4.6], at: [0.15, 0.55, 0], fov: 32, aperture: 0.05, focus: 4.6 },
    tex: [
      Object.assign(
        (ctx, w, h) => {
          ctx.fillStyle = '#000';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#fff';
          ctx.textAlign = 'center';
          ctx.font = '800 118px Archivo';
          ctx.fillText('FINE GOLD', w / 2, 190);
          ctx.font = '800 150px Archivo';
          ctx.fillText('999.9', w / 2, 350);
          ctx.font = '700 80px Archivo';
          ctx.fillText('1000 g', w / 2, 460);
        },
        { size: [1024, 512] },
      ),
    ],
    lights: [
      { p: [-4, 2.4, 3.4], at: [0, 0.5, 0], w: 3.2, h: 3, e: [13, 12, 10.5] },
      { p: [4.4, 2.4, 0.6], at: [0, 0.4, 0], w: 2.2, h: 3, e: [13, 12.4, 12] },
      { p: [0, 5, -0.6], at: [0, 0, 0], w: 5, h: 2, e: [13, 12.5, 11.5] },
    ],
    look: { exposure: 1.12, sat: 1.1, contrast: 0.14 },
    glsl: `
      float bar(vec3 p) {
        float t = .16 * (p.y + .19);
        return rbox(p, vec3(.92 - t, .19, .42 - t), .035) * .95;
      }
      vec3 slot(int i, vec3 p) {
        if (i < 3) { p -= vec3(0, .2, -1. + float(i)); return p; }
        if (i < 5) { p -= vec3(.05, .59, -.52 + float(i - 3)); p.xz = rot(.06) * p.xz; return p; }
        p -= vec3(.02, .98, 0.02); p.xz = rot(-.22) * p.xz; return p;
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        for (int i = 0; i < 6; i++) d = U(d, vec2(bar(slot(i, p)), 2. + float(i)));
        vec3 q = p - vec3(-1.75, .06, 1.35);
        q.xz = rot(.5) * q.xz;
        return U(d, vec2(rcyl(q, .3, .035, .02), 9.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return M(vec3(.012, .02, .03), .16, 0., .4, vec3(0), 1.);
        float press = 0.;
        if (id < 8.5) {
          vec3 q = slot(int(id - 1.5), p);
          vec2 uv = q.xz * vec2(1, -1) / vec2(1.5, .7) + .5;
          if (q.y > .17 && in01(uv)) press = textureLod(uTex0, uv, 0.).r;
        } else {
          vec3 q = p - vec3(-1.75, .06, 1.35);
          press = step(abs(length(q.xz) - .24), .012);
        }
        n = normalize(n + (vnoise(p * 60.) - .5) * .035 + (vnoise(p * 9.) - .5) * .03);
        return metal(vec3(1., .72, .28) * (1. - .55 * press), mix(.24, .5, press));
      }
      vec3 sky(vec3 rd) { return mix(vec3(.03, .035, .045), vec3(.5, .42, .3), smoothstep(.1, .9, rd.z)); }
    `,
    post(b) {
      b.bloom(16, 0.4, 0.72);
      b.vignette(0.42);
      b.grain(0.014);
    },
  },
};
