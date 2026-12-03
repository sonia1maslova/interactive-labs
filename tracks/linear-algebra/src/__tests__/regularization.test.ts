import { expect, it } from 'vitest';
import { dot, transpose } from '../engine/linalg';
import { design, lasso, ridge } from '../engine/regularization';

it('standardized sample has specified correlation and positive OLS coefficients', () => {
  for (const rho of [0, 0.3, 0.9, 0.92]) {
    const d = design(rho);
    const [a, b] = transpose(d.X);
    expect(Math.abs(dot(a, b) / 80 - rho)).toBeLessThan(1e-12);
    expect(ridge(d, 0).every((v) => v > 0)).toBe(true);
  }
});
it('ridge solves scaled normal equations and Lasso satisfies KKT on and off axes', () => {
  for (const rho of [0, 0.2, 0.65, 0.9, 0.92]) {
    for (const lambda of [0, 0.05, 0.32, 0.55, 0.9, 2]) {
      const d = design(rho);
      const r = ridge(d, lambda);
      const l = lasso(d, lambda);
      const gradient = (beta: number[], j: number) =>
        d.X.reduce((s, row, i) => s + row[j] * (dot(row, beta) - d.y[i]), 0) / d.X.length;
      for (let j = 0; j < 2; j++) {
        expect(Math.abs(gradient(r, j) + lambda * r[j])).toBeLessThan(1e-11);
        if (l[j] === 0) {
          expect(Math.abs(gradient(l, j))).toBeLessThanOrEqual(lambda + 1e-8);
        } else {
          expect(Math.abs(gradient(l, j) + lambda * Math.sign(l[j]))).toBeLessThan(1e-8);
        }
      }
    }
  }
});
it('moderate penalty selects the diamond corner while ridge stays off axis', () => {
  const d = design(0.2);
  expect(lasso(d, 0.55)[1]).toBe(0);
  expect(ridge(d, 0.55)[1]).toBeGreaterThan(0);
});
