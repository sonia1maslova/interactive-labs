import { describe, expect, it } from 'vitest';
import { bestTau, pooling, subjects } from '../engine/hierarchical';
import { mean, sum } from '../engine/numeric';
import { bimodal, meanField, quadrature } from '../engine/vi';

describe('variational approximations', () => {
  it('recovers the analytical optimum and nondecreasing coordinate ELBO', () => {
    for (const rho of [0, 0.3, 0.7, 0.92]) {
      const m = meanField(rho);
      expect(Math.abs(m.sd - Math.sqrt(1 - rho * rho))).toBeLessThan(1e-12);
      expect(Math.abs(m.kl + 0.5 * Math.log1p(-rho * rho))).toBeLessThan(1e-12);
      m.history.slice(1).forEach((v, i) => {
        expect(v + 1e-12).toBeGreaterThanOrEqual(m.history[i]);
      });
      expect(m.history.at(-1)!).toBeLessThanOrEqual(-m.kl + 1e-12);
    }
  });
  it('integrates normal moments with 21 points and distinguishes both KL directions', () => {
    expect(quadrature).toHaveLength(21);
    expect(sum(quadrature.map((q) => q.w))).toBeCloseTo(1, 14);
    expect(sum(quadrature.map((q) => q.w * q.z ** 4))).toBeCloseTo(3, 13);
    const r = bimodal('reverse');
    const f = bimodal('forward');
    expect(r.mu).toBeGreaterThan(1.5);
    expect(r.mu).toBeLessThan(2.3);
    expect(r.sd).toBeGreaterThan(0.55);
    expect(r.sd).toBeLessThan(0.8);
    expect(f.mu).toBe(0);
    expect(f.sd ** 2).toBeCloseTo(2.2 ** 2 + 0.65 ** 2, 13);
  });
});
describe('empirical Bayes partial pooling', () => {
  it('calibrates counts, measurement errors, weights and conditional posterior SDs', () => {
    expect(subjects.map((s) => s.n)).toEqual([4, 6, 8, 12, 20, 35, 50, 80]);
    expect(mean(subjects.map((s) => s.truth))).toBeCloseTo(4, 14);
    const m = pooling(bestTau);
    m.rows.forEach((s, j) => {
      expect(s.se).toBeCloseTo(8 / Math.sqrt(s.n), 14);
      expect(s.sd ** 2).toBeCloseTo(1 / (1 / bestTau ** 2 + 1 / s.se ** 2), 12);
      if (j) {
        expect(s.weight).toBeGreaterThan(m.rows[j - 1].weight);
      }
    });
  });
  it('maximizes the profile marginal likelihood and beats both limiting MSEs on these subjects', () => {
    const m = pooling(bestTau);
    const complete = pooling(0);
    const none = pooling(Infinity);
    for (let t = 0.05; t <= 25; t += 0.1) {
      expect(m.logLikelihood + 1e-10).toBeGreaterThanOrEqual(pooling(t).logLikelihood);
    }
    expect(m.mse).toBeLessThan(complete.mse);
    expect(m.mse).toBeLessThan(none.mse);
    expect(none.rows.every((s) => s.estimate === s.y)).toBe(true);
    expect(complete.rows.every((s) => s.estimate === complete.mu)).toBe(true);
    console.log(
      'tau MLE',
      bestTau.toFixed(4),
      'MSE partial / complete / none',
      m.mse,
      complete.mse,
      none.mse,
    );
  });
});
