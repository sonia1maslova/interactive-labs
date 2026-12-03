export type Vec2 = [number, number];
export interface Palette {
  bg: string;
  surface: string;
  grid: string;
  strong: string;
  ink: string;
  soft: string;
  muted: string;
  teal: string;
  gold: string;
  violet: string;
  green: string;
  red: string;
  colI: string;
  colJ: string;
}
export function readPalette(element: HTMLElement): Palette {
  const style = getComputedStyle(element);
  const get = (name: string) => style.getPropertyValue('--' + name).trim();
  return {
    bg: get('bg-canvas'),
    surface: get('bg-surface'),
    grid: get('border-subtle'),
    strong: get('border-strong'),
    ink: get('ink-primary'),
    soft: get('ink-secondary'),
    muted: get('ink-muted'),
    teal: get('accent-primary'),
    gold: get('accent-amber'),
    violet: get('accent-indigo'),
    green: get('semantic-ok'),
    red: get('semantic-danger'),
    colI: get('column-i'),
    colJ: get('column-j'),
  };
}
export type Ctx = CanvasRenderingContext2D;
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export function line(ctx: Ctx, points: Vec2[], color: string, width = 1, dash: number[] = []) {
  if (!points.length) {
    return;
  }
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const v of points.slice(1)) {
    ctx.lineTo(...v);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.restore();
}
export function fill(ctx: Ctx, points: Vec2[], color: string, alpha = 1) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const v of points.slice(1)) {
    ctx.lineTo(...v);
  }
  ctx.closePath();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}
export function circle(
  ctx: Ctx,
  x: number,
  y: number,
  radius: number,
  color: string,
  solid = true,
  width = 1,
) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  if (solid) {
    ctx.fillStyle = color;
    ctx.fill();
  } else {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}
export function text(
  ctx: Ctx,
  value: string,
  x: number,
  y: number,
  color: string,
  size = 12,
  align: CanvasTextAlign = 'left',
  serif = false,
) {
  ctx.save();
  ctx.font =
    (serif ? 'italic ' : '') +
    size +
    'px ' +
    (serif ? 'Georgia, "SimSun", serif' : '"Segoe UI", "Microsoft YaHei", sans-serif');
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
  ctx.restore();
}
export function arrow(ctx: Ctx, a: Vec2, b: Vec2, color: string, width = 2.4) {
  const theta = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const radius = 8;
  line(ctx, [a, b], color, width);
  fill(
    ctx,
    [
      b,
      [b[0] - radius * Math.cos(theta - 0.48), b[1] - radius * Math.sin(theta - 0.48)],
      [b[0] - radius * Math.cos(theta + 0.48), b[1] - radius * Math.sin(theta + 0.48)],
    ],
    color,
  );
}
export function path(count: number, point: (t: number) => Vec2) {
  return Array.from({ length: count + 1 }, (_, i) => point(i / count));
}
export function clip(
  ctx: Ctx,
  x: number,
  y: number,
  width: number,
  height: number,
  draw: () => void,
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  draw();
  ctx.restore();
}
