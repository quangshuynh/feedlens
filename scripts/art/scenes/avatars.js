/** One plain mark per fictional channel. They are shown as circles as small as 24 px. */

const TAU = Math.PI * 2;

/** The board is 768 units wide here too, so an avatar is drawn on a 768 by 768 square. */
const mark = (background, draw, size = 96) => ({
  size: [size, size],
  budget: size > 96 ? 8 : 4,
  post(b) {
    b.fill(background);
    draw(b);
  },
});

/** A flat, featureless portrait for channels named after a person. */
function portrait(background, { skin, shade, top, hair, style, glasses }) {
  return mark(background, (b) => {
    const back = {
      curls: () => {
        for (let i = 0; i < 13; i++) {
          const a = Math.PI * (0.86 + (i / 12) * 1.28);
          b.circle(384 + Math.cos(a) * 176, 322 + Math.sin(a) * 182, 78, hair);
        }
        b.circle(384, 270, 180, hair);
      },
      bob: () => b.rect(208, 128, 352, 420, hair, [176, 176, 60, 60]),
      crop: () => b.circle(384, 270, 158, hair),
    };
    back[style]();
    b.rect(322, 420, 124, 190, shade, 40);
    b.rect(120, 560, 528, 320, top, [190, 190, 0, 0]);
    b.path(
      'M384 486 C300 486 258 404 258 316 C258 226 312 178 384 178 C456 178 510 226 510 316 C510 404 468 486 384 486 Z',
      { fill: skin },
    );
    if (style === 'curls')
      b.path(
        'M252 300 C262 190 330 150 392 152 C470 154 520 214 516 300 C470 272 440 214 400 214 C356 214 310 280 252 300 Z',
        { fill: hair },
      );
    if (style === 'bob')
      b.path(
        'M244 330 C240 200 300 150 384 150 C470 150 528 200 524 330 C500 262 452 236 356 232 C300 242 262 276 244 330 Z',
        { fill: hair },
      );
    if (style === 'crop')
      b.path(
        'M248 292 C250 176 318 136 402 138 C486 140 526 196 520 292 C506 246 484 226 440 232 C376 240 300 214 248 292 Z',
        { fill: hair },
      );
    if (glasses) {
      b.circle(328, 330, 48, null, glasses, 18);
      b.circle(440, 330, 48, null, glasses, 18);
      b.path('M376 326 H392', { stroke: glasses, width: 18 });
    }
  });
}

const spokes = (b, count, inner, outer, color, width) => {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU - Math.PI / 2;
    b.path(
      `M${384 + Math.cos(a) * inner} ${384 + Math.sin(a) * inner} L${384 + Math.cos(a) * outer} ${384 + Math.sin(a) * outer}`,
      { stroke: color, width },
    );
  }
};

const hexagon = (r, turn = 0) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * TAU + turn;
    return [384 + Math.cos(a) * r, 384 + Math.sin(a) * r];
  });

export const avatars = {
  // Automotive
  'avatars/torque-and-tonic': mark('#14264d', (b) => {
    b.poly(hexagon(262), '#ff7a1a');
    b.circle(384, 384, 132, '#14264d');
    b.circle(384, 384, 104, '#c8f05a');
    spokes(b, 6, 14, 104, '#14264d', 14);
  }),
  'avatars/gravel-county': mark('#d8b47e', (b) => {
    b.path(
      'M384 128 C470 176 560 178 610 170 C628 400 560 560 384 652 C208 560 140 400 158 170 C208 178 298 176 384 128 Z',
      { fill: '#4a2c17' },
    );
    b.path(
      'M196 448 L330 292 L420 392 L476 336 L572 448 C532 534 470 586 384 624 C298 586 236 534 196 448 Z',
      { fill: '#f3e3c2' },
    );
  }),
  'avatars/slow-shine': mark('#14161d', (b) => {
    b.circle(384, 384, 262, '#d0162b');
    b.path('M232 372 A152 152 0 0 1 372 232', { stroke: '#fff', width: 64 });
    b.circle(456, 250, 32, '#fff');
  }),
  'avatars/cold-start-lab': mark('#bfe4fb', (b) => {
    spokes(b, 6, 0, 266, '#0b3f7a', 50);
    for (let i = 0; i < 6; i++) {
      const at = (r, a) => [384 + Math.cos(a) * r, 384 + Math.sin(a) * r];
      const a = (i / 6) * TAU - Math.PI / 2;
      const [x, y] = at(158, a);
      for (const side of [-0.36, 0.36]) {
        const [u, v] = at(238, a + side);
        b.path(`M${x} ${y} L${u} ${v}`, { stroke: '#0b3f7a', width: 40 });
      }
    }
  }),
  'avatars/cutaway-motors': mark('#ffc414', (b) => {
    b.path(
      'M384 128 C522 214 618 392 606 556 C462 628 306 628 162 556 C150 392 246 214 384 128 Z',
      { fill: '#17262e' },
    );
    b.circle(384, 414, 104, '#ffc414');
  }),
  'avatars/passenger-side': mark('#2f6b4f', (b) => {
    b.circle(384, 236, 120, '#ffb347');
    b.path('M0 300 C200 220 520 220 768 320 V768 H0 Z', { fill: '#1d4a37' });
    b.path('M430 280 C250 340 640 420 380 520 C250 570 230 660 240 790', {
      stroke: '#f4efe2',
      width: 104,
      cap: 'butt',
    });
  }),

  // Technology
  'avatars/odette-varga': portrait('#ff9270', {
    skin: '#8b5438',
    shade: '#6d3f29',
    top: '#0f5a5e',
    hair: '#1f1210',
    style: 'curls',
  }),
  'avatars/quiet-rig': mark('#23262e', (b) => {
    b.rect(188, 150, 392, 468, '#e9ebee', 56);
    b.circle(384, 384, 138, '#23262e');
    b.circle(436, 344, 118, '#e9ebee');
  }),
  'avatars/keycap-kitchen': mark('#8fdcc0', (b) => {
    b.path(
      'M212 176 H556 C578 176 592 190 598 212 L664 560 C670 592 652 614 620 614 H148 C116 614 98 592 104 560 L170 212 C176 190 190 176 212 176 Z',
      { fill: '#1d3b34' },
    );
    b.rect(222, 176, 324, 318, '#fff6e2', 48);
    b.text('K', 384, 444, { size: 250, align: 'center', color: '#1d3b34' });
  }),
  'avatars/basement-rack': mark('#0d2a1c', (b) => {
    [186, 336, 486].forEach((y, i) => {
      b.rect(140, y, 488, 108, '#37d67a', 24);
      b.circle(558, y + 54, 26, i === 1 ? '#ffe14d' : '#0d2a1c');
      b.rect(184, y + 42, 210, 24, '#0d2a1c', 12);
    });
  }),
  'avatars/wafer-thin': mark('#101116', (b) => {
    const { ctx } = b;
    const g = ctx.createConicGradient(0.6, 384, 384);
    ['#ff8ad0', '#ffd36e', '#8dffb0', '#6fd0ff', '#b08bff', '#ff8ad0'].forEach((c, i) =>
      g.addColorStop(i / 5, c),
    );
    b.circle(384, 384, 270, g);
    ctx.save();
    ctx.beginPath();
    ctx.arc(384, 384, 270, 0, TAU);
    ctx.clip();
    for (let i = 1; i < 5; i++) {
      b.rect(114 + i * 108 - 9, 100, 18, 568, '#101116');
      b.rect(100, 114 + i * 108 - 9, 568, 18, '#101116');
    }
    ctx.restore();
  }),
  'avatars/juno-castellan': portrait('#c5d2ff', {
    skin: '#f3c9a8',
    shade: '#dba888',
    top: '#2b2f45',
    hair: '#c4501b',
    style: 'crop',
    glasses: '#2b2f45',
  }),
  'avatars/dongle-season': mark('#f6f4ef', (b) => {
    b.path('M384 768 V600', { stroke: '#e5352b', width: 92, cap: 'butt' });
    b.rect(250, 336, 268, 290, '#e5352b', 54);
    b.rect(292, 158, 184, 200, '#1a1b1f', 62);
    b.rect(330, 196, 108, 40, '#f6f4ef', 20);
  }),

  // Gaming
  'avatars/blockwright': mark('#ffd9e6', (b) => {
    b.poly(
      [
        [384, 124],
        [628, 262],
        [384, 400],
        [140, 262],
      ],
      '#ff5fa2',
    );
    b.poly(
      [
        [140, 262],
        [384, 400],
        [384, 676],
        [140, 536],
      ],
      '#5a2a9e',
    );
    b.poly(
      [
        [628, 262],
        [384, 400],
        [384, 676],
        [628, 536],
      ],
      '#8d4be0',
    );
  }),
  'avatars/split-second-archive': mark('#101010', (b) => {
    b.path('M364 150 A234 234 0 0 0 364 618 Z', { fill: '#fff', y: -44 });
    b.path('M404 150 A234 234 0 0 1 404 618 Z', { fill: '#ff3b30', y: 44 });
  }),
  'avatars/nightlight-plays': mark('#24124a', (b) => {
    b.path(
      'M384 132 C520 132 592 234 592 362 V640 L522 580 L453 640 L384 580 L315 640 L246 580 L176 640 V362 C176 234 248 132 384 132 Z',
      { fill: '#ffef9e' },
    );
    b.circle(306, 356, 44, '#24124a');
    b.circle(462, 356, 44, '#24124a');
  }),
  'avatars/pocket-cartridge': mark('#ffcf33', (b) => {
    b.path('M196 132 H520 L572 184 V636 H196 Z', { fill: '#3a3d49' });
    b.rect(256, 232, 256, 236, '#ff5a78', 20);
    b.rect(300, 540, 168, 40, '#ffcf33', 12);
  }),
  'avatars/barely-dodged': mark('#8f1220', (b) => {
    b.path('M610 118 L650 158 L342 482 L286 426 Z', { fill: '#f5efe6' });
    b.path('M206 416 L352 562', { stroke: '#ffb52e', width: 62 });
    b.path('M262 506 L158 610', { stroke: '#f5efe6', width: 58 });
  }),
  'avatars/mossy-controller': mark('#e3ecc9', (b) => {
    b.path(
      'M232 264 H536 C640 264 690 420 682 540 C676 624 590 632 546 560 L508 498 H260 L222 560 C178 632 92 624 86 540 C78 420 128 264 232 264 Z',
      { fill: '#4c7a3a' },
    );
    b.path('M248 316 V436 M188 376 H308', { stroke: '#e3ecc9', width: 44 });
    b.circle(520, 376, 40, '#e3ecc9');
    b.path('M384 268 C360 170 430 116 520 122 C520 214 470 268 384 268 Z', { fill: '#8dbb4e' });
  }),
  'avatars/level-theory': mark('#2246c7', (b) => {
    b.rect(136, 470, 164, 150, '#fff');
    b.rect(300, 330, 164, 290, '#fff');
    b.rect(464, 190, 164, 430, '#ffd23f');
  }),

  // Education
  'avatars/far-from-here': mark('#070b1f', (b) => {
    b.circle(384, 384, 170, '#ff9a4d');
    b.path('M112 470 C60 560 300 520 480 420 C660 320 760 220 656 236', {
      stroke: '#f7ead7',
      width: 42,
    });
  }),
  'avatars/load-bearing': mark('#efe6d2', (b) => {
    b.path(
      'M130 610 V400 C130 250 240 150 384 150 C528 150 638 250 638 400 V610 H500 V410 C500 340 450 290 384 290 C318 290 268 340 268 410 V610 Z',
      { fill: '#b8442a' },
    );
    b.path('M352 140 H416 L402 300 H366 Z', { fill: '#efe6d2' });
  }),
  'avatars/chalkline': mark('#24503f', (b) => {
    b.path('M150 560 C250 560 250 230 360 230 C470 230 450 540 620 540', {
      stroke: '#f3f6ee',
      width: 50,
    });
    b.circle(360, 230, 52, '#ffe26b');
  }),
  'avatars/tilde-y-tinta': mark('#f25a2b', (b) => {
    b.path(
      'M384 146 C540 146 650 236 650 358 C650 480 540 570 384 570 C356 570 330 567 304 561 L188 646 L204 520 C148 480 118 424 118 358 C118 236 228 146 384 146 Z',
      { fill: '#fff4e2' },
    );
    b.path('M250 392 C300 300 350 320 390 360 C430 400 476 408 516 322', {
      stroke: '#f25a2b',
      width: 56,
    });
  }),
  'avatars/marrow-and-pulse': mark('#ffd6d2', (b) => {
    b.circle(384, 384, 250, '#d3202c');
    b.circle(384, 384, 112, '#9c1120');
  }),

  // Finance
  'avatars/plain-numbers': mark('#f3efe6', (b) => {
    b.rect(168, 262, 432, 92, '#16181d');
    b.rect(168, 422, 432, 92, '#16181d');
  }),
  'avatars/sunday-spreadsheet': mark('#1f7a4a', (b) => {
    b.rect(156, 156, 456, 456, '#fff', 30);
    b.rect(308, 308, 152, 152, '#ffd23f');
    for (const at of [296, 448]) {
      b.rect(at, 156, 24, 456, '#1f7a4a');
      b.rect(156, at, 456, 24, '#1f7a4a');
    }
  }),
  'avatars/yesterdays-close': mark('#3b2614', (b) => {
    b.poly(
      [
        [250, 300],
        [518, 300],
        [640, 560],
        [128, 560],
      ],
      '#f0b63a',
    );
    b.poly(
      [
        [250, 300],
        [518, 300],
        [486, 236],
        [282, 236],
      ],
      '#ffe08a',
    );
  }),
  'avatars/fine-print-club': mark('#ffe500', (b) => spokes(b, 5, 0, 226, '#111', 104)),
  'avatars/money-with-maren': portrait('#a9dfc3', {
    skin: '#d79a6c',
    shade: '#b97c50',
    top: '#e2a313',
    hair: '#4b2514',
    style: 'bob',
  }),

  // Documentary
  'avatars/lost-bearings': mark('#0f434d', (b) => {
    b.circle(384, 384, 258, null, '#e9dfc7', 34);
    b.poly(
      [
        [520, 202],
        [430, 430],
        [338, 338],
      ],
      '#ff5a3c',
    );
    b.poly(
      [
        [248, 566],
        [338, 338],
        [430, 430],
      ],
      '#e9dfc7',
    );
  }),
  'avatars/quiet-professions': mark('#39404a', (b) => {
    b.path('M168 478 C168 330 262 226 384 226 C506 226 600 330 600 478 Z', { fill: '#ffc527' });
    b.rect(112, 470, 544, 78, '#ffc527', 39);
    b.rect(346, 196, 76, 240, '#e09f00', 34);
  }),
  'avatars/exit-41': mark('#0b6b3d', (b) => {
    b.text('41', 384, 556, { size: 470, align: 'center', color: '#fff', font: 'bebas' });
  }),
  'avatars/half-past-low-tide': mark('#e8eef0', (b) => {
    b.circle(384, 300, 116, '#e4472e');
    b.path('M0 400 C130 340 250 340 384 400 C518 460 640 460 768 400 V768 H0 Z', {
      fill: '#0e4c74',
    });
    b.path('M0 560 C130 500 250 500 384 560 C518 620 640 620 768 560 V768 H0 Z', {
      fill: '#082c47',
    });
  }),
  'avatars/cold-index': mark('#1b2b3f', (b) => {
    b.path('M130 212 H330 L382 270 H638 V580 H130 Z', { fill: '#e6c98f' });
    b.rect(130, 340, 508, 46, '#c7342a');
  }),

  // Lifestyle
  'avatars/linen-and-toast': mark('#ecdcc4', (b) => {
    b.path('M236 176 H532 C640 176 660 300 586 340 V594 H182 V340 C108 300 128 176 236 176 Z', {
      fill: '#8a4f24',
    });
    b.path('M250 224 H518 C588 224 594 296 536 316 V546 H232 V316 C174 296 180 224 250 224 Z', {
      fill: '#e3a35c',
    });
    b.rect(318, 330, 132, 122, '#ffe37a', 18);
  }),
  'avatars/small-floor-plans': mark('#fdfbf5', (b) => {
    b.path('M168 168 H600 V600 H430 M290 600 H168 V168 M168 384 H350', {
      stroke: '#1d2b53',
      width: 48,
      cap: 'butt',
    });
    b.path('M430 600 A140 140 0 0 0 290 460 V600', { stroke: '#e4572e', width: 30, cap: 'butt' });
  }),
  'avatars/flour-hour': mark('#6b3f26', (b) => {
    b.path('M384 660 V200', { stroke: '#f6dfae', width: 30 });
    [238, 344, 450].forEach((y) => {
      b.path(
        `M384 ${y + 96} C270 ${y + 96} 244 ${y + 10} 250 ${y - 30} C340 ${y - 26} 384 ${y + 20} 384 ${y + 96} Z`,
        { fill: '#f6dfae' },
      );
      b.path(
        `M384 ${y + 96} C498 ${y + 96} 524 ${y + 10} 518 ${y - 30} C428 ${y - 26} 384 ${y + 20} 384 ${y + 96} Z`,
        { fill: '#f6dfae' },
      );
    });
    b.path('M384 236 C330 190 340 130 384 100 C428 130 438 190 384 236 Z', { fill: '#f6dfae' });
  }),
  'avatars/wear-it-thrice': mark('#e8d3de', (b) => {
    b.path(
      'M322 246 C322 158 446 158 446 244 C446 302 384 300 384 362 L136 536 C104 560 118 596 156 596 H612 C650 596 664 560 632 536 L384 362',
      { stroke: '#4d1c3d', width: 48 },
    );
  }),
  'avatars/overwatered': mark('#8bd7ee', (b) => {
    b.path(
      'M384 260 C500 410 548 474 548 536 C548 622 474 674 384 674 C294 674 220 622 220 536 C220 474 268 410 384 260 Z',
      { fill: '#1259a8' },
    );
    b.path('M384 262 C330 262 236 226 214 104 C330 104 384 164 384 262 Z', { fill: '#2f8f46' });
    b.path('M384 262 C438 262 532 226 554 104 C438 104 384 164 384 262 Z', { fill: '#48b35f' });
  }),
  'avatars/carry-on-only': mark('#ff5e57', (b) => {
    b.path('M300 260 V150 H468 V260', { stroke: '#fff', width: 46 });
    b.rect(180, 248, 408, 356, '#fff', 54);
    b.rect(268, 248, 40, 356, '#ff5e57');
    b.rect(460, 248, 40, 356, '#ff5e57');
  }),
  'avatars/slow-miles': mark('#c9ee63', (b) => {
    b.path('M112 590 H560 C636 590 664 520 652 420 L650 330', { stroke: '#1c4a33', width: 84 });
    b.circle(338, 398, 186, '#e8562a');
    b.path('M338 398 C338 352 404 352 404 404 C404 474 270 474 270 392 C270 288 440 276 462 388', {
      stroke: '#fff2d8',
      width: 34,
    });
  }),

  // Video essays
  'avatars/negative-space': mark('#efece4', (b) => {
    b.rect(384, 0, 384, 768, '#0b0b0c');
    b.path('M384 190 A194 194 0 0 0 384 578 Z', { fill: '#0b0b0c' });
    b.path('M384 190 A194 194 0 0 1 384 578 Z', { fill: '#efece4' });
  }),
  'avatars/rewind-theory': mark('#5b34e0', (b) => {
    b.path('M388 200 V568 L132 384 Z M636 200 V568 L380 384 Z', {
      fill: '#ffe14d',
      stroke: '#ffe14d',
      width: 26,
    });
  }),
  'avatars/the-understudy': mark('#8c0f2a', (b) => {
    b.poly(
      [
        [330, 0],
        [438, 0],
        [640, 600],
        [128, 600],
      ],
      '#ffe9b0',
    );
    b.path('M112 600 A272 84 0 0 0 656 600 A272 84 0 0 0 112 600 Z', { fill: '#fff8e4' });
  }),
  'avatars/kern-and-glyph': mark('#ffb8cb', (b) => {
    b.text('&', 384, 604, {
      font: 'playfair',
      size: 640,
      weight: 800,
      align: 'center',
      color: '#15110f',
    });
  }),
  'avatars/third-act-problems': mark('#17202b', (b) => {
    b.rect(176, 172, 92, 424, '#f1e7d3');
    b.rect(322, 172, 92, 424, '#f1e7d3');
    b.path('M480 180 L600 590', { stroke: '#ff4d3d', width: 92, cap: 'butt' });
  }),
  'avatars/ordinary-buildings': mark('#a9c3cf', (b) => {
    b.rect(212, 150, 344, 640, '#33414d');
    for (const y of [214, 350, 486])
      for (const x of [268, 416])
        b.rect(x, y, 84, 88, y === 350 && x === 416 ? '#ffcf4a' : '#a9c3cf');
  }),

  // Entertainment
  'avatars/big-dumb-contest': mark('#00a5f5', (b) => {
    b.path('M150 238 L276 360 L384 180 L492 360 L618 238 L572 580 H196 Z', {
      fill: '#ffe11a',
      stroke: '#0a1c33',
      width: 38,
    });
  }),
  'avatars/sleight-delay': mark('#1c0f38', (b) => {
    const { ctx } = b;
    const card = (angle, x, color) => {
      ctx.save();
      ctx.translate(x, 400);
      ctx.rotate(angle);
      b.rect(-140, -200, 280, 400, color, 36);
      ctx.restore();
    };
    card(-0.32, 316, '#ff4a5f');
    card(0.16, 440, '#fff');
    b.path('M0 -96 L74 0 L0 96 L-74 0 Z', { fill: '#1c0f38', x: 440, y: 400, rotate: 0.16 });
  }),
  'avatars/mild-regrets': mark('#e8321c', (b) => {
    b.path(
      'M398 96 C420 220 560 270 580 430 C596 566 506 668 384 668 C262 668 174 574 188 440 C196 360 244 318 268 258 C300 300 316 322 326 360 C376 290 402 200 398 96 Z',
      { fill: '#ffc42e' },
    );
    b.path(
      'M392 380 C404 446 470 470 470 552 C470 612 432 640 384 640 C336 640 298 608 302 552 C306 494 366 468 392 380 Z',
      { fill: '#fff6d8' },
    );
  }),
  'avatars/tight-five-diaries': mark('#f3b8a2', (b) => {
    b.path('M352 430 L560 660', { stroke: '#26161a', width: 104, cap: 'butt' });
    b.circle(296, 300, 164, '#26161a');
    b.path('M188 380 L392 196', { stroke: '#f3b8a2', width: 26 });
  }),
  'avatars/rim-shot-club': mark('#0b7f86', (b) => {
    b.circle(384, 384, 256, '#ff8b2b');
    b.path(
      'M384 128 V640 M128 384 H640 M206 200 C306 300 306 468 206 568 M562 200 C462 300 462 468 562 568',
      { stroke: '#23140c', width: 28, cap: 'butt' },
    );
  }),
  'avatars/popcorn-court': mark('#5a1f9c', (b) => {
    for (const [x, y, r] of [
      [262, 262, 84],
      [384, 218, 96],
      [506, 262, 84],
      [326, 300, 76],
      [446, 300, 76],
    ])
      b.circle(x, y, r, '#ffedb0');
    b.poly(
      [
        [180, 316],
        [588, 316],
        [534, 660],
        [234, 660],
      ],
      '#fff',
    );
    b.poly(
      [
        [180, 316],
        [282, 316],
        [309, 660],
        [234, 660],
      ],
      '#e2263a',
    );
    b.poly(
      [
        [384 - 20, 316],
        [486, 316],
        [459, 660],
        [384 - 14, 660],
      ],
      '#e2263a',
    );
  }),

  // The demo creator: a lens standing on the second shelf.
  'avatars/second-shelf': mark(
    '#20160f',
    (b) => {
      b.circle(384, 306, 158, '#ff6a13');
      b.circle(384, 306, 92, '#20160f');
      b.circle(424, 268, 30, '#f6ead4');
      b.rect(120, 464, 528, 46, '#f6ead4', 8);
      b.rect(120, 590, 528, 46, '#8a5a34', 8);
    },
    176,
  ),
};
