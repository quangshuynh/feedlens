/**
 * A small drawing kit for the 2D pass: typography, marks, light effects and color grading.
 * Coordinates are in a 768 by 432 design space and scale to the real canvas size.
 */

const FAMILIES = {
  anton: { family: 'Anton', weight: 400 },
  bebas: { family: 'Bebas Neue', weight: 400 },
  marker: { family: 'Permanent Marker', weight: 400 },
  archivo: { family: 'Archivo', weight: 800 },
  playfair: { family: 'Playfair Display', weight: 700 },
};

export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Board {
  constructor(width, height) {
    this.canvas = new OffscreenCanvas(width, height);
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.k = width / 768;
    this.w = 768;
    this.h = height / this.k;
    this.ctx.scale(this.k, this.k);
    this.ctx.imageSmoothingQuality = 'high';
  }

  image(source, x = 0, y = 0, w = this.w, h = this.h) {
    this.ctx.drawImage(source, x, y, w, h);
    return this;
  }

  fill(paint) {
    this.ctx.fillStyle = paint;
    this.ctx.fillRect(0, 0, this.w, this.h);
    return this;
  }

  linear(x0, y0, x1, y1, stops) {
    const g = this.ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([at, color]) => g.addColorStop(at, color));
    return g;
  }

  radial(x, y, r, stops, r0 = 0) {
    const g = this.ctx.createRadialGradient(x, y, r0, x, y, r);
    stops.forEach(([at, color]) => g.addColorStop(at, color));
    return g;
  }

  rect(x, y, w, h, fill, r = 0) {
    this.ctx.beginPath();
    this.ctx.roundRect(x, y, w, h, r);
    this.ctx.fillStyle = fill;
    this.ctx.fill();
    return this;
  }

  poly(points, fill, stroke, width = 2) {
    const { ctx } = this;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    return this;
  }

  path(d, { fill, stroke, width = 2, cap = 'round', dash, x = 0, y = 0, scale = 1, rotate = 0 }) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotate);
    ctx.scale(scale, scale);
    const p = new Path2D(d);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(p);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width / scale;
      ctx.lineCap = cap;
      ctx.lineJoin = 'round';
      if (dash) ctx.setLineDash(dash);
      ctx.stroke(p);
    }
    ctx.restore();
    return this;
  }

  circle(x, y, r, fill, stroke, width = 2) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    return this;
  }

  setFont({ font = 'anton', size = 80, weight, stretch = 'normal', spacing = 0, italic = false }) {
    const f = FAMILIES[font];
    this.ctx.font = `${italic ? 'italic ' : ''}${weight ?? f.weight} ${size}px "${f.family}"`;
    this.ctx.fontStretch = stretch;
    this.ctx.letterSpacing = `${spacing * size}px`;
  }

  measure(text, style) {
    this.setFont(style);
    return this.ctx.measureText(text).width;
  }

  /** Draws one line. `fit` shrinks or grows the type until the line is that wide. */
  text(text, x, y, style = {}) {
    const { ctx } = this;
    const o = { size: 80, color: '#fff', align: 'left', ...style };
    if (o.fit) o.size *= o.fit / this.measure(text, o);
    ctx.save();
    ctx.translate(x, y);
    if (o.rotate) ctx.rotate(o.rotate);
    if (o.skew) ctx.transform(1, 0, o.skew, 1, 0, 0);
    if (o.scaleY) ctx.scale(1, o.scaleY);
    this.setFont(o);
    ctx.textAlign = o.align;
    ctx.textBaseline = o.baseline ?? 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
    if (o.blend) ctx.globalCompositeOperation = o.blend;
    if (o.extrude) {
      const { x: ex = 0, y: ey = 6, color = '#000' } = o.extrude;
      const steps = Math.ceil(Math.hypot(ex, ey) * 2);
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.lineWidth = o.strokeWidth ?? 0;
      for (let i = steps; i > 0; i--) {
        ctx.fillText(text, (ex * i) / steps, (ey * i) / steps);
        if (o.strokeWidth) ctx.strokeText(text, (ex * i) / steps, (ey * i) / steps);
      }
    }
    if (o.shadow) {
      const s = o.shadow;
      ctx.shadowColor = s.color ?? 'rgba(0,0,0,.6)';
      ctx.shadowBlur = (s.blur ?? 12) * this.k;
      ctx.shadowOffsetX = (s.x ?? 0) * this.k;
      ctx.shadowOffsetY = (s.y ?? 4) * this.k;
    }
    if (o.stroke) {
      ctx.strokeStyle = o.stroke;
      ctx.lineWidth = o.strokeWidth ?? o.size * 0.12;
      ctx.strokeText(text, 0, 0);
      ctx.shadowColor = 'transparent';
    }
    ctx.fillStyle = typeof o.color === 'function' ? o.color(ctx, o.size) : o.color;
    if (!o.hollow) ctx.fillText(text, 0, 0);
    const width = ctx.measureText(text).width;
    ctx.restore();
    return width;
  }

  lines(rows, x, y, style = {}) {
    const leading = style.leading ?? 0.98;
    let top = y;
    for (const row of rows) {
      const own = Array.isArray(row) ? { ...style, ...row[1] } : style;
      const words = Array.isArray(row) ? row[0] : row;
      this.text(words, x, top, own);
      top += (own.advance ?? (own.size ?? 80) * leading) | 0;
    }
    return top;
  }

  /** Text on a solid label. Returns the label's bounds. */
  tag(text, x, y, style = {}) {
    const o = { size: 34, bg: '#fff', color: '#111', padX: 0.35, padY: 0.2, r: 4, ...style };
    const w = this.measure(text, o) + o.size * o.padX * 2;
    const cap = this.ctx.measureText('H');
    const ch = cap.actualBoundingBoxAscent;
    const h = ch + o.size * o.padY * 2;
    const left = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
    const { ctx } = this;
    ctx.save();
    ctx.translate(left + w / 2, y + h / 2);
    if (o.rotate) ctx.rotate(o.rotate);
    if (o.shadow) {
      ctx.shadowColor = o.shadow.color ?? 'rgba(0,0,0,.45)';
      ctx.shadowBlur = (o.shadow.blur ?? 14) * this.k;
      ctx.shadowOffsetY = (o.shadow.y ?? 4) * this.k;
    }
    this.rect(-w / 2, -h / 2, w, h, o.bg, o.r);
    ctx.shadowColor = 'transparent';
    this.text(text, -w / 2 + o.size * o.padX, ch / 2, {
      ...o,
      align: 'left',
      shadow: null,
      rotate: 0,
    });
    ctx.restore();
    return { x: left, y, w, h };
  }

  /** A slightly uneven arrow, the way editors draw them over a frame. */
  arrow(from, bend, to, style = {}) {
    const { ctx } = this;
    const o = { color: '#fff', width: 9, head: 30, outline: null, ...style };
    const angle = Math.atan2(to[1] - bend[1], to[0] - bend[0]);
    const wing = (side) => [
      to[0] - Math.cos(angle + side * 0.55) * o.head,
      to[1] - Math.sin(angle + side * 0.55) * o.head,
    ];
    const draw = (color, extra) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = o.width + extra;
      ctx.beginPath();
      ctx.moveTo(...from);
      ctx.quadraticCurveTo(...bend, ...to);
      ctx.moveTo(...wing(1));
      ctx.lineTo(...to);
      ctx.lineTo(...wing(-1));
      ctx.stroke();
    };
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (o.outline) draw(o.outline, o.width * 0.9);
    draw(o.color, 0);
    ctx.restore();
    return this;
  }

  /** A marker ring that does not quite close on itself. */
  ring(x, y, rx, ry, style = {}) {
    const { ctx } = this;
    const o = { color: '#ff2d20', width: 8, turns: 1.08, start: -2.2, tilt: -0.08, ...style };
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(o.tilt);
    ctx.lineCap = 'round';
    ctx.strokeStyle = o.color;
    ctx.lineWidth = o.width;
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const t = i / 80;
      const a = o.start + t * o.turns * Math.PI * 2;
      const r = 1 + 0.05 * t;
      ctx.lineTo(Math.cos(a) * rx * r, Math.sin(a) * ry * r);
    }
    ctx.stroke();
    ctx.restore();
    return this;
  }

  /** Darkens (or tints) one side so type stays readable over a picture. */
  scrim(side, strength = 0.8, reach = 0.6, rgb = '0,0,0') {
    const { w, h } = this;
    const box = {
      left: [0, 0, w * reach, 0],
      right: [w, 0, w * (1 - reach), 0],
      top: [0, 0, 0, h * reach],
      bottom: [0, h, 0, h * (1 - reach)],
    }[side];
    return this.fill(
      this.linear(...box, [
        [0, `rgba(${rgb},${strength})`],
        [0.45, `rgba(${rgb},${strength * 0.62})`],
        [1, `rgba(${rgb},0)`],
      ]),
    );
  }

  /** Draws on a separate layer, then composites it with blur, opacity or a blend mode. */
  layer(draw, { blur = 0, alpha = 1, blend = 'source-over', shadow } = {}) {
    const top = new Board(this.canvas.width, this.canvas.height);
    draw(top);
    const { ctx } = this;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = blend;
    if (blur) ctx.filter = `blur(${blur * this.k}px)`;
    if (shadow) {
      ctx.shadowColor = shadow.color ?? 'rgba(0,0,0,.5)';
      ctx.shadowBlur = (shadow.blur ?? 16) * this.k;
      ctx.shadowOffsetX = (shadow.x ?? 0) * this.k;
      ctx.shadowOffsetY = (shadow.y ?? 6) * this.k;
    }
    ctx.drawImage(top.canvas, 0, 0);
    ctx.restore();
    return this;
  }

  /** Spills bright areas into their surroundings, like a lens does. */
  bloom(radius = 14, amount = 0.35, threshold = 0.6) {
    const { width, height } = this.canvas;
    const bright = new OffscreenCanvas(width, height);
    const b = bright.getContext('2d', { willReadFrequently: true });
    b.drawImage(this.canvas, 0, 0);
    const data = b.getImageData(0, 0, width, height);
    const d = data.data;
    const cut = threshold * 255;
    for (let i = 0; i < d.length; i += 4) {
      const f = Math.max(0, Math.max(d[i], d[i + 1], d[i + 2]) - cut) / (255 - cut);
      d[i] *= f;
      d[i + 1] *= f;
      d[i + 2] *= f;
    }
    b.putImageData(data, 0, 0);
    const { ctx } = this;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = amount;
    ctx.filter = `blur(${radius * this.k}px)`;
    ctx.drawImage(bright, 0, 0);
    ctx.restore();
    return this;
  }

  vignette(strength = 0.4, x = 0.5, y = 0.5) {
    return this.fill(
      this.radial(
        this.w * x,
        this.h * y,
        this.w * 0.68,
        [
          [0, 'rgba(0,0,0,0)'],
          [0.55, `rgba(0,0,0,${strength * 0.18})`],
          [1, `rgba(0,0,0,${strength})`],
        ],
        this.w * 0.14,
      ),
    );
  }

  /**
   * Colour grade. `shadows` and `lights` are RGB offsets (-1 to 1) added to the dark and
   * bright ends, which is how the warm and cool splits of a film look are made.
   */
  grade({ contrast = 1, sat = 1, bright = 1, shadows = [0, 0, 0], lights = [0, 0, 0] } = {}) {
    const { width, height } = this.canvas;
    const data = this.ctx.getImageData(0, 0, width, height);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const y = (d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722) / 255;
      for (let c = 0; c < 3; c++) {
        let v = d[i + c] / 255;
        v = y + (v - y) * sat;
        v = (v * bright - 0.5) * contrast + 0.5;
        v += shadows[c] * (1 - y) * (1 - y) + lights[c] * y * y;
        d[i + c] = v * 255;
      }
    }
    this.ctx.putImageData(data, 0, 0);
    return this;
  }

  grain(amount = 0.035, seed = 5) {
    const { width, height } = this.canvas;
    const next = random(seed);
    const data = this.ctx.getImageData(0, 0, width, height);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (next() + next() - 1) * amount * 255;
      d[i] += n;
      d[i + 1] += n;
      d[i + 2] += n;
    }
    this.ctx.putImageData(data, 0, 0);
    return this;
  }
}
