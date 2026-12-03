import { integrate, logSumExp, normalPdf, sliceSample } from './mathUtils';
import type { Axis, Point, TargetDistribution, TargetId, TargetParams, Vec2 } from './types';
export const targetNames: Record<TargetId, [string, string]> = {
  correlated_gaussian: ['相关高斯', 'Correlated Gaussian'],
  rosenbrock: ['香蕉形分布', 'Rosenbrock'],
  bimodal_mixture: ['多峰混合', 'Gaussian mixture'],
  neals_funnel: ['尼尔漏斗', 'Neal’s funnel'],
  bayesian_regression: ['贝叶斯线性回归', 'Bayesian regression'],
};
export const defaultPoints: Point[] = [
  [0.5, 1.05],
  [0.85, 1.8],
  [1.25, 1.66],
  [1.55, 2.55],
  [1.9, 2.35],
  [2.3, 3.46],
  [2.7, 3.32],
  [3.1, 4.28],
].map(([x, y]) => ({ x, y }));
export const defaults: TargetParams = {
  rho: 0.94,
  curvature: 0.45,
  modes: 2,
  separation: 2.25,
  parameterization: 'cp',
  viewSpace: 'original',
  points: defaultPoints,
};
const bounds = (xMin: number, xMax: number, yMin: number, yMax: number) => ({
  xMin,
  xMax,
  yMin,
  yMax,
});
const log2Pi = Math.log(2 * Math.PI);
export function regressionPosterior(points: Point[]) {
  const weight = 1 / 0.65 ** 2;
  const prior = 1 / 3.5 ** 2;
  let a = prior;
  let b = 0;
  let d = prior;
  let h0 = 0;
  let h1 = 0;
  for (const { x, y } of points) {
    a += weight;
    b += weight * x;
    d += weight * x * x;
    h0 += weight * y;
    h1 += weight * x * y;
  }
  const det = a * d - b * b;
  const mu: Vec2 = [(d * h0 - b * h1) / det, (a * h1 - b * h0) / det];
  return { mu, variance: [d / det, a / det] as Vec2, cov: -b / det };
}
export function makeTarget(id: TargetId, params: Partial<TargetParams> = {}): TargetDistribution {
  const cfg = { ...defaults, ...params };
  const [nameZh, nameEn] = targetNames[id];
  const common: Pick<
    TargetDistribution,
    'id' | 'nameZh' | 'nameEn' | 'paramLabels' | 'initialPoint'
  > = {
    id,
    nameZh,
    nameEn,
    paramLabels: ['θ₁', 'θ₂'],
    initialPoint: (c, rng) => {
      const m = c % 2 === 0 ? -0.8 : 0.8;
      return [rng.normal(m, 0.2), rng.normal(m, 0.2)];
    },
  };
  if (id === 'correlated_gaussian') {
    const r = cfg.rho;
    const v = 1 - r * r;
    return {
      ...common,
      bounds: bounds(-3.6, 3.6, -3.6, 3.6),
      logp: ([x, y]) => -(x * x - 2 * r * x * y + y * y) / (2 * v) - log2Pi - Math.log(v) / 2,
      gradLogp: ([x, y]) => [(r * y - x) / v, (r * x - y) / v],
      marginalPdfX: normalPdf,
      marginalPdfY: normalPdf,
      sampleConditional: (a, q, rng) => rng.normal(r * q[1 - a], Math.sqrt(v)),
    };
  }
  if (id === 'rosenbrock') {
    const sx = 1.25;
    const sy = 0.32;
    const b = cfg.curvature;
    const center = (x: number) => b * (x * x - sx * sx);
    const logp = ([x, y]: Vec2) =>
      -0.5 * ((x / sx) ** 2 + ((y - center(x)) / sy) ** 2) - log2Pi - Math.log(sx * sy);
    return {
      ...common,
      bounds: bounds(-3.8, 3.8, -2, 4.4),
      logp,
      gradLogp: ([x, y]) => {
        const g = (y - center(x)) / sy ** 2;
        return [-x / sx ** 2 + 2 * b * x * g, -g];
      },
      marginalPdfX: (x) => normalPdf(x, 0, sx),
      marginalPdfY: (y) => 2 * integrate((x) => Math.exp(logp([x, y])), 0, 7 * sx, 96),
      sampleConditional: (a, [x, y], rng) =>
        a === 1 ? rng.normal(center(x), sy) : sliceSample((t) => logp([t, y]), x, rng),
    };
  }
  if (id === 'bimodal_mixture') {
    const d = cfg.separation;
    const s = 0.55;
    const centers: Vec2[] =
      cfg.modes === 2
        ? [
            [-0.85 * d, -0.55 * d],
            [0.85 * d, 0.55 * d],
          ]
        : [
            [0, 0.95 * d],
            [-0.85 * d, -0.55 * d],
            [0.85 * d, -0.55 * d],
          ];
    const w = cfg.modes === 2 ? [0.5, 0.5] : [0.35, 0.35, 0.3];
    const terms = ([x, y]: Vec2) =>
      centers.map(
        ([a, b], k) =>
          Math.log(w[k]) - log2Pi - 2 * Math.log(s) - ((x - a) ** 2 + (y - b) ** 2) / (2 * s * s),
      );
    const marginal = (axis: Axis, t: number) =>
      centers.reduce((sum, c, k) => sum + w[k] * normalPdf(t, c[axis], s), 0);
    return {
      ...common,
      bounds: bounds(-4.2, 4.2, -3.8, 3.8),
      logp: (q) => terms(q).reduce(logSumExp),
      gradLogp: (q) => {
        const scores = terms(q);
        const total = scores.reduce(logSumExp);
        const g: Vec2 = [0, 0];
        centers.forEach((c, k) => {
          const r = Math.exp(scores[k] - total) / (s * s);
          g[0] += (c[0] - q[0]) * r;
          g[1] += (c[1] - q[1]) * r;
        });
        return g;
      },
      marginalPdfX: (x) => marginal(0, x),
      marginalPdfY: (y) => marginal(1, y),
      sampleConditional: (a, q, rng) => {
        const other = 1 - a;
        const scores = centers.map(
          (c, k) => Math.log(w[k]) - 0.5 * ((q[other] - c[other]) / s) ** 2,
        );
        const total = scores.reduce(logSumExp);
        let u = rng.uniform();
        let k = 0;
        while (k < centers.length - 1) {
          u -= Math.exp(scores[k] - total);
          if (!(u > 0)) {
            break;
          }
          k++;
        }
        return rng.normal(centers[k][a], s);
      },
      initialPoint: (i, rng) => {
        const c = centers[i % 2];
        return [rng.normal(c[0], 0.12), rng.normal(c[1], 0.12)];
      },
    };
  }
  if (id === 'neals_funnel') {
    const sv = 2.5;
    const ncp = cfg.parameterization === 'ncp';
    const logp = ([x, v]: Vec2) => {
      if (!ncp && Math.abs(v) > 50) {
        return -Infinity;
      }
      return (
        -log2Pi - Math.log(sv) - 0.5 * ((v / sv) ** 2 + (ncp ? x * x : v + x * x * Math.exp(-v)))
      );
    };
    return {
      ...common,
      paramLabels: ncp ? ['z', 'v'] : ['x', 'v'],
      bounds: ncp ? bounds(-4.2, 4.2, -7.2, 6.2) : bounds(-10.5, 10.5, -7.2, 6.2),
      logp,
      gradLogp: ([x, v]) =>
        ncp
          ? [-x, -v / sv ** 2]
          : [-x * Math.exp(-v), -v / sv ** 2 - 0.5 + (x * x * Math.exp(-v)) / 2],
      marginalPdfX: ncp
        ? normalPdf
        : (x) =>
            integrate(
              (v) => normalPdf(v, 0, sv) * normalPdf(x, 0, Math.exp(v / 2)),
              -7 * sv,
              7 * sv,
            ),
      marginalPdfY: (v) => normalPdf(v, 0, sv),
      sampleConditional: (a, [x, v], rng) =>
        a === 0
          ? rng.normal(0, ncp ? 1 : Math.exp(v / 2))
          : ncp
            ? rng.normal(0, sv)
            : sliceSample((t) => logp([x, t]), v, rng),
      toOriginalSpace: ncp ? ([z, v]) => [z * Math.exp(v / 2), v] : undefined,
    };
  }
  const { mu, variance, cov } = regressionPosterior(cfg.points);
  const sd = variance.map(Math.sqrt);
  return {
    ...common,
    paramLabels: ['β₀', 'β₁'],
    bounds: bounds(mu[0] - 4 * sd[0], mu[0] + 4 * sd[0], mu[1] - 4 * sd[1], mu[1] + 4 * sd[1]),
    logp: ([a, b]) =>
      -0.5 *
        ((a * a + b * b) / 3.5 ** 2 +
          cfg.points.reduce((sum, p) => sum + ((p.y - a - b * p.x) / 0.65) ** 2, 0)) -
      log2Pi -
      2 * Math.log(3.5) -
      cfg.points.length * (log2Pi / 2 + Math.log(0.65)),
    gradLogp: ([a, b]) => {
      let ga = -a / 3.5 ** 2;
      let gb = -b / 3.5 ** 2;
      for (const { x, y } of cfg.points) {
        const r = (y - a - b * x) / 0.65 ** 2;
        ga += r;
        gb += x * r;
      }
      return [ga, gb];
    },
    marginalPdfX: (x) => normalPdf(x, mu[0], sd[0]),
    marginalPdfY: (y) => normalPdf(y, mu[1], sd[1]),
    sampleConditional: (a, q, rng) =>
      rng.normal(
        mu[a] + (cov / variance[1 - a]) * (q[1 - a] - mu[1 - a]),
        Math.sqrt(variance[a] - (cov * cov) / variance[1 - a]),
      ),
    initialPoint: (_, rng) => [rng.normal(mu[0], sd[0]), rng.normal(mu[1], sd[1])],
  };
}
