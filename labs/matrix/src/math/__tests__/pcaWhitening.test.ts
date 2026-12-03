import { expect, it } from 'vitest';
import { apply2, I2, mul2, trace2, transpose2 } from '../mat2';
import { generateCloud, pc1Projection, principal, statistics, whitening } from '../pcaWhitening';
import { near } from './checks';

it('preserves individual samples when the same ellipse is specified by its principal axes', () => {
  const cloud = generateCloud(150, 71, 1.2, 0.65, -0.85, 0.42);
  const { values, angle } = principal(statistics(cloud).cov);
  const same = generateCloud(150, 71, Math.sqrt(values[0]), Math.sqrt(values[1]), 0, angle);
  near(same.flat(), cloud.flat());
});
it.each([-0.95, 0, 0.4, 0.95])('whitens deterministic sample at correlation %s', (rho) => {
  const pts = generateCloud(150, 71, 1.2, 0.65, rho, 0.42);
  const stats = statistics(pts);
  const { Q, values } = principal(stats.cov);
  expect(pts).toEqual(generateCloud(150, 71, 1.2, 0.65, rho, 0.42));
  near(stats.mean, [0, 0]);
  near(mul2(transpose2(Q), Q), I2);
  near([values[0] + values[1]], [trace2(stats.cov)]);
  const rec = pc1Projection(pts);
  near([rec.sse / (pts.length - 1)], [values[1]]);
  const costs: number[] = [];
  for (const mode of ['pca', 'zca'] as const) {
    near(whitening(stats.cov, mode, 0), I2);
    const W = whitening(stats.cov, mode, 1);
    const out = pts.map((p) => apply2(W, p));
    near(statistics(out).cov, I2);
    if (mode === 'zca') {
      near(W, transpose2(W));
    }
    costs.push(out.reduce((s, p, i) => s + (p[0] - pts[i][0]) ** 2 + (p[1] - pts[i][1]) ** 2, 0));
  }
  expect(costs[1]).toBeLessThanOrEqual(costs[0] + 1e-10);
});
