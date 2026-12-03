import { maximize, mean, normalLog, random, series, sum } from './numeric';

const sizes = [4, 6, 8, 12, 20, 35, 50, 80];
const truths = [1.1, 6.9, 2.2, 7.5, 0.4, 4.9, 5.8, 3.2];
const rng = random(2407);
const observationSD = 8;
export const subjects = sizes.map((n, j) => {
  const truth = truths[j];
  const se = observationSD / Math.sqrt(n);
  const y = mean(series(n, () => truth + observationSD * rng.normal()));
  return { n, y, se, truth };
});
export function pooling(tau: number) {
  const precision = subjects.map((s) => 1 / (tau * tau + s.se * s.se));
  const mu =
    tau === Infinity
      ? mean(subjects.map((s) => s.y))
      : sum(subjects.map((s, j) => s.y * precision[j])) / sum(precision);
  const rows = subjects.map((s) => {
    const weight = tau === Infinity ? 1 : (tau * tau) / (tau * tau + s.se * s.se);
    return {
      ...s,
      weight,
      estimate: weight * s.y + (1 - weight) * mu,
      sd: Math.sqrt(weight) * s.se,
    };
  });
  return {
    mu,
    rows,
    mse: mean(rows.map((s) => (s.estimate - s.truth) ** 2)),
    logLikelihood: sum(subjects.map((s) => normalLog(s.y, mu, tau * tau + s.se * s.se))),
  };
}
export const bestTau = maximize((t) => pooling(t).logLikelihood, 0.05, 25);
