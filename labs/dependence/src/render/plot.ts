import { histogram } from '../engine/types';
import type { Palette } from './colormaps';
export type Ctx = CanvasRenderingContext2D;
export type Box = { x: number; y: number; w: number; h: number };
export function label(
  c: Ctx,
  text: string,
  x: number,
  y: number,
  color: string,
  size = 11,
  align: CanvasTextAlign = 'left',
  font = 'sans',
  weight = 400,
) {
  c.font =
    weight +
    ' ' +
    size +
    'px ' +
    (font === 'mono'
      ? '"Cascadia Code",Consolas,monospace'
      : font === 'serif'
        ? '"Noto Serif SC","Songti SC",Georgia,serif'
        : '"Microsoft YaHei",system-ui,sans-serif');
  c.textAlign = align;
  c.fillStyle = color;
  c.fillText(text, x, y);
}
export function line(
  c: Ctx,
  x: number,
  y: number,
  x1: number,
  y1: number,
  color: string,
  width = 1,
  dash: number[] = [],
) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.setLineDash(dash);
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x1, y1);
  c.stroke();
  c.setLineDash([]);
}
export function circle(c: Ctx, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, 2 * Math.PI);
  c.fill();
}
export function path(
  c: Ctx,
  x: ArrayLike<number>,
  y: ArrayLike<number>,
  color: string,
  width = 1.5,
) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  for (let i = 0; i < x.length; i++) {
    if (i) {
      c.lineTo(x[i], y[i]);
    } else {
      c.moveTo(x[0], y[0]);
    }
  }
  c.stroke();
}
export function extent(v: ArrayLike<number>) {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < v.length; i++) {
    lo = Math.min(lo, v[i]);
    hi = Math.max(hi, v[i]);
  }
  return [lo, hi];
}
export const linear = (a: number, b: number, c: number, d: number) => (v: number) =>
  c + ((d - c) * (v - a)) / (b - a || 1);
export function ticks(lo: number, hi: number, count = 5) {
  const rough = (hi - lo) / count;
  const base = 10 ** Math.floor(Math.log10(rough || 1));
  const r = rough / base;
  const step = (r < 1.55 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * base;
  const out: number[] = [];
  for (let i = Math.ceil(lo / step); i <= Math.floor(hi / step); i++) {
    out.push(Number((i * step).toPrecision(6)));
  }
  return out;
}
export function axes(
  c: Ctx,
  b: Box,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  p: Palette,
) {
  const sx = linear(xMin, xMax, b.x, b.x + b.w);
  const sy = linear(yMin, yMax, b.y + b.h, b.y);
  for (const v of ticks(xMin, xMax)) {
    const x = sx(v);
    line(c, x, b.y, x, b.y + b.h, v === 0 ? p.strong : p.line, 1, v === 0 ? [3, 4] : []);
    label(c, String(v), x, b.y + b.h + 16, p.muted, 10, 'center', 'mono');
  }
  for (const v of ticks(yMin, yMax)) {
    const y = sy(v);
    line(c, b.x, y, b.x + b.w, y, v === 0 ? p.strong : p.line, 1, v === 0 ? [3, 4] : []);
    label(c, String(v), b.x - 9, y + 4, p.muted, 10, 'right', 'mono');
  }
  return { sx, sy };
}
export function section(c: Ctx, p: Palette, b: Box, title: string, meta = '') {
  line(c, b.x, b.y, b.x + b.w, b.y, p.strong);
  label(c, title, b.x, b.y + 26, p.ink, 14, 'left', 'sans', 600);
  if (meta) {
    label(c, meta, b.x + b.w, b.y + 26, p.muted, 10, 'right', 'mono');
  }
}
export function signedEstimate(value: number) {
  return (value >= 0 ? '+' : '') + value.toFixed(2);
}
export function nullPlot(
  c: Ctx,
  p: Palette,
  b: Box,
  samples: Float64Array,
  r: number,
  live?: number,
) {
  const bins = histogram(samples, 24, -1, 1);
  const max = Math.max(1, ...bins);
  const x = linear(-1, 1, b.x, b.x + b.w);
  const base = b.y + b.h;
  bins.forEach((v, i) => {
    const h = (v / max) * b.h;
    c.fillStyle = p.accent;
    c.globalAlpha = 0.64;
    c.fillRect(b.x + (i * b.w) / 24, base - h, Math.max(1, b.w / 24 - 1), h);
  });
  c.globalAlpha = 1;
  line(c, b.x, base, b.x + b.w, base, p.strong);
  line(c, x(r), b.y - 2, x(r), base, p.danger, 2);
  if (live !== undefined) {
    circle(c, x(live), base - 3, 3, p.amber);
  }
  for (const v of [-1, 0, 1]) {
    label(c, String(v), x(v), base + 14, p.muted, 10, 'center', 'mono');
  }
}
