import { dot, type Matrix, matrix, mul, mv, norm, svd, symmetricEigen, transpose } from './linalg';
import { randomStream } from './samples';
export const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
export function center(x: Matrix) {
  const averages = transpose(x).map(mean);
  return x.map((row) => row.map((v, j) => v - averages[j]));
}
export function cov(x: number[], y: number[]) {
  const a = mean(x);
  const b = mean(y);
  return x.reduce((s, v, i) => s + (v - a) * (y[i] - b), 0) / (x.length - 1);
}
export const corr = (x: number[], y: number[]) => cov(x, y) / Math.sqrt(cov(x, x) * cov(y, y));
const cross = (x: Matrix, y: Matrix) =>
  mul(transpose(x), y).map((row) => row.map((v) => v / (x.length - 1)));
function covariancePower(c: Matrix, power: number) {
  const { values, vectors } = symmetricEigen(c);
  if (values.some((v) => v <= values[0] * Number.EPSILON * c.length)) {
    throw RangeError('Whitening requires full column rank');
  }
  return mul(
    vectors.map((row) => row.map((v, j) => v * values[j] ** power)),
    transpose(vectors),
  );
}
export function pca(x: Matrix) {
  const centered = center(x);
  const { values, vectors } = symmetricEigen(cross(centered, centered));
  return { values, vectors, scores: mul(centered, vectors) };
}
/** On whitened samples, tanh is the derivative of the log-cosh negentropy contrast. Orthogonalization separates successive components. */
export function fastICA(x: Matrix) {
  const centered = center(x);
  const covariance = cross(centered, centered);
  const whitening = covariancePower(covariance, -0.5);
  const z = mul(centered, whitening);
  const dim = x[0].length;
  const weights: Matrix = [];
  const { normal } = randomStream(6047);
  function orthogonalize(v: number[]) {
    for (const u of weights) {
      const projection = dot(v, u);
      v = v.map((value, i) => value - projection * u[i]);
    }
    const length = norm(v);
    if (length < 1e-14) {
      throw Error('Degenerate ICA update');
    }
    return v.map((value) => value / length);
  }
  for (let j = 0; j < dim; j++) {
    let w = orthogonalize(Array.from({ length: dim }, normal));
    for (let iteration = 0; iteration < 1000; iteration++) {
      const next = Array(dim).fill(0) as number[];
      let derivative = 0;
      for (const row of z) {
        const g = Math.tanh(dot(row, w));
        derivative += 1 - g * g;
        for (let k = 0; k < dim; k++) {
          next[k] += row[k] * g;
        }
      }
      const updated = orthogonalize(next.map((v, i) => (v - derivative * w[i]) / z.length));
      const change = 1 - Math.abs(dot(updated, w));
      w = updated;
      if (change < 1e-12) {
        break;
      }
      if (iteration === 999) {
        throw Error('FastICA failed to converge');
      }
    }
    weights.push(w);
  }
  const unmixing = mul(whitening, transpose(weights));
  return {
    scores: mul(centered, unmixing),
    unmixing,
    mixing: mul(covariancePower(covariance, 0.5), transpose(weights)),
  };
}
export function eegSample() {
  const n = 600;
  const rate = 100;
  const pulses = [
    [0.42, 2.8],
    [1.83, 3.4],
    [3.12, 2.5],
    [4.46, 3.2],
    [5.72, 2.7],
  ];
  const wave = Array.from({ length: n }, (_, i) => Math.sin((2 * Math.PI * 8 * i) / rate));
  const blink = Array.from({ length: n }, (_, i) =>
    pulses.reduce((s, [t, h]) => s + h * Math.exp(-0.5 * ((i / rate - t) / 0.042) ** 2), 0),
  );
  const standard = (v: number[]) => {
    const m = mean(v);
    const sd = Math.sqrt(cov(v, v));
    return v.map((x) => (x - m) / sd);
  };
  const sources = transpose([standard(wave), standard(blink)]);
  const mixing = [
    [1, 0.75],
    [0.34, 1.25],
  ];
  const X = mul(sources, transpose(mixing));
  return { X, sources, rate };
}
export function pairedSample(rho: number) {
  if (rho < 0 || rho > 0.96) {
    throw RangeError('Expected correlation in [0, 0.96]');
  }
  const n = 200;
  const { normal } = randomStream(6602);
  const basis: Matrix = [];
  // Orthogonalize the sampled latent axes so the collinearity slider has its
  // stated sample correlation. Reuse the same latent draws for every setting.
  for (let j = 0; j < 10; j++) {
    let v = Array.from({ length: n }, normal);
    const m = mean(v);
    v = v.map((x) => x - m);
    for (const u of basis) {
      const f = dot(v, u) / (n - 1);
      v = v.map((x, i) => x - f * u[i]);
    }
    const sd = Math.sqrt(dot(v, v) / (n - 1));
    basis.push(v.map((x) => x / sd));
  }
  const X = matrix(
    n,
    6,
    (i, j) => Math.sqrt(rho) * basis[0][i] + Math.sqrt(1 - rho) * basis[j + 1][i],
  );
  const Y = matrix(n, 3, (i, j) => {
    const shared = (basis[1][i] - basis[2][i]) / Math.SQRT2 + 0.32 * basis[0][i];
    return [1, 0.72, -0.5][j] * shared + [0.42, 0.54, 0.66][j] * basis[7 + j][i];
  });
  return { X, Y };
}
function pairedScores(x: Matrix, y: Matrix, a: number[], b: number[]) {
  const tx = mv(x, a);
  const ty = mv(y, b);
  return { a, b, tx, ty, correlation: corr(tx, ty), covariance: cov(tx, ty), weightNorm: norm(a) };
}
/** The leading singular vectors of the cross-covariance maximize covariance for unit-length weights. */
export function pls(X: Matrix, Y: Matrix) {
  const x = center(X);
  const y = center(Y);
  const { U, V } = svd(cross(x, y));
  return pairedScores(x, y, transpose(U)[0], transpose(V)[0]);
}
/** Whitening both blocks turns correlation maximization into an SVD, then maps the weights back to feature space. */
export function cca(X: Matrix, Y: Matrix) {
  const x = center(X);
  const y = center(Y);
  const wx = covariancePower(cross(x, x), -0.5);
  const wy = covariancePower(cross(y, y), -0.5);
  const { U, V } = svd(mul(mul(wx, cross(x, y)), wy));
  return pairedScores(x, y, mv(wx, transpose(U)[0]), mv(wy, transpose(V)[0]));
}
