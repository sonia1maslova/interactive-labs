import type { SeededRng } from './rng';

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const mean = (xs: number[]) => {
  if (!xs.length) {
    return NaN;
  }
  const offset = xs[0];
  return offset + xs.reduce((s, x) => s + (x - offset), 0) / xs.length;
};
export const normalPdf = (x: number, mu = 0, sd = 1) =>
  Math.exp(-0.5 * ((x - mu) / sd) ** 2) / (Math.sqrt(2 * Math.PI) * sd);
export function logSumExp(a: number, b: number) {
  if (a === -Infinity) {
    return b;
  }
  if (b === -Infinity) {
    return a;
  }
  return Math.max(a, b) + Math.log1p(Math.exp(-Math.abs(a - b)));
}
export function quantileSorted(sorted: number[], p: number) {
  const i = (sorted.length - 1) * p;
  return sorted[Math.floor(i)] + (i % 1) * (sorted[Math.ceil(i)] - sorted[Math.floor(i)]);
}
// Acklam's rational approximation with separate central and tail polynomials.
export function invNormCDF(p: number): number {
  if (p === 0) {
    return -Infinity;
  }
  if (p === 1) {
    return Infinity;
  }
  if (!(p > 0 && p < 1)) {
    return NaN;
  }
  if (p < 0.02425 || p > 0.97575) {
    const q = Math.sqrt(-2 * (p < 0.5 ? Math.log(p) : Math.log1p(-p)));
    const num =
      ((((-0.007784894002430293 * q - 0.3223964580411365) * q - 2.400758277161838) * q -
        2.549732539343734) *
        q +
        4.374664141464968) *
        q +
      2.938163982698783;
    const den =
      (((0.007784695709041462 * q + 0.3224671290700398) * q + 2.445134137142996) * q +
        3.754408661907416) *
        q +
      1;
    return ((p < 0.5 ? 1 : -1) * num) / den;
  }
  const q = p - 0.5;
  const r = q * q;
  return (
    ((((((-39.69683028665376 * r + 220.9460984245205) * r - 275.9285104469687) * r +
      138.357751867269) *
      r -
      30.66479806614716) *
      r +
      2.506628277459239) *
      q) /
    (((((-54.47609879822406 * r + 161.5858368580409) * r - 155.6989798598866) * r +
      66.80131188771972) *
      r -
      13.28068155288572) *
      r +
      1)
  );
}

// Eight-point Gauss–Legendre rule on equal panels. Composite panels resolve separated peaks.
const nodes = [0.1834346424956498, 0.525532409916329, 0.7966664774136267, 0.9602898564975363];
const weights = [0.362683783378362, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763];
export function integrate(f: (x: number) => number, lo: number, hi: number, panels = 48) {
  const half = (hi - lo) / (2 * panels);
  let sum = 0;
  for (let i = 0; i < panels; i++) {
    const mid = lo + (2 * i + 1) * half;
    for (let k = 0; k < nodes.length; k++) {
      sum += weights[k] * (f(mid - nodes[k] * half) + f(mid + nodes[k] * half));
    }
  }
  return half * sum;
}
// Neal's stepping-out construction followed by shrinkage about the old state.
export function sliceSample(logf: (x: number) => number, x: number, rng: SeededRng, width = 1) {
  const level = logf(x) + Math.log(rng.uniform());
  let left = x - rng.uniform() * width;
  let right = left + width;
  while (logf(left) > level) {
    left -= width;
  }
  while (logf(right) > level) {
    right += width;
  }
  for (;;) {
    const candidate = left + (right - left) * rng.uniform();
    if (logf(candidate) >= level) {
      return candidate;
    }
    if (candidate < x) {
      left = candidate;
    } else {
      right = candidate;
    }
  }
}
