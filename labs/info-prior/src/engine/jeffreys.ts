import { pointKL, scale, simpson, type Unit } from './quadrature';
export type Family = 'binomial' | 'normal_sd' | 'poisson';
export type Transform =
  | 'logit'
  | 'arcsin'
  | 'odds'
  | 'variance'
  | 'precision'
  | 'log_sd'
  | 'sqrt'
  | 'log';
export type Rule = 'flat' | 'jeffreys';
type Range = [number, number];
interface Coordinate {
  family: Family;
  label: string;
  symbol: string;
  domain: Range;
  range: Range;
  inverse: (v: number) => number;
  jac: (v: number) => number;
  directFisherRoot: (v: number) => number;
}
const logistic = (v: number) => 1 / (1 + Math.exp(-v));
const sdRange: Range = [0.25, 4];
const rateRange: Range = [0.2, 12];
export const coordinates: Record<Transform, Coordinate> = {
  logit: {
    family: 'binomial',
    label: '对数几率',
    symbol: 'η',
    domain: [logistic(-4), logistic(4)],
    range: [-4, 4],
    inverse: logistic,
    jac: (v) => logistic(v) * (1 - logistic(v)),
    directFisherRoot: (v) => 1 / (2 * Math.cosh(v / 2)),
  },
  arcsin: {
    family: 'binomial',
    label: '反正弦',
    symbol: 'α',
    domain: [0, 1],
    range: [0, Math.PI],
    inverse: (v) => Math.sin(v / 2) ** 2,
    jac: (v) => Math.sin(v) / 2,
    directFisherRoot: () => 1,
  },
  odds: {
    family: 'binomial',
    label: '几率',
    symbol: 'ω',
    domain: [0.04, 0.96],
    range: [1 / 24, 24],
    inverse: (v) => v / (1 + v),
    jac: (v) => 1 / (1 + v) ** 2,
    directFisherRoot: (v) => 1 / (Math.sqrt(v) * (1 + v)),
  },
  variance: {
    family: 'normal_sd',
    label: '方差',
    symbol: 'v',
    domain: sdRange,
    range: [0.0625, 16],
    inverse: Math.sqrt,
    jac: (v) => 0.5 / Math.sqrt(v),
    directFisherRoot: (v) => 1 / (Math.SQRT2 * v),
  },
  precision: {
    family: 'normal_sd',
    label: '精度',
    symbol: 'τ',
    domain: sdRange,
    range: [0.0625, 16],
    inverse: (v) => 1 / Math.sqrt(v),
    jac: (v) => 0.5 * v ** -1.5,
    directFisherRoot: (v) => 1 / (Math.SQRT2 * v),
  },
  log_sd: {
    family: 'normal_sd',
    label: '对数标准差',
    symbol: 'ξ',
    domain: sdRange,
    range: [Math.log(0.25), Math.log(4)],
    inverse: Math.exp,
    jac: Math.exp,
    directFisherRoot: () => Math.SQRT2,
  },
  sqrt: {
    family: 'poisson',
    label: '平方根',
    symbol: 'u',
    domain: rateRange,
    range: rateRange.map(Math.sqrt) as Range,
    inverse: (v) => v * v,
    jac: (v) => 2 * v,
    directFisherRoot: () => 2,
  },
  log: {
    family: 'poisson',
    label: '对数速率',
    symbol: 'ν',
    domain: rateRange,
    range: rateRange.map(Math.log) as Range,
    inverse: Math.exp,
    jac: Math.exp,
    directFisherRoot: (v) => Math.exp(v / 2),
  },
};
export const transforms = (family: Family) =>
  (Object.keys(coordinates) as Transform[]).filter((t) => coordinates[t].family === family);
export const thetaSymbol: Record<Family, string> = { binomial: 'θ', normal_sd: 'σ', poisson: 'λ' };
export const fisherRoot = (f: Family, x: number) =>
  f === 'binomial'
    ? 1 / Math.sqrt(x * (1 - x))
    : f === 'normal_sd'
      ? Math.SQRT2 / x
      : 1 / Math.sqrt(x);
const distance = (f: Family, x: number) =>
  f === 'binomial'
    ? 2 * Math.asin(Math.sqrt(x))
    : f === 'normal_sd'
      ? Math.SQRT2 * Math.log(x)
      : 2 * Math.sqrt(x);
const invertDistance = (f: Family, d: number) =>
  f === 'binomial'
    ? Math.sin(d / 2) ** 2
    : f === 'normal_sd'
      ? Math.exp(d / Math.SQRT2)
      : (d / 2) ** 2;
export function jeffreysExperiment(transform: Transform, rule: Rule, unit: Unit = 'nats') {
  const c = coordinates[transform];
  const [a, b] = c.domain;
  const [u, v] = c.range;
  const d0 = distance(c.family, a);
  const length = distance(c.family, b) - d0;
  const original = (x: number) =>
    rule === 'flat' ? 1 / (b - a) : fisherRoot(c.family, x) / length;
  const pushed = (x: number) => {
    // In arcsin coordinates the Jacobian cancels both integrable endpoint poles.
    if (transform === 'arcsin' && rule === 'jeffreys') {
      return 1 / Math.PI;
    }
    return original(c.inverse(x)) * c.jac(x);
  };
  const direct = (x: number) => (rule === 'flat' ? 1 / (v - u) : c.directFisherRoot(x) / length);
  const divergence = (p: (x: number) => number, q: (x: number) => number) =>
    scale(unit) * simpson((x) => pointKL(p(x), q(x)), u, v, 6400);
  const kl = Math.max(0, divergence(pushed, direct));
  let maxAbsDiff = 0;
  for (let i = 0; i <= 800; i++) {
    const x = u + ((v - u) * i) / 800;
    maxAbsDiff = Math.max(maxAbsDiff, Math.abs(pushed(x) - direct(x)));
  }
  const ticks = Array.from({ length: 17 }, (_, i) =>
    invertDistance(c.family, d0 + (length * i) / 16),
  );
  return {
    original,
    pushed,
    direct,
    klDiscrepancy: kl,
    symmetric: kl + Math.max(0, divergence(direct, pushed)),
    maxAbsDiff,
    ticks,
    length,
    mass: simpson(pushed, u, v, 6400),
    c,
    rule,
  };
}
