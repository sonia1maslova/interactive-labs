import type { glm } from '../engine/glm';
import type { calibration } from '../engine/lmm';
import { pdf } from '../engine/math';
import { type calibrate, height, width } from '../engine/multitest';
import type { studies } from '../engine/power';
import { axes, badge, bins, dashed } from '../ui/charts';
import { circle, fill, line, path, text } from '../ui/graphics';
import type { Frame } from '../ui/stage';
export function drawGLM(frame: Frame, result: ReturnType<typeof glm>) {
  const { canvasWidth, canvasHeight, ctx, palette } = frame;
  const small = canvasWidth < 500;
  const columns = result.X[0].length;
  const left = small ? 12 : 26;
  const divider = canvasWidth * 0.28;
  const cellWidth = (divider - left - 14) / columns;
  const top = 55;
  const bottom = canvasHeight - 75;
  badge(frame, '设计矩阵 X', left, 23, palette.gold);
  badge(frame, '观测与模型预测', divider + 26, 23);
  for (let j = 0; j < columns; j++) {
    text(ctx, ['1', 'x₁', 'x₂'][j], left + (j + 0.5) * cellWidth, 42, palette.soft, 11, 'center');
    for (let i = 0; i < 36; i++) {
      const v = result.X[i][j];
      ctx.globalAlpha = 0.11 + 0.85 * Math.min(1, Math.abs(v));
      ctx.fillStyle = v < 0 ? palette.violet : palette.gold;
      ctx.fillRect(
        left + j * cellWidth,
        top + (i * (bottom - top)) / 36,
        cellWidth - 2,
        (bottom - top) / 36 - 0.6,
      );
    }
  }
  ctx.globalAlpha = 1;
  const lo = Math.floor(Math.min(...result.y, ...result.fitted));
  const hi = Math.ceil(Math.max(...result.y, ...result.fitted));
  const scale = axes(
    frame,
    { left: divider + 29, right: canvasWidth - 22, top, bottom },
    [1, 36],
    [lo, hi],
    [1, 18, 36],
    [lo, Math.round((hi + lo) / 2), hi],
  );
  result.y.forEach((v, i) => {
    const x = scale.x(i + 1);
    line(
      ctx,
      [
        [x, scale.y(v)],
        [x, scale.y(result.fitted[i])],
      ],
      palette.red,
      1.3,
    );
  });
  line(
    ctx,
    result.fitted.map((v, i) => scale.xy(i + 1, v)),
    palette.green,
    2,
  );
  result.y.forEach((v, i) => {
    circle(ctx, ...scale.xy(i + 1, v), small ? 2.6 : 3.6, palette.teal);
  });
  const barWidth = canvasWidth - 2 * left;
  text(ctx, '36 行 · 每行一人', left, bottom + 28, palette.soft, 10);
  text(ctx, '被试序号', canvasWidth - 18, bottom + 28, palette.soft, 10, 'right');
  ctx.fillStyle = palette.red;
  ctx.fillRect(left, canvasHeight - 27, barWidth, 7);
  ctx.fillStyle = palette.green;
  ctx.fillRect(left, canvasHeight - 27, barWidth * result.r2, 7);
  text(
    ctx,
    '模型解释 ' + (100 * result.r2).toFixed(0) + '%',
    left,
    canvasHeight - 9,
    palette.green,
    10,
  );
  text(ctx, '剩余变异', canvasWidth - left, canvasHeight - 9, palette.red, 10, 'right');
}
export function drawPower(frame: Frame, result: ReturnType<typeof studies>, d: number) {
  const { canvasWidth, canvasHeight, ctx, palette } = frame;
  const { critical: q, se } = result.exact;
  const left = 42;
  const right = canvasWidth - 23;
  const base = canvasHeight * 0.36;
  const extent = Math.max(1.2, q * 1.65, d + se * 3);
  const xx = (v: number) => left + ((right - left) * (v + extent)) / (2 * extent);
  const density = (mu: number, t: number): [number, number] => {
    const x = (t * 2 - 1) * extent;
    return [xx(x), base - ((base - 32) * pdf((x - mu) / se)) / pdf(0)];
  };
  badge(frame, '抽样分布', left, 16);
  text(ctx, '零效应', canvasWidth * 0.62, 17, palette.muted, 11);
  text(ctx, '真实效应', canvasWidth * 0.8, 17, palette.teal, 11);
  for (const sign of [-1, 1]) {
    const points = path(60, (t) => density(d, (1 + (sign * (q + t * (extent - q))) / extent) / 2));
    fill(ctx, [[points[0][0], base], ...points, [points.at(-1)![0], base]], palette.teal, 0.29);
    dashed(
      frame,
      [
        [xx(sign * q), 31],
        [xx(sign * q), base],
      ],
      palette.red,
    );
  }
  line(
    ctx,
    path(180, (t) => density(0, t)),
    palette.muted,
    2,
  );
  line(
    ctx,
    path(180, (t) => density(d, t)),
    palette.teal,
    2.4,
  );
  line(
    ctx,
    [
      [left, base],
      [right, base],
    ],
    palette.strong,
  );
  text(ctx, '−临界值', xx(-q), base + 12, palette.red, 10, 'center');
  text(ctx, '+临界值', xx(q), base + 12, palette.red, 10, 'center');
  badge(frame, '500 项研究的效应估计', left, base + 39);
  const estimates = result.points.map((v) => v.estimate);
  const lo = Math.min(-1, Math.floor(Math.min(...estimates)));
  const hi = Math.max(1, Math.ceil(Math.max(...estimates)));
  const scale = axes(
    frame,
    { left, right, top: base + 57, bottom: canvasHeight - 31 },
    [1, 500],
    [lo, hi],
    [1, 250, 500],
    [lo, 0, hi],
  );
  for (const v of [-q, q]) {
    dashed(frame, [scale.xy(1, v), scale.xy(500, v)], palette.red);
  }
  dashed(frame, [scale.xy(1, d), scale.xy(500, d)], palette.teal);
  result.points.forEach((v, i) => {
    const signColor = v.estimate > 0 ? palette.teal : palette.red;
    ctx.globalAlpha = v.p < 0.05 ? 0.92 : 0.4;
    circle(
      ctx,
      ...scale.xy(i + 1, v.estimate),
      v.p < 0.05 ? 2.65 : 1.85,
      v.p < 0.05 ? signColor : palette.muted,
    );
  });
  ctx.globalAlpha = 1;
}
export const methodNames = ['未校正', 'Bonferroni', 'BH-FDR', 'Cluster 簇', 'TFCE'];
export function drawMap(
  frame: Frame,
  field: ReturnType<typeof calibrate>,
  results: ReturnType<typeof field.maps>,
  which: number,
  show: boolean,
) {
  const { ctx, canvasWidth, canvasHeight, palette } = frame;
  const small = canvasWidth < 530;
  const left = small ? 13 : 22;
  const cell = Math.min(
    (small ? canvasWidth - 2 * left : canvasWidth * 0.68 - 28) / width,
    (small ? canvasHeight * 0.48 : canvasHeight * 0.73) / height,
  );
  const top = small ? 35 : (canvasHeight - cell * height) / 2;
  const mask = results.methods[which].mask;
  badge(frame, '模拟皮层 · 32 × 16', left, small ? 15 : 26);
  for (let i = 0; i < field.z.length; i++) {
    const x = left + (i % width) * cell;
    const y = top + Math.floor(i / width) * cell;
    ctx.globalAlpha = 0.1 + Math.min(1, Math.abs(field.z[i]) / 4) * 0.72;
    ctx.fillStyle = field.z[i] >= 0 ? palette.gold : palette.violet;
    ctx.fillRect(x, y, cell + 0.15, cell + 0.15);
    ctx.globalAlpha = 1;
    if (mask[i]) {
      ctx.fillStyle = palette.teal;
      ctx.fillRect(x + 0.12 * cell, y + 0.12 * cell, 0.76 * cell, 0.76 * cell);
    }
    if (show && field.truth[i]) {
      const edges: [[number, number], [number, number], number][] = [
        [[0, 0], [0, 1], i % width ? i - 1 : -1],
        [[1, 0], [1, 1], i % width === 31 ? -1 : i + 1],
        [[0, 0], [1, 0], i - width],
        [[0, 1], [1, 1], i + width],
      ];
      for (const [start, d, j] of edges) {
        if (field.truth[j] !== field.truth[i]) {
          line(
            ctx,
            [
              [x + start[0] * cell, y + start[1] * cell],
              [x + d[0] * cell, y + d[1] * cell],
            ],
            palette.gold,
            2,
            [3, 1],
          );
        }
      }
    }
  }
  if (show) {
    text(ctx, 'A', left + 7.5 * cell, top + 6.5 * cell, palette.ink, 12, 'center');
    text(ctx, 'B', left + 23.5 * cell, top + 8.5 * cell, palette.ink, 12, 'center');
  }
  const bx = small ? left : canvasWidth * 0.71;
  const by = small ? top + 16 * cell + 24 : top;
  const usable = canvasWidth - bx - 19;
  const step = small ? 17 : 40;
  const mx = Math.max(...results.methods.map((v) => v.detected), 1);
  badge(frame, '检出位置 · 真阳性 / 假阳性', bx, by - 5);
  results.methods.forEach((v, i) => {
    const y = by + 14 + i * step;
    const start = small ? bx + 77 : bx;
    const length = small ? usable - 122 : usable - 44;
    text(ctx, methodNames[i], bx, y, palette.soft, small ? 10 : 12);
    const yy = small ? y - 4 : y + 9;
    ctx.fillStyle = palette.grid;
    ctx.fillRect(start, yy, length, 6);
    ctx.fillStyle = palette.teal;
    ctx.fillRect(start, yy, (length * v.tp) / mx, 6);
    ctx.fillStyle = palette.red;
    ctx.fillRect(start + (length * v.tp) / mx, yy, (length * v.fp) / mx, 6);
    text(ctx, v.tp + ' / ' + v.fp, canvasWidth - 16, yy + 3, palette.ink, 10, 'right');
  });
}
function drawNullHistogram(frame: Frame, result: ReturnType<typeof calibration>, mix: number) {
  const { canvasWidth, canvasHeight, ctx, palette } = frame;
  const left = 43;
  const right = canvasWidth - 28;
  ctx.save();
  ctx.globalAlpha = 1 - mix;
  badge(frame, '零假设下的 p 值频数', left, 20);
  const olsCounts = bins(result.ols, 0, 1, 20);
  const lmmCounts = bins(result.lmm, 0, 1, 20);
  const hi = Math.ceil(Math.max(...olsCounts, ...lmmCounts) / 10) * 10;
  const scale = axes(
    frame,
    { left, right, top: 54, bottom: canvasHeight - 42 },
    [0, 1],
    [0, hi],
    [0, 0.25, 0.5, 0.75, 1],
    [0, hi / 2, hi],
  );
  const unit = (right - left) / 20;
  for (let i = 0; i < 20; i++) {
    for (const [k, v, color] of [
      [0, olsCounts[i], palette.red],
      [1, lmmCounts[i], palette.teal],
    ] as const) {
      ctx.fillStyle = color;
      ctx.fillRect(
        left + (i + k * 0.45) * unit,
        scale.y(v),
        unit * 0.42,
        canvasHeight - 42 - scale.y(v),
      );
    }
  }
  dashed(
    frame,
    [
      [scale.x(0.05), 44],
      [scale.x(0.05), canvasHeight - 42],
    ],
    palette.red,
  );
  text(ctx, 'p = 0.05', scale.x(0.05) + 5, 40, palette.red, 11);
  dashed(frame, [scale.xy(0, 10), scale.xy(1, 10)], palette.muted);
  text(ctx, '均匀分布期望 10 次', right, canvasHeight - 10, palette.soft, 11, 'right');
  ctx.restore();
}

function drawSubjectTrials(frame: Frame, result: ReturnType<typeof calibration>, mix: number) {
  const { canvasWidth, canvasHeight, ctx, palette } = frame;
  const left = 43;
  const right = canvasWidth - 28;
  ctx.save();
  ctx.globalAlpha = mix;
  badge(frame, '被试内试次与组均值', left, 21);
  const example = result.example;
  const all = example.groups.flat();
  const lo = Math.floor(Math.min(...all));
  const hi = Math.ceil(Math.max(...all));
  const scale = axes(
    frame,
    { left, right, top: 48, bottom: canvasHeight - 43 },
    [0.4, 12.6],
    [lo, hi],
    [1, 3, 6, 7, 9, 12],
    [lo, 0, hi],
  );
  const colors = [palette.teal, palette.gold, palette.violet, palette.green];
  example.groups.forEach((trials, i) => {
    trials.forEach((v, j) => {
      circle(ctx, ...scale.xy(i + 1 + 0.28 * Math.sin(2.4 * j), v), 2.1, colors[i % 4]);
    });
    line(
      ctx,
      [scale.xy(i + 0.7, example.averages[i]), scale.xy(i + 1.3, example.averages[i])],
      palette.ink,
      2,
    );
  });
  line(ctx, [scale.xy(3.5, example.first), scale.xy(9.5, example.last)], palette.red, 2.5);
  dashed(frame, [scale.xy(6.5, lo), scale.xy(6.5, hi)], palette.strong);
  text(ctx, '对照组 · 6 人', scale.x(3.5), canvasHeight - 10, palette.soft, 11, 'center');
  text(ctx, '训练组 · 6 人', scale.x(9.5), canvasHeight - 10, palette.soft, 11, 'center');
  ctx.restore();
}

export function drawLMM(frame: Frame, result: ReturnType<typeof calibration>, mix: number) {
  if (mix < 1) {
    drawNullHistogram(frame, result, mix);
  }
  if (mix > 0) {
    drawSubjectTrials(frame, result, mix);
  }
}
