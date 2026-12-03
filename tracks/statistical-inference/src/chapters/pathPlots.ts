import type { causal, Structure } from '../engine/causal';
import { K, type spatial } from '../engine/spatial';
import { axes, badge, bins, dashed, lerp } from '../ui/charts';
import { arrow, circle, clip, line, text, type Vec2 } from '../ui/graphics';
import type { Frame } from '../ui/stage';
export function drawSpatial(frame: Frame, result: ReturnType<typeof spatial>, angle: number) {
  const { canvasWidth, canvasHeight, ctx, palette } = frame;
  const small = canvasWidth < 520;
  const cx = small ? canvasWidth * 0.5 : canvasWidth * 0.22;
  const cy = small ? 91 : canvasHeight * 0.47;
  const radius = small ? 54 : Math.min(canvasWidth * 0.155, canvasHeight * 0.31);
  badge(frame, '圆环上的两幅脑图', 15, 18);
  function band(values: number[], offset: number, radius: number) {
    for (let i = 0; i < K; i++) {
      const t = (i / K) * Math.PI * 2 + offset;
      const span = (Math.PI * 2) / K;
      ctx.globalAlpha = 0.15 + 0.84 * Math.min(1, Math.abs(values[i]) / 2.15);
      ctx.strokeStyle = values[i] >= 0 ? palette.gold : palette.teal;
      ctx.lineWidth = radius * 0.12;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, t, t + span + 0.004);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  band(result.x, 0, radius);
  band(result.y, angle, radius * 0.77);
  const shift = (K - (Math.round((angle / (2 * Math.PI)) * K) % K)) % K;
  text(ctx, 'r(θ)', cx, cy - 10, palette.soft, 11, 'center');
  text(
    ctx,
    result.spin[shift].toFixed(2),
    cx,
    cy + 9,
    palette.ink,
    small ? 17 : 24,
    'center',
    true,
  );
  text(ctx, '外圈 X · 内圈 Y', cx, cy + radius + 15, palette.soft, 11, 'center');
  const left = small ? 37 : canvasWidth * 0.46;
  const top = small ? cy + radius + 49 : 73;
  const right = canvasWidth - 22;
  const bottom = canvasHeight - 34;
  const n = 24;
  const naive = bins(result.naive, -1, 1, n).map((v) => v / result.naive.length);
  const spin = bins(result.spin, -1, 1, n).map((v) => v / result.spin.length);
  const max = Math.ceil(Math.max(...naive, ...spin) * 10) / 10;
  const scale = axes(
    frame,
    { left, right, top, bottom },
    [-1, 1],
    [0, max],
    [-1, -0.5, 0, 0.5, 1],
    [0, max],
  );
  badge(frame, '零分布 · 每格所占比例', left, top - 24);
  const unit = (right - left) / n;
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = 0.41;
    ctx.fillStyle = palette.red;
    ctx.fillRect(left + i * unit, scale.y(naive[i]), unit - 0.5, bottom - scale.y(naive[i]));
    ctx.globalAlpha = 0.69;
    ctx.fillStyle = palette.teal;
    ctx.fillRect(left + i * unit, scale.y(spin[i]), unit - 0.5, bottom - scale.y(spin[i]));
  }
  ctx.globalAlpha = 1;
  dashed(frame, [scale.xy(result.observed, 0), scale.xy(result.observed, max)], palette.gold);
  text(ctx, '观测 r', scale.x(result.observed), top - 8, palette.gold, 10, 'center');
  text(ctx, '相关系数 r', right, canvasHeight - 8, palette.soft, 10, 'right');
}
function drawDag(
  frame: Frame,
  x: number,
  y: number,
  width: number,
  height: number,
  structure: Structure,
  adjust: boolean,
  direct: boolean,
  time: number,
) {
  const { ctx, palette } = frame;
  const nodes: Record<string, Vec2> = {
    X: [x + width * 0.14, y + height * 0.78],
    Z: [x + width * 0.5, y + height * 0.16],
    Y: [x + width * 0.86, y + height * 0.78],
  };
  const open = structure === 'collider' ? adjust : !adjust;
  const radius = Math.min(17, width * 0.077, height * 0.19);
  function edge(from: string, to: string, active: boolean, color: string) {
    const scale = nodes[from];
    const b = nodes[to];
    const length = Math.hypot(b[0] - scale[0], b[1] - scale[1]);
    const t = (radius + 3) / length;
    const start: Vec2 = [lerp(scale[0], b[0], t), lerp(scale[1], b[1], t)];
    const end: Vec2 = [lerp(b[0], scale[0], t), lerp(b[1], scale[1], t)];
    arrow(ctx, start, end, active ? color : palette.muted, active ? 2.1 : 1.3);
    if (active) {
      const phase = (time % 1700) / 1700;
      circle(ctx, lerp(start[0], end[0], phase), lerp(start[1], end[1], phase), 3.5, color);
    }
  }
  edge(structure === 'fork' ? 'Z' : 'X', structure === 'fork' ? 'X' : 'Z', open, palette.teal);
  edge(
    structure === 'collider' ? 'Y' : 'Z',
    structure === 'collider' ? 'Z' : 'Y',
    open,
    palette.teal,
  );
  if (direct) {
    edge('X', 'Y', true, palette.gold);
  }
  for (const [name, [nx, ny]] of Object.entries(nodes)) {
    const condition = name === 'Z' && adjust;
    ctx.fillStyle = palette.surface;
    ctx.strokeStyle = condition ? palette.gold : palette.teal;
    ctx.lineWidth = 2;
    if (condition) {
      ctx.fillRect(nx - radius, ny - radius, radius * 2, radius * 2);
      ctx.strokeRect(nx - radius, ny - radius, radius * 2, radius * 2);
    } else {
      circle(ctx, nx, ny, radius, palette.surface);
      circle(ctx, nx, ny, radius, palette.teal, false, 2);
    }
    text(ctx, name, nx, ny, palette.ink, 15, 'center', true);
  }
  if (!open) {
    const bx = lerp(nodes.Z[0], nodes.Y[0], 0.5);
    const by = lerp(nodes.Z[1], nodes.Y[1], 0.5);
    circle(ctx, bx, by, 7, palette.bg);
    text(ctx, '×', bx, by, palette.red, 16, 'center');
  }
  return open;
}
export function drawCausal(
  frame: Frame,
  result: ReturnType<typeof causal>,
  structure: Structure,
  adjust: boolean,
  t: number,
  direct: boolean,
  time: number,
) {
  const { ctx, canvasWidth, canvasHeight, palette } = frame;
  const small = canvasWidth < 530;
  const left = small ? 38 : canvasWidth * 0.42;
  const top = small ? 139 : 49;
  const right = canvasWidth - 24;
  const bottom = canvasHeight - 36;
  const diagramWidth = small ? Math.min(185, canvasWidth * 0.49) : canvasWidth * 0.34;
  const diagramHeight = small ? 72 : Math.min(166, canvasHeight * 0.54);
  const diagramTop = small ? 36 : canvasHeight * 0.25;
  badge(frame, { fork: '共同原因', chain: '中介路径', collider: '共同结果' }[structure], 16, 21);
  const open = drawDag(
    frame,
    10,
    diagramTop,
    diagramWidth,
    diagramHeight,
    structure,
    adjust,
    direct,
    time,
  );
  let verdict = open ? '经过 Z 的路径开放' : '经过 Z 的路径阻断';
  if (direct) {
    verdict = structure === 'fork' ? '建议做法：控制 Z' : '估计总效应：禁止控制 Z';
  }
  text(
    ctx,
    verdict,
    small ? diagramWidth + 19 : diagramWidth * 0.5 + 10,
    small ? 67 : diagramTop + diagramHeight + 30,
    open ? palette.teal : palette.gold,
    small ? 10 : 13,
    small ? 'left' : 'center',
  );
  if (small) {
    line(
      ctx,
      [
        [15, 117],
        [canvasWidth - 15, 117],
      ],
      palette.grid,
    );
  } else {
    line(
      ctx,
      [
        [canvasWidth * 0.37, 27],
        [canvasWidth * 0.37, canvasHeight - 24],
      ],
      palette.grid,
    );
  }
  const xs = result.points.map((v) => v.x);
  const ys = result.points.map((v) => v.y);
  const loX = Math.floor(Math.min(...xs));
  const hiX = Math.ceil(Math.max(...xs));
  const loY = Math.floor(Math.min(...ys));
  const hiY = Math.ceil(Math.max(...ys));
  const scale = axes(
    frame,
    { left, right, top, bottom },
    [loX, hiX],
    [loY, hiY],
    [loX, 0, hiX],
    [loY, 0, hiY],
  );
  badge(frame, 'Y', left, top - 12);
  text(ctx, 'X', right, canvasHeight - 8, palette.soft, 11, 'right');
  const colors = [palette.teal, palette.violet, palette.gold];
  ['低 Z', '中 Z', '高 Z'].forEach((label, i) => {
    const xx = right - 110 + i * 40;
    circle(ctx, xx, top - 12, 2.8, colors[i]);
    text(ctx, label, xx + 6, top - 12, palette.soft, 10);
  });
  clip(ctx, left, top, right - left, bottom - top, () => {
    ctx.globalAlpha = 0.62;
    result.points.forEach((v) => {
      circle(ctx, ...scale.xy(v.x, v.y), small ? 1.9 : 2.9, colors[v.group]);
    });
    ctx.globalAlpha = 1;
    if (t < 1) {
      ctx.globalAlpha = 1 - t;
      line(
        ctx,
        [
          scale.xy(loX, result.pooled[0] + result.pooled[1] * loX),
          scale.xy(hiX, result.pooled[0] + result.pooled[1] * hiX),
        ],
        palette.ink,
        2.7,
      );
      ctx.globalAlpha = 1;
    }
    if (t > 0) {
      result.strata.forEach((s, i) => {
        const b = lerp(result.pooled[1], result.adjusted[1], t);
        const alpha = lerp(result.pooled[0], s.intercept, t);
        const from = lerp(loX, s.min, t);
        const to = lerp(hiX, s.max, t);
        line(ctx, [scale.xy(from, alpha + b * from), scale.xy(to, alpha + b * to)], colors[i], 2.7);
      });
    }
  });
}
