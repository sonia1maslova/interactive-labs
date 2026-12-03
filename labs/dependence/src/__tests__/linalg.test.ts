import { describe, expect, it } from 'vitest';
import {
  cholesky,
  dot,
  fft,
  fPValue,
  ifft,
  jacobiEigen,
  ols,
  pearsonTest,
  solveSPD,
  studentTPValue,
} from '../engine/linalg';
import { range } from '../engine/types';

describe('线性代数与概率', () => {
  const a = [
    [4, 1, 0.4],
    [1, 3, -0.6],
    [0.4, -0.6, 2],
  ];
  it('Cholesky reconstruction and triangular solution', () => {
    const l = cholesky(a)!;
    for (const i of range(3)) {
      for (const j of range(3)) {
        expect(Math.abs(dot(l[i], l[j]) - a[i][j])).toBeLessThan(1e-12);
      }
    }
    const x = solveSPD(a, [2, 3, 4]);
    a.forEach((r, i) => {
      expect(dot(r, x)).toBeCloseTo(i + 2, 12);
    });
    expect(
      cholesky([
        [1, 2],
        [2, 1],
      ]),
    ).toBeNull();
  });
  it('Jacobi orthogonality and residuals', () => {
    const { values, vectors } = jacobiEigen(a);
    for (const i of range(3)) {
      for (const j of range(3)) {
        expect(Math.abs(dot(vectors[i], vectors[j]) - Number(i === j))).toBeLessThan(1e-11);
        expect(
          Math.abs(
            dot(
              a[i],
              vectors.map((r) => r[j]),
            ) -
              vectors[i][j] * values[j],
          ),
        ).toBeLessThan(1e-11);
      }
    }
  });
  it('two-sided Student t, F, OLS and Pearson', () => {
    expect(Math.abs(studentTPValue(2.228139, 10) - 0.05)).toBeLessThan(1e-6);
    expect(Math.abs(studentTPValue(2.75, 30) - 0.009999)).toBeLessThan(1e-5);
    expect(Math.abs(studentTPValue(2, 12) - 0.06865501403808594)).toBeLessThan(1e-7);
    expect(Math.abs(fPValue(1, 2, 2) - 0.5)).toBeLessThan(1e-7);
    const x = [0, 1, 2, 4, 5];
    const y = [1, 0, 3, 3, 8];
    expect(
      ols(
        x.map((z) => [1, z]),
        y,
      ).pValue[1],
    ).toBeCloseTo(pearsonTest(x, y).pValue, 12);
  });
  it('FFT round-trip and Parseval at every supported length', () => {
    for (const n of [64, 128, 256]) {
      const re = Float64Array.from(range(n), (i) => Math.sin(i * 0.3) + 0.4 * Math.cos(i));
      const im = Float64Array.from(range(n), (i) => 0.2 * Math.sin(i));
      const a = re.slice();
      const b = im.slice();
      fft(re, im);
      expect(Math.abs((dot(re, re) + dot(im, im)) / n - dot(a, a) - dot(b, b))).toBeLessThan(1e-11);
      ifft(re, im);
      expect(
        Math.max(...re.map((v, i) => Math.abs(v - a[i])), ...im.map((v, i) => Math.abs(v - b[i]))),
      ).toBeLessThan(1e-11);
    }
  });
});
