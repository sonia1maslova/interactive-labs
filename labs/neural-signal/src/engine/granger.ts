import { fPValue } from './dsp';
import { SeededRng } from './rng';

type Vec = Float64Array;
export interface GrangerParams {
  seed: number;
  commonMix: number;
  noiseRatio: number;
  trueCausal: number;
  order: number;
}
export const grangerPresets: Record<'common_source_trap' | 'true_directed_flow', GrangerParams> = {
  common_source_trap: { seed: 405, commonMix: 0.9, noiseRatio: 4, trueCausal: 0, order: 4 },
  true_directed_flow: { seed: 405, commonMix: 0, noiseRatio: 1, trueCausal: 0.55, order: 4 },
};
function residualSum(y: Vec, x: Vec, p: number, full: boolean) {
  const k = 1 + p * (full ? 2 : 1);
  const row = new Float64Array(k);
  const rhs = row.slice();
  const gram = Array.from({ length: k }, () => new Float64Array(k));
  let yy = 0;
  for (let t = p; t < y.length; t++) {
    row[0] = 1;
    for (let j = 0; j < p; j++) {
      row[1 + j] = y[t - j - 1];
      if (full) {
        row[1 + p + j] = x[t - j - 1];
      }
    }
    for (let i = 0; i < k; i++) {
      rhs[i] += row[i] * y[t];
      for (let j = 0; j <= i; j++) {
        gram[i][j] += row[i] * row[j];
      }
    }
    yy += y[t] ** 2;
  }
  // Cholesky factor of the Gram matrix and forward substitution L v = X'y.
  // Explained sum of squares is v'v, including the intercept contribution.
  const v = rhs.slice();
  for (let i = 0; i < k; i++) {
    for (let j = 0; j <= i; j++) {
      let value = gram[i][j];
      for (let q = 0; q < j; q++) {
        value -= gram[i][q] * gram[j][q];
      }
      gram[i][j] = j === i ? Math.sqrt(value) : value / gram[j][j];
    }
    for (let j = 0; j < i; j++) {
      v[i] -= gram[i][j] * v[j];
    }
    v[i] /= gram[i][i];
  }
  return yy - v.reduce((s, b) => s + b * b, 0);
}
function direction(x: Vec, y: Vec, p: number) {
  const restricted = residualSum(y, x, p, false);
  const full = residualSum(y, x, p, true);
  const df = y.length - p - (1 + 2 * p);
  return {
    effect: Math.log(restricted / full),
    p: fPValue(((restricted - full) * df) / (p * full), p, df),
  };
}
function fit(x: Vec, y: Vec, p: number) {
  const xy = direction(x, y, p);
  const yx = direction(y, x, p);
  return { xToY: xy.effect, yToX: yx.effect, pXtoY: xy.p, pYtoX: yx.p, net: xy.effect - yx.effect };
}
export function timeReversedTest(x: Vec, y: Vec, p: number) {
  return { forward: fit(x, y, p), reversed: fit(x.slice().reverse(), y.slice().reverse(), p) };
}
export function analyzeGranger(p: GrangerParams) {
  const rng = new SeededRng(p.seed);
  const fs = 200;
  const n = 512 + 50;
  const z = new Float64Array(n);
  const x = z.slice();
  const y = z.slice();
  const radius = 0.92;
  const ar1 = 2 * radius * Math.cos((2 * Math.PI * 18) / fs);
  // Unit-variance stationary AR(2), before mixing and measurement noise.
  const innovation = Math.sqrt((1 - radius ** 4) * (1 - (ar1 / (1 + radius ** 2)) ** 2));
  for (let t = 2; t < n; t++) {
    z[t] = ar1 * z[t - 1] - radius ** 2 * z[t - 2] + innovation * rng.normal();
    x[t] = p.commonMix * z[t] + 0.32 * rng.normal();
    y[t] = p.commonMix * z[t] + p.trueCausal * x[t - 2] + 0.32 * p.noiseRatio * rng.normal();
  }
  const xs = x.slice(50);
  const ys = y.slice(50);
  return { fs, x: xs, y: ys, z: z.slice(50), ...timeReversedTest(xs, ys, p.order) };
}
export type GrangerResult = ReturnType<typeof analyzeGranger>;
