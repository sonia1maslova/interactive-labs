import { clamp } from '../math/easing';
import { add, apply2, det2, I2, type Mat2, perp, scale, sub, unit, type Vec2 } from '../math/mat2';
import { type Palette, palettes, type Theme } from './themePalette';
export interface View {
  pan: Vec2;
  zoom: number;
}
export interface Handle {
  key: string;
  world: Vec2;
  screen: Vec2;
}
type Rect = [number, number, number, number];
// A normal is a world-space direction. Offsets, gaps and obstacle paths use CSS pixels.
type LabelPlacement = Vec2 | { normal: Vec2; gap: number; avoid?: Vec2[][] };
const labelHeight = 24;
const labelFont = 'italic 15px Georgia, "Microsoft YaHei UI", serif';
const subscriptFont = '10.8px Georgia, "Microsoft YaHei UI", serif'; // 0.72 × 15 px

function layoutMathLabel(ctx: CanvasRenderingContext2D, text: string) {
  const runs = [];
  let advance = 0;
  let hats: Path2D | undefined;
  for (const part of text.normalize('NFD').split(/(\p{L}\u0302|[₀-₉]+)/u)) {
    if (!part) {
      continue;
    }
    const subscript = /^[₀-₉]/u.test(part);
    const hat = part.endsWith('\u0302');
    let glyphs = part;
    if (hat) {
      glyphs = part.slice(0, -1).replace('i', 'ı').replace('j', 'ȷ');
    }
    if (subscript) {
      glyphs = part.replace(/[₀-₉]/gu, (d) => String(d.charCodeAt(0) - 0x2080));
    }
    const font = subscript ? subscriptFont : labelFont;
    ctx.font = font;
    const m = ctx.measureText(glyphs);
    runs.push({ glyphs, font, x: advance, y: subscript ? 3 : 0 });
    if (hat) {
      // The visible ink, including italic overhang, determines the accent's center.
      const center = advance + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
      const half = clamp((m.actualBoundingBoxRight + m.actualBoundingBoxLeft) * 0.45, 2.4, 3.8);
      const bottom = -m.actualBoundingBoxAscent - 1.5;
      hats ??= new Path2D();
      hats.moveTo(center - half, bottom);
      hats.lineTo(center, bottom - 2.7);
      hats.lineTo(center + half, bottom);
    }
    advance += m.width;
  }
  return { runs, hats, width: advance + 6 };
}

function labelOffsets(placement: LabelPlacement, width: number): Vec2[] {
  if (Array.isArray(placement)) {
    const [x, y] = placement;
    return [
      [x, y],
      [x, y + 24],
      [-width - 10, y],
      [x, y - 24],
      [-width - 10, y + 24],
      [x, y + 48],
    ];
  }
  const [nx, ny] = unit(placement.normal);
  const normal: Vec2 = [nx, -ny];
  // Leave the requested gap from the line to the nearest corner of the entire label.
  const radius = (Math.abs(nx) * width + Math.abs(ny) * labelHeight) / 2;
  const start = sub(scale(normal, placement.gap + radius), [width / 2, 0]);
  const tangent = scale(perp(normal), Math.max(24, Math.abs(ny) * width));
  const outer = add(start, scale(normal, 24));
  return [
    start,
    add(start, tangent),
    sub(start, tangent),
    outer,
    add(outer, tangent),
    sub(outer, tangent),
    add(outer, scale(normal, 24)),
  ];
}

function crossesLabel([x, y, w, h]: Rect, path: Vec2[]) {
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1];
    const [bx, by] = path[i];
    if (
      Math.max(ax, bx) < x ||
      Math.min(ax, bx) > x + w ||
      Math.max(ay, by) < y ||
      Math.min(ay, by) > y + h
    ) {
      continue;
    }
    // The rectangle and the segment overlap on x/y. Test the segment's normal as well.
    const dx = bx - ax;
    const dy = by - ay;
    const distance = dx * (y + h / 2 - ay) - dy * (x + w / 2 - ax);
    if (2 * Math.abs(distance) <= Math.abs(dx) * h + Math.abs(dy) * w) {
      return true;
    }
  }
  return false;
}

const tau = Math.PI * 2;
export const zero: Vec2 = [0, 0];
export const circle = (A: Mat2 = I2, r = 1, center: Vec2 = zero): Vec2[] =>
  Array.from({ length: 121 }, (_, i) =>
    add(center, apply2(A, [r * Math.cos((tau * i) / 120), r * Math.sin((tau * i) / 120)])),
  );
export function retina(canvas: HTMLCanvasElement, w: number, h: number, dpr: number) {
  const width = Math.round(w * dpr);
  const height = Math.round(h * dpr);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return ctx;
}
export class Plot {
  readonly c: Palette;
  readonly origin: Vec2;
  readonly k: number;
  handles: Handle[] = [];
  occupied: Rect[] = [];
  constructor(
    readonly ctx: CanvasRenderingContext2D,
    readonly w: number,
    readonly h: number,
    readonly dpr: number,
    theme: Theme,
    view: View,
    readonly hover: string,
    scaleFactor = 1,
  ) {
    this.c = palettes[theme];
    this.k = clamp(Math.min(w / 8.1, h / 6.8), 28, 135) * view.zoom * scaleFactor;
    this.origin = [w * 0.49 + view.pan[0], h * 0.51 + view.pan[1]];
    if (theme === 'obsidian') {
      const g = ctx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        0,
        w * 0.5,
        h * 0.5,
        Math.hypot(w, h) * 0.52,
      );
      g.addColorStop(0, '#0E1526');
      g.addColorStop(1, '#070A12');
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = this.c.bgCanvas;
    }
    ctx.fillRect(0, 0, w, h);
  }
  screen = ([x, y]: Vec2): Vec2 => [this.origin[0] + x * this.k, this.origin[1] - y * this.k];
  world = ([x, y]: Vec2): Vec2 => [(x - this.origin[0]) / this.k, (this.origin[1] - y) / this.k];
  line(
    points: Vec2[],
    color: string,
    width = 1,
    dash: number[] = [],
    fill?: string,
    closed = false,
  ) {
    this.pixels(points.map(this.screen), color, width, dash, fill, closed);
  }
  pixels(
    points: Vec2[],
    color: string,
    width = 1,
    dash: number[] = [],
    fill?: string,
    closed = false,
  ) {
    if (!points.length) {
      return;
    }
    const c = this.ctx;
    c.beginPath();
    c.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) {
      c.lineTo(...points[i]);
    }
    if (closed) {
      c.closePath();
    }
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (width) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.setLineDash(dash);
      c.stroke();
      c.setLineDash([]);
    }
  }
  dotScreen(p: Vec2, r: number, color: string, stroke?: string) {
    const c = this.ctx;
    c.beginPath();
    c.arc(...p, r, 0, tau);
    c.fillStyle = color;
    c.fill();
    if (stroke) {
      c.lineWidth = 1.3;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  dot(p: Vec2, r: number, color: string) {
    this.dotScreen(this.screen(p), r, color);
  }
  infinite(dir: Vec2, color: string, width = 1, dash: number[] = [], at: Vec2 = zero) {
    const n = unit(dir);
    if (!n[0] && !n[1]) {
      return;
    }
    const length = (Math.hypot(this.w, this.h) + Math.hypot(...this.screen(at))) / this.k + 2;
    this.line([sub(at, scale(n, length)), add(at, scale(n, length))], color, width, dash);
  }
  label(p: Vec2, text: string, color: string, offset: LabelPlacement = [10, -14]) {
    this.labelScreen(this.screen(p), text, color, offset);
  }
  labelScreen(p: Vec2, text: string, color: string, offset: LabelPlacement = [10, -14]) {
    const c = this.ctx;
    c.save();
    c.textBaseline = 'alphabetic';
    const { runs, hats, width } = layoutMathLabel(c, text);
    for (const [ox, oy] of labelOffsets(offset, width)) {
      const x = p[0] + ox;
      const y = p[1] + oy;
      const box: Rect = [x, y - labelHeight / 2, width, labelHeight];
      if (x < 2 || x + width > this.w - 2 || box[1] < 1 || box[1] + labelHeight > this.h - 1) {
        continue;
      }
      if (
        this.occupied.some(
          ([a, b, w, h]) =>
            x < a + w && x + width > a && box[1] < b + h && box[1] + labelHeight > b,
        )
      ) {
        continue;
      }
      if (!Array.isArray(offset) && offset.avoid?.some((path) => crossesLabel(box, path))) {
        continue;
      }
      this.occupied.push(box);
      c.translate(x + 3, y + 4);
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.strokeStyle = this.c.bgCanvas;
      c.lineWidth = 4;
      for (const run of runs) {
        c.font = run.font;
        c.strokeText(run.glyphs, run.x, run.y);
      }
      if (hats) {
        c.stroke(hats);
      }
      c.fillStyle = color;
      for (const run of runs) {
        c.font = run.font;
        c.fillText(run.glyphs, run.x, run.y);
      }
      if (hats) {
        c.strokeStyle = color;
        c.lineWidth = 1.2;
        c.stroke(hats);
      }
      break;
    }
    c.restore();
  }
  arrow(a: Vec2, b: Vec2, color: string, width = 2.5, label?: string) {
    const start = this.screen(a);
    const end = this.screen(b);
    const len = Math.hypot(...sub(end, start));
    if (len > 0.5) {
      const d = unit(sub(end, start));
      const head = Math.min(10 + width, len * 0.42);
      const base = sub(end, scale(d, head));
      const side = scale(perp(d), head * 0.42);
      this.pixels([start, base], color, width);
      this.pixels([end, add(base, side), sub(base, side)], color, 0.6, [], color, true);
    }
    if (label) {
      this.label(b, label, color);
    }
  }
  handle(key: string, p: Vec2, color: string) {
    const pt = this.screen(p);
    const r = this.hover === key ? 8 : 5;
    const c = this.ctx;
    this.handles.push({ key, world: p, screen: pt });
    c.save();
    c.globalAlpha *= 0.13;
    this.dotScreen(pt, r + 5, color);
    c.restore();
    this.dotScreen(pt, r, this.c.bgCanvas, color);
    this.dotScreen(pt, 2.3, color);
  }
  right(at: Vec2, to: Vec2, other: Vec2) {
    if (!Math.hypot(...to) || !Math.hypot(...other)) {
      return;
    }
    const sz = Math.min(13 / this.k, 0.45 * Math.hypot(...to), 0.45 * Math.hypot(...other));
    const a = scale(unit(to), sz);
    const b = scale(unit(other), sz);
    this.line([add(at, a), add(add(at, a), b), add(at, b)], this.c.residual, 1.5);
  }
  hatch(points: Vec2[]) {
    const c = this.ctx;
    const p = points.map(this.screen);
    const xs = p.map((v) => v[0]);
    const ys = p.map((v) => v[1]);
    const left = Math.max(0, Math.min(...xs));
    const right = Math.min(this.w, Math.max(...xs));
    const top = Math.max(0, Math.min(...ys));
    const bottom = Math.min(this.h, Math.max(...ys));
    c.save();
    c.beginPath();
    p.forEach(([x, y], i) => {
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    });
    c.closePath();
    c.clip();
    c.globalAlpha *= 0.43;
    for (let x = left - (bottom - top); x <= right; x += 8) {
      this.pixels(
        [
          [x, bottom],
          [x + bottom - top, top],
        ],
        this.c.jHat,
        0.8,
      );
    }
    c.restore();
  }
  grid(A?: Mat2) {
    const { c } = this;
    const trans = !!A;
    const step = this.k < 38 ? 1 : this.k > 165 ? 0.25 : 0.5;
    const corners = [
      [0, 0],
      [this.w, 0],
      [0, this.h],
      [this.w, this.h],
    ].map((p) => this.world(p as Vec2));
    const matrix = A ?? I2;
    const det = det2(matrix);
    let bounds = corners;
    if (A && Math.abs(det) > 1e-5) {
      const inv: Mat2 = [A[3] / det, -A[1] / det, -A[2] / det, A[0] / det];
      bounds = corners.map((p) => apply2(inv, p));
    }
    for (const axis of [0, 1]) {
      const values = bounds.map((b) => b[axis]);
      const low = Math.floor(Math.min(...values) / step) - 2;
      const high = Math.ceil(Math.max(...values) / step) + 2;
      const stride = Math.max(1, Math.ceil((high - low) / 140));
      const other: Vec2 = axis ? [1, 0] : [0, 1];
      for (let i = Math.floor(low / stride) * stride; i <= high; i += stride) {
        const v = i * step;
        const major = Math.abs(v - Math.round(v)) < 1e-8;
        if (!i && !trans) {
          continue;
        }
        const color = trans
          ? major
            ? c.transMajor
            : c.transMinor
          : major
            ? c.refMajor
            : c.refMinor;
        if (trans) {
          this.infinite(
            apply2(matrix, other),
            color,
            major ? 1 : 0.65,
            [],
            apply2(matrix, axis ? [0, v] : [v, 0]),
          );
        } else {
          const px = this.screen(axis ? [0, v] : [v, 0]);
          const align = (n: number) => (Math.floor(n * this.dpr) + 0.5) / this.dpr;
          this.pixels(
            axis
              ? [
                  [0, align(px[1])],
                  [this.w, align(px[1])],
                ]
              : [
                  [align(px[0]), 0],
                  [align(px[0]), this.h],
                ],
            color,
            major ? 1 : 0.65,
          );
        }
      }
    }
  }
  axes() {
    const { c, ctx } = this;
    const [x, y] = this.origin;
    this.pixels(
      [
        [0, y],
        [this.w, y],
      ],
      c.axis,
      1,
    );
    this.pixels(
      [
        [x, 0],
        [x, this.h],
      ],
      c.axis,
      1,
    );
    ctx.save();
    ctx.font = '11px Consolas, monospace';
    ctx.fillStyle = c.inkMuted;
    const step = this.k < 35 ? 2 : 1;
    for (let i = Math.ceil(-x / this.k / step) * step; i <= (this.w - x) / this.k; i += step) {
      if (!i) {
        continue;
      }
      const px = x + i * this.k;
      ctx.fillText(String(i), px + 3, y + 16);
      this.pixels(
        [
          [px, y - 3],
          [px, y + 3],
        ],
        c.axis,
      );
    }
    for (let i = Math.ceil((y - this.h) / this.k / step) * step; i <= y / this.k; i += step) {
      if (!i) {
        continue;
      }
      const py = y - i * this.k;
      ctx.fillText(String(i), x + 7, py - 4);
      this.pixels(
        [
          [x - 3, py],
          [x + 3, py],
        ],
        c.axis,
      );
    }
    ctx.fillText('0', x - 12, y + 15);
    ctx.restore();
    this.labelScreen([this.w - 30, y], 'x', c.inkSecondary, [5, -12]);
    this.labelScreen([x, 17], 'y', c.inkSecondary, [10, 2]);
  }
}
