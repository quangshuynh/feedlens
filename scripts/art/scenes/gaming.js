import { random } from '../engine/board.js';
import { FIGURES } from '../engine/shapes.js';

/** Bilinear value noise for baking terrain on the CPU. */
function makeNoise(seed) {
  const next = random(seed);
  const grid = Float32Array.from({ length: 65 * 65 }, next);
  const at = (x, y) => grid[(((y % 65) + 65) % 65) * 65 + (((x % 65) + 65) % 65)];
  const noise = (x, y) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [x - i, y - j].map((t) => t * t * (3 - 2 * t));
    const top = at(i, j) * (1 - u) + at(i + 1, j) * u;
    return top * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
  return (x, y) =>
    noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3) * 0.15;
}

const WORLD = 160;

/** Columns of blocks: ground height, plus one floating layer for leaves, arches and roofs. */
function buildWorld() {
  const next = random(23);
  const noise = makeNoise(7);
  const cells = Array.from({ length: WORLD * WORLD }, () => ({ h: 0, m: 1, lo: 0, hi: 0, m2: 0 }));
  const at = (x, z) => cells[(z + 80) * WORLD + x + 80];
  const BASE = 9;
  const dist = (x, z) => Math.hypot((x - 4) * 0.8, z + 12);
  for (let z = -80; z < 80; z++) {
    for (let x = -80; x < 80; x++) {
      const r = dist(x, z);
      const s = Math.min(1, Math.max(0, (27 - r) / 14));
      const hill = BASE * s * s * (3 - 2 * s);
      const far = Math.max(0, Math.min(1, (-z - 40) / 26)) * 34 * noise(x * 0.06, z * 0.06);
      let h = Math.floor(hill + far + noise(x * 0.11, z * 0.11) * 5 - 2.5);
      if (r < 13) h = BASE;
      const c = at(x, z);
      c.h = Math.max(0, h);
      c.m = h > 17 ? 11 : h > 11 ? 3 : h <= 1 ? 2 : 1;
    }
  }
  for (let z = -1; z < 24; z++) {
    const bend = Math.round(4 + Math.sin(z * 0.3) * 2.4);
    for (let d = -1; d <= 1; d++) if (at(bend + d, z).h > 0) at(bend + d, z).m = 10;
  }
  const lookout = (x, z) => dist(x, z) > 15 && at(x, z).h > 1 && at(x, z).h < 11 && z < 14;
  for (let i = 0; i < 260; i++) {
    const [x, z] = [Math.floor(next() * 120 - 60), Math.floor(next() * 90 - 62)];
    if (!lookout(x, z) || at(x, z).m !== 1 || at(x, z).hi) continue;
    const ground = at(x, z).h;
    const tall = 3 + Math.floor(next() * 3);
    at(x, z).h = ground + tall;
    at(x, z).m = 7;
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) {
        const reach = Math.max(Math.abs(dx), Math.abs(dz));
        if (reach === 2 && Math.abs(dx) === Math.abs(dz)) continue;
        const c = at(x + dx, z + dz);
        c.lo = ground + tall - 1;
        c.hi = ground + tall + (reach === 2 ? 1 : reach === 1 ? 3 : 4);
        c.m2 = 6;
      }
    }
  }
  for (let v = -12; v <= 12; v++) {
    for (let u = -12; u <= 12; u++) {
      const c = at(u + 4, v - 12);
      const [au, av] = [Math.abs(u), Math.abs(v)];
      const ring = Math.max(au, av);
      const notch = (u + v) & 1 ? 0 : 1;
      if (ring === 9) Object.assign(c, { h: BASE + 6 + notch, m: 4 });
      const tower = Math.max(Math.abs(au - 9), Math.abs(av - 9));
      if (tower <= 2) {
        Object.assign(c, { h: BASE + 11 + (tower === 2 ? notch : 0), m: 4 });
        if (u * v > 0 && tower <= 2)
          Object.assign(c, { h: BASE + 11, lo: BASE + 11, hi: BASE + 11 + (3 - tower) * 3, m2: 5 });
      }
      if (ring <= 4)
        Object.assign(c, {
          h: BASE + 17,
          m: 4,
          lo: BASE + 17,
          hi: BASE + 17 + (5 - ring) * 2 + 1,
          m2: 5,
        });
      if (v === 9 && au <= 1)
        Object.assign(c, { h: BASE, m: 10, lo: BASE + 4, hi: BASE + 9, m2: 4 });
    }
  }
  return cells;
}

const bake = (pick) =>
  Object.assign(
    (ctx, w, h) => {
      const image = ctx.createImageData(w, h);
      buildWorld().forEach((cell, i) => image.data.set([...pick(cell), 255], i * 4));
      ctx.putImageData(image, 0, 0);
    },
    { size: [WORLD, WORLD] },
  );

/** Paints rows of characters as pixels. */
function sprite(ctx, rows, palette, x, y, flip = false) {
  rows.forEach((row, j) =>
    [...row].forEach((c, i) => {
      if (!palette[c]) return;
      ctx.fillStyle = palette[c];
      ctx.fillRect(x + (flip ? row.length - 1 - i : i), y + j, 1, 1);
    }),
  );
}

const HERO = [
  '..hhhh..',
  '.hhhhhh.',
  '.hsskks.',
  '.hssssk.',
  '..ssss..',
  'rrbbbb..',
  'rrbbbbs.',
  'r.bbbbs.',
  '..bbbb..',
  '.pp..pp.',
  'kk....kk',
];
const HERO_PALETTE = {
  h: '#ffd23e',
  s: '#ffd9b8',
  k: '#2a1836',
  r: '#ff3d5a',
  b: '#3fd0ff',
  p: '#f4f4ff',
};

/** A maze solved ahead of time, written out as GLSL lookup tables. */
function mazeSource(cols, rows, seed) {
  const next = random(seed);
  const open = new Set();
  const seen = new Set([0]);
  const edge = (a, b) => `${Math.min(a, b)}-${Math.max(a, b)}`;
  const around = (i) => {
    const [x, y] = [i % cols, Math.floor(i / cols)];
    return [
      x > 0 && i - 1,
      x < cols - 1 && i + 1,
      y > 0 && i - cols,
      y < rows - 1 && i + cols,
    ].filter((n) => n !== false);
  };
  const stack = [0];
  while (stack.length) {
    const here = stack.at(-1);
    const options = around(here).filter((n) => !seen.has(n));
    if (!options.length) {
      stack.pop();
      continue;
    }
    const to = options[Math.floor(next() * options.length)];
    open.add(edge(here, to));
    seen.add(to);
    stack.push(to);
  }
  const parent = { 0: -1 };
  const queue = [0];
  for (const here of queue) {
    for (const to of around(here)) {
      if (to in parent || !open.has(edge(here, to))) continue;
      parent[to] = here;
      queue.push(to);
    }
  }
  const order = [];
  for (let i = cols * rows - 1; i !== -1; i = parent[i]) order.unshift(i);
  const cells = Array.from({ length: cols * rows }, (_, i) => {
    const right = i % cols < cols - 1 && open.has(edge(i, i + 1)) ? 0 : 1;
    const down = i + cols < cols * rows && open.has(edge(i, i + cols)) ? 0 : 2;
    return right + down + (order.indexOf(i) + 1) * 4;
  });
  return `const int COLS = ${cols}, ROWS = ${rows}, LAST = ${order.length};
    const int MAZE[${cells.length}] = int[${cells.length}](${cells.join(',')});
    int cellAt(ivec2 c) { return c.x < 0 || c.y < 0 || c.x >= COLS || c.y >= ROWS ? 0 : MAZE[c.y * COLS + c.x]; }`;
}

const ICONS = {
  sword: 'M-3 22 L-3 14 L-10 14 L-10 9 L-4 9 L-4 -18 L0 -26 L4 -18 L4 9 L10 9 L10 14 L3 14 L3 22 Z',
  axe: 'M-3 26 L-3 -24 L3 -24 L3 -18 C12 -26 20 -20 22 -8 C14 -10 9 -6 3 -2 L3 26 Z',
  bow: 'M-8 -26 C16 -16 16 16 -8 26 L-4 20 C8 10 8 -10 -4 -20 Z M-7 -24 L-5 -24 L-5 24 L-7 24 Z',
  hammer: 'M-3 26 L-3 -6 L-18 -6 L-18 -24 L18 -24 L18 -6 L3 -6 L3 26 Z',
  shield: 'M0 -24 L20 -17 C20 4 14 18 0 26 C-14 18 -20 4 -20 -17 Z',
  staff: 'M-2.500 26 L-2.500 -6 C-14 -8 -14 -26 0 -26 C14 -26 14 -8 2.500 -6 L2.500 26 Z',
  dagger: 'M-3 24 L-3 10 L-9 10 L-9 5 L-4 5 L0 -20 L4 5 L9 5 L9 10 L3 10 L3 24 Z',
  spear: 'M-2 28 L-2 -8 L-8 -8 L0 -28 L8 -8 L2 -8 L2 28 Z',
};

export const gaming = {
  'gaming/voxel-castle': {
    cam: { pos: [-27, 21, 47], at: [1.5, 16.6, -12], fov: 33, aperture: 0.05, shift: [-0.52, 0] },
    tex: [bake((c) => [c.h, c.lo, c.hi]), bake((c) => [c.m, c.m2, 0])],
    sun: { dir: [-0.62, 0.34, 0.52], size: 0.03, e: [4.4, 2.9, 1.65] },
    look: { exposure: 1.02, sat: 1.18, contrast: 0.12 },
    glsl: `
      #define STEPS 260
      #define TMAX 170.
      vec4 look(sampler2D t, vec2 c) {
        ivec2 i = ivec2(c) + 80;
        if (any(lessThan(i, ivec2(0))) || any(greaterThan(i, ivec2(159)))) return vec4(0);
        return floor(texelFetch(t, ivec2(i.x, 159 - i.y), 0) * 255. + .5);
      }
      float column(vec3 p, vec2 c, float lo, float hi) {
        return box(p - vec3(c.x + .5, (lo + hi) * .5, c.y + .5), vec3(.5, (hi - lo) * .5, .5));
      }
      float flag(vec3 p, vec3 o) {
        p -= o;
        float d = box(p - vec3(0, 2., 0), vec3(.14, 2.2, .14));
        return min(d, box(p - vec3(1.6, 3.2 + .12 * sin(p.x * 2.2), 0), vec3(1.5, .85, .1)));
      }
      vec2 map(vec3 p) {
        if (p.y > 42.) return vec2(p.y - 40., 1.);
        vec2 c = floor(p.xz), f = p.xz - c;
        float d = 1. + min(min(f.x, 1. - f.x), min(f.y, 1. - f.y));
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
          vec2 g = c + vec2(i, j);
          vec4 h = look(uTex0, g);
          d = min(d, column(p, g, -4., h.r));
          if (h.b > h.g) d = min(d, column(p, g, h.g, h.b));
        }
        vec2 r = U(vec2(d, 1.), vec2(p.y - .45, 2.));
        return U(r, vec2(min(flag(p, vec3(4.5, 36.5, -11.5)), 60.), 3.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id > 2.5) return mk(p.x > 4.8 ? vec3(.8, .05, .04) : vec3(.2, .12, .06), .8);
        if (id > 1.5) {
          n = normalize(n + (vec3(vnoise(p * vec3(.9, 1, 2.4)), 0, vnoise(p * vec3(1.1, 1, 2.9) + 9.)) - vec3(.5, 0, .5)) * .07);
          return M(vec3(.015, .11, .15), .08, 0., 1., vec3(0), 1.);
        }
        vec3 v = floor(p - n * .02);
        vec4 h = look(uTex0, v.xz), k = look(uTex1, v.xz);
        float m = v.y >= h.r ? k.g : k.r, tone = .82 + .36 * hash3(v);
        bool top = n.y > .5;
        if (m == 4.) {
          bool lit = !top && v.y > 14. && mod(v.y, 5.) == 3. && mod(v.x + v.z, 4.) == 1.;
          if (lit) return glow(vec3(9., 4.6, 1.2));
          return mk(vec3(.42, .39, .36) * tone * (mod(v.y, 6.) == 0. ? .8 : 1.), .9);
        }
        vec3 col = vec3(.12, .3, .05);
        if (m == 1. && !top && v.y < h.r - 1.) col = vec3(.24, .14, .07);
        if (m == 2.) col = vec3(.62, .5, .3);
        if (m == 3.) col = vec3(.26, .26, .28);
        if (m == 5.) col = vec3(.09, .16, .36);
        if (m == 6.) col = vec3(.05, .2, .045);
        if (m == 7.) col = vec3(.2, .11, .05);
        if (m == 10.) col = vec3(.46, .34, .2);
        if (m == 11.) col = top ? vec3(.85, .88, .95) : vec3(.4, .4, .45);
        return mk(col * tone, .9);
      }
      vec3 sky(vec3 rd) {
        vec3 c = mix(vec3(1.05, .62, .4), vec3(.2, .36, .66), smoothstep(-.02, .5, rd.y));
        float puff = smoothstep(.52, .6, fbm(vec3(floor(rd.xz / max(rd.y, .04) * 7.) * .28, 3.)));
        return mix(c, vec3(1.15, .85, .72), puff * smoothstep(.06, .2, rd.y) * .7);
      }
    `,
    post(b) {
      b.bloom(16, 0.35, 0.72);
      b.text('DAY', 30, 84, {
        font: 'archivo',
        size: 56,
        weight: 900,
        stretch: 'expanded',
        color: '#fff',
        stroke: '#33180f',
        strokeWidth: 11,
        extrude: { y: 5, color: '#33180f' },
      });
      b.text('1,000', 26, 166, {
        font: 'archivo',
        size: 94,
        weight: 900,
        stretch: 'semi-expanded',
        color: '#ffd84a',
        stroke: '#33180f',
        strokeWidth: 15,
        extrude: { y: 8, color: '#33180f' },
      });
      b.vignette(0.22);
    },
  },

  'gaming/four-frames': {
    post(b) {
      const { ctx } = b;
      const [W, H] = [192, 108];
      const low = new OffscreenCanvas(W, H);
      const p = low.getContext('2d');
      const next = random(4);
      ['#241046', '#321562', '#46207f', '#642b93', '#8a3a9c'].forEach((c, i) => {
        p.fillStyle = c;
        p.fillRect(0, i * 17, W, 40);
      });
      p.fillStyle = '#ffe9a8';
      p.fillRect(158, 10, 13, 13);
      p.fillRect(160, 8, 9, 17);
      p.fillRect(156, 12, 17, 9);
      for (let i = 0; i < 40; i++) {
        p.fillStyle = i % 4 ? '#b58be0' : '#fff';
        p.fillRect((next() * W) | 0, (next() * 48) | 0, 1, 1);
      }
      [
        ['#3c1a68', 62, 16, 0.07],
        ['#2a1150', 76, 12, 0.13],
      ].forEach(([c, y, amp, f], k) => {
        p.fillStyle = c;
        for (let x = 0; x < W; x++) {
          const t = Math.round(
            (Math.sin(x * f + k) + Math.sin(x * f * 2.3 + 2 * k) * 0.5) * amp * 0.5,
          );
          p.fillRect(x, y + t, 1, H);
        }
      });
      const tile = (x, y) => {
        p.fillStyle = '#19a08c';
        p.fillRect(x, y, 8, 8);
        p.fillStyle = '#35e0b4';
        p.fillRect(x, y, 8, 2);
        p.fillStyle = '#0c5c5e';
        p.fillRect(x + 1, y + 4, 2, 2);
        p.fillRect(x + 5, y + 6, 2, 1);
      };
      for (let x = 0; x < 13; x++) for (let y = 0; y < 3; y++) tile(x * 8, 86 + y * 8);
      for (let x = 17; x < 24; x++) for (let y = 0; y < 9; y++) tile(x * 8, 40 + y * 8);
      for (let x = 13; x < 17; x++) {
        p.fillStyle = '#ff4d5e';
        p.fillRect(x * 8 + 1, 104, 6, 4);
        p.fillRect(x * 8 + 2, 101, 4, 3);
        p.fillRect(x * 8 + 3, 98, 2, 3);
      }
      const path = [
        [60, 75],
        [75, 60],
        [91, 50],
        [108, 46],
        [131, 47],
      ];
      path.forEach(([x, y], i) => {
        p.globalAlpha = [0.22, 0.34, 0.5, 0.68, 1][i];
        sprite(p, HERO, HERO_PALETTE, x, y);
      });
      p.globalAlpha = 1;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(low, 0, 0, 768, 432);
      ctx.imageSmoothingEnabled = true;
      b.ring(542, 212, 58, 60, { color: '#fff', width: 9 });
      b.text('4 FRAMES', 28, 122, {
        size: 118,
        color: '#ffe23a',
        stroke: '#160729',
        strokeWidth: 18,
        extrude: { y: 6, color: '#160729' },
      });
      b.rect(520, 330, 262, 78, 'rgba(8,4,18,.92)', 8);
      b.text('11:59.97', 742, 390, {
        font: 'archivo',
        size: 56,
        weight: 800,
        stretch: 'semi-condensed',
        color: '#3dff8a',
        align: 'right',
      });
    },
  },

  'gaming/lights-off': {
    cam: {
      pos: [0.18, 1.3, 1.9],
      at: [0, 1.2, -4],
      fov: 50,
      aperture: 0.015,
      focus: 7,
      roll: 0.03,
    },
    fog: 0.045,
    fogColor: [0.85, 0.95, 0.9],
    lights: [
      { p: [0, 2.55, -8.9], at: [0, 0, -8.6], w: 1.3, h: 0.5, e: [210, 262, 222] },
      { p: [1.75, 1.1, -2.2], at: [-1, 0.9, -2.0], w: 0.9, h: 1.9, e: [48, 3.4, 1.6] },
      { p: [0.4, 1.6, 2.4], at: [-0.2, 0.9, -3], w: 0.3, h: 0.3, e: [44, 41, 34], cone: 34 },
    ],
    look: { exposure: 1.3, sat: 0.95, contrast: 0.12 },
    glsl: `
      ${FIGURES}
      float hall(vec3 p) {
        float d = -box(p - vec3(0, 1.3, -2.), vec3(1.2, 1.32, 12.));
        float z = mod(p.z + .4, 3.6) - 1.8;
        float door = box(vec3(abs(p.x) - 1.2, p.y - 1.04, z), vec3(.1, 1.04, .46));
        d = max(d, -door);
        float trim = max(abs(box2(vec2(z, p.y - 1.04), vec2(.5, 1.08))) - .04, abs(abs(p.x) - 1.2) - .05);
        return min(d, max(trim, -p.y));
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(hall(p), 1.);
        float z = mod(p.z + .4, 3.6) - 1.8, k = floor((p.z + .4) / 3.6);
        vec3 q = vec3(abs(p.x) - 1.27, p.y - 1.04, z);
        bool ajar = p.x > 0. && abs(p.z + 2.2) < 1.8;
        if (!ajar) d = U(d, vec2(box(q, vec3(.03, 1.04, .46)), 2.));
        d = U(d, vec2(length(vec3(abs(p.x) - 1.2, p.y - 1., z - .34)) - .035, 3.));
        vec3 f = p - vec3(-.06, 0, -5.4);
        if (length(f - vec3(0, .95, 0)) < 1.4) {
          float s = standing(f * vec3(1.06, .86, 1.), 0.);
          s = smin(s, limb(f, vec3(.22, 1.6, 0), vec3(.32, 1.1, .04), vec3(.3, .52, .06), .045, .03), .03);
          s = smin(s, limb(f, vec3(-.22, 1.6, 0), vec3(-.32, 1.1, .04), vec3(-.3, .5, .06), .045, .03), .03);
          d = U(d, vec2(s * .8, 4.));
        } else d = U(d, vec2(length(f - vec3(0, .95, 0)) - 1.2, 4.));
        vec3 c = p - vec3(-.62, .2, -1.7);
        c.xz = rot(.7) * c.xz; c.xy = rot(1.35) * c.xy;
        float chair = min(box(c, vec3(.22, .02, .22)), box(c - vec3(-.2, .26, 0), vec3(.02, .26, .2)));
        chair = min(chair, box(vec3(abs(c.x) - .2, c.y + .22, abs(c.z) - .2), vec3(.018, .22, .018)));
        return U(d, vec2(chair, 5.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id > 4.5) return mk(vec3(.09, .05, .03), .7);
        if (id > 3.5) return mk(vec3(.008), .9);
        if (id > 2.5) return metal(vec3(.5, .4, .2), .3);
        if (id > 1.5) return mk(vec3(.07, .06, .045) * (.7 + .5 * fbm(p * 4.)), .7);
        if (n.y > .5) {
          vec2 c = floor(p.xz / .4);
          float k = mod(c.x + c.y, 2.);
          float wet = smoothstep(.42, .62, fbm(p * 1.3));
          return M(mix(vec3(.035, .04, .036), vec3(.24, .25, .21), k) * (.6 + .5 * fbm(p * 6.)), mix(.5, .06, wet), 0., wet * .8, vec3(0), 1.);
        }
        if (n.y < -.5) return mk(vec3(.2, .2, .18) * (.5 + .7 * fbm(p * 1.6)), .95);
        float stain = smoothstep(.45, .75, fbm(p * vec3(1.2, .5, 1.2) + 4.));
        vec3 w = p.y < .95 ? vec3(.06, .09, .075) : vec3(.23, .25, .19) * (.85 + .15 * step(.5, fract(p.z * 5.)));
        return mk(mix(w, vec3(.05, .035, .02), stain * .8) * (.6 + .6 * fbm(p * 7.)), .9);
      }
      vec3 sky(vec3 rd) { return vec3(0); }
    `,
    post(b) {
      const { ctx } = b;
      b.bloom(18, 0.6, 0.6);
      b.vignette(0.6);
      b.grain(0.05);
      const ink = 'rgba(238,244,238,.92)';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      for (const [x, y, sx, sy] of [
        [34, 34, 1, 1],
        [734, 34, -1, 1],
        [34, 398, 1, -1],
        [734, 398, -1, -1],
      ]) {
        ctx.beginPath();
        ctx.moveTo(x, y + 34 * sy);
        ctx.lineTo(x, y);
        ctx.lineTo(x + 34 * sx, y);
        ctx.stroke();
      }
      b.circle(66, 70, 10, '#ff2b2b');
      const hud = { font: 'archivo', size: 32, weight: 700, stretch: 'semi-condensed', color: ink };
      b.text('REC', 86, 81, hud);
      b.text('3:07 AM', 58, 376, hud);
      ctx.strokeRect(646, 57, 52, 26);
      b.rect(699, 64, 5, 12, ink);
      b.rect(651, 62, 11, 16, '#ff2b2b');
    },
  },

  'gaming/pocket-console': {
    cam: {
      pos: [-0.9, 3.1, 5.4],
      at: [0.1, 0.72, 0.05],
      fov: 31,
      aperture: 0.02,
      shift: [-0.12, 0.3],
    },
    tex: [
      Object.assign(
        (ctx, w, h) => {
          const [W, H] = [96, 72];
          const low = new OffscreenCanvas(W, H);
          const p = low.getContext('2d');
          p.fillStyle = '#7fd4ff';
          p.fillRect(0, 0, W, H);
          p.fillStyle = '#fff4c2';
          p.fillRect(70, 8, 12, 12);
          p.fillStyle = '#ffffff';
          p.fillRect(12, 14, 18, 5);
          p.fillRect(16, 11, 9, 4);
          p.fillStyle = '#4aa57a';
          for (let x = 0; x < W; x++) p.fillRect(x, 44 + Math.round(5 * Math.sin(x * 0.13)), 1, 40);
          p.fillStyle = '#2b6e52';
          p.fillRect(0, 58, W, 20);
          p.fillStyle = '#8ee66a';
          p.fillRect(0, 58, W, 3);
          p.fillStyle = '#f0a63c';
          p.fillRect(56, 38, 24, 7);
          sprite(p, HERO, HERO_PALETTE, 34, 40);
          p.fillStyle = '#ffd23e';
          [60, 66, 72].forEach((x) => p.fillRect(x, 31, 4, 5));
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(low, 0, 0, w, h);
        },
        { size: [768, 576] },
      ),
    ],
    lights: [
      { p: [-3.8, 5, 2.4], at: [0, 0, 0], w: 2.4, h: 2.4, e: [17, 16.5, 16] },
      { p: [3.8, 3, -2.8], at: [0, 0, 0], w: 3.4, h: 0.8, e: [16, 13, 16] },
    ],
    look: { exposure: 1.06, sat: 1.15, contrast: 0.06 },
    glsl: `
      vec3 dev(vec3 p) { p -= vec3(.15, .62, 0); p.xz = rot(.16) * p.xz; p.yz = rot(.3) * p.yz; p.xy = rot(-.05) * p.xy; return p; }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y, 1.);
        vec3 q = dev(p);
        float body = ext(rbox2(q.xz, vec2(1.86, .86), .3) + .03, q.y, .14) - .03;
        body = max(body, -rbox(q - vec3(0, .18, -.02), vec3(.86, .05, .66), .04));
        d = U(d, vec2(body, 2.));
        d = U(d, vec2(rbox(q - vec3(0, .125, -.02), vec3(.85, .02, .65), .015), 3.));
        vec3 k = q - vec3(-1.36, .17, -.22);
        d = U(d, vec2(min(rbox(k, vec3(.27, .05, .09), .025), rbox(k, vec3(.09, .05, .27), .025)), 4.));
        vec3 a = q - vec3(1.36, .17, -.22);
        vec2 t = abs(rot(.785) * a.xz) - .155;
        d = U(d, vec2(rcyl(vec3(t.x, a.y, t.y), .098, .05, .025), 5.));
        vec3 s = vec3(abs(q.x) - 1.36, q.y - .17, q.z - .42);
        d = U(d, vec2(rcyl(s, .15, .05, .03), 4.));
        d = U(d, vec2(rbox(vec3(abs(q.x) - 1.3, q.y + .02, q.z + .84), vec3(.4, .09, .07), .05), 5.));
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(vec3(.84, .16, .28), .85);
        vec3 q = dev(p);
        if (id < 2.5) {
          float slot = step(abs(q.x - 1.62), .09) * step(.5, fract(q.z * 14.)) * step(.5, q.z) * step(q.z, .74) * step(.1, q.y);
          return M(mix(vec3(.8, .78, .7), vec3(.03), slot), .38, 0., .12, vec3(0), 1.);
        }
        if (id < 3.5) {
          vec2 uv = vec2(q.x / 1.56 + .5, .5 - (q.z + .02) / 1.17);
          return M(vec3(.01), .07, 0., .95, in01(uv) ? tex0(uv) * 1.35 : vec3(0), 1.);
        }
        if (id < 4.5) return M(vec3(.035, .035, .045), .4, 0., .1, vec3(0), 1.);
        return M(vec3(.95, .42, .03), .35, 0., .2, vec3(0), 1.);
      }
      vec3 sky(vec3 rd) { return vec3(.55, .42, .46); }
    `,
    post(b) {
      b.text('ONLY $35', 30, 116, { size: 108, color: '#fff' });
      b.vignette(0.16);
    },
  },

  'gaming/no-hit-run': {
    cam: { pos: [-0.8, 1.05, 7.2], at: [0.3, 2.3, -4], fov: 42, aperture: 0.02, focus: 7.4 },
    fog: 0.05,
    fogColor: [0.9, 0.86, 0.84],
    lights: [
      { p: [0.6, 7.4, -13], at: [0.6, 2, 0], w: 7, h: 4, e: [30, 13, 5.5] },
      { p: [-6, 5, 3], at: [0, 0.6, 1.8], w: 1.6, h: 1.6, e: [7, 10, 17] },
    ],
    look: { exposure: 1.2, sat: 1.1, contrast: 0.15 },
    glsl: `
      #define STEPK .8
      ${FIGURES}
      float horn(vec3 p) {
        float d = 1e9;
        vec3 a = vec3(.62, .5, 0);
        for (int i = 0; i < 6; i++) {
          float t = float(i) / 6.;
          vec3 b = a + vec3(.52 * cos(t * 2.2), .52 * sin(t * 2.2) + .12, -.12);
          d = smin(d, seg(p, a, b, .2 * (1. - t * .85)), .08);
          a = b;
        }
        return d;
      }
      float boss(vec3 p) {
        vec3 q = vec3(abs(p.x), p.yz);
        float d = ell(p - vec3(0, 3.5, 0), vec3(.62, .82, .7));
        d = smin(d, rbox(p - vec3(0, 2.92, .28), vec3(.34, .3, .34), .12), .3);
        d = smax(d, -ell(q - vec3(.25, 3.44, .62), vec3(.17, .1, .3)), .06);
        d = smin(d, horn(q - vec3(0, 3.45, 0)), .1);
        float body = ell(p - vec3(0, 1.4, -.3), vec3(1.55, 1.7, 1.));
        body = smin(body, ell(q - vec3(1.7, 2.15, -.1), vec3(.85, .72, .8)), .4);
        body += .05 * sin(p.y * 11. + sin(p.x * 3.)) * smoothstep(2.6, 1., p.y);
        d = smin(d, body, .2);
        d = min(d, limb(q, vec3(2.15, 1.9, .1), vec3(2.6, .9, .6), vec3(2.05, .2, 1.3), .42, .3));
        for (int i = 0; i < 3; i++) d = min(d, seg(q, vec3(1.9 + .22 * float(i), .2, 1.4), vec3(1.75 + .25 * float(i), .02, 1.95), .09));
        return d;
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y + .06 * fbm(p * 1.4) - .03, 1.);
        vec3 b = p - vec3(.9, 0, -4.4);
        float lim = length(b - vec3(0, 2.2, 0)) - 4.2;
        d = U(d, lim > .5 ? vec2(lim, 2.) : vec2(boss(b), 2.));
        for (int i = 0; i < 2; i++) d = U(d, vec2(length(b - vec3(.25 * (i == 0 ? 1. : -1.), 3.45, .52)) - .075, 3.));
        vec3 k = p - vec3(-1.15, 0, 2.35);
        k.xz = rot(PI - .25) * k.xz;
        if (length(k - vec3(0, .9, 0)) < 1.5) {
          float s = standing(k, .16);
          float cape = max(rbox(k - vec3(0, .85 , -.17 - .12 * (1.4 - k.y)), vec3(.27 + .1 * (1.4 - k.y), .6, .03), .02), -1.) + .015 * sin(k.x * 30.);
          s = min(s, cape * .7);
          s = min(s, ell(k - vec3(0, 1.68, .02), vec3(.12, .15, .13)));
          d = U(d, vec2(s, 4.));
          vec3 w = k - vec3(-.3, .86, .12);
          w.xy = rot(-.42) * w.xy; w.yz = rot(.5) * w.yz;
          d = U(d, vec2(min(box(w - vec3(0, -.62, 0), vec3(.035, .62, .008)), box(w, vec3(.13, .02, .025))), 5.));
        } else d = U(d, vec2(length(k - vec3(0, .9, 0)) - 1.3, 4.));
        vec3 r = p - vec3(3.8, 0, 1.);
        d = U(d, vec2(rcyl(r - vec3(0, .6, 0), .42, 1.1 + .15 * vnoise(p * 6.), .05) + .03 * sin(atan(r.z, r.x) * 14.), 6.));
        r = p - vec3(-4.6, 0, -1.6);
        return U(d, vec2(rcyl(r - vec3(0, 2., 0), .5, 3.4, .05) + .03 * sin(atan(r.z, r.x) * 14.), 6.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return M(vec3(.05, .045, .042) * (.6 + .8 * fbm(p * 3.)), mix(.7, .12, smoothstep(.5, .62, fbm(p * .9))), 0., .1, vec3(0), 1.);
        if (id < 2.5) return M(vec3(.022, .019, .018), .55, 0., .08, vec3(0), 1.);
        if (id < 3.5) return glow(vec3(60, 17, 3));
        if (id < 4.5) return mk(p.y > .4 && p.z > 2.3 ? vec3(.2, .02, .02) : vec3(.05, .05, .06), .7);
        if (id < 5.5) return metal(vec3(.85), .15);
        return mk(vec3(.09, .08, .075), .9);
      }
      vec3 sky(vec3 rd) { return mix(vec3(.05, .025, .018), vec3(.012, .014, .025), smoothstep(0., .5, rd.y)); }
    `,
    post(b) {
      b.bloom(22, 0.65, 0.55);
      b.vignette(0.4);
      b.text('0 HITS', 30, 128, {
        size: 122,
        color: '#fff',
        shadow: { blur: 26, color: 'rgba(0,0,0,.75)' },
      });
      b.text('Aldric, the Hollow King', 150, 382, {
        font: 'playfair',
        size: 25,
        weight: 600,
        color: '#e9dfcf',
        shadow: { blur: 8, y: 1 },
      });
      b.rect(148, 392, 472, 13, 'rgba(0,0,0,.7)', 2);
      b.rect(150, 394, 26, 9, '#c4231c', 1);
      b.ctx.strokeStyle = 'rgba(233,223,207,.65)';
      b.ctx.lineWidth = 1.5;
      b.ctx.strokeRect(148, 392, 472, 13);
      b.grain(0.02);
    },
  },

  'gaming/cozy-games': {
    cam: { pos: [15, 14, 19], at: [0, 0.35, 0.1], fov: 12.6, aperture: 0.1 },
    sun: { dir: [-0.5, 0.62, 0.42], size: 0.09, e: [2.5, 2.1, 1.6] },
    look: { exposure: 1.02, sat: 1.12 },
    glsl: `
      #define STEPK .85
      float roof(vec3 p, float w, float h, float l) {
        vec2 q = vec2(abs(p.z), p.y);
        float d = abs(dot(q - vec2(0, h), normalize(vec2(h, w)))) - .045;
        return max(max(d, abs(p.x) - l), max(q.x - w - .16, -p.y - .16));
      }
      float leafy(vec3 p, float s, float seed) {
        float d = length(p) - s;
        d = smin(d, length(p - vec3(.6, .25, .2) * s) - s * .7, .12);
        d = smin(d, length(p - vec3(-.5, .35, -.3) * s) - s * .72, .12);
        d = smin(d, length(p - vec3(0, .75, .1) * s) - s * .66, .12);
        return d + .035 * (vnoise(p * 9. + seed) - .5);
      }
      vec2 map(vec3 p) {
        vec2 d = vec2(p.y + 1.15, 1.);
        if (box(p - vec3(0, .8, 0), vec3(3.4, 2.2, 3.4)) > .6) return U(d, vec2(box(p - vec3(0, .8, 0), vec3(3.4, 2.2, 3.4)), 2.));
        float slab = rbox(p - vec3(0, -.55, 0), vec3(3., .55, 3.), .16) - .02 * vnoise(p * 3.);
        vec3 w = p - vec3(1.55, .02, 1.5);
        slab = smax(slab, -ell(w, vec3(1.1, .3, .95)), .08);
        d = U(d, vec2(slab, 2.));
        d = U(d, vec2(max(p.y + .07, length(w.xz / vec2(1.05, .92)) - 1.), 3.));
        vec3 h = p - vec3(-1.25, 0, -1.35);
        h.xz = rot(-.12) * h.xz;
        d = U(d, vec2(max(box(h - vec3(0, .5, 0), vec3(.95, .85, .68)), dot(vec2(abs(h.z), h.y - 1.38), normalize(vec2(.62, .74)))), 4.));
        d = U(d, vec2(roof(h - vec3(0, .82, 0), .74, .62, 1.1), 5.));
        d = U(d, vec2(box(h - vec3(.55, 1.35, -.3), vec3(.13, .4, .13)), 6.));
        d = U(d, vec2(rbox(h - vec3(.35, .33, .69), vec3(.17, .33, .03), .02), 7.));
        d = U(d, vec2(rbox(h - vec3(-.4, .52, .69), vec3(.2, .17, .03), .02), 8.));
        d = U(d, vec2(rbox(h - vec3(.96, .55, 0.), vec3(.03, .17, .2), .02), 8.));
        const vec4 T[5] = vec4[5](vec4(1.2, .52, -1.9, 1.), vec4(2.3, .4, -1.2, 2.), vec4(2.1, .62, -2.25, 3.), vec4(-2.45, .36, .1, 4.), vec4(.15, .34, -2.4, 5.));
        for (int i = 0; i < 5; i++) {
          vec3 t = p - vec3(T[i].x, 0, T[i].z);
          float s = T[i].y;
          d = U(d, vec2(seg(t, vec3(0), vec3(0, s * 1.6, 0), .07), 9.));
          d = U(d, vec2(leafy(t - vec3(0, s * 2.1, 0), s, T[i].w) * .8, 10. + T[i].w * .1));
        }
        vec3 f = p - vec3(-1.35, 0, 1.45);
        if (box(f, vec3(1.3, .5, 1.1)) < .3) {
          d = U(d, vec2(box(f, vec3(1.16, .03, .96)) - .03 - .035 * cos(f.z * 2. * PI / .48), 11.));
          vec2 c = vec2(clamp(floor(f.x / .4 + .5), -2., 2.), clamp(floor(f.z / .48 + .5), -1., 1.));
          vec3 g = f - vec3(c.x * .4, .09, c.y * .48);
          float kind = c.y + 1.;
          if (kind < .5) d = U(d, vec2(ell(g - vec3(0, .1, 0), vec3(.15, .12, .15)) + .012 * cos(atan(g.z, g.x) * 8.), 12.));
          else if (kind < 1.5) d = U(d, vec2(ell(g - vec3(0, .08, 0), vec3(.14, .12, .14)) + .03 * sin(atan(g.z, g.x) * 5. + g.y * 20.), 13.));
          else d = U(d, vec2(min(seg(g, vec3(0), vec3(0, .34, 0), .02), length(g - vec3(0, .38, 0)) - .085), 14.));
        }
        vec3 e = vec3(p.x, p.y, p.z - 2.72);
        float px = clamp(floor(e.x / .5 + .5), -5., .5) * .5;
        d = U(d, vec2(min(rbox(e - vec3(px, .18, 0), vec3(.04, .2, .04), .015), box(vec3(e.x + 1.2, abs(e.y - .2) - .07, e.z), vec3(1.35, .022, .018))), 15.));
        for (int i = 0; i < 6; i++) {
          float t = float(i);
          d = U(d, vec2(rcyl(p - vec3(-.75 + t * .42, .0, -.38 + .14 * t + .1 * sin(t * 2.)), .15, .035, .02), 16.));
        }
        return d;
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id < 1.5) return mk(vec3(.93, .56, .42), .95);
        if (id < 2.5) {
          if (p.y > -.12) return mk(mix(vec3(.2, .42, .08), vec3(.36, .55, .12), fbm(p * 2.4)), .95);
          return mk(mix(vec3(.28, .15, .08), vec3(.42, .25, .14), step(.5, fract(p.y * 4. + .2 * vnoise(p * 4.)))), .95);
        }
        if (id < 3.5) { n = normalize(n + (vnoise(p * 7.) - .5) * .06); return M(vec3(.06, .4, .5), .05, 0., 1., vec3(0), 1.); }
        if (id < 4.5) return mk(vec3(.9, .82, .68), .9);
        if (id < 5.5) return mk(vec3(.72, .17, .1) * (.8 + .3 * step(.5, fract(p.y * 9.))), .85);
        if (id < 6.5) return mk(vec3(.5, .4, .36), .9);
        if (id < 7.5) return mk(vec3(.12, .3, .34), .7);
        if (id < 8.5) return glow(vec3(3.4, 2.1, .8));
        if (id < 9.5) return mk(vec3(.24, .13, .07), .9);
        if (id < 10.95) return mk(mix(vec3(.14, .34, .08), vec3(.72, .3, .1), step(10.35, id) * .55), .95);
        if (id < 11.5) return mk(vec3(.2, .11, .06), .95);
        if (id < 12.5) return mk(vec3(.9, .34, .03), .6);
        if (id < 13.5) return mk(vec3(.3, .56, .22), .8);
        if (id < 14.5) return mk(p.y > .38 ? vec3(.95, .72, .08) : vec3(.2, .4, .08), .8);
        if (id < 15.5) return mk(vec3(.86, .74, .55), .9);
        return mk(vec3(.6, .56, .5), .9);
      }
      vec3 sky(vec3 rd) { return vec3(.72, .66, .68); }
    `,
    post(b) {
      b.bloom(14, 0.25, 0.8);
      b.vignette(0.14);
    },
  },

  'gaming/starter-weapons': {
    post(b) {
      b.fill('#15161b');
      const rows = [
        ['S', '#ff5b5b', ['dagger']],
        ['A', '#ffab52', ['spear', 'bow', 'axe', 'shield']],
        ['B', '#ffe25c', ['hammer', 'staff']],
        ['C', '#8be36b', ['sword']],
      ];
      const tints = [
        '#ff8f6b',
        '#7fc4ff',
        '#ffd76b',
        '#9be39a',
        '#d7a6ff',
        '#ffffff',
        '#8ff0e0',
        '#ff9fc2',
      ];
      const names = Object.keys(ICONS);
      rows.forEach(([label, color, items], i) => {
        const y = 12 + i * 103;
        b.rect(12, y, 744, 97, '#24262e', 4);
        b.rect(12, y, 112, 97, color, 4);
        b.text(label, 68, y + 74, {
          font: 'archivo',
          size: 74,
          weight: 900,
          color: '#15161b',
          align: 'center',
        });
        items.forEach((name, j) => {
          const x = 134 + j * 100;
          b.rect(x, y + 5, 92, 87, '#363a46', 8);
          b.path(ICONS[name], {
            fill: tints[names.indexOf(name)],
            x: x + 46,
            y: y + 49,
            scale: 1.34,
            rotate: name === 'shield' || name === 'hammer' ? 0 : 0.6,
          });
        });
      });
      b.ring(180, 60, 62, 56, { color: '#fff', width: 8 });
      b.arrow([444, 90], [340, 116], [262, 70], {
        color: '#fff',
        width: 10,
        head: 32,
        outline: '#15161b',
      });
      b.text('HOW?!', 452, 102, {
        font: 'marker',
        size: 88,
        color: '#fff',
        rotate: -0.06,
        stroke: '#15161b',
        strokeWidth: 16,
      });
      b.vignette(0.2);
    },
  },

  'gaming/never-lost': {
    cam: { pos: [-11.5, 9.2, -8.6], at: [0.9, 0, 0.7], fov: 31, aperture: 0.05 },
    sun: { dir: [0.5, 0.42, -0.6], size: 0.02, e: [1.1, 1.3, 1.7] },
    look: { exposure: 1.05, sat: 1.12, contrast: 0.12 },
    glsl: `
      ${mazeSource(18, 12, 31)}
      vec2 map(vec3 p) {
        vec2 o = p.xz + vec2(COLS, ROWS) * .5;
        ivec2 c = ivec2(floor(o));
        vec2 f = fract(o);
        float d = 1.;
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
          ivec2 g = c + ivec2(i, j);
          if (g.x < -1 || g.y < -1 || g.x >= COLS || g.y >= ROWS) continue;
          int m = cellAt(g);
          vec2 q = f - vec2(i, j);
          bool r = g.x < 0 ? g.y >= 0 : (m & 1) == 1, b = g.y < 0 ? g.x >= 0 : (m & 2) == 2;
          if (g.x < 0 && g.y < 0) { r = false; b = false; }
          if (r) d = min(d, box(vec3(q.x - 1., p.y - .24, q.y - .5), vec3(.09, .26, .59)));
          if (b) d = min(d, box(vec3(q.x - .5, p.y - .24, q.y - 1.), vec3(.59, .26, .09)));
        }
        vec2 res = U(vec2(p.y, 1.), vec2(d - .012, 2.));
        vec3 g = p - vec3(float(COLS) * .5 - .5, 0, float(ROWS) * .5 - .5);
        res = U(res, vec2(max(abs(ext(rbox2(g.xy - vec2(0, .5), vec2(.36, .72), .34), g.z, .06)), -1.) - .02, 3.));
        vec3 s = p + vec3(float(COLS) * .5 - 1.5, 0, float(ROWS) * .5 - .5);
        return U(res, vec2(min(ell(s - vec3(0, .22, 0), vec3(.15, .24, .15)), length(s - vec3(0, .52, 0)) - .13), 4.));
      }
      M mat(float id, vec3 p, inout vec3 n, vec3 rd) {
        if (id > 3.5) return mk(vec3(.95, .2, .1), .5);
        if (id > 2.5) return glow(vec3(9, 5.6, 1.7));
        if (id > 1.5) return mk(n.y > .5 ? vec3(.36, .52, .56) : vec3(.12, .24, .29), .85);
        vec2 o = p.xz + vec2(COLS, ROWS) * .5, f = fract(o) - .5;
        ivec2 c = ivec2(floor(o));
        int k = cellAt(c) / 4;
        float line = 1.;
        if (k > 0) {
          const ivec2 D[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1));
          for (int i = 0; i < 4; i++) {
            int q = cellAt(c + D[i]) / 4;
            if (q > 0 && abs(q - k) == 1) line = min(line, seg2(f, vec2(0), vec2(D[i]) * .5));
          }
        }
        if (line < .14) return glow(vec3(11., 5.6, 1.2) * (.45 + .55 * float(k) / float(LAST)));
        return mk(vec3(.05, .1, .13), .8);
      }
      vec3 sky(vec3 rd) { return vec3(.1, .15, .2); }
    `,
    post(b) {
      b.bloom(16, 0.55, 0.6);
      b.vignette(0.42);
    },
  },
};
