import { expect, it } from 'vitest';
import {
  cca,
  corr,
  cov,
  eegSample,
  fastICA,
  pairedSample,
  pca,
  pls,
} from '../engine/decompositions';
import { dot, mul, mv, norm, reconstruct, transpose } from '../engine/linalg';
import { connectivity } from '../engine/samples';

it('PCA axes are orthonormal and scores have the ordered principal variances', () => {
  const { X } = eegSample();
  const result = pca(X);
  const [a, b] = transpose(result.vectors);
  expect(Math.abs(dot(a, b))).toBeLessThan(1e-12);
  expect(Math.abs(norm(a) - 1) + Math.abs(norm(b) - 1)).toBeLessThan(1e-12);
  expect(result.values[0]).toBeGreaterThan(result.values[1]);
  transpose(result.scores).forEach((s, j) => {
    expect(Math.abs(cov(s, s) - result.values[j])).toBeLessThan(1e-12);
  });
});
it('FastICA recovers both distinct sources up to sign and permutation', () => {
  const { X, sources } = eegSample();
  const fitted = fastICA(X);
  const estimated = transpose(fitted.scores);
  const r = transpose(sources).map((source) => estimated.map((s) => Math.abs(corr(s, source))));
  expect(Math.max(Math.min(r[0][0], r[1][1]), Math.min(r[0][1], r[1][0]))).toBeGreaterThan(0.97);
  const restored = mul(fitted.scores, transpose(fitted.mixing));
  expect(norm(restored.flatMap((row, i) => row.map((v, j) => v - X[i][j])))).toBeLessThan(1e-10);
});
it('CCA maximizes correlation and SVD-PLS maximizes covariance at unit weight norm', () => {
  for (const rho of [0, 0.4, 0.8, 0.96]) {
    const { X, Y } = pairedSample(rho);
    const c = cca(X, Y);
    const p = pls(X, Y);
    expect(c.correlation).toBeGreaterThanOrEqual(p.correlation - 1e-10);
    const unit = (v: number[]) => v.map((x) => x / norm(v));
    expect(p.covariance).toBeGreaterThanOrEqual(cov(mv(X, unit(c.a)), mv(Y, unit(c.b))) - 1e-10);
    expect(Math.abs(p.weightNorm - 1)).toBeLessThan(1e-12);
    expect(Math.abs(cov(c.tx, c.tx) - 1)).toBeLessThan(1e-11);
    expect(Math.abs(cov(c.ty, c.ty) - 1)).toBeLessThan(1e-11);
  }
  const high = pairedSample(0.96);
  const low = pairedSample(0);
  expect(cca(high.X, high.Y).weightNorm).toBeGreaterThan(3 * cca(low.X, low.Y).weightNorm);
});
it('three modules account for more than 90% of squared Frobenius energy', () => {
  const { values, factors } = connectivity();
  const approx = reconstruct(factors, 3);
  expect(
    1 -
      (norm(values.flatMap((r, i) => r.map((v, j) => v - approx[i][j]))) / norm(values.flat())) **
        2,
  ).toBeGreaterThan(0.9);
});
