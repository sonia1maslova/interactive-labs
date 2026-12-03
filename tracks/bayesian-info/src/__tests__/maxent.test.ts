import { describe, expect, it } from 'vitest';
import { type Constraint, maxent, xGrid } from '../engine/maxent';
import { dot, sum } from '../engine/numeric';

describe('finite-grid maximum entropy', () => {
  it('recovers the exact uniform mass with only a range constraint', () => {
    expect(xGrid).toHaveLength(121);
    const a = maxent('range');
    expect(Math.max(...a.optimum.map((v) => Math.abs(v - 1 / 121)))).toBeLessThan(1e-14);
  });
  it.each(['range', 'mean', 'mean_var'] as Constraint[])(
    '%s preserves feasibility and the entropy identity',
    (mode) => {
      for (const mu of [2, 2.2, 3.7, 5, 6.8, 8]) {
        for (const alpha of [0, 0.05, 0.55, 1]) {
          const variance = 1.44;
          const m = maxent(mode, mu, variance, alpha);
          for (const p of [m.optimum, m.feasible, m.perturbed]) {
            expect(Math.min(...p)).toBeGreaterThan(0);
            expect(Math.abs(sum(p) - 1)).toBeLessThan(1e-12);
            if (mode !== 'range') {
              expect(Math.abs(dot(xGrid, p) - mu)).toBeLessThan(1e-11);
            }
            if (mode === 'mean_var') {
              expect(
                Math.abs(
                  dot(
                    p,
                    xGrid.map((x) => (x - mu) ** 2),
                  ) - variance,
                ),
              ).toBeLessThan(1e-11);
            }
          }
          expect(Math.abs(m.hStar - m.h - m.divergence)).toBeLessThan(1e-11);
          if (alpha > 0) {
            expect(m.h).toBeLessThan(m.hStar);
          }
        }
      }
    },
  );
  it('returns exponential and quadratic log masses under the matching constraints', () => {
    for (const mode of ['mean', 'mean_var'] as const) {
      let a = maxent(mode, 3).optimum.map(Math.log);
      for (let j = 0; j < (mode === 'mean' ? 2 : 3); j++) {
        a = a.slice(1).map((v, i) => v - a[i]);
      }
      expect(Math.max(...a.map(Math.abs))).toBeLessThan(1e-12);
    }
  });
});
