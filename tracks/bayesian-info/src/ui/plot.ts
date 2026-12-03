import { circle, clip, fill, line, path, text, type Vec2 } from './graphics';
import type { Frame } from './stage';
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export const whole = (frame: Frame): Box => ({ x: 0, y: 0, w: frame.w, h: frame.h });
export function split(frame: Frame, ratio = 0.65): [Box, Box] {
  if (frame.w < 520) {
    const first = frame.h * 0.55;
    return [
      { x: 0, y: 0, w: frame.w, h: first },
      { x: 0, y: first, w: frame.w, h: frame.h - first },
    ];
  }
  const width = frame.w * ratio;
  return [
    { x: 0, y: 0, w: width, h: frame.h },
    { x: width, y: 0, w: frame.w - width, h: frame.h },
  ];
}
function tickLabel(v: number) {
  if (Math.abs(v) < 1e-9) {
    return '0';
  }
  return Math.abs(v) >= 100 ? String(Math.round(v)) : String(+v.toFixed(2));
}
function tickMultiplier(ratio: number) {
  if (ratio < 1.5) {
    return 1;
  }
  if (ratio < 3) {
    return 2;
  }
  return ratio < 7 ? 5 : 10;
}
function ticks(lo: number, hi: number, goal: number) {
  const step = (hi - lo) / goal;
  const base = 10 ** Math.floor(Math.log10(step));
  const unit = tickMultiplier(step / base) * base;
  const list = [];
  for (let v = Math.ceil(lo / unit) * unit; v <= hi + 1e-10; v += unit) {
    list.push(v);
  }
  return list;
}
export function plot(
  frame: Frame,
  box: Box,
  xmin: number,
  xmax: number,
  ymin: number,
  ymax: number,
  title: string,
  xLabel = '',
  yLabel = '',
) {
  const { c: ctx, p: palette } = frame;
  const leftEdge = box.x + 39;
  const rightEdge = box.x + box.w - 17;
  const topEdge = box.y + 35;
  const bottomEdge = box.y + box.h - 32;
  const toCanvasX = (v: number) => leftEdge + ((rightEdge - leftEdge) * (v - xmin)) / (xmax - xmin);
  const toCanvasY = (v: number) =>
    bottomEdge - ((bottomEdge - topEdge) * (v - ymin)) / (ymax - ymin);
  const xy = (x: number, y: number): Vec2 => [toCanvasX(x), toCanvasY(y)];
  text(ctx, title, box.x + 14, box.y + 15, palette.ink, box.w < 230 ? 11 : 13);
  for (const y of ticks(ymin, ymax, box.h < 170 ? 2 : 4)) {
    line(
      ctx,
      [
        [leftEdge, toCanvasY(y)],
        [rightEdge, toCanvasY(y)],
      ],
      palette.grid,
      0.8,
    );
    text(ctx, tickLabel(y), leftEdge - 5, toCanvasY(y), palette.soft, 10, 'right');
  }
  for (const x of ticks(xmin, xmax, box.w < 250 ? 2 : 5)) {
    line(
      ctx,
      [
        [toCanvasX(x), bottomEdge],
        [toCanvasX(x), bottomEdge + 3],
      ],
      palette.strong,
    );
    text(ctx, tickLabel(x), toCanvasX(x), bottomEdge + 11, palette.soft, 10, 'center');
  }
  line(
    ctx,
    [
      [leftEdge, topEdge],
      [leftEdge, bottomEdge],
      [rightEdge, bottomEdge],
    ],
    palette.strong,
  );
  if (xLabel) {
    text(ctx, xLabel, rightEdge, bottomEdge + 24, palette.soft, 10, 'right');
  }
  if (yLabel) {
    text(ctx, yLabel, leftEdge + 3, topEdge - 7, palette.soft, 10);
  }
  function inside(draw: () => void) {
    clip(ctx, leftEdge, topEdge, rightEdge - leftEdge, bottomEdge - topEdge, draw);
  }
  function curve(fn: (v: number) => number, color: string, width = 2, dash: number[] = []) {
    inside(() =>
      line(
        ctx,
        path(140, (u) => {
          const x = xmin + (xmax - xmin) * u;
          return xy(x, fn(x));
        }),
        color,
        width,
        dash,
      ),
    );
  }
  function trace(points: Vec2[], color: string, width = 2, dash: number[] = []) {
    inside(() =>
      line(
        ctx,
        points.map(([x, y]) => xy(x, y)),
        color,
        width,
        dash,
      ),
    );
  }
  function area(points: Vec2[], color: string, alpha = 0.12) {
    inside(() =>
      fill(
        ctx,
        points.map(([x, y]) => xy(x, y)),
        color,
        alpha,
      ),
    );
  }
  function point(x: number, y: number, color: string, radius = 3, solid = true) {
    inside(() => circle(ctx, toCanvasX(x), toCanvasY(y), radius, color, solid, 2));
  }
  return {
    X: toCanvasX,
    Y: toCanvasY,
    xy,
    l: leftEdge,
    r: rightEdge,
    t: topEdge,
    bt: bottomEdge,
    curve,
    trace,
    area,
    point,
    inside,
  };
}
