import { describe, expect, it } from 'vitest';
import { type Design, fit, glm } from '../engine/glm';
import { betaI, tail, tP } from '../engine/math';
import { studies, theory } from '../engine/power';

describe('general linear model', () => {
  for (const design of ['ttest', 'anova', 'regression', 'ancova'] as Design[]) {
    it(design + ' decomposes observed SS and has orthogonal residuals', () => {
      for (const effect of [0, 0.9, 1.5]) {
        for (const noise of [0.25, 1.2]) {
          const result = glm(design, effect, noise);
          expect(Math.abs(result.total - result.model - result.resid)).toBeLessThan(1e-10);
          for (let j = 0; j < result.X[0].length; j++) {
            expect(
              Math.abs(result.residual.reduce((s, e, i) => s + e * result.X[i][j], 0)),
            ).toBeLessThan(1e-10);
          }
          if (design === 'ttest') {
            expect(Math.abs(result.t * result.t - result.F)).toBeLessThan(1e-10);
          }
        }
      }
    });
  }
  it('uses the same response for nested cognitive designs', () => {
    const twoGroup = glm('ttest', 0.8, 0.6);
    const ancova = glm('ancova', 0.8, 0.6);
    expect(twoGroup.y).toEqual(ancova.y);
    expect(ancova.resid).toBeLessThan(twoGroup.resid);
    expect(() =>
      fit(
        [
          [1, 1],
          [1, 1],
          [1, 1],
        ],
        [1, 2, 3],
      ),
    ).toThrow();
  });
  it('computes beta and normal tails against independent reference values', () => {
    expect(betaI(2, 3, 0.2)).toBeCloseTo(0.1808, 13);
    expect(tP(2.2281388519649385, 10)).toBeCloseTo(0.05, 9);
    expect(tail(1.959963984540054)).toBeCloseTo(0.025, 14);
    expect(tail(5)).toBeCloseTo(2.866515718791933e-7, 16);
  });
});
describe('two-sided known-variance power', () => {
  it('recovers the truncated-normal benchmarks', () => {
    const low = theory(12, 0.35);
    const high = theory(100, 0.35);
    expect(low.power).toBeCloseTo(0.13751278, 7);
    expect(low.typeM).toBeCloseTo(2.87125568, 7);
    expect(high.power).toBeCloseTo(0.69669656, 7);
    expect(high.typeM).toBeCloseTo(1.2026464, 7);
    expect(theory(120, 0.5).typeM).toBeLessThan(1.08);
    for (let n = 8; n < 120; n++) {
      expect(theory(n + 1, 0.35).power).toBeGreaterThan(theory(n, 0.35).power);
    }
    for (let k = 15; k < 90; k++) {
      expect(theory(32, (k + 1) / 100).power).toBeGreaterThan(theory(32, k / 100).power);
    }
  });
  it('500 independent draws reproduce the theoretical quantities within sampling error', () => {
    for (const n of [12, 100]) {
      for (const seed of [0, 1, 2, 2026]) {
        const result = studies(n, 0.35, seed);
        const exact = result.exact;
        expect(result.points.length).toBe(500);
        expect(Math.abs(result.power - exact.power)).toBeLessThan(
          4 * Math.sqrt((exact.power * (1 - exact.power)) / 500),
        );
        expect(Math.abs(result.typeM! - exact.typeM)).toBeLessThan(n === 12 ? 0.4 : 0.1);
        expect(result.typeS).toBe(
          result.points.filter((x) => x.p < 0.05 && x.estimate < 0).length / result.count,
        );
      }
    }
    expect(studies(10, 0.2, 5)).toEqual(studies(10, 0.2, 5));
  });
});
