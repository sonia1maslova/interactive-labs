import { density, type Race } from '../engine/conjugate';
import {
  type Channel,
  conditionalMean,
  type Fit,
  type klExperiment,
  type Mixture,
  mixturePdf,
  noiseSD,
} from '../engine/entropy';
import {
  coordinates,
  fisherRoot,
  type jeffreysExperiment,
  type Transform,
  thetaSymbol,
} from '../engine/jeffreys';
import { normalPdf, scale, type Unit } from '../engine/quadrature';
import {
  type Context,
  fmt,
  gridMax,
  label,
  line,
  niceMax,
  type Palette,
  Plot,
  type Range,
  section,
  ticks,
} from './drawing';
export type Experiment =
  | {
      kind: 'kl';
      p: Mixture;
      q: Fit;
      ghost: Fit;
      metrics: ReturnType<typeof klExperiment>;
      unit: Unit;
    }
  | {
      kind: 'mi';
      regime: Channel;
      rho: number;
      noise: number;
      slice: number;
      points: { x: number; y: number }[];
    }
  | {
      kind: 'jeff';
      result: ReturnType<typeof jeffreysExperiment>;
      transform: Transform;
      mark: number;
    }
  | { kind: 'race'; race: Race; unit: Unit };
export interface Handle {
  key: 'm' | 's';
  x: number;
  y: number;
  value: (px: number) => number;
}
const half = Math.sqrt(2 * Math.LN2);
export function drawExperiment(
  g: Context,
  c: Palette,
  w: number,
  h: number,
  d: Experiment,
): Handle[] {
  const mainBottom = h * 0.59 - 12;
  const subTop = mainBottom + 84;
  const end = h - 96;
  const main = { left: 48, top: 32, right: w - 26, bottom: mainBottom };
  const sub = { left: 48, top: subTop, right: w - 26, bottom: end };
  const handles: Handle[] = [];
  if (d.kind === 'kl') {
    const { q, p, ghost, metrics: k } = d;
    const pdf = (x: number) => mixturePdf(x, p);
    const gaussian = (x: number) => normalPdf(x, q.m, q.s);
    const top = niceMax(
      1.15 *
        Math.max(gridMax(pdf, [-6.5, 6.5]), gaussian(q.m), normalPdf(ghost.m, ghost.m, ghost.s)),
    );
    const plot = new Plot(g, c, main, [-6.5, 6.5], [0, top]);
    plot.axes([-6, -4, -2, 0, 2, 4, 6], ticks(top, 4), '位置 x', '概率密度');
    plot.curve(pdf, c.teal, 2.8, [], 0.12);
    plot.curve((x) => normalPdf(x, ghost.m, ghost.s), c.muted, 1.3, [5, 5]);
    plot.curve(gaussian, c.amber, 2.8, [], 0.07);
    const dir = q.m + half * q.s > 6.35 ? -1 : 1;
    for (const [key, val] of [
      ['m', q.m],
      ['s', q.m + dir * half * q.s],
    ] as const) {
      const x = plot.x(val);
      const y = plot.y(gaussian(val));
      g.beginPath();
      g.arc(x, y, 5.5, 0, 2 * Math.PI);
      g.fillStyle = c.bg;
      g.fill();
      g.strokeStyle = c.amber;
      g.lineWidth = 2;
      g.stroke();
      label(g, key, x + 9, y - 11, c.ink, 'left', 12, true);
      handles.push({
        key,
        x,
        y,
        value: (px) => (key === 'm' ? plot.value(px) : Math.abs(plot.value(px) - q.m) / half),
      });
    }
    section(g, c, '逐点 KL 贡献', '实线 P → Q  /  虚线 Q → P', subTop - 22, w);
    const lo = Math.min(...k.forwardGrid, ...k.reverseGrid);
    const hi = Math.max(...k.forwardGrid, ...k.reverseGrid);
    const low = -niceMax(-lo);
    const high = niceMax(hi);
    const inset = new Plot(g, c, sub, [-6.5, 6.5], [low, high]);
    const yTicks = inset.y(low) - inset.y(0) < 14 ? [low, high] : [low, 0, high];
    inset.axes([-6, -4, -2, 0, 2, 4, 6], yTicks, '位置 x · ' + d.unit);
    const interpolated = (arr: number[], x: number) => {
      const t = (x + 10) * 40;
      const j = Math.floor(t);
      return arr[j] + (t - j) * (arr[j + 1] - arr[j]);
    };
    inset.curve((x) => interpolated(k.forwardGrid, x), c.teal, 1.8, [], 0.09);
    inset.curve((x) => interpolated(k.reverseGrid, x), c.amber, 1.8, [5, 3], 0.08);
  } else if (d.kind === 'mi') {
    const linear = d.regime === 'linear';
    const sd = noiseSD(d.regime, d.rho, d.noise);
    const mu = (x: number) => conditionalMean(d.regime, d.rho, x);
    const yr: Range = linear ? [-3.8, 3.8] : [-2.5, 9];
    const xr: Range = [-3.4, 3.4];
    const plot = new Plot(g, c, main, xr, yr);
    plot.axes(
      [-3, -2, -1, 0, 1, 2, 3],
      linear ? [-3, -1.5, 0, 1.5, 3] : [-2, 0, 2, 4, 6, 8],
      '输入 X',
      '输出 Y',
    );
    plot.clip(() => {
      for (const r of [1, 2, 3]) {
        g.beginPath();
        for (let i = 0; i <= 240; i++) {
          const t = (i * Math.PI) / 120;
          const x = r * Math.cos(t);
          const y = mu(x) + sd * r * Math.sin(t);
          if (i) {
            g.lineTo(plot.x(x), plot.y(y));
          } else {
            g.moveTo(plot.x(x), plot.y(y));
          }
        }
        g.strokeStyle = c.indigo;
        g.lineWidth = 1;
        g.globalAlpha = 0.42;
        g.stroke();
      }
      g.globalAlpha = 0.57;
      g.fillStyle = c.teal;
      for (const pt of d.points) {
        g.beginPath();
        g.arc(plot.x(pt.x), plot.y(pt.y), 2.5, 0, 2 * Math.PI);
        g.fill();
      }
      g.globalAlpha = 1;
      line(g, plot.x(d.slice), main.top, plot.x(d.slice), main.bottom, c.amber, 2, [5, 3]);
    });
    section(g, c, '条件切片 · Y | X', '固定 X = ' + fmt(d.slice), subTop - 22, w);
    const range: Range = linear ? [-5, 5] : [-4, 10];
    const peak = niceMax(normalPdf(0, 0, sd) * 1.05);
    const inset = new Plot(g, c, sub, range, [0, peak]);
    inset.axes(linear ? [-4, -2, 0, 2, 4] : [-4, 0, 4, 8], [0, peak], '输出 Y');
    inset.curve((y) => normalPdf(y, mu(d.slice), sd), c.amber, 2, [], 0.13);
  } else if (d.kind === 'jeff') {
    const { result: r } = d;
    const coord = coordinates[d.transform];
    const theta = thetaSymbol[coord.family];
    const leftRange = coord.domain;
    const rightRange = coord.range;
    const split = w * 0.49;
    const singular = d.transform === 'arcsin';
    const fisher = (x: number) => fisherRoot(coord.family, x) / r.length;
    const leftPeak = niceMax(
      1.08 *
        Math.max(
          gridMax(r.original, leftRange, singular ? 0.008 : 0, singular ? 0.992 : 1),
          gridMax(fisher, leftRange, singular ? 0.008 : 0, singular ? 0.992 : 1),
        ),
    );
    const rightPeak = niceMax(
      1.1 * Math.max(gridMax(r.pushed, rightRange), gridMax(r.direct, rightRange)),
    );
    const l = new Plot(g, c, { ...main, right: split - 14, top: 49 }, leftRange, [0, leftPeak]);
    const useLog = rightRange[0] > 0 && rightRange[1] / rightRange[0] > 100;
    const rr = new Plot(
      g,
      c,
      { ...main, left: split + 42, top: 49 },
      rightRange,
      [0, rightPeak],
      useLog,
    );
    label(g, '原坐标 · ' + theta, main.left, 18, c.ink);
    label(g, '新坐标 · ' + coord.symbol, split + 42, 18, c.ink);
    const mid = (range: Range) => [range[0], (range[0] + range[1]) / 2, range[1]];
    l.axes(mid(leftRange), ticks(leftPeak, 3), theta + ' · 原参数');
    rr.axes(
      useLog
        ? [rightRange[0], Math.sqrt(rightRange[0] * rightRange[1]), rightRange[1]]
        : mid(rightRange),
      ticks(rightPeak, 3),
      coord.symbol + (useLog ? ' · 对数刻度' : ' · 新参数'),
    );
    l.curve(r.original, c.teal, 2.7, [], 0.12);
    l.curve(fisher, c.indigo, 1.5, [4, 4]);
    rr.band(r.pushed, r.direct, c.red);
    rr.curve(r.pushed, c.teal, 3);
    rr.curve(r.direct, c.red, 1.7, [5, 4]);
    section(g, c, 'Fisher 信息标尺', '相邻刻度具有相同的统计距离', subTop - 22, w);
    const x = (n: number) =>
      sub.left + ((sub.right - sub.left) * (n - leftRange[0])) / (leftRange[1] - leftRange[0]);
    const y = (sub.top + sub.bottom) / 2;
    line(g, sub.left, y, sub.right, y, c.edge, 2);
    const i = Math.min(15, Math.floor(d.mark * 16));
    g.fillStyle = c.amber;
    g.globalAlpha = 0.18;
    g.fillRect(x(r.ticks[i]), y - 14, x(r.ticks[i + 1]) - x(r.ticks[i]), 28);
    g.globalAlpha = 1;
    for (let j = 0; j < r.ticks.length; j++) {
      const px = x(r.ticks[j]);
      const tall = j % 4 === 0;
      line(g, px, y - (tall ? 13 : 7), px, y + (tall ? 13 : 7), c.amber, 1.5);
      if (tall) {
        label(g, fmt(r.ticks[j]), px, y + 26, c.muted, 'center', 11, true);
      }
    }
    label(g, theta + ' · 原参数', sub.right, sub.bottom + 16, c.muted, 'right', 11);
  } else {
    const r = d.race;
    const f = r.config.family;
    const ref = r.ref.p;
    const strong = r.strong.p;
    const xr: Range =
      f === 'beta'
        ? [0, 1]
        : f === 'normal'
          ? [
              Math.min(r.config.truth - 2, strong.a - 3 * strong.b, ref.a - 3 * ref.b),
              Math.max(r.config.truth + 2, strong.a + 3 * strong.b, ref.a + 3 * ref.b),
            ]
          : [0, Math.max(r.config.truth * 1.6, r.strong.ci[1] * 1.3, r.ref.ci[1] * 1.2)];
    const dp = (x: number) => density(strong, x);
    const dq = (x: number) => density(ref, x);
    const top = niceMax(
      1.12 * Math.max(gridMax(dp, xr, 0.004, 0.996), gridMax(dq, xr, 0.004, 0.996)),
    );
    const plot = new Plot(g, c, main, xr, [0, top]);
    plot.axes(
      ticks(xr[1] - xr[0], 4).map((x) => x + xr[0]),
      ticks(top, 4),
      '参数 ' + (f === 'beta' ? 'θ' : f === 'normal' ? 'μ' : 'λ'),
      '后验密度',
    );
    plot.curve(dp, c.red, 2.4, [], 0.09);
    plot.curve(dq, c.teal, 2.5, [], 0.13);
    const x = plot.x(r.config.truth);
    line(g, x, main.top, x, main.bottom, c.muted, 1.5, [4, 4]);
    label(
      g,
      '真值 ' + fmt(r.config.truth),
      Math.min(main.right - 60, x + 5),
      main.top + 8,
      c.muted,
      'left',
      11,
    );
    section(g, c, '逐样本贝叶斯惊异', 'Sₜ · ' + d.unit, subTop - 22, w);
    const max = niceMax(
      r.history.reduce((v, e) => Math.max(v, e.ref, e.strong), 0.001) * 1.08 * scale(d.unit),
    );
    const n = Math.max(1, r.n);
    const inset = new Plot(g, c, sub, [0, n], [0, max]);
    inset.axes([...new Set(ticks(n, 4).map(Math.round))], [0, max], '样本数 n');
    for (const [key, color] of [
      ['ref', c.teal],
      ['strong', c.amber],
    ] as const) {
      inset.clip(() => {
        g.beginPath();
        r.history.forEach((v, i) => {
          if (i) {
            g.lineTo(inset.x(i), inset.y(v[key] * scale(d.unit)));
          } else {
            g.moveTo(inset.x(i), inset.y(v[key] * scale(d.unit)));
          }
        });
        g.strokeStyle = color;
        g.lineWidth = 1.8;
        g.stroke();
      });
    }
  }
  return handles;
}
