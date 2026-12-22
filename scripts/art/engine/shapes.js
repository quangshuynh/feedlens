/** Larger models shared between scenes, and the canvas textures that dress them. */

/**
 * A 1970s manual focus lens. The front faces +z with the bezel at z = 0 and a radius of 1.
 * Material ids 10 to 17. Uses uTex0 for the front ring and uTex1 for the scales.
 */
export const LENS = /* glsl */ `
  float ringz(float r, float z, float r0, float r1, float z0, float z1, float k) {
    return box2(vec2(r - (r0 + r1) * .5, z - (z0 + z1) * .5), vec2(r1 - r0, z1 - z0) * .5 - k) - k;
  }
  vec2 lensMap(vec3 p) {
    float r = length(p.xy), z = p.z;
    float bound = ext(r - 1.14, z + .82, .86);
    if (bound > .25) return vec2(bound, 10.);
    float a = atan(p.y, p.x);
    vec2 d = vec2(ringz(r, z, .935, 1., -.46, 0., .018), 10.);
    float thread = .006 * sin(z * 190.) * step(-.13, z);
    d = U(d, vec2(ringz(r + thread, z, .945, .99, -.2, -.004, .004), 10.));
    d = U(d, vec2(ringz(r, z, .69, .95, -.5, -.115, .012), 11.));
    float rib = .69 - (-.115 - z) * .42;
    float cone_ = max(rib - r + .006 * sin(z * 150.), max(r - .8, max(z + .12, -z - .5)));
    d = U(d, vec2(cone_ * .6, 16.));
    float pads = smoothstep(.04, .13, abs(fract(a * 27. / PI) - .5)) * smoothstep(.03, .1, abs(fract(z * 7.4) - .5));
    d = U(d, vec2(ringz(r - .022 * pads, z, .5, 1.05, -1.06, -.49, .02) * .75, 12.));
    d = U(d, vec2(ringz(r, z, .5, 1.0, -1.24, -1.06, .008), 13.));
    float lobes = .03 * smoothstep(-.3, .5, cos(a * 14.));
    d = U(d, vec2(ringz(r - lobes, z, .5, 1.03, -1.44, -1.26, .02) * .8, 14.));
    d = U(d, vec2(ringz(r, z, .5, .985, -1.66, -1.44, .012), 15.));
    float iris = max(-(hex2(rot(.3) * p.xy, .3)), max(abs(z + .86) - .012, r - .7));
    d = U(d, vec2(iris, 17.));
    d = U(d, vec2(max(abs(z + 1.24) - .02, r - .7), 16.));
    return d;
  }
  float lensGlass(vec3 p) {
    float r = length(p.xy);
    float front = smax(smax(length(p - vec3(0, 0, -1.33)) - 1.16, length(p - vec3(0, 0, 1.3)) - 1.86, .01), r - .655, .012);
    float rear = smax(smax(length(p - vec3(0, 0, -.42)) - .72, length(p - vec3(0, 0, -1.95)) - .93, .01), r - .5, .01);
    return min(front, rear);
  }
  vec3 lensCoating(vec3 p) {
    return p.z > -.3 ? vec3(1.7, .95, 1.9) : p.z > -.8 ? vec3(2.4, 1.5, .5) : vec3(.5, 1.9, 1.7);
  }
  M lensMat(float id, vec3 p, inout vec3 n) {
    float r = length(p.xy), a = atan(p.y, p.x);
    if (id < 10.5) return M(vec3(.022), .3, 0., .25, vec3(0), 1.);
    if (id < 11.5) {
      M m = M(vec3(.018), .38, 0., 0., vec3(0), 1.);
      float ink = n.z > .6 ? textureLod(uTex0, p.xy / 2.04 + .5, 0.).r : 0.;
      m.col = mix(m.col, vec3(.82, .8, .74), ink);
      return m;
    }
    if (id < 12.5) return mk(vec3(.02), .55);
    if (id < 14.5) {
      M m = M(vec3(.022), .31, 0., .25, vec3(0), 1.);
      vec2 uv = vec2(fract(a / (2. * PI) + .5), id < 13.5 ? (p.z + 1.24) / .18 * .5 + .5 : (p.z + 1.44) / .18 * .5);
      vec3 t = tex1(uv);
      return M(mix(m.col, t, step(.02, max3(t))), m.rough, 0., m.coat, vec3(0), 1.);
    }
    if (id < 15.5) return metal(vec3(.78, .76, .72), .2);
    if (id < 16.5) return mk(vec3(.008), .6);
    float blade = fract(a * 3. / PI + r * 1.1);
    return M(vec3(.05) * (.5 + .7 * blade), .4, 0., 0., vec3(0), 1.);
  }
`;

/** The engraved ring around the front element, drawn face on. */
export const lensNameRing = Object.assign(
  (ctx, w) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, w);
    ctx.translate(w / 2, w / 2);
    const write = (text, radius, start, size, spacing) => {
      ctx.font = `600 ${size}px Archivo`;
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      let angle = start;
      for (const c of text) {
        const step = (ctx.measureText(c).width + spacing) / radius;
        ctx.save();
        ctx.rotate(angle + step / 2);
        ctx.translate(0, -radius);
        ctx.fillText(c, 0, 0);
        ctx.restore();
        angle += step;
      }
    };
    const mid = w * 0.402;
    write('OPTIK HALDEN  1:1.4  f=50mm', mid, -1.02, w * 0.046, w * 0.006);
    write('No. 2047119   ø55', mid, 2.35, w * 0.04, w * 0.006);
  },
  { size: [2048, 2048] },
);

/** Aperture numbers on the lower half, focus distances on the upper half. */
export const lensScales = Object.assign(
  (ctx, w, h) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const row = (items, y, color, from, gap, size) => {
      ctx.fillStyle = color;
      ctx.font = `600 ${size}px Archivo`;
      items.forEach((item, i) => ctx.fillText(item, (from + i * gap) * w, y));
    };
    for (let turn = 0; turn < 2; turn++) {
      const at = turn * 0.5;
      row(
        ['16', '11', '8', '5.6', '4', '2.8', '2', '1.4'],
        h * 0.76,
        '#eee8da',
        0.03 + at,
        0.057,
        h * 0.24,
      );
      row(
        ['∞', '30', '15', '10', '7', '5', '4', '3'],
        h * 0.36,
        '#e08a2a',
        0.03 + at,
        0.057,
        h * 0.17,
      );
      row(
        ['∞', '10', '5', '3', '2', '1.5', '1.2', '1'],
        h * 0.14,
        '#eee8da',
        0.03 + at,
        0.057,
        h * 0.17,
      );
    }
  },
  { size: [4096, 384] },
);

/**
 * Two cars. Both face +x, stand on y = 0 and are roughly 4.4 units long.
 * `coupe` is a low modern sports car, `hatch` a boxy older one. Material ids 20 to 29.
 */
export const CARS = /* glsl */ `
  vec2 wheel(vec3 p, float r, float w) {
    float d = rcyl(p.xzy, r, w, .045);
    if (d > .2) return vec2(d, 22.);
    float rr = length(p.xy);
    float tread = .008 * smoothstep(.2, .5, abs(fract(atan(p.y, p.x) * 11.) - .5)) * step(r * .93, rr);
    vec2 res = vec2(max(d + tread, -(ext(rr - r * .74, abs(p.z) - w, w * .75))), 22.);
    float id;
    vec3 q = polar(p.xzy, 5., id);
    float spoke = max(box(q - vec3(r * .38, 0, 0), vec3(r * .38, w * .35, .034 + .02 * (1. - rr / r))), rr - r * .76);
    float rim = max(abs(rr - r * .74) - .012, abs(p.z) - w * .92);
    res = U(res, vec2(min(spoke, min(rim, cyl(p.xzy, .05, w * .5))), 23.));
    return U(res, vec2(cyl(p.xzy, r * .56, .02), 24.));
  }
  float coupeShell(vec3 p) {
    float x = p.x, z = abs(p.z);
    float top = .79 - .2 * smoothstep(.3, 2.25, x) + .05 * smoothstep(-.9, -2.1, x);
    float w = .94 - .12 * smoothstep(1., 2.3, x) - .06 * smoothstep(-1.4, -2.3, x);
    float cy = (top + .17) * .5, hy = (top - .17) * .5;
    float d = rbox(vec3(x, p.y - cy, z), vec3(2.22, hy, w), .15);
    d = smax(d, length(vec2(x * .52, z)) - 1.27, .12);
    float cabin = ell(vec3(x + .42, p.y - .66, z), vec3(1.38, .57, .8));
    d = smin(d, cabin, .14);
    d = smin(d, ell(vec3(abs(x) - 1.34, p.y - .5, z - .7), vec3(.6, .34, .27)), .16);
    float arch = max(length(vec2(abs(x) - 1.34, p.y - .33)) - .395, .5 - z);
    d = smax(d, -arch, .03);
    d = max(d, -box(vec3(x - 2.25, p.y - .3, z - .28), vec3(.2, .07, .34)));
    d = max(d, -box(vec3(x + 2.3, p.y - .3, z), vec3(.2, .09, .62)));
    return d;
  }
  vec2 coupe(vec3 p) {
    float bound = box(p - vec3(0, .66, 0), vec3(2.35, .7, 1.));
    if (bound > .4) return vec2(bound, 20.);
    vec2 d = vec2(coupeShell(p) * .8, 20.);
    vec3 q = vec3(abs(p.x) - 1.34, p.y - .335, abs(p.z) - .84);
    d = U(d, wheel(q, .335, .13));
    float wing = rbox(p - vec3(-2.02, 1.02, 0), vec3(.16, .014, .8), .01);
    wing = min(wing, box(vec3(p.x + 2., p.y - .92, abs(p.z) - .5), vec3(.05, .1, .012)));
    return U(d, vec2(wing, 25.));
  }
  /* Splits the shell into paint, glazing and lamps. */
  float coupePart(vec3 p) {
    float z = abs(p.z);
    if (p.x < -2.02 && abs(p.y - .665) < .028 && z < .84) return 27.;
    if (p.x > 1.72 && abs(p.y - (.6 - .1 * (p.x - 1.7))) < .03 && z > .42) return 26.;
    float line = .8 + .03 * p.x * step(p.x, 0.);
    if (p.y > line) {
      float a = (p.x + .42) / 1.38, h = (p.y - .66) / .57;
      float side = step(.52, z) * step(abs(a + .05), .74) * step(h, .82) * step(.045, abs(p.x + .42));
      float front = step(z, .56) * step(.34, a) * step(h, .9) * step(a, .94);
      float back = step(z, .52) * step(a, -.44) * step(h, .84) * step(-.93, a);
      if (max(side, max(front, back)) > .5) return 21.;
    }
    return 20.;
  }
  float hatchShell(vec3 p) {
    float z = abs(p.z), x = p.x;
    float d = rbox(p - vec3(0, .62, 0), vec3(2.02, .34, .82), .09);
    float taper = z + .22 * max(p.y - .9, 0.);
    float cab = rbox(vec3(x + .28 + .32 * (p.y - .9) * sign(x + .28) * step(0., x + .28) + .0, p.y - 1.1, taper), vec3(1.5 - .62 * max(p.y - .9, 0.) * step(-.28, x), .42, .78), .1);
    d = smin(d, cab, .06);
    return smax(d, -max(length(vec2(abs(x + .02) - 1.28, p.y - .32)) - .39, .45 - z), .02);
  }
  vec2 hatch(vec3 p) {
    float bound = box(p - vec3(0, .8, 0), vec3(2.2, .85, .95));
    if (bound > .4) return vec2(bound, 20.);
    vec2 d = vec2(hatchShell(p) * .75, 20.);
    d = U(d, wheel(vec3(abs(p.x + .02) - 1.28, p.y - .31, abs(p.z) - .72), .31, .1));
    float bumper = rbox(vec3(abs(p.x) - 2.05, p.y - .46, p.z), vec3(.07, .09, .84), .04);
    return U(d, vec2(bumper, 25.));
  }
  float hatchPart(vec3 p) {
    float z = abs(p.z);
    if (p.x > 1.95 && p.y > .58 && p.y < .82 && z > .46) return 26.;
    if (p.x < -1.95 && p.y > .58 && p.y < .84 && z > .52) return 27.;
    if (p.y > .98 && p.y < 1.4) {
      bool side = z > .6 && p.x > -1.6 && p.x < .82 - (p.y - .98) * .9 && abs(p.x + .3) > .05;
      bool front = p.x > .5 && z < .62;
      bool back = p.x < -1.55 && z < .62;
      if (side || front || back) return 21.;
    }
    return 20.;
  }
  M carMat(float id, vec3 p, vec3 paintCol, vec3 tail) {
    if (id < 20.5) return paint(paintCol, .45);
    if (id < 21.5) return M(vec3(.006), .05, 0., 1., vec3(0), 1.);
    if (id < 22.5) return mk(vec3(.014), .7);
    if (id < 23.5) return metal(vec3(.55), .25);
    if (id < 24.5) return metal(vec3(.28), .4);
    if (id < 25.5) return M(vec3(.012), .35, 0., .3, vec3(0), 1.);
    if (id < 26.5) return M(vec3(.6), .1, 0., 1., vec3(0), 1.);
    return glow(tail);
  }
`;

/** People, about 1.75 units tall with their feet at y = 0 and facing +z. */
export const FIGURES = /* glsl */ `
  float limb(vec3 p, vec3 a, vec3 b, vec3 c, float r1, float r2) {
    return smin(seg(p, a, b, r1), seg(p, b, c, r2), .05);
  }
  float headOf(vec3 p) {
    float d = ell(p, vec3(.092, .122, .108));
    return smin(d, seg(p, vec3(0, -.08, -.02), vec3(0, -.2, -.03), .05), .05);
  }
  float standing(vec3 p, float step_) {
    float d = limb(p, vec3(.085, .92, 0), vec3(.1, .5, step_ * .5 + .02), vec3(.11, .08, step_ * .8), .078, .055);
    d = min(d, limb(p, vec3(-.085, .92, 0), vec3(-.1, .5, -step_ * .4 + .02), vec3(-.11, .08, -step_ * .9), .078, .055));
    d = min(d, ell(p - vec3(.115, .04, step_ * .8 + .06), vec3(.05, .045, .13)));
    d = min(d, ell(p - vec3(-.115, .04, -step_ * .9 + .06), vec3(.05, .045, .13)));
    float torso = smin(ell(p - vec3(0, 1.24, 0), vec3(.185, .27, .12)), ell(p - vec3(0, .97, 0), vec3(.15, .15, .12)), .12);
    torso = smin(torso, seg(p, vec3(-.15, 1.42, 0), vec3(.15, 1.42, 0), .06), .08);
    d = smin(d, torso, .06);
    d = smin(d, limb(p, vec3(.2, 1.42, 0), vec3(.25, 1.14, -step_ * .2 - .02), vec3(.24, .88, -step_ * .35 + .05), .052, .04), .03);
    d = smin(d, limb(p, vec3(-.2, 1.42, 0), vec3(-.25, 1.14, step_ * .2 - .02), vec3(-.24, .88, step_ * .35 + .05), .052, .04), .03);
    return smin(d, headOf(p - vec3(0, 1.66, .02)), .03);
  }
  float running(vec3 p) {
    vec3 hip = vec3(0, .98, 0), chest = vec3(0, 1.42, .13);
    float d = limb(p, hip + vec3(.08, 0, 0), vec3(.09, .82, .4), vec3(.09, .46, .3), .08, .055);
    d = min(d, seg(p, vec3(.09, .46, .3), vec3(.09, .43, .47), .045));
    d = min(d, limb(p, hip - vec3(.08, 0, 0), vec3(-.09, .56, -.16), vec3(-.09, .3, -.58), .08, .055));
    d = min(d, seg(p, vec3(-.09, .3, -.58), vec3(-.09, .2, -.48), .045));
    d = smin(d, seg(p, hip, chest, .13), .08);
    d = smin(d, seg(p, chest + vec3(-.14, .02, 0), chest + vec3(.14, .02, 0), .07), .08);
    d = smin(d, limb(p, chest + vec3(.2, 0, 0), vec3(.26, 1.2, -.14), vec3(.22, 1.1, .1), .05, .04), .03);
    d = smin(d, limb(p, chest + vec3(-.2, 0, 0), vec3(-.26, 1.24, .26), vec3(-.18, 1.42, .44), .05, .04), .03);
    return smin(d, headOf(p - vec3(0, 1.68, .22)), .03);
  }
`;

/** Second Shelf's workbench and the wall behind it. Material ids 1 and 2. */
export const BENCH = /* glsl */ `
  vec2 bench(vec3 p) {
    float plank = abs(fract(p.z * .62 + .5) - .5) / .62;
    vec2 d = vec2(p.y + .012 * smoothstep(.012, .0, plank), 1.);
    return U(d, vec2(p.z + 4.6, 2.));
  }
  M benchMat(float id, vec3 p) {
    if (id > 1.5) return mk(vec3(.075, .07, .062), .95);
    float board = floor(p.z * .62 + .5);
    vec3 c = wood(p + vec3(board * 3.7, 0, board * 1.3), vec3(.045, .02, .009), vec3(.23, .105, .045));
    float worn = fbm(p * vec3(1.4, 1., 7.));
    return M(c * (.75 + .5 * hash1(board)), mix(.32, .62, worn), 0., .06, vec3(0), 1.);
  }
`;
