import type { Samples } from '../engine/fft';
import { clip, line, text, type Vec2 } from './graphics';
import type { Frame } from './stage';
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export function panels(
  canvasWidth: number,
  canvasHeight: number,
  ratio = 0.5,
  stack = false,
): [Box, Box] {
  const margin = canvasWidth < 500 ? 9 : 18;
  const gap = canvasWidth < 500 ? 16 : 24;
  if (stack || canvasWidth < 500) {
    const height = (canvasHeight - 2 * margin - gap) / 2;
    return [
      { x: margin, y: margin, w: canvasWidth - 2 * margin, h: height },
      { x: margin, y: margin + height + gap, w: canvasWidth - 2 * margin, h: height },
    ];
  }
  const width = canvasWidth - 2 * margin - gap;
  return [
    { x: margin, y: margin, w: width * ratio, h: canvasHeight - 2 * margin },
    {
      x: margin + width * ratio + gap,
      y: margin,
      w: width * (1 - ratio),
      h: canvasHeight - 2 * margin,
    },
  ];
}
type Bounds = [number, number];
type Axis = { bounds: Bounds; ticks: number[]; label?: string; format?: (x: number) => string };
export function chart(frame: Frame, box: Box, title: string, xAxis: Axis, yAxis: Axis) {
  const { c: ctx, p: palette } = frame;
  const left = box.x + 33;
  const top = box.y + 32;
  const right = box.x + box.w - 11;
  const bottom = box.y + box.h - 24;
  // Canvas y increases downward, so the lower data bound maps to the bottom edge.
  const scale = (x: number, y: number): Vec2 => [
    left + ((x - xAxis.bounds[0]) / (xAxis.bounds[1] - xAxis.bounds[0])) * (right - left),
    bottom - ((y - yAxis.bounds[0]) / (yAxis.bounds[1] - yAxis.bounds[0])) * (bottom - top),
  ];
  text(ctx, title, box.x + 3, box.y + 10, palette.ink, 13);
  for (const x of xAxis.ticks) {
    const px = scale(x, 0)[0];
    line(
      ctx,
      [
        [px, top],
        [px, bottom],
      ],
      palette.grid,
      0.8,
    );
    text(ctx, xAxis.format?.(x) ?? String(x), px, bottom + 11, palette.soft, 10, 'center');
  }
  for (const y of yAxis.ticks) {
    const py = scale(0, y)[1];
    line(
      ctx,
      [
        [left, py],
        [right, py],
      ],
      palette.grid,
      0.8,
    );
    text(ctx, yAxis.format?.(y) ?? String(y), left - 5, py, palette.soft, 10, 'right');
  }
  line(
    ctx,
    [
      [left, top],
      [left, bottom],
      [right, bottom],
    ],
    palette.strong,
  );
  function within(draw: () => void) {
    clip(ctx, left, top, right - left, bottom - top, draw);
  }
  function curve(x: Samples, y: Samples, color: string, width = 1.8, dash: number[] = []) {
    within(() =>
      line(
        ctx,
        Array.from({ length: y.length }, (_, i) => scale(x[i], y[i])),
        color,
        width,
        dash,
      ),
    );
  }
  function trace(y: Samples, spacing: number, color: string, width = 1.8, offset = 0) {
    within(() =>
      line(
        ctx,
        Array.from({ length: y.length }, (_, i) => scale(i * spacing + offset, y[i])),
        color,
        width,
      ),
    );
  }
  function ruleX(x: number, color: string) {
    within(() =>
      line(ctx, [scale(x, yAxis.bounds[0]), scale(x, yAxis.bounds[1])], color, 1, [3, 4]),
    );
  }
  return {
    scale,
    left,
    right,
    top,
    bottom,
    within,
    curve,
    trace,
    ruleX,
    unscale: (px: number, py: number): Vec2 => [
      xAxis.bounds[0] + ((px - left) / (right - left)) * (xAxis.bounds[1] - xAxis.bounds[0]),
      yAxis.bounds[0] + ((bottom - py) / (bottom - top)) * (yAxis.bounds[1] - yAxis.bounds[0]),
    ],
  };
}
export const axis = (min: number, max: number, ticks: number[]): Axis => ({
  bounds: [min, max],
  ticks,
});
export function note(
  frame: Frame,
  value: string,
  x: number,
  y: number,
  color: string,
  align: CanvasTextAlign = 'left',
) {
  const { c: ctx, p: palette } = frame;
  ctx.save();
  ctx.font = '11px "Microsoft YaHei", sans-serif';
  const width = ctx.measureText(value).width;
  ctx.fillStyle = palette.bg;
  ctx.globalAlpha = 0.9;
  let left = x;
  if (align === 'right') {
    left -= width;
  } else if (align === 'center') {
    left -= width / 2;
  }
  ctx.fillRect(left - 3, y - 8, width + 6, 16);
  ctx.restore();
  text(ctx, value, x, y, color, 11, align);
}
