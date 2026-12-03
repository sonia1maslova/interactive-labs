import { describe, expect, it } from 'vitest';
import { betainc, betaPdf, betaQuantile, logGamma, trials, update } from '../engine/bayes';
import { ess, gradLogP, logP, type Point, runHMC, runRWMH, type Target } from '../engine/mcmc';

describe('conjugate updating', () => {
  it('calibrates gamma, density endpoints and independent closed-form beta CDFs', () => {
    expect(Math.abs(logGamma(0.5) - Math.log(Math.sqrt(Math.PI)))).toBeLessThan(1e-13);
    for (const x of [0.001, 0.04, 0.3, 0.6, 0.95, 0.999]) {
      expect(Math.abs(betainc(2, 3, x) - (6 * x * x - 8 * x ** 3 + 3 * x ** 4))).toBeLessThan(
        1e-12,
      );
      expect(Math.abs(betainc(0.5, 0.5, x) - (2 * Math.asin(Math.sqrt(x))) / Math.PI)).toBeLessThan(
        1e-12,
      );
    }
    expect(betaPdf(1, 8, 0)).toBe(8);
    expect(betaPdf(8, 1, 1)).toBe(8);
    expect(betaQuantile(2, 3, 0)).toBe(0);
  });
  it('counts observed hits, combines means and inverts both interval endpoints', () => {
    expect(trials).toHaveLength(80);
    for (const n of [0, 1, 8, 75, 80]) {
      for (const [a, b] of [
        [1, 1],
        [8, 2],
        [2, 8],
      ]) {
        const m = update(a, b, n);
        const hits = trials.slice(0, n).filter(Boolean).length;
        expect(m.k).toBe(hits);
        expect(m.mean).toBeCloseTo((a + hits) / (a + b + n), 14);
        expect(m.mean).toBeCloseTo(
          (m.priorWeight * a) / (a + b) + (m.dataWeight * hits) / Math.max(1, n),
          14,
        );
        expect(Math.abs(betainc(m.a, m.b, m.lo) - 0.025)).toBeLessThan(1e-9);
        expect(Math.abs(betainc(m.a, m.b, m.hi) - 0.975)).toBeLessThan(1e-9);
      }
    }
    expect(update(8, 2, 75).mean - update(2, 8, 75).mean).toBeCloseTo(6 / 85, 14);
  });
});
describe('Markov chains', () => {
  it.each(['canyon', 'banana'] as Target[])('%s gradient agrees with central differences', (t) => {
    for (const q of [
      [0, 0],
      [-1.2, 0.8],
      [2, -0.3],
    ] as Point[]) {
      const g = gradLogP(t, q);
      for (const j of [0, 1]) {
        const a: Point = [...q];
        const b: Point = [...q];
        a[j] += 1e-5;
        b[j] -= 1e-5;
        expect(Math.abs(g[j] - (logP(t, a) - logP(t, b)) / 2e-5)).toBeLessThan(1e-7);
      }
    }
  });
  it('compares x ESS over equally many transitions on the same canyon', () => {
    const h = runHMC('canyon', 4000, 0.19);
    const r = runRWMH('canyon', 4000, 0.85);
    expect(h.ess).toBeGreaterThan(3 * r.ess);
    expect(r.acceptance).toBeGreaterThan(0.2);
    expect(r.acceptance).toBeLessThan(0.65);
    expect(h.moves[0].path).toHaveLength(13);
    expect(h.acceptance).toBe(h.moves.filter((m) => m.accepted).length / 4000);
    expect(runHMC('canyon', 20, 0.19).moves).toEqual(h.moves.slice(0, 20));
    expect(ess([1, 1, 1])).toBe(0);
    console.log('Canyon ESS for 4000 transitions: RWMH', r.ess.toFixed(1), 'HMC', h.ess.toFixed(1));
  });
});
