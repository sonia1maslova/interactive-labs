import { line, text, type Vec2 } from './graphics';
import type { Frame } from './stage';
export type Box = { left: number; right: number; top: number; bottom: number };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export function axes(
  frame: Frame,
  box: Box,
  xlim: [number, number],
  ylim: [number, number],
  xticks: number[],
  yticks: number[],
) {
  const { ctx, palette } = frame;
  const { left, right, top, bottom } = box;
  const x = (v: number) => lerp(left, right, (v - xlim[0]) / (xlim[1] - xlim[0]));
  const y = (v: number) => lerp(bottom, top, (v - ylim[0]) / (ylim[1] - ylim[0]));
  for (const tick of yticks) {
    line(
      ctx,
      [
        [left, y(tick)],
        [right, y(tick)],
      ],
      palette.grid,
      0.8,
    );
    text(ctx, String(tick), left - 5, y(tick), palette.soft, 10, 'right');
  }
  line(
    ctx,
    [
      [left, top],
      [left, bottom],
      [right, bottom],
    ],
    palette.strong,
    1,
  );
  for (const tick of xticks) {
    line(
      ctx,
      [
        [x(tick), bottom],
        [x(tick), bottom + 4],
      ],
      palette.strong,
    );
    text(ctx, String(tick), x(tick), bottom + 13, palette.soft, 10, 'center');
  }
  return { x, y, xy: (a: number, b: number): Vec2 => [x(a), y(b)] };
}
export function bins(values: number[], lo: number, hi: number, n: number) {
  const counts = Array<number>(n).fill(0);
  for (const value of values) {
    const index = Math.floor(((value - lo) / (hi - lo)) * n);
    counts[Math.max(0, Math.min(n - 1, index))] += 1;
  }
  return counts;
}
export function badge(
  frame: Frame,
  label: string,
  x: number,
  y: number,
  color = frame.palette.teal,
) {
  text(frame.ctx, label, x, y, color, frame.canvasWidth < 480 ? 11 : 13);
}
export function dashed(frame: Frame, points: Vec2[], color: string) {
  line(frame.ctx, points, color, 1.3, [5, 4]);
}
