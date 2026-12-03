import { betaPdf, digamma, gammaPdf, lgamma, logBeta, normalPdf } from './quadrature';
import { SeededRng } from './rng';

export type Family = 'beta' | 'normal' | 'gamma';
// Beta(a,b), Normal(a, b²), Gamma(shape=a, rate=b).
export interface Distribution {
  family: Family;
  a: number;
  b: number;
}
export interface Config extends Distribution {
  truth: number;
  seed: number;
}
export const likelihoodSD = 1.2;
export const settings: Record<Family, Config> = {
  beta: { family: 'beta', a: 12, b: 28, truth: 0.75, seed: 221 },
  normal: { family: 'normal', a: 0, b: 0.6, truth: 0.2, seed: 381 },
  gamma: { family: 'gamma', a: 10, b: 5, truth: 5, seed: 427 },
};
export function reference(family: Family): Distribution {
  const [a, b] = family === 'beta' ? [0.5, 0.5] : family === 'normal' ? [0, 10] : [0.5, 0.01];
  return { family, a, b };
}
export const mean = ({ family, a, b }: Distribution) =>
  family === 'normal' ? a : family === 'beta' ? a / (a + b) : a / b;
export const density = (p: Distribution, x: number) =>
  p.family === 'normal'
    ? normalPdf(x, p.a, p.b)
    : p.family === 'beta'
      ? betaPdf(x, p.a, p.b)
      : gammaPdf(x, p.a, p.b);
export function posterior(p: Distribution, n: number, sum: number): Distribution {
  if (n === 0) {
    return { ...p };
  }
  const { family, a, b } = p;
  if (family === 'beta') {
    return { family, a: a + sum, b: b + n - sum };
  }
  if (family === 'gamma') {
    return { family, a: a + sum, b: b + n };
  }
  const variance = 1 / (1 / b ** 2 + n / likelihoodSD ** 2);
  return { family, a: variance * (a / b ** 2 + sum / likelihoodSD ** 2), b: Math.sqrt(variance) };
}
export function exactKL(p: Distribution, q: Distribution) {
  if (p.family !== q.family) {
    throw new Error('KL requires a common family');
  }
  const { family, a, b } = p;
  const { a: c, b: d } = q;
  if (family === 'normal') {
    return Math.max(0, Math.log(d / b) + (b * b + (a - c) ** 2) / (2 * d * d) - 0.5);
  }
  if (family === 'gamma') {
    return Math.max(
      0,
      (a - c) * digamma(a) - lgamma(a) + lgamma(c) + c * Math.log(b / d) + a * (d / b - 1),
    );
  }
  return Math.max(
    0,
    logBeta(c, d) -
      logBeta(a, b) +
      (a - c) * digamma(a) +
      (b - d) * digamma(b) +
      (c + d - a - b) * digamma(a + b),
  );
}
export function posteriorEntropy({ family, a, b }: Distribution) {
  if (family === 'normal') {
    return 0.5 * Math.log(2 * Math.PI * Math.E * b * b);
  }
  if (family === 'gamma') {
    return a - Math.log(b) + lgamma(a) + (1 - a) * digamma(a);
  }
  return logBeta(a, b) - (a - 1) * digamma(a) - (b - 1) * digamma(b) + (a + b - 2) * digamma(a + b);
}
const safe = (x: number) => (Math.abs(x) < 1e-300 ? 1e-300 : x);
function betaFraction(a: number, b: number, x: number) {
  let c = 1;
  let d = 1 / safe(1 - ((a + b) * x) / (a + 1));
  let h = d;
  for (let m = 1; m <= 2000; m++) {
    const k = 2 * m;
    const terms = [
      (m * (b - m) * x) / ((a + k - 1) * (a + k)),
      (-(a + m) * (a + b + m) * x) / ((a + k) * (a + k + 1)),
    ];
    let delta = 1;
    for (const t of terms) {
      d = 1 / safe(1 + t * d);
      c = safe(1 + t / c);
      delta = c * d;
      h *= delta;
    }
    if (Math.abs(delta - 1) < 2e-14) {
      break;
    }
  }
  return h;
}
export function betaCDF(x: number, a: number, b: number): number {
  if (x <= 0) {
    return 0;
  }
  if (x >= 1) {
    return 1;
  }
  const front = Math.exp(a * Math.log(x) + b * Math.log1p(-x) - logBeta(a, b));
  return x < (a + 1) / (a + b + 2)
    ? (front * betaFraction(a, b, x)) / a
    : 1 - (front * betaFraction(b, a, 1 - x)) / b;
}
export function gammaCDF(x: number, a: number, rate: number) {
  const z = x * rate;
  if (z <= 0) {
    return 0;
  }
  const log = -z + a * Math.log(z) - lgamma(a);
  if (z < a + 1) {
    let term = 1 / a;
    let sum = term;
    for (let n = 1; n < 10000; n++) {
      term *= z / (a + n);
      sum += term;
      if (term < sum * 2e-14) {
        break;
      }
    }
    return Math.exp(log) * sum;
  }
  let b = z + 1 - a;
  let c = 1e300;
  let d = 1 / safe(b);
  let h = d;
  for (let i = 1; i < 10000; i++) {
    const an = i * (a - i);
    b += 2;
    d = 1 / safe(an * d + b);
    c = safe(b + an / c);
    const delta = c * d;
    h *= delta;
    if (Math.abs(delta - 1) < 2e-14) {
      break;
    }
  }
  return 1 - Math.exp(log) * h;
}
export function credibleInterval(p: Distribution): [number, number] {
  if (p.family === 'normal') {
    return [p.a - 1.959963984540054 * p.b, p.a + 1.959963984540054 * p.b];
  }
  const cdf = p.family === 'beta' ? betaCDF : gammaCDF;
  let upper = p.family === 'beta' ? 1 : Math.max(1, (p.a + 10 * Math.sqrt(p.a)) / p.b);
  while (cdf(upper, p.a, p.b) < 0.975) {
    upper *= 2;
  }
  const quantile = (prob: number) => {
    let lo = 0;
    let hi = upper;
    for (let i = 0; i < 55; i++) {
      const mid = (lo + hi) / 2;
      if (cdf(mid, p.a, p.b) < prob) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    return (lo + hi) / 2;
  };
  return [quantile(0.025), quantile(0.975)];
}
export function observation(config: Config, index: number, conflict = false) {
  const { family, truth } = config;
  if (conflict) {
    return family === 'normal'
      ? truth + 3.5 * likelihoodSD
      : family === 'beta'
        ? truth >= 0.5
          ? 0
          : 1
        : Math.ceil(truth + 3.5 * Math.sqrt(truth));
  }
  // Index-addressed random draws preserve the stream when a preset is replayed.
  const rng = new SeededRng(config.seed + Math.imul(index, 0x9e3779b1));
  if (family === 'beta') {
    return Number(rng.uniform() < truth);
  }
  if (family === 'normal') {
    return truth + likelihoodSD * rng.normal();
  }
  let count = 0;
  let product = 1;
  do {
    count++;
    product *= rng.uniform();
  } while (product > Math.exp(-truth));
  return count - 1;
}
function track(p: Distribution, prior: Distribution, prev: Distribution) {
  return {
    p,
    mean: mean(p),
    entropy: posteriorEntropy(p),
    ci: credibleInterval(p),
    step: exactKL(p, prev),
    cumulative: exactKL(p, prior),
  };
}
export function initialRace(config: Config) {
  const ref = reference(config.family);
  return {
    config,
    n: 0,
    sum: 0,
    last: null as number | null,
    strong: track(config, config, config),
    ref: track(ref, ref, ref),
    history: [{ strong: 0, ref: 0 }],
    observations: [] as number[],
  };
}
export type Race = ReturnType<typeof initialRace>;
export function appendData(race: Race, values: number[]): Race {
  const { config } = race;
  const referencePrior = reference(config.family);
  let { sum, n, strong, ref } = race;
  const history = race.history.slice();
  for (const x of values) {
    n++;
    sum += x;
    strong = track(posterior(config, n, sum), config, strong.p);
    ref = track(posterior(referencePrior, n, sum), referencePrior, ref.p);
    history.push({ strong: strong.step, ref: ref.step });
  }
  return {
    ...race,
    n,
    sum,
    strong,
    ref,
    last: values.at(-1) ?? race.last,
    history,
    observations: race.observations.concat(values),
  };
}
export function advance(race: Race, count: number, conflict = false) {
  return appendData(
    race,
    Array.from({ length: count }, (_, i) => observation(race.config, race.n + i + 1, conflict)),
  );
}
export function presetRace(config: Config) {
  const count = config.family === 'normal' ? 14 : 10;
  return appendData(
    initialRace(config),
    Array.from({ length: count }, (_, i) =>
      observation(config, i + 1, config.family === 'normal' && i === 9),
    ),
  );
}
