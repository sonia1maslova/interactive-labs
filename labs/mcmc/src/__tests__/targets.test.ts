import { describe, expect, it } from 'vitest';
import { integrate } from '../engine/mathUtils';
import { SeededRng } from '../engine/rng';
import { defaultPoints, makeTarget, regressionPosterior } from '../engine/targets';
import type { Vec2 } from '../engine/types';

const models = [
  makeTarget('correlated_gaussian'),
  makeTarget('rosenbrock'),
  makeTarget('bimodal_mixture'),
  makeTarget('bimodal_mixture', { modes: 3 }),
  makeTarget('neals_funnel'),
  makeTarget('neals_funnel', { parameterization: 'ncp' }),
  makeTarget('bayesian_regression'),
];
describe.each(models.map((t, i) => ({ t, i })))('模型 $i · $t.nameZh', ({ t }) => {
  it('十六个内点的解析梯度满足绝对与相对误差阈值', () => {
    const rng = new SeededRng(382);
    const h = 1e-6;
    for (let k = 0; k < 16; k++) {
      const q: Vec2 = [rng.uniform() * 2.3 - 0.9, rng.uniform() * 2 - 0.7];
      for (const a of [0, 1] as const) {
        const p: Vec2 = [...q];
        const m: Vec2 = [...q];
        p[a] += h;
        m[a] -= h;
        const fd = (t.logp(p) - t.logp(m)) / (2 * h);
        const error = Math.abs(t.gradLogp(q)[a] - fd);
        expect(error).toBeLessThan(1e-6);
        expect(error / Math.max(1e-8, Math.abs(fd))).toBeLessThan(1e-6);
      }
    }
  });
  it('两条边际密度归一化，包括漏斗横向长尾', () => {
    const long = t.id === 'neals_funnel' && t.paramLabels[0] === 'x';
    // x=sinh(u) resolves the sharp central peak and both long tails on one finite grid.
    const xMass = long
      ? integrate((u) => t.marginalPdfX(Math.sinh(u)) * Math.cosh(u), -9, 9, 100)
      : integrate((x) => t.marginalPdfX(x), -12, 12, 80);
    expect(Math.abs(xMass - 1)).toBeLessThan(1e-3);
    expect(Math.abs(integrate((y) => t.marginalPdfY(y), -18, 22, 90) - 1)).toBeLessThan(1e-3);
  });
});
it('复合求积与独立宽尾自适应积分参考值偏差小于 1e-8', () => {
  const f = makeTarget('neals_funnel');
  const b = makeTarget('rosenbrock', { curvature: 0.8 });
  const xf = [0, 0.1, 2, 10, 100];
  const yf = [
    0.871370052321441, 0.6276896799862106, 0.04856895551348667, 0.002256575984207319,
    0.00000242557299167606,
  ];
  const xb = [-1, 0, 3, 8, 18];
  const yb = [
    0.5857327749463614, 0.20490973285030137, 0.03210503528763959, 0.002932332143494698,
    0.000037173861809993,
  ];
  xf.forEach((x, i) => {
    expect(Math.abs(f.marginalPdfX(x) - yf[i])).toBeLessThan(1e-8);
  });
  xb.forEach((x, i) => {
    expect(Math.abs(b.marginalPdfY(x) - yb[i])).toBeLessThan(1e-8);
  });
});
it('回归直接对数后验与共轭解只差一个常数', () => {
  const t = models.at(-1)!;
  const p = regressionPosterior(defaultPoints);
  const [a, b] = p.variance;
  const det = a * b - p.cov ** 2;
  const diffs = Array.from({ length: 15 }, (_, i) => {
    const q: Vec2 = [i / 10, -i / 8];
    const x = q[0] - p.mu[0];
    const y = q[1] - p.mu[1];
    return t.logp(q) + (b * x * x - 2 * p.cov * x * y + a * y * y) / (2 * det);
  });
  expect(Math.max(...diffs) - Math.min(...diffs)).toBeLessThan(1e-9);
});
it('替换漏斗坐标时密度满足雅可比变换', () => {
  const cp = models[4];
  const ncp = models[5];
  const q: Vec2 = [1.1, -2.3];
  expect(cp.logp(ncp.toOriginalSpace!(q)) + q[1] / 2).toBeCloseTo(ncp.logp(q), 12);
  expect(cp.logp([1, 51])).toBe(-Infinity);
});
it.each([
  { t: makeTarget('rosenbrock'), axis: 0 as const, other: 0.4, lo: -6, hi: 6 },
  { t: makeTarget('neals_funnel'), axis: 1 as const, other: 0.7, lo: -14, hi: 18 },
])('切片更新的条件二阶矩与积分基准一致 · $t.nameZh', ({ t, axis, other, lo, hi }) => {
  const q: Vec2 = [other, other];
  const rng = new SeededRng(491);
  const density = (x: number) => Math.exp(t.logp(axis === 0 ? [x, other] : [other, x]));
  const second = integrate((x) => x * x * density(x), lo, hi) / integrate(density, lo, hi);
  let sum = 0;
  for (let i = 0; i < 16500; i++) {
    q[axis] = t.sampleConditional(axis, q, rng);
    if (i >= 500) {
      sum += q[axis] ** 2;
    }
  }
  expect(Math.abs(sum / 16000 - second) / second).toBeLessThan(0.08);
});
