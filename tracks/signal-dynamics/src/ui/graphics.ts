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
  const get = (name: string) => style.getPropertyValue(`--${name}`).trim();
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
export function line(ctx: Ctx, points: Vec2[], color: string, width = 1, dash: number[] = []) {
  if (!points.length) {
    return;
  }
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) {
    ctx.lineTo(...point);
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
  for (const point of points.slice(1)) {
    ctx.lineTo(...point);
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
export function arrow(ctx: Ctx, start: Vec2, end: Vec2, color: string, width = 2.4) {
  const theta = Math.atan2(end[1] - start[1], end[0] - start[0]);
  const headLength = 8;
  line(ctx, [start, end], color, width);
  fill(
    ctx,
    [
      end,
      [end[0] - headLength * Math.cos(theta - 0.48), end[1] - headLength * Math.sin(theta - 0.48)],
      [end[0] - headLength * Math.cos(theta + 0.48), end[1] - headLength * Math.sin(theta + 0.48)],
    ],
    color,
  );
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
