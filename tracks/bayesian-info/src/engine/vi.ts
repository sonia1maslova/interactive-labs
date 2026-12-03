import { logSumExp, normalLog, sum } from './numeric';
export function meanField(rho: number) {
  if (Math.abs(rho) >= 1) {
    throw RangeError('Covariance must be positive definite');
  }
  const v = 1 - rho * rho;
  const sd = Math.sqrt(v);
  const kl = -0.5 * Math.log(v);
  let x = 1.8;
  let y = -1.1;
  let vx = 1;
  let vy = 1;
  const elbo = () =>
    -0.5 * ((vx + vy + x * x + y * y - 2 * rho * x * y) / v - 2 + Math.log(v / (vx * vy)));
  const history = [elbo()];
  for (let i = 0; i < 22; i++) {
    x = rho * y;
    vx = v;
    history.push(elbo());
    y = rho * x;
    vy = v;
    history.push(elbo());
  }
  return { sd, kl, history };
}
// Physicists' orthonormal Hermite recurrence. Mirror positive roots and
// convert the rule with weight exp(-z²) to a standard normal expectation.
function hermiteRule(n: number) {
  const roots: number[] = [];
  const rule: { z: number; w: number }[] = [];
  let root = 0;
  for (let i = 0; i < Math.ceil(n / 2); i++) {
    if (i === 0) {
      root = Math.sqrt(2 * n + 1) - 1.85575 * (2 * n + 1) ** (-1 / 6);
    } else if (i === 1) {
      root -= (1.14 * n ** 0.426) / root;
    } else if (i === 2) {
      root = 1.86 * root - 0.86 * roots[0];
    } else if (i === 3) {
      root = 1.91 * root - 0.91 * roots[1];
    } else {
      root = 2 * root - roots[i - 2];
    }
    let derivative = 0;
    for (let k = 0; k < 30; k++) {
      let p = Math.PI ** -0.25;
      let prev = 0;
      for (let j = 1; j <= n; j++) {
        const next = root * Math.sqrt(2 / j) * p - Math.sqrt((j - 1) / j) * prev;
        prev = p;
        p = next;
      }
      derivative = Math.sqrt(2 * n) * prev;
      const delta = p / derivative;
      root -= delta;
      if (Math.abs(delta) < 1e-14) {
        break;
      }
    }
    roots.push(root);
    const w = 2 / (derivative ** 2 * Math.sqrt(Math.PI));
    const z = Math.SQRT2 * root;
    rule.push({ z, w });
    if (i < n / 2 - 0.5) {
      rule.push({ z: -z, w });
    }
  }
  return rule;
}
export const quadrature = hermiteRule(21);
export const mixMean = 2.2;
export const mixSD = 0.65;
function target(x: number) {
  const a = normalLog(x, -mixMean, mixSD ** 2);
  const b = normalLog(x, mixMean, mixSD ** 2);
  const total = logSumExp([a, b]);
  return {
    log: total - Math.log(2),
    score: (mixMean * (Math.exp(b - total) - Math.exp(a - total)) - x) / mixSD ** 2,
  };
}
export const mixtureDensity = (x: number) => Math.exp(target(x).log);
// Fixed Gauss-Hermite nodes evaluate expectations under q without Monte Carlo noise.
function objective(mu: number, logS: number) {
  const sd = Math.exp(logS);
  const values = quadrature.map(({ z, w }) => {
    const t = target(mu + sd * z);
    return { v: w * t.log, g: w * t.score, h: w * t.score * sd * z };
  });
  return {
    kl: -sum(values.map((x) => x.v)) - 0.5 * Math.log(2 * Math.PI * Math.E) - logS,
    gm: -sum(values.map((x) => x.g)),
    gs: -1 - sum(values.map((x) => x.h)),
  };
}
export function bimodal(direction: 'reverse' | 'forward') {
  if (direction === 'forward') {
    return { mu: 0, sd: Math.hypot(mixMean, mixSD) };
  }
  let mu = 1.6;
  let logS = Math.log(0.9);
  for (let i = 0; i < 100; i++) {
    const o = objective(mu, logS);
    if (Math.hypot(o.gm, o.gs) < 1e-10) {
      break;
    }
    let step = 0.35;
    while (step > 1e-12) {
      const m = mu - step * o.gm;
      const s = logS - step * o.gs;
      if (objective(m, s).kl <= o.kl) {
        mu = m;
        logS = s;
        break;
      }
      step /= 2;
    }
  }
  return { mu, sd: Math.exp(logS) };
}
