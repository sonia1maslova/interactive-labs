export type Unit = 'nats' | 'bits';
export const scale = (unit: Unit = 'nats') => (unit === 'bits' ? 1 / Math.LN2 : 1);
export const EPS = 1e-15;
const lanczos = [
  676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.61502916214059,
  12.507343278686905, -0.13857109526572012, 9.984369578019572e-6, 1.5056327351493116e-7,
];

export function lgamma(z: number): number {
  if (!(z > 0)) {
    throw new RangeError('Gamma shape must be positive');
  }
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - lgamma(1 - z);
  }
  const n = z - 1;
  const sum = lanczos.reduce((a, c, i) => a + c / (n + i + 1), 0.99999999999980993);
  const t = n + 7.5;
  return Math.log(2 * Math.PI) / 2 + (n + 0.5) * Math.log(t) - t + Math.log(sum);
}
export function digamma(x: number): number {
  if (!(x > 0)) {
    throw new RangeError('Digamma requires a positive argument');
  }
  let acc = 0;
  while (x < 12) {
    acc -= 1 / x;
    x++;
  }
  const r = 1 / (x * x);
  return (
    acc +
    Math.log(x) -
    0.5 / x -
    r * (1 / 12 - r * (1 / 120 - r * (1 / 252 - r * (1 / 240 - r / 132))))
  );
}
export function simpson(fn: (x: number) => number, a: number, b: number, intervals = 800): number {
  if (intervals < 2 || intervals % 2 !== 0) {
    throw new RangeError('Simpson requires a positive even interval count');
  }
  const dx = (b - a) / intervals;
  let sum = fn(a) + fn(b);
  for (let i = 1; i < intervals; i++) {
    sum += (i % 2 ? 4 : 2) * fn(a + dx * i);
  }
  return (sum * dx) / 3;
}
export const normalPdf = (x: number, mu = 0, sd = 1) =>
  Math.exp(-0.5 * ((x - mu) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));
export const logBeta = (a: number, b: number) => lgamma(a) + lgamma(b) - lgamma(a + b);
export function betaPdf(x: number, a: number, b: number): number {
  if (x < 0 || x > 1) {
    return 0;
  }
  if (x === 0) {
    return a === 1 ? b : a < 1 ? Infinity : 0;
  }
  if (x === 1) {
    return b === 1 ? a : b < 1 ? Infinity : 0;
  }
  return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log1p(-x) - logBeta(a, b));
}
export function gammaPdf(x: number, a: number, rate: number): number {
  if (x < 0) {
    return 0;
  }
  if (x === 0) {
    return a === 1 ? rate : a < 1 ? Infinity : 0;
  }
  return Math.exp(a * Math.log(rate) - lgamma(a) + (a - 1) * Math.log(x) - rate * x);
}
export const sampleGrid = (fn: (x: number) => number, a: number, b: number, intervals = 800) =>
  Array.from({ length: intervals + 1 }, (_, i) => fn(a + ((b - a) * i) / intervals));
function gridIntegral(
  p: ArrayLike<number>,
  dx: number,
  fn: (v: number, i: number) => number,
  unit: Unit,
) {
  if (p.length < 3 || p.length % 2 !== 1 || !(dx > 0)) {
    throw new RangeError('Invalid Simpson grid');
  }
  let sum = 0;
  for (let i = 0; i < p.length; i++) {
    sum += (i === 0 || i === p.length - 1 ? 1 : i % 2 ? 4 : 2) * fn(p[i], i);
  }
  return ((sum * dx) / 3) * scale(unit);
}
const logDensity = (x: number) => Math.log(Math.max(EPS, x));
export const pointKL = (p: number, q: number) =>
  p === 0 ? 0 : p * (logDensity(p) - logDensity(q));
export function shannonEntropy(p: ArrayLike<number>, dx: number, unit: Unit = 'nats') {
  return gridIntegral(p, dx, (v) => -v * logDensity(v), unit);
}
export function crossEntropy(
  p: ArrayLike<number>,
  q: ArrayLike<number>,
  dx: number,
  unit: Unit = 'nats',
) {
  if (q.length !== p.length) {
    throw new RangeError('Grid sizes differ');
  }
  return gridIntegral(p, dx, (v, i) => -v * logDensity(q[i]), unit);
}
export function klDivergence(
  p: ArrayLike<number>,
  q: ArrayLike<number>,
  dx: number,
  unit: Unit = 'nats',
) {
  if (q.length !== p.length) {
    throw new RangeError('Grid sizes differ');
  }
  return gridIntegral(p, dx, (v, i) => pointKL(v, q[i]), unit);
}
export function jsDivergence(
  p: ArrayLike<number>,
  q: ArrayLike<number>,
  dx: number,
  unit: Unit = 'nats',
) {
  if (q.length !== p.length) {
    throw new RangeError('Grid sizes differ');
  }
  return gridIntegral(
    p,
    dx,
    (v, i) => {
      const m = (v + q[i]) / 2;
      return (pointKL(v, m) + pointKL(q[i], m)) / 2;
    },
    unit,
  );
}
