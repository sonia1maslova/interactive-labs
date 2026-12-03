import { cholesky, dot, logSumExp, series, solve, sum } from './numeric';
export const xGrid = series(121, (i) => i / 12);
export type Constraint = 'range' | 'mean' | 'mean_var';
export const entropy = (p: number[]) => -sum(p.map((v) => (v === 0 ? 0 : v * Math.log(v))));
export const kl = (q: number[], p: number[]) =>
  sum(q.map((v, i) => (v === 0 ? 0 : v * Math.log(v / p[i]))));

// Centering the features makes their target vector zero. The Hessian of
// log Z is the covariance of those features under the current probabilities.
function fitMoments(features: number[][], logBase: number[]) {
  const size = features[0].length;
  function evaluate(lambda: number[]) {
    const logits = features.map((f, i) => logBase[i] + dot(lambda, f));
    // Log-sum-exp normalizes the Newton iterate without exponentiating large logits.
    const dual = logSumExp(logits);
    const p = logits.map((v) => Math.exp(v - dual));
    const residual = series(size, (j) => sum(p.map((v, i) => v * features[i][j])));
    return { p, dual, residual };
  }
  let lambda = series(size, () => 0);
  for (let iteration = 0; iteration < 100; iteration++) {
    const { p, dual, residual } = evaluate(lambda);
    if (residual.every((r) => Math.abs(r) < 2e-13)) {
      return p;
    }
    const cov = residual.map((u, j) =>
      residual.map((v, k) => sum(p.map((w, i) => w * (features[i][j] - u) * (features[i][k] - v)))),
    );
    const direction = solve(cholesky(cov), residual);
    let step = 1;
    while (step > 1e-12) {
      const candidate = lambda.map((v, j) => v - step * direction[j]);
      if (evaluate(candidate).dual <= dual - 0.0001 * step * dot(residual, direction) + 1e-15) {
        lambda = candidate;
        break;
      }
      step /= 2;
    }
  }
  throw Error('Maximum entropy moment solver did not converge');
}
export function maxent(mode: Constraint, mu = 4, variance = 1.44, alpha = 0) {
  if (!Number.isFinite(mu) || mu <= 0 || mu >= 10 || variance <= 0 || alpha < 0 || alpha > 1) {
    throw RangeError('Invalid moment or mixture');
  }
  const features = xGrid.map((x) => {
    if (mode === 'range') {
      return [];
    }
    return mode === 'mean' ? [x - mu] : [x - mu, (x - mu) ** 2 - variance];
  });
  const optimum = fitMoments(
    features,
    xGrid.map(() => 0),
  );
  // Reweight a positive, double-peaked reference measure onto exactly the same moment constraints.
  const center = mode === 'range' ? 5 : mu;
  const separation = mode === 'mean_var' ? Math.sqrt(variance) : 2;
  const feasible = fitMoments(
    features,
    xGrid.map((x) => {
      const u = (x - center) / separation;
      return Math.log(0.012 + Math.exp(-9 * (u - 1) ** 2) + Math.exp(-9 * (u + 1) ** 2));
    }),
  );
  const perturbed = optimum.map((v, i) => (1 - alpha) * v + alpha * feasible[i]);
  return {
    optimum,
    feasible,
    perturbed,
    hStar: entropy(optimum),
    h: entropy(perturbed),
    divergence: kl(perturbed, optimum),
  };
}
