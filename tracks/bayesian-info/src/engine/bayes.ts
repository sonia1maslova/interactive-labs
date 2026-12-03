import { random, series } from './numeric';

const coefficients = [
  676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.61502916214059,
  12.507343278686905, -0.13857109526572012, 9.984369578019572e-6, 1.5056327351493116e-7,
];
export function logGamma(z: number): number {
  if (!(z > 0)) {
    throw RangeError('Gamma argument must be positive');
  }
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const u = z - 1;
  const t = u + 7.5;
  let a = 0.99999999999980993;
  coefficients.forEach((c, i) => {
    a += c / (u + i + 1);
  });
  return 0.5 * Math.log(2 * Math.PI) + (u + 0.5) * Math.log(t) - t + Math.log(a);
}
const logBeta = (a: number, b: number) => logGamma(a) + logGamma(b) - logGamma(a + b);
export function betaPdf(a: number, b: number, x: number) {
  if (x < 0 || x > 1) {
    return 0;
  }
  if (x === 0) {
    if (a === 1) {
      return b;
    }
    return a > 1 ? 0 : Infinity;
  }
  if (x === 1) {
    if (b === 1) {
      return a;
    }
    return b > 1 ? 0 : Infinity;
  }
  return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log1p(-x) - logBeta(a, b));
}
// Modified Lentz iteration evaluates the beta continued fraction. Guard both reciprocal updates.
function fraction(a: number, b: number, x: number) {
  const guard = (v: number) => (Math.abs(v) < 1e-300 ? 1e-300 : v);
  let c = 1;
  let d = 1 / guard(1 - ((a + b) * x) / (a + 1));
  let h = d;
  for (let m = 1; m < 500; m++) {
    const m2 = 2 * m;
    let v = (m * (b - m) * x) / ((a + m2 - 1) * (a + m2));
    d = 1 / guard(1 + v * d);
    c = guard(1 + v / c);
    h *= d * c;
    v = (-(a + m) * (a + b + m) * x) / ((a + m2) * (a + m2 + 1));
    d = 1 / guard(1 + v * d);
    c = guard(1 + v / c);
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < 2e-15) {
      return h;
    }
  }
  throw Error('Incomplete beta did not converge');
}
export function betainc(a: number, b: number, x: number) {
  if (a <= 0 || b <= 0 || x < 0 || x > 1) {
    throw RangeError('Invalid beta parameters');
  }
  if (x === 0 || x === 1) {
    return x;
  }
  const factor = Math.exp(a * Math.log(x) + b * Math.log1p(-x) - logBeta(a, b));
  return x < (a + 1) / (a + b + 2)
    ? (factor * fraction(a, b, x)) / a
    : 1 - (factor * fraction(b, a, 1 - x)) / b;
}
export function betaQuantile(a: number, b: number, q: number) {
  if (q === 0 || q === 1) {
    return q;
  }
  if (q < 0 || q > 1) {
    throw RangeError('Invalid probability');
  }
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (betainc(a, b, mid) < q) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return (hi + lo) / 2;
}
const generator = random(202607);
export const trials = series(80, () => Number(generator.uniform() < 0.68));
export function update(a0: number, b0: number, n: number) {
  if (!Number.isInteger(n) || n < 0 || n > trials.length) {
    throw RangeError('Invalid number of observations');
  }
  const k = trials.slice(0, n).reduce((a, b) => a + b, 0);
  const a = a0 + k;
  const b = b0 + n - k;
  return {
    a,
    b,
    k,
    n,
    mean: a / (a + b),
    lo: betaQuantile(a, b, 0.025),
    hi: betaQuantile(a, b, 0.975),
    priorWeight: (a0 + b0) / (a + b),
    dataWeight: n / (a + b),
    likelihood: (x: number) => betaPdf(k + 1, n - k + 1, x),
  };
}
